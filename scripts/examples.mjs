import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { groups, snippet } from "../playground/src/catalog.js";

const check = process.argv.includes("--check");
const docs = new URL("../docs/", import.meta.url);
const directory = new URL("examples/", docs);
const pages = new Set();
const index = [
  "# TideGlass 双框架示例",
  "每个组件都有一份 React TSX 示例和一份 Vue 单文件组件示例。点击组件名称可直接查看代码。",
  "[安装组件库](development.md#安装本地构建) · [配置全局材质](material.md) · [返回组件手册](components.md)",
  "| 分类 | 组件 |\n| --- | --- |",
];

async function output(url, body) {
  if (!check) return writeFile(url, body);
  const saved = await readFile(url, "utf8");
  assert.ok(saved.replaceAll("\r\n", "\n") === body, "Run npm run docs:examples to refresh " + url.pathname);
}

if (!check) await mkdir(directory, { recursive: true });
for (const [title, items, slug] of groups) {
  const file = slug + ".md";
  assert.ok(/^[a-z-]+$/.test(slug) && !pages.has(file), "Invalid or duplicate example category");
  pages.add(file);
  const link = (base, item) => "[" + item.title + "](" + base + "#" + item.id.toLowerCase() + ")";
  const links = items.map((item) => link("examples/" + file, item));
  index.push("| [" + title + "](examples/" + file + ") | " + links.join(" · ") + " |");

  const sections = [
    "# " + title,
    "[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)",
    items.map((item) => link("", item)).join(" · "),
  ];
  for (const item of items) {
    sections.push(
      "## " + item.id,
      "**" + item.title + "** · [预览方法](../preview.md#组件预览) · `#" + item.id + "`",
      item.note,
    );
    for (const kit of ["react", "vue"]) {
      const language = kit === "react" ? "tsx" : "vue";
      sections.push(kit === "react" ? "### React" : "### Vue", "```" + language + "\n" + snippet(item, kit) + "\n```");
    }
  }
  await output(new URL(file, directory), sections.join("\n\n") + "\n");
}
await output(new URL("examples.md", docs), index.slice(0, 3).join("\n\n") + "\n\n" + index.slice(3).join("\n") + "\n");
assert.deepEqual((await readdir(directory)).sort(), [...pages].sort(), "Unreferenced example pages");
