#!/usr/bin/env bun
import { readFileSync, writeFileSync } from "node:fs";
import { basename, extname } from "node:path";
import process from "node:process";
import { parseCompanies } from "./csv.js";
import { DEMO_ADDRESS, demoCompanies } from "./demo.js";
import { DEFAULT_SPEED, Game } from "./game.js";
import { defaultOutput, renderSvg } from "./svg.js";
import { play } from "./tui.js";

const USAGE = "usage: same-address [file.csv] [--demo] [--address <label>] [--speed <ms>] [--out <file.svg>] [--print] [--help] [--version]";
const HELP = `${USAGE}

Same Address: a one-key plotter that inks company names over one another.

options:
  --demo             use the fictional demo companies (default without a CSV)
  --address <label>  label the page
  --speed <ms>       milliseconds per character (default ${DEFAULT_SPEED})
  --out <file.svg>   set the SVG output path
  --print            plot without a terminal and write the SVG
  -h, --help         show this help and exit
  --version          show the version and exit
`;

interface Options {
  csv?: string;
  address?: string;
  out?: string;
  speed: number;
  demo?: boolean;
  print?: boolean;
  help?: boolean;
  version?: boolean;
}

function parseArgs(args: string[]): Options {
  const options: Options = { speed: DEFAULT_SPEED };
  let positionalOnly = false;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (!positionalOnly && arg === "--") {
      positionalOnly = true;
      continue;
    }
    if (positionalOnly || !arg.startsWith("-")) {
      if (options.csv !== undefined) {
        throw new Error("expected at most one CSV file");
      }
      options.csv = arg;
      continue;
    }

    const equals = arg.indexOf("=");
    const flag = equals < 0 ? arg : arg.slice(0, equals);
    const inline = equals < 0 ? undefined : arg.slice(equals + 1);
    if (flag === "--address" || flag === "--speed" || flag === "--out") {
      const value = inline ?? args[++index];
      if (!value?.trim() || (inline === undefined && value.startsWith("--"))) {
        throw new Error(`${flag} needs a value`);
      }
      if (flag === "--address") {
        options.address = value.trim();
      } else if (flag === "--out") {
        options.out = value;
      } else {
        const ms = Number(value);
        if (!Number.isFinite(ms) || ms <= 0) {
          throw new Error("--speed must be a positive number in milliseconds");
        }
        options.speed = ms;
      }
      continue;
    }
    if (inline !== undefined) {
      throw new Error(`unrecognized argument ${arg}`);
    }
    switch (flag) {
      case "--demo": options.demo = true; break;
      case "--print": options.print = true; break;
      case "-h":
      case "--help": options.help = true; break;
      case "--version": options.version = true; break;
      default: throw new Error(`unrecognized argument ${arg}`);
    }
  }
  return options;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function main(args: string[]): number | undefined {
  let options: Options;
  try {
    options = parseArgs(args);
  } catch (error) {
    process.stderr.write(`${USAGE}\nsame-address: error: ${errorMessage(error)}\n`);
    return 2;
  }

  try {
    if (options.help) {
      process.stdout.write(HELP);
      return 0;
    }
    if (options.version) {
      const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
      process.stdout.write(`same-address ${version}\n`);
      return 0;
    }
    if (!options.print && (!process.stdin.isTTY || !process.stdout.isTTY)) {
      process.stderr.write("Same Address needs an interactive terminal. Try --print to write an SVG.\n");
      return 2;
    }

    const csv = options.demo ? undefined : options.csv;
    const color = process.env.NO_COLOR === undefined;
    let address: string;
    if (csv === undefined) {
      address = options.address ?? DEMO_ADDRESS;
      if (!/\(fictional\)$/i.test(address)) {
        address += " (fictional)";
      }
    } else {
      address = options.address ?? basename(csv, extname(csv));
    }
    const companies = csv === undefined ? demoCompanies() : parseCompanies(readFileSync(csv, "utf8"));
    const game = new Game(companies, { address, speedMs: options.print ? 1 : options.speed, ascii: !color });
    const save = (): string => {
      const date = new Date();
      const path = options.out ?? defaultOutput(date);
      writeFileSync(path, renderSvg(game, date), "utf8");
      return path;
    };

    if (options.print) {
      let now = 0;
      while (!game.result) {
        game.key({ type: "char", ch: " " }, now);
        while (game.nextStrokeAt !== undefined) {
          now = game.nextStrokeAt;
          game.tick(now);
        }
      }
      const file = save();
      process.stdout.write(`Same Address: ${game.plotted} companies, density ${game.densityPercent}, wrote ${file}\n`);
      return 0;
    }

    return play(game, color, save);
  } catch (error) {
    process.stderr.write(`same-address: ${errorMessage(error)}\n`);
    return 1;
  }
}

const code = main(process.argv.slice(2));
if (code !== undefined) {
  process.exitCode = code;
}
