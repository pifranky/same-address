import assert from "node:assert/strict";
import { test } from "node:test";
import { BLACK_AT, DEFAULT_SPEED, Game, MAX_GAP_NAME, MAX_GAPS, PAGE_COLS, PAGE_ROWS, type Key } from "../game.js";

const AREA = PAGE_COLS * PAGE_ROWS;
const SPACE: Key = { type: "char", ch: " " };
const ENTER: Key = { type: "enter" };
const ESCAPE: Key = { type: "escape" };

function makeGame(...names: string[]): Game {
  return new Game(names.map((name) => ({ name })), { address: "Paper Lane", speedMs: 1 });
}

function typeName(game: Game, text: string, now: number): void {
  for (const ch of text) {
    game.key({ type: "char", ch }, now);
  }
}

test("the injected clock advances one character per interval, including spaces and the separator", () => {
  const game = new Game([{ name: "A B" }, { name: "C" }], { address: "Paper Lane" });
  game.key(SPACE, 0);
  assert.equal(game.currentCompany?.name, "A B");
  assert.equal(game.nextStrokeAt, DEFAULT_SPEED);
  game.tick(DEFAULT_SPEED - 1);
  assert.equal(game.inkEvents.length, 0);
  game.tick(DEFAULT_SPEED * 3);
  assert.deepEqual(game.cells[0].slice(0, 3), [
    { ink: 1, glyph: "A" }, { ink: 0, glyph: " " }, { ink: 1, glyph: "B" },
  ]);
  game.tick(DEFAULT_SPEED * 6);
  assert.equal(game.currentCompany, undefined);
  game.key(ENTER, DEFAULT_SPEED * 6);
  game.tick(DEFAULT_SPEED * 7);
  assert.deepEqual(game.inkEvents.map(({ col, glyph }) => [col, glyph]), [
    [0, "A"], [2, "B"], [4, "·"], [6, "C"],
  ]);
});

test("ASCII mode consistently puts a slash between company names", () => {
  const game = new Game([{ name: "ONE" }, { name: "TWO" }], { address: "Paper Lane", ascii: true, speedMs: 1 });
  game.key(SPACE, 0);
  game.tick(6);
  game.key(SPACE, 6);
  game.tick(12);
  assert.deepEqual(game.inkEvents.filter(({ glyph }) => glyph === "/").map(({ col }) => col), [4, 10]);
  assert.ok(game.inkEvents.every(({ glyph }) => glyph !== "·" && glyph !== " "));
});

test("each pass covers the whole page, then the next pass starts seven columns along", () => {
  const game = makeGame("A".repeat(AREA * 2 + 1));
  game.key(SPACE, 0);
  game.tick(PAGE_COLS + 1);
  assert.deepEqual(game.inkEvents.at(-1), { row: 1, col: 0, pass: 0, glyph: "A" });
  game.tick(AREA);
  assert.deepEqual(game.pen, { row: 0, col: 7, pass: 1 });
  game.tick(AREA + 1);
  assert.deepEqual(game.inkEvents.at(-1), { row: 0, col: 7, pass: 1, glyph: "A" });
  game.tick(AREA * 2);
  assert.ok(game.cells.every((row) => row.every(({ ink }) => ink === 2)));
  assert.deepEqual(game.pen, { row: 0, col: 14, pass: 2 });
  game.tick(AREA * 2 + 1);
  assert.deepEqual(game.inkEvents.at(-1), { row: 0, col: 14, pass: 2, glyph: "A" });
  assert.equal(game.passes, 3);
  assert.equal(game.cells[0][14].ink, 3);
});

test("a busy press cuts off the name, skips the next row, and captures a gap name", () => {
  const game = makeGame("ABCDE", "Z".repeat(AREA * 2));
  game.key(SPACE, 0);
  game.key({ type: "char", ch: "7" }, 2);
  assert.equal(game.plotted, 1);
  assert.equal(game.currentCompany, undefined);
  assert.equal(game.gaps.get(1), "untitled gap 1");
  assert.deepEqual(game.naming, { row: 1, text: "" });
  assert.deepEqual(game.pen, { row: 2, col: 0, pass: 0 });
  assert.equal(game.inkEvents.map(({ glyph }) => glyph).join(""), "AB");

  typeName(game, "Paper & Inks", 2);
  game.key({ type: "backspace" }, 2);
  game.key(ENTER, 2);
  assert.equal(game.plotted, 1);
  assert.equal(game.naming, null);
  assert.equal(game.gaps.get(1), "Paper & Ink");
  game.key(ENTER, 2);
  game.tick(AREA * 2 + 5);
  assert.equal(game.inkEvents[2].row, 2);
  assert.ok(game.inkEvents.every(({ row }) => row !== 1));
  assert.ok(game.cells[1].every(({ ink }) => ink === 0));
});

test("naming clips at 24 printable characters and Esc confirms the default", () => {
  const game = makeGame("ONE", "TWO");
  game.key(SPACE, 0);
  game.key(ENTER, 0);
  typeName(game, "a".repeat(MAX_GAP_NAME - 1) + "éz", 0);
  assert.equal(game.naming?.text, "a".repeat(MAX_GAP_NAME - 1) + "é");
  game.key({ type: "backspace" }, 0);
  typeName(game, "?", 0);
  assert.equal(game.naming?.text, "a".repeat(MAX_GAP_NAME - 1) + "?");
  assert.equal(game.key(ESCAPE, 0), undefined);
  assert.equal(game.gaps.get(1), "untitled gap 1");
  assert.equal(game.key(ESCAPE, 0), "quit");
});

