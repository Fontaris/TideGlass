import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import * as react from "@tideglass/react";
import * as vue from "@tideglass/vue";
import { entries, groups } from "../playground/src/catalog.js";
import { motionNames } from "./motion-components.mjs";

const families = {
  Modal: "ModalAction ModalBody ModalClose ModalFooter ModalHeader ModalTitle",
  Toolbar: "ToolbarTitle",
  Sidebar:
    "SidebarContent SidebarFooter SidebarGroup SidebarGroupAction SidebarGroupContent SidebarGroupLabel SidebarHeader SidebarInset SidebarMenu SidebarMenuAction SidebarMenuBadge SidebarMenuButton SidebarMenuItem SidebarMenuSub SidebarMenuSubButton SidebarMenuSubItem SidebarProvider SidebarSeparator SidebarTrigger useSidebar",
};
const examples = new Set(entries.map((row) => row.id));
for (const id of Object.keys(families)) assert.ok(examples.has(id), "Unknown family " + id);
const partsFor = (id) => families[id]?.split(" ") ?? [];
const api = entries.flatMap(({ id }) => [id, ...partsFor(id)]).sort();
assert.deepEqual(api, Object.keys(react).sort(), "Inventory and React public exports differ");
assert.deepEqual(api, Object.keys(vue).sort(), "Inventory and Vue public exports differ");
assert.equal(examples.size, entries.length, "Duplicate demo");
for (const item of entries) {
  assert.ok(item.title && item.hint && item.icon && item.react && item.vue && item.initial, item.id);
  assert.equal(typeof item.render, "function", item.id);
}
const readme = readFileSync("README.md", "utf8");
const guide = readFileSync("docs/components.md", "utf8");
const listed = guide
  .split("## 公开导出清单")[1]
  .split("## 组件组合示例")[0]
  .split("\n")
  .filter((line) => /^\| .+ \| [a-zA-Z]/.test(line))
  .flatMap((line) => line.split("|")[2].trim().split("、"));
assert.deepEqual(listed.sort(), api, "Update the public export table in docs/components.md");
for (const text of [
  entries.length + " 组可操作示例",
  api.length + " 个运行时导出",
  motionNames.length + " 个组件可从动效入口使用",
])
  assert.ok(readme.includes(text), "README.md is missing " + text);
for (const text of [
  api.length + " 个名称",
  examples.size * 2 + " 份完整示例",
  "各导出 " + motionNames.length + " 个组件",
])
  assert.ok(guide.includes(text), "docs/components.md is missing " + text);

const output = [
  "# TideGlass 组件清单",
  "",
  "[运行预览](preview.md) · [同屏动效演示](preview.md#同屏动效演示) · [动效规范](motion.md) · [组件用法](components.md)",
  "",
  "React 和 Vue 各有 " +
    api.length +
    " 个运行时导出，按预览目录分为 " +
    entries.length +
    " 组。点击名称可查看两套框架的代码。",
  "",
  "| 目录 | 名称 | 组件 | 试一试 |",
  "| --- | --- | --- | --- |",
];
for (const [group, items, slug] of groups) {
  for (const { id, title, hint } of items) {
    const display = "[" + title + "](examples/" + slug + ".md#" + id.toLowerCase() + ")";
    output.push("| " + [group, display, id, hint.replaceAll("|", "&#124;")].join(" | ") + " |");
  }
}
output.push("", "## 组合部件及辅助函数", "", "以下导出已计入对应组件组。", "");
for (const [id, parts] of Object.entries(families)) {
  output.push("- **" + id + "** 包含 " + parts.split(" ").join("、") + "。");
}
output.push(
  "",
  "修改 [组件目录](../playground/src/catalog.js) 后运行 `npm run docs:inventory` 更新本文，再运行 `npm run verify` 核对两端公开导出。",
  "",
);
const file = "docs/inventory.md";
const body = output.join("\n");
if (process.argv.includes("--write")) writeFileSync(file, body);
else {
  assert.ok(
    readFileSync(file, "utf8").replaceAll("\r\n", "\n") === body,
    "Run npm run docs:inventory to refresh the documented inventory",
  );
  const page = readFileSync("playground/dist/index.html", "utf8");
  for (const { id } of entries) assert.ok(page.includes(id), "Rebuild the gallery for " + id);
}
console.log(
  "Inventory verified: " + entries.length + " families, " + api.length + " exports, " + examples.size + " demos.",
);
