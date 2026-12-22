import { mount } from "@vue/test-utils";
import { nextTick, h } from "vue";
import { expect, test } from "vitest";
import { DataTable, Table, Tree, VirtualList } from "../src/components/data-components";

const columns = [
  { key: "name", label: "Name" },
  { key: "score", label: "Score", width: 100 },
];
const rows = [
  { id: "b", name: "Beta", score: 12 },
  { id: "a", name: "Alpha", score: 2 },
  { id: "c", name: "Cafe", score: 9 },
];
test("data table supports sorting, filtering and keyboard resize", async () => {
  const v = mount(DataTable, { props: { rows, columns } });
  const scores = () => v.findAll("tbody td:nth-child(2)").map((x) => x.text());
  expect(scores()).toEqual(["12", "2", "9"]);
  const heading = v.findAll("th")[1]!;
  await heading.get("button").trigger("click");
  expect(scores()).toEqual(["2", "9", "12"]);
  expect(heading.attributes("aria-sort")).toBe("ascending");
  await heading.get("button").trigger("click");
  expect(scores()).toEqual(["12", "9", "2"]);
  await heading.get("button").trigger("click");
  expect(scores()).toEqual(["12", "2", "9"]);
  await v.get("input").setValue("alpha");
  expect(scores()).toEqual(["2"]);
  const resize = heading.get('[role="separator"]');
  await resize.trigger("keydown", { key: "ArrowRight" });
  expect(resize.attributes("aria-valuenow")).toBe("112");
  await resize.trigger("keydown", { key: "Home" });
  expect(resize.attributes("aria-valuenow")).toBe("72");
  for (const [type, clientX] of [
    ["pointerdown", 100],
    ["pointermove", 150],
    ["pointerup", 150],
  ] as const) {
    const event = new MouseEvent(type, { bubbles: true, button: 0, clientX });
    Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
    resize.element.dispatchEvent(event);
  }
  await nextTick();
  expect(resize.attributes("aria-valuenow")).toBe("122");
  await v.get("input").setValue("nothing");
  expect(v.text()).toContain("暂无匹配内容");
  v.unmount();
});
test("table slot is forwarded and data filtering emits controlled query", async () => {
  const a = mount(Table, {
    props: { rows, columns, label: "Records" },
    slots: { cell: ({ row, column }) => h("strong", String(row[column.key]).toUpperCase()) },
  });
  expect(a.get("table").attributes("aria-label")).toBe("Records");
  expect(a.text()).toContain("ALPHA");
  expect(a.find("input").exists()).toBe(false);
  a.unmount();
  const v = mount(DataTable, { props: { rows, columns, query: "alpha" } });
  await v.get("input").setValue("beta");
  expect(v.emitted("update:query")).toEqual([["beta"]]);
  expect(v.findAll("tbody td:nth-child(2)").map((x) => x.text())).toEqual(["2"]);
  v.unmount();
});
test("tree keyboard navigates nested nodes and skips disabled", async () => {
  const v = mount(Tree, {
    attachTo: document.body,
    props: {
      nodes: [
        { id: "p", label: "Folder", children: [{ id: "c", label: "Child" }] },
        { id: "d", label: "Disabled", disabled: true },
      ],
    },
  });
  const folder = v.get('[data-tree-id="p"]');
  await folder.trigger("keydown", { key: "ArrowRight" });
  expect(folder.attributes("aria-expanded")).toBe("true");
  const child = v.get('[data-tree-id="c"]');
  await folder.trigger("keydown", { key: "ArrowRight" });
  await nextTick();
  expect(document.activeElement).toBe(child.element);
  await child.trigger("keydown", { key: "Enter" });
  expect(child.attributes("aria-selected")).toBe("true");
  expect(v.emitted("update:value")).toEqual([["c"]]);
  await child.trigger("keydown", { key: "ArrowDown" });
  expect(document.activeElement).toBe(child.element);
  await child.trigger("keydown", { key: "ArrowLeft" });
  await nextTick();
  expect(document.activeElement).toBe(folder.element);
  await folder.trigger("keydown", { key: "ArrowLeft" });
  expect(v.find('[data-tree-id="c"]').exists()).toBe(false);
  v.unmount();
});
test("virtualizes long list and clamps after dataset shrinks", async () => {
  const items = Array.from({ length: 10000 }, (_, i) => ({ id: String(i), label: "Row " + i }));
  const v = mount(VirtualList, { props: { items, rowHeight: 40, height: 200, overscan: 2 } });
  const view = v.get('[role="region"]');
  expect(v.findAll('[role="listitem"]')).toHaveLength(7);
  view.element.scrollTop = 4000;
  await view.trigger("scroll");
  expect(v.text()).toContain("Row 100");
  expect(v.text()).not.toContain("Row 0");
  expect(v.findAll('[role="listitem"]').length).toBeLessThan(12);
  await v.setProps({ items: items.slice(0, 4) });
  expect(v.findAll('[role="listitem"]')).toHaveLength(4);
  v.unmount();
});
