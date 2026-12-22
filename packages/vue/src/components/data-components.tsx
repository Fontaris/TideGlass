import { computed, defineComponent, nextTick, onMounted, onScopeDispose, ref, watch, type PropType } from "vue";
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
const tableProps = {
  columns: { type: Array as PropType<readonly DataColumn[]>, required: true as const },
  rows: { type: Array as PropType<readonly DataRow[]>, required: true as const },
  label: String,
  emptyText: String,
};
const TableSurface = defineComponent({
  name: "TableSurface",
  props: {
    ...tableProps,
    interactive: Boolean,
    searchLabel: String,
    query: String,
  },
  emits: { queryChange: (_value: string) => true },
  setup(p, { emit, slots }) {
    const sort = ref<SortState | null>(null);
    const widths = ref<Record<string, number>>({});
    let drag: { key: string; start: number; width: number; pointer: number } | null = null;
    const rows = computed(() => (p.interactive ? tableRows(p.rows, p.columns, p.query ?? "", sort.value) : p.rows));
    const width = (column: DataColumn) => columnWidth(widths.value[column.key] ?? column.width);
    const setWidth = (key: string, value: number) => {
      widths.value[key] = columnWidth(value);
    };
    return () => (
      <Glass class="tg-data-card">
        {p.interactive && (
          <div class="tg-data-toolbar">
            <label>
              <span class="tg-data-search-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                aria-label={p.searchLabel ?? "筛选表格"}
                placeholder={p.searchLabel ?? "筛选表格"}
                value={p.query ?? ""}
                onInput={(event) => emit("queryChange", (event.currentTarget as HTMLInputElement).value)}
              />
            </label>
            <span class="tg-data-count" role="status">
              {rows.value.length} / {p.rows.length}
            </span>
          </div>
        )}
        <div class="tg-data-scroll" role="region" aria-label={p.label ?? "数据表格"} tabindex={0}>
          <table
            aria-label={p.label ?? "数据表格"}
            class="tg-data-table"
            style={{ minWidth: p.columns.reduce((sum, col) => sum + width(col), 0) + "px" }}
          >
            <colgroup>
              {p.columns.map((column) => (
                <col key={column.key} style={{ width: width(column) + "px" }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {p.columns.map((column) => {
                  const sortable = p.interactive && column.sortable !== false;
                  const current = sort.value?.key === column.key ? sort.value.direction : "none";
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-label={column.label}
                      aria-sort={sortable ? current : undefined}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          class="tg-data-sort"
                          onClick={() => {
                            sort.value = nextSort(sort.value, column.key);
                          }}
                        >
                          <span>{column.label}</span>
                          <span aria-hidden="true" class="tg-data-sort-mark">
                            {current === "ascending" ? "↑" : current === "descending" ? "↓" : "↕"}
                          </span>
                        </button>
                      ) : (
                        <span>{column.label}</span>
                      )}
                      {p.interactive && (
                        <span
                          class="tg-data-resize"
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={column.label + " 列宽"}
                          aria-valuemin={widthBounds.min}
                          aria-valuemax={widthBounds.max}
                          aria-valuenow={width(column)}
                          tabindex={0}
                          onKeydown={(event) => {
                            const next = resizedByKey(width(column), event.key);
                            if (next === undefined) return;
                            event.preventDefault();
                            setWidth(column.key, next);
                          }}
                          onPointerdown={(event) => {
                            if (event.button !== 0 || !event.isPrimary) return;
                            const el = event.currentTarget as HTMLElement;
                            event.preventDefault();
                            el.focus();
                            el.setPointerCapture?.(event.pointerId);
                            drag = {
                              key: column.key,
                              start: event.clientX,
                              width: width(column),
                              pointer: event.pointerId,
                            };
                          }}
                          onPointermove={(event) => {
                            if (drag?.key === column.key && drag.pointer === event.pointerId)
                              setWidth(drag.key, drag.width + event.clientX - drag.start);
                          }}
                          onPointerup={(event) => {
                            if (drag?.pointer === event.pointerId) drag = null;
                          }}
                          onPointercancel={() => {
                            drag = null;
                          }}
                          onLostpointercapture={() => {
                            drag = null;
                          }}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.value.length ? (
                rows.value.map((row) => (
                  <tr key={row.id}>
                    {p.columns.map((column) => (
                      <td key={column.key} title={slots.cell ? undefined : cellText(row[column.key])}>
                        {slots.cell ? slots.cell({ row, column }) : cellText(row[column.key])}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td class="tg-data-empty" colspan={Math.max(1, p.columns.length)}>
                    {p.emptyText ?? "暂无匹配内容"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Glass>
    );
  },
});
export const Table = defineComponent({
  name: "Table",
  props: tableProps,
  setup(p, { slots }) {
    return () => <TableSurface {...p} v-slots={slots} />;
  },
});
export const DataTable = defineComponent({
  name: "DataTable",
  props: { ...tableProps, query: String, defaultQuery: String, searchLabel: String },
  emits: { "update:query": (_value: string) => true, queryChange: (_value: string) => true },
  setup(p, { emit, slots }) {
    const internal = ref(p.defaultQuery ?? "");
    const query = computed(() => p.query ?? internal.value);
    function setQuery(value: string) {
      if (p.query === undefined) internal.value = value;
      emit("update:query", value);
      emit("queryChange", value);
    }
    return () => (
      <TableSurface
        columns={p.columns}
        rows={p.rows}
        label={p.label}
        emptyText={p.emptyText}
        searchLabel={p.searchLabel}
        interactive
        query={query.value}
        onQueryChange={setQuery}
        v-slots={slots}
      />
    );
  },
});

export interface TreeNode {
  id: string;
  label: string;
  children?: readonly TreeNode[];
  disabled?: boolean;
}
export const Tree = defineComponent({
  name: "Tree",
  props: {
    nodes: { type: Array as PropType<readonly TreeNode[]>, required: true },
    label: String,
    value: String,
    defaultValue: String,
    expanded: Array as PropType<readonly string[]>,
    defaultExpanded: Array as PropType<readonly string[]>,
  },
  emits: {
    "update:value": (_id: string) => true,
    valueChange: (_id: string) => true,
    "update:expanded": (_ids: readonly string[]) => true,
    expandedChange: (_ids: readonly string[]) => true,
  },
  setup(p, { emit }) {
    const internal = ref(p.defaultValue ?? "");
    const internalExpanded = ref(p.defaultExpanded ?? []);
    const value = computed(() => p.value ?? internal.value);
    const expanded = computed(() => p.expanded ?? internalExpanded.value);
    const expandedSet = computed(() => new Set(expanded.value));
    const entries = computed(() => treeEntries(p.nodes, expandedSet.value));
    const enabled = computed(() => entries.value.filter((entry) => !entry.node.disabled));
    const focus = ref("");
    const root = ref<HTMLDivElement>();
    const focusId = computed(
      () =>
        enabled.value.find((entry) => entry.node.id === focus.value)?.node.id ??
        enabled.value.find((entry) => entry.node.id === value.value)?.node.id ??
        enabled.value[0]?.node.id,
    );
    function toggle(id: string) {
      const ids = expandedSet.value.has(id) ? expanded.value.filter((key) => key !== id) : [...expanded.value, id];
      if (p.expanded === undefined) internalExpanded.value = ids;
      emit("update:expanded", ids);
      emit("expandedChange", ids);
    }
    function select(id: string) {
      if (p.value === undefined) internal.value = id;
      emit("update:value", id);
      emit("valueChange", id);
    }
    function move(id: string) {
      focus.value = id;
      void nextTick(() => focusTreeItem(root.value, id));
    }
    return () => (
      <Glass class="tg-data-card tg-tree-card">
        <div
          class="tg-tree"
          ref={root}
          role="tree"
          aria-label={p.label ?? "目录"}
          tabindex={enabled.value.length ? undefined : 0}
        >
          {entries.value.length ? (
            entries.value.map(({ node, depth, posInSet, setSize }) => {
              const branch = Boolean(node.children?.length);
              const open = expandedSet.value.has(node.id);
              return (
                <div
                  key={node.id}
                  class="tg-tree-row"
                  data-tree-id={node.id}
                  role="treeitem"
                  aria-level={depth}
                  aria-posinset={posInSet}
                  aria-setsize={setSize}
                  aria-expanded={branch ? open : undefined}
                  aria-selected={node.id === value.value}
                  aria-disabled={node.disabled || undefined}
                  tabindex={node.id === focusId.value ? 0 : -1}
                  style={{ paddingInlineStart: 8 + Math.min(depth - 1, 12) * 18 + "px" }}
                  onFocus={() => {
                    if (!node.disabled) focus.value = node.id;
                  }}
                  onClick={(event) => {
                    if (node.disabled) return;
                    move(node.id);
                    if (branch && (event.target as Element).closest("[data-tree-toggle]")) toggle(node.id);
                    else select(node.id);
                  }}
                  onKeydown={(event) => {
                    const action = treeKey(event.key, entries.value, node.id, expandedSet.value);
                    if (!action) return;
                    event.preventDefault();
                    if (action.focus) move(action.focus);
                    if (action.toggle) toggle(action.toggle);
                    if (action.select) select(action.select);
                  }}
                >
                  <span
                    aria-hidden="true"
                    class="tg-tree-toggle"
                    data-tree-toggle={branch ? "" : undefined}
                    data-open={(branch && open) || undefined}
                  >
                    {branch ? "›" : ""}
                  </span>
                  <span aria-hidden="true" class="tg-tree-icon">
                    {branch ? "▱" : "◇"}
                  </span>
                  <span class="tg-tree-label">{node.label}</span>
                </div>
              );
            })
          ) : (
            <p class="tg-data-empty">暂无目录</p>
          )}
        </div>
      </Glass>
    );
  },
});

export interface VirtualListItem {
  id: string;
  label: string;
  detail?: string;
}
export const VirtualList = defineComponent({
  name: "VirtualList",
  props: {
    items: { type: Array as PropType<readonly VirtualListItem[]>, required: true },
    rowHeight: Number,
    height: Number,
    overscan: Number,
    label: String,
  },
  setup(p, { slots }) {
    const row = computed(() => validRowHeight(p.rowHeight));
    const height = computed(() => validViewHeight(p.height));
    const viewport = ref<HTMLDivElement>();
    const scroll = ref(0),
      measured = ref(0);
    const range = computed(() =>
      virtualRange(p.items.length, row.value, scroll.value, measured.value || height.value, p.overscan ?? 4),
    );
    let observer: ResizeObserver | undefined;
    onMounted(() => {
      const el = viewport.value!;
      const measure = () => {
        measured.value = el.clientHeight;
      };
      measure();
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(measure);
        observer.observe(el);
      }
    });
    onScopeDispose(() => observer?.disconnect());
    watch(
      [() => range.value.total, height, measured],
      ([total, h]) => {
        const el = viewport.value;
        if (!el) return;
        const max = Math.max(0, total - (el.clientHeight || h));
        if (el.scrollTop > max) el.scrollTop = max;
        scroll.value = el.scrollTop;
      },
      { flush: "post" },
    );
    return () => {
      const { start, end, total } = range.value;
      return (
        <Glass class="tg-data-card">
          <div
            ref={viewport}
            class="tg-virtual-viewport"
            role="region"
            aria-label={p.label ?? "虚拟列表"}
            tabindex={0}
            style={{ height: height.value + "px" }}
            onScroll={(event) => {
              scroll.value = (event.currentTarget as HTMLElement).scrollTop;
            }}
          >
            {p.items.length ? (
              <div role="list" class="tg-virtual-spacer" style={{ height: total + "px" }}>
                {p.items.slice(start, end).map((item, i) => (
                  <div
                    class="tg-virtual-row"
                    key={item.id}
                    role="listitem"
                    aria-posinset={start + i + 1}
                    aria-setsize={p.items.length}
                    style={{ top: (start + i) * row.value + "px", height: row.value + "px" }}
                  >
                    {slots.default ? (
                      slots.default({ item, index: start + i })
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
              <p class="tg-data-empty">暂无列表内容</p>
            )}
          </div>
        </Glass>
      );
    };
  },
});
