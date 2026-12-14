import assert from "node:assert/strict";
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";

export function vue35Declaration(file, source) {
  const declarations = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  const edits = [];

  function visit(node) {
    if (
      ts.isImportTypeNode(node) &&
      node.argument.literal?.text === "vue" &&
      node.qualifier?.text === "DefineComponent" &&
      node.typeArguments?.length > 19
    ) {
      const args = node.typeArguments;
      assert.equal(args.length, 20, "Check the Vue DefineComponent signature in " + file);
      assert.equal(args[19].kind, ts.SyntaxKind.AnyKeyword, "Cannot omit an explicit Vue element type in " + file);
      edits.push([args[18].end, args[19].end]);
    }
    ts.forEachChild(node, visit);
  }

  visit(declarations);
  for (const [start, end] of edits.sort((a, b) => b[0] - a[0])) {
    source = source.slice(0, start) + source.slice(end);
  }
  return source;
}

export async function prepareVueDeclarations(directory) {
  await copyFile("../core/src/contracts.ts", join(directory, "contracts.d.ts"));
  for (const name of await readdir(directory, { recursive: true })) {
    if (!name.endsWith(".d.ts")) continue;
    const file = join(directory, name);
    const source = await readFile(file, "utf8");
    const compatible = vue35Declaration(file, source);
    if (compatible !== source) await writeFile(file, compatible);
  }
}
