import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const documents = [
  "README.md",
  "playground/src/backdrops/README.md",
  ...readdirSync("docs", { recursive: true })
    .filter((path) => path.endsWith(".md"))
    .map((path) => join("docs", path)),
];
const contents = new Map(documents.map((path) => [path, readFileSync(path, "utf8")]));
const headings = new Map();
for (const [path, text] of contents) {
  const ids = new Set();
  for (const [, heading] of text.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    ids.add(
      heading
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replaceAll(" ", "-"),
    );
  }
  headings.set(path, ids);
}

let checked = 0;
for (const [path, text] of contents) {
  for (const [, url] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:\/\//.test(url)) continue;
    const [file, hash] = decodeURIComponent(url).split("#");
    const target = file ? relative(".", resolve(dirname(path), file)) : path;
    const location = path + " links to " + url;
    assert(!target.split(sep).some((part) => ["..", "node_modules", "dist"].includes(part)), location);
    assert(existsSync(target), location);
    if (hash) assert(headings.get(target)?.has(hash), location);
    checked++;
  }
}
console.log(`Checked ${checked} local links in ${documents.length} Markdown files.`);
