import { readFile, writeFile } from "node:fs/promises";
import { stylesheet } from "./stylesheet.mjs";

await writeFile("dist/styles.css", stylesheet());

const pkg = JSON.parse(await readFile("package.json", "utf8"));
if (pkg.name === "@tideglass/vue") {
  const { prepareVueDeclarations } = await import("./vue-declarations.mjs");
  await prepareVueDeclarations("dist");
}
