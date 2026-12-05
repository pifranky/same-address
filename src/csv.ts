import type { Company } from "./game.js";

const NAME_HEADERS = ["companyname", "company_name", "name"];
const DATE_HEADERS = ["incorporationdate", "incorporation_date", "date"];

export function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let state: "field" | "quoted" | "closed" = "field";

  for (let i = source.charCodeAt(0) === 0xfeff ? 1 : 0; i < source.length; i++) {
    const ch = source[i];
    if (state === "quoted") {
      if (ch !== '"') {
        field += ch;
      } else if (source[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        state = "closed";
      }
    } else if (ch === "," || ch === "\n" || ch === "\r") {
      row.push(field);
      field = "";
      state = "field";
      if (ch !== ",") {
        rows.push(row);
        row = [];
        if (ch === "\r" && source[i + 1] === "\n") {
          i++;
        }
      }
    } else if (state === "closed") {
      if (ch !== " " && ch !== "\t") {
        throw new Error(`Unexpected character after a quoted field in CSV record ${rows.length + 1}.`);
      }
    } else if (ch === '"' && field === "") {
      state = "quoted";
    } else {
      field += ch;
    }
  }

  if (state === "quoted") {
    throw new Error(`Unterminated quoted field in CSV record ${rows.length + 1}.`);
  }
  if (state === "closed" || field || row.length) {
    rows.push([...row, field]);
  }
  return rows;
}

export function parseCompanies(source: string): Company[] {
  const [header, ...rows] = parseCsv(source);
  const headers = header?.map((field) => field.trim().toLowerCase()) ?? [];
  const nameColumn = headers.findIndex((field) => NAME_HEADERS.includes(field));
  const dateColumn = headers.findIndex((field) => DATE_HEADERS.includes(field));
  if (nameColumn < 0) {
    throw new Error("CSV header needs a CompanyName, company_name or name column.");
  }

  const companies: Company[] = [];
  for (const row of rows) {
    const name = (row[nameColumn] ?? "").replace(/[\s\p{White_Space}]+/gu, " ").trim().toUpperCase();
    if (name) {
      const incorporationDate = row[dateColumn]?.trim();
      companies.push(incorporationDate ? { name, incorporationDate } : { name });
    }
  }
  return companies;
}
