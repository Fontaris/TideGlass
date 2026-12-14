import { copyFile, writeFile, readFile } from "node:fs/promises";
import { stylesheet } from "./stylesheet.mjs";

await writeFile("dist/styles.css", stylesheet());

const pkg = JSON.parse(await readFile("package.json", "utf8"));
if (pkg.name === "@tideglass/vue") {
  await copyFile("../core/src/contracts.ts", "dist/contracts.d.ts");
}
