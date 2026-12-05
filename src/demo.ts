import type { Company } from "./game.js";

export const DEMO_ADDRESS = "Suite 4, 1 Paper Lane (fictional)";

const FIRST = `
  ALDER AMBER ANCHOR ASHVALE BELLWICK BLUEFIN BRACKEN BRASS BRIMSTONE BROOK
  CANDLE CEDAR CHALK CLOVER COPPER CORMORANT DOVETAIL DRIFT EIDER ELM
  FEN FLINT FOIL FOXGLOVE GARNET GLASS HARBOUR HAWTHORN HEATH HOLLOW
  INKWELL IVORY JUNIPER KESTREL LANTERN LARCH LIME LINNET MARIGOLD MERIDIAN
  MINT MOSS NORTHGATE OAK OPAL ORCHID PAPER PEBBLE QUARTZ QUILL
  REED ROOK SABLE SILVER SLATE SPARROW THISTLE VELLUM WICK WILLOW
`.trim().split(/\s+/);

const SECOND = `
  ADVISORY AGENCY ARCHIVES ASSETS BOOKS CAPITAL COMMERCE CONSULTING DESIGN DISTRIBUTION
  EDITIONS ESTATES FINANCE GOODS HOLDINGS HOUSE IMPORTS INDUSTRIES INVESTMENTS LABS
  LEASING LOGISTICS MANAGEMENT MEDIA NETWORKS OFFICE PARTNERS PRESS PRODUCTS PROJECTS
  PROPERTY RECORDS RESOURCES SERVICES STUDIO SUPPLIES SYSTEMS TRADING TRANSPORT VENTURES
`.trim().split(/\s+/);

const SUFFIXES = ["LTD", "LIMITED", "LLP", "(UK) LTD", "GROUP LTD"];

function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoCompanies(): Company[] {
  const rng = mulberry32(0x50415045);
  const pick = (words: string[]): string => words[Math.floor(rng() * words.length)];
  const names = new Set<string>();
  while (names.size < 1800) {
    const first = pick(FIRST);
    const second = rng() < 0.08 ? String(2 + Math.floor(rng() * 24)) : pick(SECOND);
    names.add(`${first} ${second} ${pick(SUFFIXES)}`);
  }
  return Array.from(names, (name) => ({ name }));
}
