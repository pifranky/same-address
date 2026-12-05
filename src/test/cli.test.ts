import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../cli.ts", import.meta.url));

test("--print reads a tiny CSV and saves a single-stroke SVG without a TTY", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "same-address-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, "Paper Lane.csv"), 'CompanyName,Date\n"Quill, Inc.",01/01/2026\nHollow Ltd,\n');

  const result = spawnSync(process.execPath, [cli, "Paper Lane.csv", "--print", "--out", "plot.svg"], {
    cwd: directory,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.equal(result.stdout, "Same Address: 2 companies, density 0.0%, wrote plot.svg\n");
  const svg = readFileSync(join(directory, "plot.svg"), "utf8");
  assert.match(svg, /width="297mm" height="210mm"/);
  assert.match(svg, /aria-label="Paper Lane \/ 2 companies/);
  assert.match(svg, /<g id="pass-1">/);
  assert.doesNotMatch(svg, /id="gap-row/);
});

test("play without a TTY suggests --print", () => {
  const result = spawnSync(process.execPath, [cli, "--demo"], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /needs an interactive terminal\. Try --print/);
  assert.equal(result.stdout, "");
});

test("unknown flags exit with usage and status 2", () => {
  const result = spawnSync(process.execPath, [cli, "--print", "--wat"], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^usage: same-address /);
  assert.match(result.stderr, /unrecognized argument --wat/);
});

test("--help and --version work without a TTY", () => {
  const help = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /usage: same-address/);
  const version = spawnSync(process.execPath, [cli, "--version"], { encoding: "utf8" });
  assert.equal(version.status, 0);
  assert.equal(version.stdout, "same-address 1.0.0\n");
});