test("a skipped first row wraps to the next available row at the pass offset", () => {
  const game = makeGame("A".repeat(AREA + 20), "B");
  game.key(SPACE, 0);
  const now = AREA - PAGE_COLS;
  game.tick(now);
  assert.equal(game.pen.row, PAGE_ROWS - 1);
  game.key(SPACE, now);
  assert.deepEqual(game.naming, { row: 0, text: "" });
  assert.deepEqual(game.pen, { row: 1, col: 7, pass: 1 });
  game.key(ENTER, now);
  assert.equal(game.gaps.get(0), "untitled gap 1");
  game.key(SPACE, now);
  game.tick(now + 1);
  assert.deepEqual(game.inkEvents.at(-1), { row: 1, col: 7, pass: 1, glyph: "B" });
});

test("a busy press skips over any existing gaps when choosing the next gap", () => {
  const game = makeGame("A", "B".repeat(AREA), "C");
  game.key(SPACE, 0);
  game.key(SPACE, 0);
  game.key(ENTER, 0);
  game.key(SPACE, 0);
  const now = (PAGE_ROWS - 2) * PAGE_COLS;
  game.tick(now);
  assert.deepEqual(game.pen, { row: 0, col: 7, pass: 1 });
  game.key(SPACE, now);
  assert.equal(game.naming?.row, 2);
  assert.deepEqual(game.pen, { row: 3, col: 0, pass: 1 });
  assert.deepEqual([...game.gaps.keys()], [1, 2]);
});

test("the gap cap ignores busy presses and leaves the active company intact", () => {
  const game = makeGame(...Array.from({ length: MAX_GAPS + 1 }, () => "AB"));
  for (let i = 0; i < MAX_GAPS; i++) {
    game.key(SPACE, 0);
    game.key(SPACE, 0);
    game.key(ENTER, 0);
  }
  game.key(SPACE, 0);
  game.key(ENTER, 1);
  assert.equal(game.gaps.size, MAX_GAPS);
  assert.equal(game.naming, null);
  assert.equal(game.currentCompany?.name, "AB");
  assert.equal(game.plotted, MAX_GAPS + 1);
  game.tick(5);
  assert.equal(game.result, "LIST EXHAUSTED");
  assert.equal(game.inkEvents.map(({ glyph }) => glyph).join(""), "AB·");
});

test("a row that was black before skipping still contributes to density", () => {
  const game = makeGame("A".repeat(AREA * 3), "B");
  game.key(SPACE, 0);
  const now = AREA * 3 - 10;
  game.tick(now);
  assert.deepEqual(game.pen, { row: 0, col: 4, pass: 2 });
  assert.equal(game.density, (AREA - 10) / AREA);
  assert.equal(game.densityPercent, "99.2%");
  game.key(SPACE, now);
  game.key(ENTER, now);
  game.key(SPACE, now);
  game.tick(now + 4);
  assert.ok(game.gaps.has(1));
  assert.ok(game.cells[1].every(({ ink, glyph }) => ink === BLACK_AT && glyph === "A"));
  assert.equal(game.density, (AREA - 10) / AREA);
});

test("no cell is left out: three full passes turn the whole page black", () => {
  const game = makeGame("A".repeat(AREA * 3), "B");
  game.key(SPACE, 0);
  game.tick(AREA * 3);
  assert.equal(game.result, "PAGE BLACK");
  assert.equal(game.densityPercent, "100.0%");
});

test("PAGE BLACK counts only usable cells for completion but all cells for density", () => {
  const game = makeGame("AB", "X".repeat(AREA * 121), "UNPLOTTED");
  game.key(SPACE, 0);
  game.key(SPACE, 1);
  game.key(ENTER, 1);
  game.key(SPACE, 1);
  game.tick(AREA * 121 + 1);
  assert.equal(game.result, "PAGE BLACK");
  assert.equal(game.plotted, 2);
  assert.equal(game.total, 3);
  assert.equal(game.currentCompany, undefined);
  assert.equal(game.density, (PAGE_ROWS - 1) / PAGE_ROWS);
  assert.equal(game.densityPercent, "95.0%");
  assert.ok(game.cells[1].every(({ ink }) => ink === 0));
});

test("list exhaustion waits for the last separator or for the last gap to be named", () => {
  const game = makeGame("A");
  assert.equal(game.key({ type: "char", ch: "s" }, 0), undefined);
  game.tick(3);
  assert.equal(game.result, null);
  game.tick(4);
  assert.equal(game.result, "LIST EXHAUSTED");
  assert.equal(game.key({ type: "char", ch: "S" }, 4), "save");
  assert.equal(game.key({ type: "char", ch: "q" }, 4), "quit");
  assert.equal(game.key({ type: "ctrl-c" }, 4), "quit");
  assert.equal(makeGame().result, "LIST EXHAUSTED");

  const cut = makeGame("AB");
  cut.key(ENTER, 0);
  cut.key(ENTER, 1);
  assert.equal(cut.result, null);
  typeName(cut, "Last Line", 1);
  cut.key(ENTER, 1);
  assert.equal(cut.gaps.get(1), "Last Line");
  assert.equal(cut.result, "LIST EXHAUSTED");
});
