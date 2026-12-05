import process from "node:process";
import { BLACK_AT, isPrintable, MAX_GAP_NAME, MAX_GAPS, PAGE_COLS, PAGE_ROWS, type Game, type Key } from "./game.js";

const ESC = "\x1b";
const ESCAPE_DELAY_MS = 30;
const ENTER_SCREEN = `${ESC}[?1049h${ESC}[?25l`;
const RESET_STYLE = `${ESC}[0m`;
const LEAVE_SCREEN = `${RESET_STYLE}${ESC}[?25h${ESC}[?1049l`;
const CLEAR_TO_EOL = `${ESC}[K`;
const MIN_COLS = 80;
const MIN_ROWS = 30;
const PEN_INVERSE = "7";

export class InputParser {
  private pending = "";

  get awaitingEscape(): boolean {
    return this.pending !== "";
  }

  push(chunk: string): Key[] {
    const characters = Array.from(this.pending + chunk);
    const keys: Key[] = [];
    this.pending = "";
    for (let index = 0; index < characters.length;) {
      const ch = characters[index++];
      if (ch === ESC) {
        const prefix = characters[index];
        if (prefix === undefined) {
          this.pending = ESC;
        } else if (prefix === "[" || prefix === "O") {
          const start = index - 1;
          index++;
          // Consume CSI and SS3 keys as units so an arrow can't plot a letter.
          while (/^[ -?]$/.test(characters[index] ?? "")) {
            index++;
          }
          if (index === characters.length) {
            this.pending = characters.slice(start).join("");
            break;
          }
          const final = characters[index];
          if (/^[@-~]$/.test(final)) {
            index++;
          }
          const keypadEnter = prefix === "O" && final === "M" && index === start + 3;
          keys.push({ type: keypadEnter ? "enter" : "unknown" });
        } else {
          keys.push({ type: "escape" });
        }
      } else if (ch === "\x03") {
        keys.push({ type: "ctrl-c" });
      } else if (ch === "\r" || ch === "\n") {
        keys.push({ type: "enter" });
      } else if (ch === "\x7f" || ch === "\b") {
        keys.push({ type: "backspace" });
      } else if (isPrintable(ch)) {
        keys.push({ type: "char", ch });
      } else {
        keys.push({ type: "unknown" });
      }
    }
    return keys;
  }

  flushEscape(): Key[] {
    const pending = this.pending;
    this.pending = "";
    return pending ? [{ type: pending === ESC ? "escape" : "unknown" }] : [];
  }
}

interface Glyph {
  ch: string;
  style: string;
}

function terminalGlyph(ch: string): string {
  const code = ch.codePointAt(0)!;
  // A grid cell needs a single terminal column.
  const wide = (code >= 0x1100 && code <= 0x115f)
    || (code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f)
    || (code >= 0xac00 && code <= 0xd7a3)
    || (code >= 0xf900 && code <= 0xfaff)
    || (code >= 0xfe10 && code <= 0xfe6f)
    || (code >= 0xff01 && code <= 0xff60)
    || (code >= 0xffe0 && code <= 0xffe6)
    || (code >= 0x16fe0 && code <= 0x18dff)
    || (code >= 0x1b000 && code <= 0x1b2ff)
    || (code >= 0x20000 && code <= 0x3fffd);
  return wide || !isPrintable(ch) || /[\p{Mark}\p{Emoji_Presentation}]/u.test(ch) ? "?" : ch;
}

function renderLine(line: Glyph[]): string {
  let output = "";
  let style = "";
  for (const glyph of line) {
    const nextStyle = glyph?.style ?? "";
    if (nextStyle !== style) {
      output += nextStyle ? `${ESC}[0;${nextStyle}m` : RESET_STYLE;
      style = nextStyle;
    }
    output += glyph?.ch ?? " ";
  }
  return output + (style ? RESET_STYLE : "") + CLEAR_TO_EOL;
}

