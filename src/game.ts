export const PAGE_COLS = 60;
export const PAGE_ROWS = 20;
export const BLACK_AT = 3;
export const MAX_GAPS = PAGE_ROWS - 4;
export const MAX_GAP_NAME = 24;
export const DEFAULT_SPEED = 35;

const PAGE_AREA = PAGE_COLS * PAGE_ROWS;
const COLOR_SEPARATOR = " · ";
const ASCII_SEPARATOR = " / ";

export interface Company {
  name: string;
  incorporationDate?: string;
}

interface Options {
  address: string;
  speedMs?: number;
  ascii?: boolean;
}

interface Cell {
  ink: number;
  glyph: string;
}

interface Position {
  row: number;
  col: number;
  pass: number;
}

export interface InkEvent extends Position {
  glyph: string;
}

interface Drawing {
  company: Company;
  text: string[];
  index: number;
  dueAt: number;
}

export type Result = "PAGE BLACK" | "LIST EXHAUSTED";
export type Key =
  | { type: "char"; ch: string }
  | { type: "enter" | "backspace" | "escape" | "ctrl-c" | "unknown" };

export function isPrintable(ch: string): boolean {
  return /^[^\p{C}\p{Zl}\p{Zp}]$/u.test(ch);
}

export class Game {
  readonly address: string;
  readonly cells = Array.from({ length: PAGE_ROWS }, () =>
    Array.from({ length: PAGE_COLS }, (): Cell => ({ ink: 0, glyph: " " })),
  );
  plotted = 0;
  passes = 0;
  result: Result | null = null;

  private readonly speedMs: number;
  private readonly separator: string;
  private readonly position: Position = { row: 0, col: 0, pass: 0 };
  // Linear index (row * PAGE_COLS + col) where the current pass began. A pass ends when the
  // pen comes back around the page to this point, so every usable cell is visited once per pass.
  private passStart = 0;
  private readonly gapNames = new Map<number, string>();
  private readonly history: InkEvent[] = [];
  private blackCells = 0;
  private unfinishedCells = PAGE_AREA;
  private drawing: Drawing | null = null;
  private gapDraft: { row: number; text: string } | null = null;

  constructor(private readonly companies: readonly Company[], options: Options) {
    this.address = options.address;
    this.speedMs = options.speedMs ?? DEFAULT_SPEED;
    this.separator = options.ascii ? ASCII_SEPARATOR : COLOR_SEPARATOR;
    this.checkEnd();
  }

  get total(): number {
    return this.companies.length;
  }

  get pen(): Readonly<Position> {
    return this.position;
  }

  get currentCompany(): Readonly<Company> | undefined {
    return this.drawing?.company;
  }

  get nextStrokeAt(): number | undefined {
    return this.drawing?.dueAt;
  }

  get naming(): Readonly<{ row: number; text: string }> | null {
    return this.gapDraft;
  }

  get gaps(): ReadonlyMap<number, string> {
    return this.gapNames;
  }

  get inkEvents(): readonly InkEvent[] {
    return this.history;
  }

  get density(): number {
    return this.blackCells / PAGE_AREA;
  }

  get densityPercent(): string {
    return `${(this.density * 100).toFixed(1)}%`;
  }

  tick(nowMs: number): void {
    while (this.drawing && this.drawing.dueAt <= nowMs) {
      const drawing = this.drawing;
      this.plotGlyph(drawing.text[drawing.index++]);
      if (drawing.index === drawing.text.length || this.unfinishedCells === 0) {
        this.drawing = null;
        this.checkEnd();
      } else {
        drawing.dueAt += this.speedMs;
      }
    }
  }

  key(key: Key, nowMs: number): "save" | "quit" | undefined {
    if (key.type === "ctrl-c") {
      return "quit";
    }
    this.tick(nowMs);
    if (this.gapDraft) {
      this.nameGap(key);
    } else if (key.type === "escape") {
      return "quit";
    } else if (this.result) {
      if (key.type === "char") {
        switch (key.ch.toLowerCase()) {
          case "s": return "save";
          case "q": return "quit";
        }
      }
    } else if (key.type === "enter" || (key.type === "char" && /^[ \p{L}\p{Nd}]$/u.test(key.ch))) {
      this.press(nowMs);
    }
  }

  private press(nowMs: number): void {
    if (this.drawing) {
      if (this.gaps.size < MAX_GAPS) {
        this.skipLine();
      }
      return;
    }
    const company = this.companies[this.plotted++];
    this.drawing = {
      company,
      text: Array.from(company.name + this.separator),
      index: 0,
      dueAt: nowMs + this.speedMs,
    };
  }

  private plotGlyph(glyph: string): void {
    const { row, col, pass } = this.position;
    this.passes = pass + 1;
    if (glyph !== " ") {
      const cell = this.cells[row][col];
      cell.glyph = glyph;
      cell.ink++;
      this.history.push({ row, col, pass, glyph });
      if (cell.ink === BLACK_AT) {
        this.blackCells++;
        this.unfinishedCells--;
      }
    }
    if (this.position.col + 1 === PAGE_COLS) {
      this.advanceRow();
    } else {
      this.moveTo(this.position.row, this.position.col + 1);
    }
  }

  private nextUsableRow(): number {
    let row = this.position.row;
    do {
      row = (row + 1) % PAGE_ROWS;
    } while (this.gapNames.has(row));
    return row;
  }

  private advanceRow(): void {
    this.moveTo(this.nextUsableRow(), 0);
  }

  private moveTo(row: number, col: number): void {
    const travelled = (index: number): number => (index - this.passStart + PAGE_AREA) % PAGE_AREA;
    const before = travelled(this.position.row * PAGE_COLS + this.position.col);
    const after = travelled(row * PAGE_COLS + col);
    this.position.row = row;
    this.position.col = col;
    if (after <= before) {
      // Back at (or past) where this pass began: start the next pass a few columns along.
      this.position.col = (++this.position.pass * 7) % PAGE_COLS;
      this.passStart = row * PAGE_COLS + this.position.col;
    }
  }

  private skipLine(): void {
    const row = this.nextUsableRow();
    this.drawing = null;
    this.gapNames.set(row, `untitled gap ${this.gaps.size + 1}`);
    this.unfinishedCells -= this.cells[row].filter((cell) => cell.ink < BLACK_AT).length;
    this.advanceRow();
    this.gapDraft = { row, text: "" };
  }

  private nameGap(key: Key): void {
    const draft = this.gapDraft!;
    if (key.type === "enter" || key.type === "escape") {
      const name = draft.text.trim();
      if (key.type === "enter" && name) {
        this.gapNames.set(draft.row, name);
      }
      this.gapDraft = null;
      this.checkEnd();
    } else if (key.type === "backspace") {
      draft.text = Array.from(draft.text).slice(0, -1).join("");
    } else if (key.type === "char" && isPrintable(key.ch) && Array.from(draft.text).length < MAX_GAP_NAME) {
      draft.text += key.ch;
    }
  }

  private checkEnd(): void {
    if (this.unfinishedCells === 0) {
      this.result = "PAGE BLACK";
    } else if (this.plotted === this.total) {
      this.result = "LIST EXHAUSTED";
    }
  }
}
