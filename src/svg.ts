import { type Game, PAGE_COLS } from "./game.js";
import { type Glyph, HERSHEY } from "./hershey.js";

const PAGE_LEFT = 12;
const FIRST_BASELINE = 18;
const ROW_PITCH = 8.8;
const COLUMN_PITCH = 3.7;
const CELL_SCALE = 0.14;
const LABEL_SCALE = 0.11;
const MARGIN_LEFT = PAGE_LEFT + PAGE_COLS * COLUMN_PITCH + 4;
const RIGHT_EDGE = 285;
const SPACE = HERSHEY.get(" ")!;

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
};

function xmlAttribute(text: string): string {
  return text.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]);
}

function baseline(row: number): number {
  return FIRST_BASELINE + row * ROW_PITCH;
}

function pathFor(glyph: Glyph, x: number, y: number, scale: number): string {
  return glyph.strokes.flatMap((stroke) =>
    stroke.map(([dx, dy], index) =>
      `${index === 0 ? "M" : "L"}${(x + dx * scale).toFixed(2)} ${(y + dy * scale).toFixed(2)}`,
    ),
  ).join(" ");
}

function textPath(text: string, left: number, y: number): string {
  const glyphs = Array.from(text, (ch) => HERSHEY.get(ch) ?? SPACE);
  const units = glyphs.reduce((width, glyph) => width + glyph.right - glyph.left, 0);
  const scale = Math.min(LABEL_SCALE, (RIGHT_EDGE - left) / units);
  const paths: string[] = [];
  for (const glyph of glyphs) {
    const path = pathFor(glyph, left - glyph.left * scale, y, scale);
    if (path) {
      paths.push(path);
    }
    left += (glyph.right - glyph.left) * scale;
  }
  return paths.join(" ");
}

export function renderSvg(game: Game, date: Date): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210"',
    '     stroke="black" fill="none" stroke-width="0.2" stroke-linecap="round" stroke-linejoin="round">',
  ];

  let pass = -1;
  for (const event of game.inkEvents) {
    if (event.pass !== pass) {
      if (pass >= 0) {
        lines.push("  </g>");
      }
      pass = event.pass;
      lines.push(`  <g id="pass-${pass + 1}">`);
    }
    // A skipped row keeps its score, and the plotter leaves its entire band blank.
    const glyph = HERSHEY.get(event.glyph);
    if (glyph && !game.gaps.has(event.row)) {
      const center = PAGE_LEFT + (event.col + 0.5) * COLUMN_PITCH;
      lines.push(`    <g><path d="${pathFor(glyph, center, baseline(event.row), CELL_SCALE)}" /></g>`);
    }
  }
  if (pass >= 0) {
    lines.push("  </g>");
  }

  for (const [row, name] of game.gaps) {
    const label = `— gap: ${name}`;
    lines.push(`  <g id="gap-row-${row + 1}" aria-label="${xmlAttribute(label)}">`,
      `    <path d="${textPath(label, MARGIN_LEFT, baseline(row))}" />`,
      "  </g>",
    );
  }

  const footer = `${game.address} / ${game.plotted} companies / density ${game.densityPercent} / ${localDate(date)} / same-address`;
  lines.push(`  <g id="footer" aria-label="${xmlAttribute(footer)}">`,
    `    <path d="${textPath(footer, PAGE_LEFT, 198)}" />`,
    "  </g>",
    "</svg>",
    "",
  );
  return lines.join("\n");
}

const pad = (value: number): string => String(value).padStart(2, "0");

// Local time, so the date on the paper and in the filename is the day you plotted it.
function localDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function defaultOutput(date: Date): string {
  const stamp = `${localDate(date).replace(/-/g, "")}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `same-address-${stamp}.svg`;
}
