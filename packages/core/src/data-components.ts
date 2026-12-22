export type CellValue = string | number | boolean | null | undefined;

export interface ColumnModel {
  key: string;
  label: string;
  sortable?: boolean;
  width?: number;
}

export interface RowModel {
  id: string;
  [key: string]: CellValue;
}

export interface SortState {
  key: string;
  direction: "ascending" | "descending";
}

export const widthBounds = { min: 72, max: 640 } as const;

export function columnWidth(width: number | undefined): number {
  return Math.round(Math.min(widthBounds.max, Math.max(widthBounds.min, Number.isFinite(width) ? width! : 140)));
}

export function nextSort(sort: SortState | null, key: string): SortState | null {
  if (sort?.key !== key) return { key, direction: "ascending" };
  if (sort.direction === "ascending") return { key, direction: "descending" };
  return null;
}

export function cellText(value: CellValue): string {
  if (value == null) return "";
  return String(value);
}

export function tableRows(
  rows: readonly RowModel[],
  columns: readonly ColumnModel[],
  query: string,
  sort: SortState | null,
): RowModel[] {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = rows.filter((row) =>
    terms.every((term) => columns.some((column) => cellText(row[column.key]).toLocaleLowerCase().includes(term))),
  );
  if (!sort || !columns.some((column) => column.key === sort.key && column.sortable !== false)) return visible;
  const { key, direction } = sort;
  return visible.sort((a, b) => {
    const av = a[key],
      bv = b[key];
    const order =
      typeof av === "number" && typeof bv === "number"
        ? av - bv
        : cellText(av).localeCompare(cellText(bv), undefined, { numeric: true, sensitivity: "base" });
    return direction === "ascending" ? order : -order;
  });
}

export function resizedByKey(width: number, key: string): number | undefined {
  if (key === "ArrowLeft") return columnWidth(width - 12);
  if (key === "ArrowRight") return columnWidth(width + 12);
  if (key === "Home") return widthBounds.min;
  if (key === "End") return widthBounds.max;
  return undefined;
}

export interface TreeModel {
  id: string;
  label: string;
  children?: readonly TreeModel[];
  disabled?: boolean;
}

export interface TreeEntry {
  node: TreeModel;
  depth: number;
  parentId?: string;
  posInSet: number;
  setSize: number;
}

export function treeEntries(nodes: readonly TreeModel[], expanded: ReadonlySet<string>): TreeEntry[] {
  const result: TreeEntry[] = [];
  function visit(items: readonly TreeModel[], depth: number, parentId?: string) {
    items.forEach((node, index) => {
      result.push({ node, depth, parentId, posInSet: index + 1, setSize: items.length });
      if (expanded.has(node.id) && node.children?.length) visit(node.children, depth + 1, node.id);
    });
  }
  visit(nodes, 1);
  return result;
}

export function treeKey(
  key: string,
  entries: readonly TreeEntry[],
  id: string,
  expanded: ReadonlySet<string>,
): { focus?: string; toggle?: string; select?: string } | undefined {
  const entry = entries.find((item) => item.node.id === id);
  if (!entry || entry.node.disabled) return undefined;
  const enabled = entries.filter((item) => !item.node.disabled);
  const index = enabled.indexOf(entry);
  if (key === "ArrowDown") return { focus: enabled[index + 1]?.node.id };
  if (key === "ArrowUp") return { focus: enabled[index - 1]?.node.id };
  if (key === "Home") return { focus: enabled[0]?.node.id };
  if (key === "End") return { focus: enabled.at(-1)?.node.id };
  if (key === "Enter" || key === " ") return { select: id };
  if (key === "ArrowRight") {
    if (entry.node.children?.length && !expanded.has(id)) return { toggle: id };
    return { focus: enabled.find((item) => item.parentId === id)?.node.id };
  }
  if (key === "ArrowLeft") {
    if (entry.node.children?.length && expanded.has(id)) return { toggle: id };
    return { focus: enabled.find((item) => item.node.id === entry.parentId)?.node.id };
  }
  return undefined;
}

export function focusTreeItem(root: HTMLElement | null | undefined, id: string) {
  Array.from(root?.querySelectorAll<HTMLElement>("[data-tree-id]") ?? [])
    .find((node) => node.dataset.treeId === id)
    ?.focus();
}

export function validRowHeight(height: number | undefined): number {
  return Number.isFinite(height) ? Math.max(20, Math.min(1000, height!)) : 44;
}

export function validViewHeight(height: number | undefined): number {
  return Number.isFinite(height) ? Math.max(60, Math.min(2000, height!)) : 288;
}

export function virtualRange(
  count: number,
  rowHeight: number,
  scrollTop: number,
  viewport: number,
  overscan: number,
): { start: number; end: number; total: number } {
  const row = validRowHeight(rowHeight);
  const length = Math.max(0, Math.floor(count));
  const total = length * row;
  const view = Math.max(0, Number.isFinite(viewport) ? viewport : 0);
  const position = Math.min(Math.max(0, scrollTop || 0), Math.max(0, total - view));
  const extra = Math.max(0, Math.min(100, Number.isFinite(overscan) ? Math.floor(overscan) : 4));
  const start = Math.min(length, Math.max(0, Math.floor(position / row) - extra));
  const end = Math.max(start, Math.min(length, Math.ceil((position + view) / row) + extra));
  return { start, end, total };
}
