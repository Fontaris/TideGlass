import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import ts from "typescript";

const layers = {
  motion: [],
  styles: [],
  core: ["motion"],
  react: ["core", "motion", "styles"],
  vue: ["core", "motion", "styles"],
};
const root = resolve("packages");
const files = new Set();
for (const name of Object.keys(layers)) {
  const source = join(root, name, "src");
  for (const path of readdirSync(source, { recursive: true })) {
    if (/\.tsx?$/.test(path)) files.add(join(source, path));
  }
}

const graph = new Map();
const references = new Map();
const packages = new Set();
for (const path of files) {
  const owner = relative(root, path).split(sep)[0];
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  const links = [];
  const imports = new Set();
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue;
    if (!node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier)) continue;
    const specifier = node.moduleSpecifier.text.split("?")[0];
    const [, name, subpath] = /^@tideglass\/([^/]+)\/?(.*)$/.exec(specifier) ?? [];
    if (!name && !specifier.startsWith(".")) {
      const dependency = specifier.split("/")[0];
      if (["react", "react-dom", "vue"].includes(dependency)) {
        assert.equal(owner, dependency === "vue" ? "vue" : "react", `${relative(root, path)} imports ${specifier}`);
      }
      continue;
    }
    const target = name ? join(root, name, "src", subpath || "index") : resolve(dirname(path), specifier);
    const layer = relative(root, target).split(sep)[0];
    if (owner !== layer) {
      assert(layers[owner].includes(layer), `${relative(root, path)} imports ${specifier}`);
      packages.add(`${owner} -> ${layer}`);
    }
    const match = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((ext) => resolve(target + ext))
      .find((entry) => files.has(entry));
    if (!match) {
      assert(specifier.endsWith(".css"), "Unresolved source import " + specifier + " in " + relative(root, path));
      continue;
    }
    imports.add(match);
    const clause = ts.isImportDeclaration(node) ? node.importClause : node;
    const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
    if (
      clause?.isTypeOnly ||
      (!node.importClause?.name && bindings?.elements?.length && bindings.elements.every((part) => part.isTypeOnly))
    )
      continue;
    links.push(match);
  }
  references.set(path, imports);
  graph.set(path, links);
}

const visited = new Set();
const stack = new Set();
function visit(node) {
  if (visited.has(node)) return;
  if (stack.has(node)) {
    const path = [...stack, node].map((entry) => relative(root, entry)).join(" -> ");
    assert.fail("Circular dependency " + path);
  }
  stack.add(node);
  for (const next of graph.get(node)) visit(next);
  stack.delete(node);
  visited.add(node);
}
for (const path of files) visit(path);

const reachable = new Set();
function mark(path) {
  if (reachable.has(path)) return;
  reachable.add(path);
  for (const next of references.get(path)) mark(next);
}
for (const name of ["react", "vue"]) mark(join(root, name, "src", "index.ts"));
const orphans = [...files].filter((path) => !path.endsWith(".d.ts") && !reachable.has(path));
assert.deepEqual(
  orphans.map((path) => relative(root, path)),
  [],
  "Unreachable library modules",
);
console.log(`Checked ${files.size} TypeScript files and ${packages.size} package dependencies.`);