export function renderFrame(game: Game, width: number, height: number, color: boolean, message = ""): string {
  const lines = Array.from({ length: height }, (): Glyph[] => []);
  const panelCol = PAGE_COLS + 4;
  const frameWidth = Math.min(width, panelCol + 4 + MAX_GAP_NAME);
  const left = Math.floor((width - frameWidth) / 2);
  const horizontal = color ? "─" : "-";
  const vertical = color ? "│" : "|";
  const [topLeft, topRight, bottomLeft, bottomRight] = color ? "┌┐└┘" : "++++";
  const bold = color ? "1" : "";
  const dim = color ? "2" : "";
  const busy = game.currentCompany !== undefined;

  function put(row: number, col: number, value: string, style = ""): void {
    for (const ch of value) {
      if (col >= frameWidth) {
        break;
      }
      lines[row][left + col++] = { ch: terminalGlyph(ch), style };
    }
  }

  put(0, 0, `SAME ADDRESS ${color ? "—" : "-"} ${game.address}`, bold);
  put(1, 0, topLeft + horizontal.repeat(PAGE_COLS) + topRight);
  put(1, panelCol, "GAPS BY ROW", dim);
  for (const [row, cells] of game.cells.entries()) {
    const y = row + 2;
    put(y, 0, vertical);
    put(y, PAGE_COLS + 1, vertical);
    const gap = game.gaps.get(row);
    if (gap !== undefined) {
      const label = ` ${gap} `;
      const padding = PAGE_COLS - Array.from(label).length;
      const before = Math.floor(padding / 2);
      put(y, 1, horizontal.repeat(before) + label + horizontal.repeat(padding - before), dim);
      const number = String(row + 1).padStart(2, "0");
      const available = frameWidth - panelCol - 4;
      const chars = Array.from(gap);
      const name = chars.length > available
        ? chars.slice(0, available - 1).join("") + (color ? "…" : ".")
        : gap;
      put(y, panelCol, `${number}  ${name}`, dim);
      continue;
    }
    for (const [col, cell] of cells.entries()) {
      const ch = cell.ink >= BLACK_AT ? (color ? "█" : "#") : cell.glyph;
      const grey = color && cell.ink === 1 ? "2;37" : "";
      const underPen = busy && row === game.pen.row && col === game.pen.col;
      const style = underPen ? (grey ? `${grey};${PEN_INVERSE}` : PEN_INVERSE) : grey;
      put(y, col + 1, ch, style);
    }
  }
  const bottom = PAGE_ROWS + 2;
  put(bottom, 0, bottomLeft + horizontal.repeat(PAGE_COLS) + bottomRight);
  put(bottom + 2, 0, `Density ${game.densityPercent}   Names plotted ${game.plotted}/${game.total}   Passes ${game.passes}   Gaps ${game.gaps.size}/${MAX_GAPS}`);

  let status = "PEN READY";
  let hint = "Space, Enter, letter or digit plot  /  Esc or Ctrl-C quit";
  if (game.naming) {
    status = `NAME GAP AT ROW ${game.naming.row + 1} > ${game.naming.text}`;
    hint = "Type a name  /  Backspace erase  /  Enter confirm  /  Esc untitled";
  } else if (game.result) {
    status = game.result;
    hint = "s save SVG  /  q or Esc quit";
  } else if (game.currentCompany) {
    status = `PLOTTING  ${game.currentCompany.name}`;
    hint = game.gaps.size === MAX_GAPS
      ? "Gap limit reached  /  Esc or Ctrl-C quit"
      : "Space, Enter, letter or digit skips a row  /  Esc or Ctrl-C quit";
  }
  put(bottom + 3, 0, status, bold);
  put(bottom + 4, 0, message);
  put(bottom + 6, 0, hint, dim);
  return `${ESC}[H${lines.map(renderLine).join("\r\n")}`;
}

function sizeError(width: number, height: number): string {
  return `Same Address needs a terminal at least ${MIN_COLS}x${MIN_ROWS} (yours is ${width}x${height}).\n`;
}

export function play(game: Game, color: boolean, save: () => string): number | undefined {
  const { stdin, stdout, stderr } = process;
  if (stdout.columns < MIN_COLS || stdout.rows < MIN_ROWS) {
    stderr.write(sizeError(stdout.columns, stdout.rows));
    return 1;
  }
  const parser = new InputParser();
  const wasRaw = stdin.isRaw;
  let closed = false;
  let screen = false;
  let message = "";
  let penTimer: ReturnType<typeof setTimeout> | undefined;
  let escapeTimer: ReturnType<typeof setTimeout> | undefined;

  function restoreTerminal(): void {
    if (screen) {
      screen = false;
      try {
        stdin.setRawMode(wasRaw);
      } finally {
        stdout.write(LEAVE_SCREEN);
      }
    }
  }

  function close(code = 0): void {
    if (closed) {
      return;
    }
    closed = true;
    clearTimeout(penTimer);
    clearTimeout(escapeTimer);
    stdin.off("data", onData);
    stdin.off("end", onEnd);
    stdin.off("error", onException);
    stdout.off("resize", onFrame);
    process.off("SIGINT", onInterrupt);
    process.off("SIGTERM", onTerminate);
    process.off("SIGHUP", onHangup);
    process.off("uncaughtException", onException);
    process.off("exit", restoreTerminal);
    stdin.pause();
    process.exitCode = code;
    restoreTerminal();
  }

  function onEnd(): void {
    close();
  }

  function onInterrupt(): void {
    close(130);
  }

  function onTerminate(): void {
    close(143);
  }

  function onHangup(): void {
    close(129);
  }

  function onException(error: unknown): void {
    try {
      close(1);
    } finally {
      stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    }
  }

  function draw(): void {
    clearTimeout(penTimer);
    const { columns, rows } = stdout;
    if (columns < MIN_COLS || rows < MIN_ROWS) {
      close(1);
      stderr.write(sizeError(columns, rows));
      return;
    }
    stdout.write(renderFrame(game, columns, rows, color, message));
    const dueAt = game.nextStrokeAt;
    if (dueAt !== undefined) {
      const delay = Math.ceil(dueAt - performance.now());
      penTimer = setTimeout(onFrame, Math.min(2_147_483_647, Math.max(1, delay)));
    }
  }

  function onFrame(): void {
    game.tick(performance.now());
    draw();
  }

  function handleKeys(keys: Key[]): void {
    for (const key of keys) {
      const action = game.key(key, performance.now());
      if (action === "quit") {
        close(key.type === "ctrl-c" ? 130 : 0);
        return;
      }
      if (action === "save") {
        try {
          message = `Wrote ${save()}`;
        } catch (error) {
          message = `Could not save SVG: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    }
    if (keys.length) {
      draw();
    }
  }

  function onData(chunk: string): void {
    clearTimeout(escapeTimer);
    handleKeys(parser.push(chunk));
    if (!closed && parser.awaitingEscape) {
      escapeTimer = setTimeout(() => handleKeys(parser.flushEscape()), ESCAPE_DELAY_MS);
    }
  }

  process.once("SIGINT", onInterrupt);
  process.once("SIGTERM", onTerminate);
  process.once("SIGHUP", onHangup);
  process.once("uncaughtException", onException);
  process.once("exit", restoreTerminal);
  try {
    screen = true;
    stdout.write(ENTER_SCREEN);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
    stdin.once("end", onEnd);
    stdin.once("error", onException);
    stdout.on("resize", onFrame);
    draw();
  } catch (error) {
    onException(error);
  }
}
