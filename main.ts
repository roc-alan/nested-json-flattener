// Fastest Nested JSON Flattener to Dotted CSV.
//
// Reads a JSON array of objects and writes a CSV table: nested
// plain objects flatten with '.' keys, arrays stay compact JSON
// strings, null/missing fields are empty, columns sort
// lexicographically, row order is preserved, and fields with
// commas, quotes or newlines are RFC 4180 quoted.
//
// One recursive walk per row collects its flat fields into a Map
// while registering column names in a Set; the header is the
// sorted column set, and each row is then emitted by lookup.
// Empty objects contribute no columns, matching the examples.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

function flattenInto(value, prefix, row, columns) {
  for (const key of Object.keys(value)) {
    const name = prefix ? prefix + "." + key : key;
    const v = value[key];
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flattenInto(v, name, row, columns);
    } else {
      columns.add(name);
      row.set(
        name,
        v === null ? "" : Array.isArray(v) ? JSON.stringify(v) : String(v),
      );
    }
  }
}

function quote(field) {
  return /[",\r\n]/.test(field)
    ? '"' + field.replaceAll('"', '""') + '"'
    : field;
}

function solve(text) {
  const records = JSON.parse(text);
  const columns = new Set();
  const rows = records.map((record) => {
    const row = new Map();
    flattenInto(record, "", row, columns);
    return row;
  });
  const header = [...columns].sort();
  const lines = [header.map(quote).join(",")];
  for (const row of rows) {
    lines.push(header.map((name) => quote(row.get(name) ?? "")).join(","));
  }
  return lines.join("\n") + "\n";
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
let names = [];
try {
  names = readdirSync(inDir).filter((name) => name.endsWith(".in"));
} catch {
  names = [];
}
if (names.length) {
  mkdirSync(outDir, { recursive: true });
  for (const name of names.sort()) {
    const text = readFileSync(inDir + "/" + name, "utf8");
    writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", solve(text));
  }
} else {
  process.stdout.write(solve(readFileSync(0, "utf8")));
}
