import { fireEvent, render, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Table, DataTable, Tree, VirtualList } from "../src/data-components";
import { tableRows, virtualRange } from "@tideglass/core/data-components";

const columns = [
  { key: "name", label: "Name" },
  { key: "score", label: "Score", width: 100 },
];
const rows = [
  { id: "b", name: "Beta", score: 12 },
  { id: "a", name: "Alpha", score: 2 },
  { id: "c", name: "Cafe", score: 9 },
];
test("data table filters, sorts numerically, cycles sort, and resizes a column", () => {
  const v = render(<DataTable rows={rows} columns={columns} />);
  const scores = () => Array.from(v.container.querySelectorAll("tbody td:nth-child(2)"), (x) => x.textContent);
  expect(scores()).toEqual(["12", "2", "9"]);
  const heading = v.getByRole("columnheader", { name: "Score" });
  const sort = within(heading).getByRole("button");
  fireEvent.click(sort);
  expect(scores()).toEqual(["2", "9", "12"]);
  expect(heading.getAttribute("aria-sort")).toBe("ascending");
  fireEvent.click(sort);
  expect(scores()).toEqual(["12", "9", "2"]);
  fireEvent.click(sort);
  expect(scores()).toEqual(["12", "2", "9"]);
  fireEvent.change(v.getByRole("searchbox"), { target: { value: "alpha" } });
  expect(scores()).toEqual(["2"]);
  const resize = v.getByRole("separator", { name: "Score 列宽" });
  fireEvent.keyDown(resize, { key: "ArrowRight" });
  expect(resize.getAttribute("aria-valuenow")).toBe("112");
  fireEvent.keyDown(resize, { key: "Home" });
  expect(resize.getAttribute("aria-valuenow")).toBe("72");
  for (const [type, clientX] of [
    ["pointerdown", 100],
    ["pointermove", 150],
    ["pointerup", 150],
  ] as const) {
    const event = new MouseEvent(type, { bubbles: true, button: 0, clientX });
    Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
    fireEvent(resize, event);
  }
  expect(resize.getAttribute("aria-valuenow")).toBe("122");
  fireEvent.change(v.getByRole("searchbox"), { target: { value: "nothing" } });
  expect(v.getByText("暂无匹配内容")).toBeTruthy();
});
test("table is semantic and controlled search not rewritten", () => {
  const v = render(
    <Table
      label="Records"
      columns={columns}
      rows={rows}
      renderCell={(row, col) => (col.key === "name" ? row.name?.toString().toUpperCase() : row.score)}
    />,
  );
  expect(v.getByRole("table", { name: "Records" })).toBeTruthy();
  expect(v.getByText("ALPHA")).toBeTruthy();
  expect(v.queryByRole("searchbox")).toBeNull();
  const change = vi.fn();
  const t = render(<DataTable query="alpha" onQueryChange={change} columns={columns} rows={rows} />);
  fireEvent.change(t.getByRole("searchbox"), { target: { value: "beta" } });
  expect(change).toHaveBeenCalledWith("beta");
  expect((t.getByRole("searchbox") as HTMLInputElement).value).toBe("alpha");
});
test("tree uses keyboard expansion, roving focus, and respects disabled entries", () => {
  const onchange = vi.fn();
  const v = render(
    <Tree
      nodes={[
        { id: "p", label: "Folder", children: [{ id: "c", label: "Child" }] },
        { id: "d", label: "Disabled", disabled: true },
      ]}
      onValueChange={onchange}
    />,
  );
  const folder = v.getByRole("treeitem", { name: "Folder" });
  expect(folder.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(folder, { key: "ArrowRight" });
  expect(folder.getAttribute("aria-expanded")).toBe("true");
  const child = v.getByRole("treeitem", { name: "Child" });
  fireEvent.keyDown(folder, { key: "ArrowRight" });
  expect(document.activeElement).toBe(child);
  fireEvent.keyDown(child, { key: "Enter" });
  expect(child.getAttribute("aria-selected")).toBe("true");
  expect(onchange).toHaveBeenCalledWith("c");
  fireEvent.keyDown(child, { key: "ArrowDown" });
  expect(document.activeElement).toBe(child);
  fireEvent.keyDown(child, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(folder);
  fireEvent.keyDown(folder, { key: "ArrowLeft" });
  expect(v.queryByRole("treeitem", { name: "Child" })).toBeNull();
});
test("virtual list materializes a small range when scrolling 10,000 rows", () => {
  const items = Array.from({ length: 10000 }, (_, i) => ({ id: String(i), label: "Row " + i }));
  const v = render(<VirtualList items={items} rowHeight={40} height={200} overscan={2} />);
  const view = v.getByRole("region");
  expect(v.getAllByRole("listitem")).toHaveLength(7);
  fireEvent.scroll(view, { target: { scrollTop: 4000 } });
  expect(v.getByText("Row 100")).toBeTruthy();
  expect(v.queryByText("Row 0")).toBeNull();
  expect(v.getAllByRole("listitem").length).toBeLessThan(12);
  expect(v.getAllByRole("listitem")[0]?.getAttribute("aria-setsize")).toBe("10000");
  v.rerender(<VirtualList items={items.slice(0, 4)} rowHeight={40} height={200} overscan={2} />);
  expect(v.getAllByRole("listitem")).toHaveLength(4);
});
test("data helpers preserve input and clamp end ranges", () => {
  expect(tableRows(rows, columns, "", { key: "score", direction: "ascending" }).map((x) => x.id)).toEqual([
    "a",
    "c",
    "b",
  ]);
  expect(rows.map((x) => x.id)).toEqual(["b", "a", "c"]);
  expect(virtualRange(10, 40, 999999, 120, 2)).toEqual({ start: 5, end: 10, total: 400 });
});
