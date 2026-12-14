import { readdirSync, readFileSync } from "node:fs";

const index = new URL("../packages/styles/src/styles.css", import.meta.url);

export function stylesheet() {
  const seen = new Set();
  const css = readFileSync(index, "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const name = /^@import "(\.\/[a-z-]+\.css)";$/.exec(line)?.[1];
      if (!name || seen.has(name)) throw Error("Invalid or duplicate stylesheet: " + line);
      seen.add(name);
      return readFileSync(new URL(name, index), "utf8");
    })
    .join("");
  for (const file of readdirSync(new URL(".", index))) {
    if (file !== "styles.css" && file.endsWith(".css") && !seen.has("./" + file)) {
      throw Error("Unreferenced stylesheet: " + file);
    }
  }
  return css;
}
