import assert from "node:assert/strict";
import { test } from "node:test";
import { Game, PAGE_COLS, PAGE_ROWS, type Key } from "../game.js";
import { HERSHEY } from "../hershey.js";
import { defaultOutput, renderSvg } from "../svg.js";

const SPACE: Key = { type: "char", ch: " " };
const DATE = new Date(2026, 11, 5, 1, 2, 3);

test("the Roman Simplex table covers the requested glyphs with real pen strokes", () => {
  const required = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 & ' ( ) , - . / : · +";
  for (const ch of new Set(required)) {
    const glyph = HERSHEY.get(ch);
    assert.ok(glyph, `missing glyph ${ch}`);
    assert.ok(glyph.right > glyph.left);
    if (ch === " ") {
      assert.equal(glyph.strokes.length, 0);
    } else {
      assert.ok(glyph.strokes.length > 0);
      assert.ok(glyph.strokes.every((stroke) => stroke.length >= 2));
    }
  }
  assert.deepEqual(HERSHEY.get("A")?.strokes, [
    [[0, -21], [-8, 0]], [[0, -21], [8, 0]], [[-5, -7], [5, -7]],
  ]);
  assert.equal(defaultOutput(DATE), "same-address-20261205-010203.svg");
});

test("SVG keeps each impression in order, leaves gap bands blank and labels them with strokes", () => {
  const area = PAGE_COLS * PAGE_ROWS;
  const game = new Game([{ name: "A".repeat(area + 5) }, { name: "ΩZ" }], {
    address: 'Paper & "Lane"',
    speedMs: 1,
  });
  game.key(SPACE, 0);
  game.key(SPACE, area + 1);
  for (const ch of "Ink & <air>") {
    game.key({ type: "char", ch }, area + 1);
  }
  game.key({ type: "enter" }, area + 1);
  game.key(SPACE, area + 1);
  game.tick(area + 6);

  const svg = renderSvg(game, DATE);
  assert.match(svg, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(svg, /width="297mm" height="210mm" viewBox="0 0 297 210"/);
  assert.match(svg, /stroke="black" fill="none"/);
  assert.match(svg, /<g id="pass-1">[\s\S]+<g id="pass-2">/);
  assert.match(svg, /id="gap-row-2" aria-label="— gap: Ink &amp; &lt;air&gt;"\s*>\s*<path d="M/);
  assert.match(svg, /Paper &amp; &quot;Lane&quot; \/ 2 companies \/ density 0\.0% \/ 2026-12-05 \/ same-address/);
  assert.doesNotMatch(svg, /<(?:text|rect)\b/);

  const inkPaths = [...svg.matchAll(/<g><path d="([^"]+)" \/><\/g>/g)].map((match) => match[1]);
  assert.equal(inkPaths.length, game.inkEvents.filter(({ row, glyph }) => row !== 1 && HERSHEY.has(glyph)).length);
  assert.equal(inkPaths[7], inkPaths[area - PAGE_COLS]);
  assert.ok(inkPaths.every((path) => /^(?:[ML]\d+\.\d{2} \d+\.\d{2} ?)+$/.test(path)));

  const tags: string[] = [];
  for (const [, close, tag, empty] of svg.matchAll(/<(\/?)(svg|g|path)\b[^>]*?(\/?)>/g)) {
    if (close) {
      assert.equal(tags.pop(), tag);
    } else if (!empty) {
      tags.push(tag);
    }
  }
  assert.deepEqual(tags, []);
});
