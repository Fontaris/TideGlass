import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import {
  cellText,
  columnWidth,
  focusTreeItem,
  nextSort,
  resizedByKey,
  tableRows,
  treeEntries,
  treeKey,
  validRowHeight,
  validViewHeight,
  virtualRange,
  widthBounds,
  type SortState,
} from "@tideglass/core/data-components";
import { Glass } from "./glass";
import { useControllable } from "./internal/controllable";

export interface DataColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: number;
}
export type DataCell = string | number | boolean | null | undefined;
export interface DataRow {
  id: string;
  [key: string]: DataCell;
}
export interface TableProps {
  columns: readonly DataColumn[];
  rows: readonly DataRow[];
  label?: string;
  className?: string;
  emptyText?: string;
  renderCell?: (row: DataRow, column: DataColumn) => ReactNode;
}
export interface DataTableProps extends TableProps {
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  searchLabel?: string;
}
function TableSurface(
  p: TableProps & { interactive?: boolean; searchLabel?: string; query?: string; setQuery?: (q: string) => void },
): ReactElement {
  const [sort, setSort] = useState<SortState | null>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const drag = useRef<{ key: string; start: number; width: number; pointer: number } | null>(null);
  const rows = useMemo(
    () => (p.interactive ? tableRows(p.rows, p.columns, p.query ?? "", sort) : p.rows),
    [p.interactive, p.rows, p.columns, p.query, sort],
  );
  const width = (column: DataColumn) => columnWidth(widths[column.key] ?? column.width);
  const setWidth = (key: string, value: number) => setWidths((before) => ({ ...before, [key]: columnWidth(value) }));
  const label = p.label ?? "数据表格";
  return (
    <Glass className={["tg-data-card", p.className].filter(Boolean).join(" ")}>
      {p.interactive && (
        <div className="tg-data-toolbar">
          <label>
            <span className="tg-data-search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              aria-label={p.searchLabel ?? "筛选表格"}
              placeholder={p.searchLabel ?? "筛选表格"}
              value={p.query ?? ""}
              onChange={(event) => p.setQuery?.(event.currentTarget.value)}
            />
          </label>
          <span className="tg-data-count" role="status">
            {rows.length} / {p.rows.length}
          </span>
        </div>
      )}
      <div className="tg-data-scroll" role="region" aria-label={label} tabIndex={0}>
        <table
          aria-label={label}
          className="tg-data-table"
          style={{ minWidth: p.columns.reduce((sum, col) => sum + width(col), 0) }}
        >
          <colgroup>
            {p.columns.map((column) => (
              <col key={column.key} style={{ width: width(column) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {p.columns.map((column) => {
                const sortable = p.interactive && column.sortable !== false;
                const current = sort?.key === column.key ? sort.direction : "none";
                return (
                  <th key={column.key} scope="col" aria-label={column.label} aria-sort={sortable ? current : undefined}>
                    {sortable ? (
                      <button
                        type="button"
                        className="tg-data-sort"
                        onClick={() => setSort((old) => nextSort(old, column.key))}
                      >
                        <span>{column.label}</span>
                        <span aria-hidden="true" className="tg-data-sort-mark">
                          {current === "ascending" ? "↑" : current === "descending" ? "↓" : "↕"}
                        </span>
                      </button>
                    ) : (
                      <span>{column.label}</span>
                    )}
                    {p.interactive && (
                      <span
                        className="tg-data-resize"
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={column.label + " 列宽"}
                        aria-valuemin={widthBounds.min}
                        aria-valuemax={widthBounds.max}
                        aria-valuenow={width(column)}
                        tabIndex={0}
                        onKeyDown={(event) => {
                          const next = resizedByKey(width(column), event.key);
                          if (next === undefined) return;
                          event.preventDefault();
                          setWidth(column.key, next);
                        }}
                        onPointerDown={(event) => {
                          if (event.button !== 0 || !event.isPrimary) return;
                          event.preventDefault();
                          event.currentTarget.focus();
                          event.currentTarget.setPointerCapture?.(event.pointerId);
                          drag.current = {
                            key: column.key,
                            start: event.clientX,
                            width: width(column),
                            pointer: event.pointerId,
                          };
                        }}
                        onPointerMove={(event) => {
                          const active = drag.current;
                          if (active?.key === column.key && active.pointer === event.pointerId)
                            setWidth(active.key, active.width + event.clientX - active.start);
                        }}
                        onPointerUp={(event) => {
                          if (drag.current?.pointer === event.pointerId) drag.current = null;
                        }}
                        onPointerCancel={() => {
                          drag.current = null;
                        }}
                        onLostPointerCapture={() => {
                          drag.current = null;
                        }}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.id}>
                  {p.columns.map((column) => (
                    <td key={column.key} title={p.renderCell ? undefined : cellText(row[column.key])}>
                      {p.renderCell ? p.renderCell(row, column) : cellText(row[column.key])}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="tg-data-empty" colSpan={Math.max(1, p.columns.length)}>
                  {p.emptyText ?? "暂无匹配内容"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Glass>
  );
}
export function Table(p: TableProps): ReactElement {
  return <TableSurface {...p} />;
}
export function DataTable(p: DataTableProps): ReactElement {
  const [query, setQuery] = useControllable(p.query, p.defaultQuery ?? "", p.onQueryChange);
  return <TableSurface {...p} interactive query={query} setQuery={setQuery} />;
}

export interface TreeNode {
  id: string;
  label: string;
  children?: readonly TreeNode[];
  disabled?: boolean;
}
export interface TreeProps {
  nodes: readonly TreeNode[];
  label?: string;
  className?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: readonly string[]) => void;
}
export function Tree(p: TreeProps): ReactElement {
  const [value, setValue] = useControllable(p.value, p.defaultValue ?? "", p.onValueChange);
  const [expanded, setExpanded] = useControllable(p.expanded, p.defaultExpanded ?? [], p.onExpandedChange);
  const [focus, setFocus] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const expandedSet = useMemo(() => new Set(expanded), [expanded]);
  const entries = useMemo(() => treeEntries(p.nodes, expandedSet), [p.nodes, expandedSet]);
  const enabled = entries.filter((entry) => !entry.node.disabled);
  const focusId =
    enabled.find((entry) => entry.node.id === focus)?.node.id ??
    enabled.find((entry) => entry.node.id === value)?.node.id ??
    enabled[0]?.node.id;
  function toggle(id: string) {
    setExpanded(expandedSet.has(id) ? expanded.filter((key) => key !== id) : [...expanded, id]);
  }
  function move(id: string) {
    setFocus(id);
    focusTreeItem(root.current, id);
  }
  return (
    <Glass className={["tg-data-card tg-tree-card", p.className].filter(Boolean).join(" ")}>
      <div
        className="tg-tree"
        ref={root}
        role="tree"
        aria-label={p.label ?? "目录"}
        tabIndex={enabled.length ? undefined : 0}
      >
        {entries.length ? (
          entries.map(({ node, depth, posInSet, setSize }) => {
            const branch = Boolean(node.children?.length);
            const open = expandedSet.has(node.id);
            return (
              <div
                key={node.id}
                className="tg-tree-row"
                data-tree-id={node.id}
                role="treeitem"
                aria-level={depth}
                aria-posinset={posInSet}
                aria-setsize={setSize}
                aria-expanded={branch ? open : undefined}
                aria-selected={node.id === value}
                aria-disabled={node.disabled || undefined}
                tabIndex={node.id === focusId ? 0 : -1}
                style={{ paddingInlineStart: 8 + Math.min(depth - 1, 12) * 18 }}
                onFocus={() => {
                  if (!node.disabled) setFocus(node.id);
                }}
                onClick={(event) => {
                  if (node.disabled) return;
                  move(node.id);
                  if (branch && (event.target as Element).closest("[data-tree-toggle]")) toggle(node.id);
                  else setValue(node.id);
                }}
                onKeyDown={(event) => {
                  const action = treeKey(event.key, entries, node.id, expandedSet);
                  if (!action) return;
                  event.preventDefault();
                  if (action.focus) move(action.focus);
                  if (action.toggle) toggle(action.toggle);
                  if (action.select) setValue(action.select);
                }}
              >
                <span
                  aria-hidden="true"
                  className="tg-tree-toggle"
                  data-tree-toggle={branch ? "" : undefined}
                  data-open={(branch && open) || undefined}
                >
                  {branch ? "›" : ""}
                </span>
                <span aria-hidden="true" className="tg-tree-icon">
                  {branch ? "▱" : "◇"}
                </span>
                <span className="tg-tree-label">{node.label}</span>
              </div>
            );
          })
        ) : (
          <p className="tg-data-empty">暂无目录</p>
        )}
      </div>
    </Glass>
  );
}

export interface VirtualListItem {
  id: string;
  label: string;
  detail?: string;
}
export interface VirtualListProps {
  items: readonly VirtualListItem[];
  rowHeight?: number;
  height?: number;
  overscan?: number;
  label?: string;
  className?: string;
  renderItem?: (item: VirtualListItem, index: number) => ReactNode;
}
export function VirtualList(p: VirtualListProps): ReactElement {
  const row = validRowHeight(p.rowHeight);
  const height = validViewHeight(p.height);
  const viewport = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(0);
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => setMeasured(el.clientHeight);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(el);
    return () => observer?.disconnect();
  }, []);
  const { start, end, total } = virtualRange(p.items.length, row, scroll, measured || height, p.overscan ?? 4);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const maxScroll = Math.max(0, total - (el.clientHeight || height));
    if (el.scrollTop > maxScroll) el.scrollTop = maxScroll;
    setScroll(el.scrollTop);
  }, [total, height, measured]);
  return (
    <Glass className={["tg-data-card", p.className].filter(Boolean).join(" ")}>
      <div
        ref={viewport}
        className="tg-virtual-viewport"
        role="region"
        aria-label={p.label ?? "虚拟列表"}
        tabIndex={0}
        style={{ height }}
        onScroll={(event) => setScroll(event.currentTarget.scrollTop)}
      >
        {p.items.length ? (
          <div role="list" className="tg-virtual-spacer" style={{ height: total }}>
            {p.items.slice(start, end).map((item, i) => (
              <div
                className="tg-virtual-row"
                key={item.id}
                role="listitem"
                aria-posinset={start + i + 1}
                aria-setsize={p.items.length}
                style={{ top: (start + i) * row, height: row }}
              >
                {p.renderItem ? (
                  p.renderItem(item, start + i)
                ) : (
                  <>
                    <span>{item.label}</span>
                    {item.detail && <small>{item.detail}</small>}
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="tg-data-empty">暂无列表内容</p>
        )}
      </div>
    </Glass>
  );
}
