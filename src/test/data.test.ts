import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCompanies, parseCsv } from "../csv.js";
import { DEMO_ADDRESS, demoCompanies } from "../demo.js";

test("CSV reads quoted commas, escaped quotes, BOM and CRLF", () => {
  const source = '\ufeffCompanyName,IncorporationDate,CompanyStatus\r\n'
    + '" Quill, ""paper""\r\ntrading Ltd ",01/02/2003,Active\r\n'
    + ',,Active\r\n'
    + 'Alder\t  Books LLP,20/12/1999,Active\r\n';
  assert.deepEqual(parseCsv(source)[1], [' Quill, "paper"\r\ntrading Ltd ', "01/02/2003", "Active"]);
  assert.deepEqual(parseCompanies(source), [
    { name: 'QUILL, "PAPER" TRADING LTD', incorporationDate: "01/02/2003" },
    { name: "ALDER BOOKS LLP", incorporationDate: "20/12/1999" },
  ]);
});

test("CSV finds the first matching trimmed, case-insensitive headers", () => {
  assert.deepEqual(parseCompanies(' "ignored",name'), []);
  assert.deepEqual(parseCompanies('" NAME ",coMpanY_nAMe,DAtE,IncorporationDate\n'
    + 'Northgate Ltd,Ignored, 12/03/2001 ,01/01/2000\n'
    + '   ,Also ignored,01/01/2000,01/01/2000'), [
    { name: "NORTHGATE LTD", incorporationDate: "12/03/2001" },
  ]);
  assert.deepEqual(parseCompanies("cOmPaNy_NaMe,INCORPORATION_DATE\nPaper Studio,"), [{ name: "PAPER STUDIO" }]);
  assert.deepEqual(parseCsv('name,\n""'), [["name", ""], [""]]);
});

test("CSV rejects a missing name column or unterminated quoted field", () => {
  assert.throws(() => parseCompanies("Date,Status\n01/01/2026,Active"), /CSV header needs a CompanyName/);
  assert.throws(() => parseCompanies(""), /CSV header/);
  assert.throws(() => parseCompanies('Name\r\n"left open'), /Unterminated quoted field in CSV record 2/);
});

test("the demo is repeatable, fictional and includes numbered companies", () => {
  const companies = demoCompanies();
  assert.deepEqual(companies, demoCompanies());
  assert.equal(companies.length, 1800);
  assert.equal(new Set(companies.map(({ name }) => name)).size, companies.length);
  assert.ok(companies.some(({ name }) => / [0-9]+ /.test(name)));
  assert.equal(DEMO_ADDRESS, "Suite 4, 1 Paper Lane (fictional)");
});
