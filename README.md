# Same Address

A one-key terminal toy about paperwork as texture. Each press plots one company registered at the same address, name over name, until the page goes black.

```bash
bunx github:pifranky/same-address
```

Same Address runs on [Bun](https://bun.sh) 1.1+ straight from its TypeScript source, with no build step and zero runtime dependencies. It needs a terminal at least 80×30. To keep a copy:

```bash
git clone https://github.com/pifranky/same-address.git
cd same-address
bun install
bun src/cli.ts
```

With no CSV it plays the demo: a repeatable list of 1,800 generated names for Suite 4, 1 Paper Lane (fictional). A clean run turns the page black after about 400 companies.

## How to play

| Key | What it does |
| --- | --- |
| **Space**, **Enter**, or any letter or digit | Plot the next company. Press again while the pen is moving to cut the name short and skip a line. |
| **Printable characters**, **Backspace** | Write or edit a gap name, up to 24 characters. |
| **Enter** while naming | Confirm the name. A blank name becomes `untitled gap N`. |
| **Esc** while naming | Confirm the default `untitled gap N` name. |
| **s** on the end screen | Save the page as an SVG. |
| **q** on the end screen, **Esc** during play, or **Ctrl-C** at any time | Quit. |

- Names run together across a 60×20 grid. Spaces move the pen without adding ink. Each pass covers every usable cell once, then the next pass starts seven columns farther along so letters do not stack the same way twice.
- Pressing too soon cuts off the current company and makes the next available row a permanent gap. The pen jumps to the row after it. The interrupted company counts, and you get to name the gap before plotting again.
- You can skip up to 16 rows. At that point, busy presses leave the pen to finish.
- Three strikes make a cell black. Density measures black cells out of all 1,200 cells, including the gaps. A skipped row keeps the ink it already collected.
- The round ends with **PAGE BLACK** when all usable cells are black or **LIST EXHAUSTED** when you reach the end of the list.

Set `NO_COLOR=1` for plain glyphs, `#` for black cells, and ` / ` between names. Use `--speed <ms>` to set the time per character (35 ms by default). The page is saved when you press **s** on the end screen.

## Your own address

1. Download and unzip the free [Companies House Basic Company Data CSV](https://download.companieshouse.gov.uk/en_output.html). Use the all-in-one CSV or one complete set of parts.
2. Open [DuckDB](https://duckdb.org/docs/current/clients/cli/overview) in the directory with the CSVs. In [`scripts/companies-house.sql`](scripts/companies-house.sql), set `company_csv` to the filename or glob for your download. Run the setup and the first query through `LIMIT 50;` to rank addresses by company count.
3. Pick a high-count formation agent's office. Avoid addresses that may be someone's home. In the same DuckDB session, set `postcode` and `line1` to that row's values and run the second section. Double any apostrophes inside a SQL string. The export writes `address.csv` in incorporation-date order with company names, dates and statuses. Never include officer names.

You can also run the whole script with `duckdb < scripts/companies-house.sql` from the repo once the CSV path and address variables are set. Then point the game at the export.

```bash
bunx github:pifranky/same-address address.csv --address "Formation agent's office"
```

Contains public sector information licensed under the Open Government Licence v3.0.

## Plotting it

Press **s** at the end of a round, or run the plotter straight through with `--print`. Print mode needs no terminal and runs without pauses or gaps.

```bash
bunx github:pifranky/same-address --print --demo --out paper-lane.svg
bunx github:pifranky/same-address address.csv --print
```

The default filename is `same-address-YYYYMMDD-HHMMSS.svg`. The SVG is A4 landscape with single-stroke Hershey Roman Simplex lettering. It groups strokes by pass (`pass-1`, `pass-2`, and so on), so you can stop early. It lays each strike on top of the previous ones, leaves gap bands blank, and puts the gap names in the right margin. Characters outside the stroke table still take up space.

Try a 0.3 mm fine-liner and heavy paper. Overprinting wears through thin paper. If travel moves are slow, try `vpype read file.svg linesort write out.svg`. Keep the original if you want to plot one pass at a time.

## CSV format

The first row is a header. Use `CompanyName`, `company_name` or `name` for the name column, and optionally `IncorporationDate`, `incorporation_date` or `date`. Header matching is case-insensitive. The game keeps file order, skips blank names, uppercases the rest and collapses whitespace. Quoted fields, doubled quotes, CRLF and a UTF-8 BOM are supported.

```csv
CompanyName,IncorporationDate,CompanyStatus
Fictional Quill Trading Ltd,03/02/2001,Active
"Fictional Paper, Ink & Co Ltd",18/11/2004,Active
```

The label defaults to the CSV filename without its extension. Set it with `--address`. A custom demo label still carries the fictional marker. Characters that require more or less than one terminal column appear as `?` in the grid.

## Development

```bash
bun install
bun run typecheck
bun test
bun src/cli.ts --demo
```

- `cli.ts` handles arguments and runs the terminal or print mode.
- `game.ts` holds the clock-driven pen, gap rules and ink history.
- `csv.ts` reads company lists and `demo.ts` generates the fictional list.
- `tui.ts` handles raw-mode input and draws the page.
- `hershey.ts` decodes the Roman Simplex strokes and `svg.ts` lays them out on A4 paper.
- `src/test/` exercises the rules and entry points; `bun test` runs it.
