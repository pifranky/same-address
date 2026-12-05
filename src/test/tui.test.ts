import assert from "node:assert/strict";
import { test } from "node:test";
import { Game } from "../game.js";
import { InputParser, renderFrame } from "../tui.js";

test("input groups letters, digits, spaces, punctuation, Enter and Backspace", () => {
  const parser = new InputParser();
  assert.deepEqual(parser.push("a9 &é\r\x7f\b\n\t\x1bOM"), [
    { type: "char", ch: "a" },
    { type: "char", ch: "9" },
    { type: "char", ch: " " },
    { type: "char", ch: "&" },
    { type: "char", ch: "é" },
    { type: "enter" },
    { type: "backspace" },
    { type: "backspace" },
    { type: "enter" },
    { type: "unknown" },
    { type: "enter" },
  ]);
});

test("split CSI and SS3 sequences consume their final letter without plotting it", () => {
  const parser = new InputParser();
  assert.deepEqual(parser.push("\x1b"), []);
  assert.equal(parser.awaitingEscape, true);
  assert.deepEqual(parser.push("[1;"), []);
  assert.deepEqual(parser.push("2A\x1bOD"), [{ type: "unknown" }, { type: "unknown" }]);
  assert.equal(parser.awaitingEscape, false);
});

test("a lone Esc waits for the timeout, and Ctrl-C works after an incomplete sequence", () => {
  const parser = new InputParser();
  assert.deepEqual(parser.push("\x1b"), []);
  assert.deepEqual(parser.flushEscape(), [{ type: "escape" }]);
  assert.deepEqual(parser.flushEscape(), []);
  assert.deepEqual(parser.push("\x1b["), []);
  assert.deepEqual(parser.push("\x03"), [{ type: "unknown" }, { type: "ctrl-c" }]);
});

test("the minimum-size frame shows the pen, full gap names, row numbers and end status", () => {
  const game = new Game([{ name: "Quill Press Ltd" }], { address: "Paper Lane", speedMs: 1, ascii: true });
  game.key({ type: "enter" }, 0);
  game.tick(1);
  const busy = renderFrame(game, 80, 30, false);
  assert.match(busy, /SAME ADDRESS - Paper Lane/);
  assert.match(busy, /PLOTTING  Quill Press Ltd/);
  assert.match(busy, /\x1b\[0;7m/);
  assert.doesNotMatch(busy, /\x1b\[0;2|\x1b\[0;37/);

  game.key({ type: "enter" }, 1);
  const name = "Names still dry on paper";
  for (const ch of name) {
    game.key({ type: "char", ch }, 1);
  }
  assert.match(renderFrame(game, 80, 30, false), /NAME GAP AT ROW 2 > Names still dry on paper/);
  game.key({ type: "enter" }, 1);

  const end = renderFrame(game, 80, 30, false);
  assert.match(end, /- Names still dry on paper -+\|  02  Names still\./);
  assert.match(end, /Density 0\.0%   Names plotted 1\/1   Passes 1   Gaps 1\/16/);
  assert.match(end, /LIST EXHAUSTED/);
  assert.match(end, /s save SVG/);
});
