import { defineComponent, ref, computed, nextTick, useId, watch, type PropType, type VNodeChild } from "vue";
import { useControllable } from "../internal/controllable";
import { slotOrProp } from "../internal/nodes";
import { Glass } from "./glass";
import { Button } from "./button";
import { focusDay, monthGrid, weekdays } from "@tideglass/core/fields";
import {
  beginSplit,
  moveSplit,
  splitKey,
  splitLimits,
  splitValue,
  navStack,
  navPush,
  normalizeRange,
  selectRange,
  rangeKey,
  dockAreas,
  dockAreaLabels,
  dockMove,
  dockSelect,
  normalizeDock,
  dockTabKey,
  dockDragType,
  type SplitDrag,
} from "@tideglass/core/workspace-layout";
export type SplitDirection = "horizontal" | "vertical";
export interface NavPage {
  id: string;
  title: string;
  description?: string;
  links?: string[];
}
export interface DateRange {
  start: string;
  end: string;
}
export type DockArea = "left" | "center" | "right";
export interface DockLayoutItem {
  id: string;
  label: string;
  description?: string;
  area?: DockArea;
}
export interface DockLayoutState {
  panes: Record<DockArea, string[]>;
  active: Record<DockArea, string>;
  leftSize: number;
  centerSize: number;
}

export const Resizable = defineComponent({
  name: "Resizable",
  props: {
    first: { type: [Object, Array, String, Number] as PropType<VNodeChild> },
    second: { type: [Object, Array, String, Number] as PropType<VNodeChild> },
    value: Number,
    defaultValue: Number,
    min: Number,
    max: Number,
    label: String,
    disabled: Boolean,
    direction: { type: String as PropType<SplitDirection>, default: "horizontal" },
  },
  emits: { "update:value": (_v: number) => true, valueChange: (_v: number) => true },
  setup(p, { slots, emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      p.defaultValue ?? 50,
      (v: number) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const limits = computed(() => splitLimits(p.min, p.max)),
      value = computed(() => splitValue(raw.value, limits.value));
    let drag: SplitDrag | undefined;
    const dragging = ref(false),
      firstId = useId(),
      secondId = useId();
    const change = (v: number | undefined) => {
      if (!p.disabled && v !== undefined && v !== value.value) set(v);
    };
    function stop(pointerId: number) {
      if (drag?.id === pointerId) {
        drag = undefined;
        dragging.value = false;
      }
    }
    return () => (
      <div
        class="tg-split"
        data-direction={p.direction}
        data-dragging={dragging.value || undefined}
        style={{ "--tg-split-value": value.value + "fr", "--tg-split-rest": 100 - value.value + "fr" }}
      >
        <div class="tg-split-panel" id={firstId}>
          {slotOrProp(slots.first, p.first)}
        </div>
        <div
          class="tg-split-handle"
          role="separator"
          aria-label={p.label ?? "调整分栏"}
          aria-orientation={p.direction === "horizontal" ? "vertical" : "horizontal"}
          aria-controls={firstId + " " + secondId}
          aria-valuemin={limits.value.min}
          aria-valuemax={limits.value.max}
          aria-valuenow={value.value}
          aria-valuetext={Math.round(value.value) + "%"}
          aria-disabled={p.disabled || undefined}
          tabindex={p.disabled ? -1 : 0}
          onPointerdown={(e: PointerEvent) => {
            if (p.disabled || drag) return;
            drag = beginSplit(e, p.direction, value.value, e.currentTarget as HTMLElement);
            if (drag) {
              e.preventDefault();
              dragging.value = true;
            }
          }}
          onPointermove={(e: PointerEvent) => change(moveSplit(e, p.direction, drag, limits.value))}
          onPointerup={(e: PointerEvent) => stop(e.pointerId)}
          onPointercancel={(e: PointerEvent) => stop(e.pointerId)}
          onLostpointercapture={(e: PointerEvent) => stop(e.pointerId)}
          onKeydown={(e: KeyboardEvent) => {
            const next = splitKey(value.value, e.key, p.direction, limits.value);
            if (next !== undefined) {
              e.preventDefault();
              change(next);
            }
          }}
        >
          <span class="tg-split-grip" aria-hidden="true" />
        </div>
        <div class="tg-split-panel" id={secondId}>
          {slotOrProp(slots.second, p.second)}
        </div>
      </div>
    );
  },
});

export const NavStack = defineComponent({
  name: "NavStack",
  props: {
    pages: { type: Array as PropType<NavPage[]>, required: true },
    value: Array as PropType<string[]>,
    defaultValue: Array as PropType<string[]>,
    label: String,
    renderPage: Function as PropType<(page: NavPage, push: (id: string) => void, pop: () => void) => VNodeChild>,
  },
  emits: { "update:value": (_v: string[]) => true, valueChange: (_v: string[]) => true },
  setup(p, { slots, emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      navStack(p.pages, p.defaultValue),
      (v: string[]) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const stack = computed(() => navStack(p.pages, raw.value)),
      current = computed(() => stack.value.at(-1)),
      root = ref<HTMLDivElement>();
    const reverse = ref(false);
    watch(current, (_next, old) => {
      if (old !== undefined)
        void nextTick(() =>
          root.value
            ?.querySelector<HTMLElement>("[data-nav-current] [data-nav-heading]")
            ?.focus({ preventScroll: true }),
        );
    });
    watch(
      () => stack.value.length,
      (length, old) => (reverse.value = length < old),
      { flush: "sync" },
    );
    function push(id: string) {
      const next = navPush(stack.value, id, p.pages);
      if (next.join("\0") !== stack.value.join("\0")) set(next);
    }
    function pop() {
      if (stack.value.length > 1) set(stack.value.slice(0, -1));
    }
    return () => (
      <Glass class="tg-nav-stack" role="region" aria-label={p.label ?? "页面导航"}>
        <header class="tg-nav-bar">
          <Button disabled={stack.value.length < 2} onClick={pop} aria-label="返回上页">
            ‹ 返回
          </Button>
          <span class="tg-nav-trail" aria-live="polite">
            {stack.value.map((id) => p.pages.find((page) => page.id === id)?.title).join(" / ")}
          </span>
        </header>
        <div ref={root} class="tg-nav-main" data-direction={reverse.value ? "back" : "forward"}>
          {stack.value.map((id) => {
            const page = p.pages.find((item) => item.id === id)!,
              shown = id === current.value;
            return (
              <section class="tg-nav-page" key={id} hidden={!shown} data-nav-current={shown || undefined}>
                <h3 data-nav-heading="" tabindex={-1}>
                  {page.title}
                </h3>
                {slots.page ? (
                  slots.page({ page, push, pop })
                ) : p.renderPage ? (
                  p.renderPage(page, push, pop)
                ) : (
                  <>
                    <p>{page.description}</p>
                    <div class="tg-nav-links">
                      {page.links?.map((link) => {
                        const destination = p.pages.find((item) => item.id === link);
                        return (
                          destination && (
                            <Button key={link} onClick={() => push(link)}>
                              {destination.title}
                              <span aria-hidden="true"> ›</span>
                            </Button>
                          )
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            );
          })}
          {!current.value && <p class="tg-workspace-empty">暂无页面</p>}
        </div>
      </Glass>
    );
  },
});
export const DateRangePicker = defineComponent({
  name: "DateRangePicker",
  props: {
    value: Object as PropType<DateRange>,
    defaultValue: Object as PropType<DateRange>,
    min: String,
    max: String,
    label: String,
    disabled: Boolean,
  },
  emits: { "update:value": (_v: DateRange) => true, valueChange: (_v: DateRange) => true },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      normalizeRange(p.defaultValue, p.min, p.max),
      (v: DateRange) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const range = computed(() => normalizeRange(raw.value, p.min, p.max)),
      key = computed(() => rangeKey(range.value));
    const view = ref({ source: key.value, date: range.value.start, anchor: undefined as string | undefined });
    const anchor = computed(() => (view.value.source === key.value ? view.value.anchor : undefined));
    const g = computed(() =>
      monthGrid(range.value.start, view.value.source === key.value ? view.value.date : range.value.start, p.min, p.max),
    );
    const grid = ref<HTMLDivElement>();
    function browse(date: string, focus = false) {
      view.value = { source: key.value, date, anchor: anchor.value };
      if (focus)
        void nextTick(() => {
          if (grid.value) focusDay(grid.value, g.value.focus);
        });
    }
    function choose(date: string) {
      if (p.disabled) return;
      const next = selectRange(anchor.value, date);
      view.value = { source: rangeKey(next.value), date, anchor: next.anchor };
      if (rangeKey(next.value) !== key.value) set(next.value);
    }
    return () => (
      <Glass class="tg-plaque tg-calendar tg-range-calendar" role="group" aria-label={p.label ?? "日期范围"}>
        <div class="tg-range-summary">
          <span>
            <small>开始日期</small>
            <strong>{range.value.start}</strong>
          </span>
          <span>
            <small>结束日期</small>
            <strong>{anchor.value ? "待选择" : range.value.end}</strong>
          </span>
        </div>
        <div class="tg-month">
          <button
            type="button"
            aria-label="上个月"
            disabled={p.disabled || g.value.prev === g.value.focus}
            onClick={() => browse(g.value.prev)}
          >
            ‹
          </button>
          <strong aria-live="polite">{g.value.title}</strong>
          <button
            type="button"
            aria-label="下个月"
            disabled={p.disabled || g.value.next === g.value.focus}
            onClick={() => browse(g.value.next)}
          >
            ›
          </button>
        </div>
        <div class="tg-month-days" ref={grid} role="group" aria-label={g.value.title}>
          {weekdays.map((w) => (
            <small key={w}>{w}</small>
          ))}
          {g.value.cells.map((d, i) =>
            d ? (
              <button
                type="button"
                key={d.iso}
                data-day={d.iso}
                disabled={p.disabled || d.disabled}
                data-in-range={(d.iso >= range.value.start && d.iso <= range.value.end) || undefined}
                data-endpoint={d.iso === range.value.start || (!anchor.value && d.iso === range.value.end) || undefined}
                aria-label={d.iso}
                aria-pressed={d.iso >= range.value.start && d.iso <= range.value.end}
                aria-current={d.iso === g.value.today ? "date" : undefined}
                tabindex={d.iso === g.value.focus ? 0 : -1}
                onKeydown={(e: KeyboardEvent) => {
                  const next = g.value.navigate(e.key);
                  if (next) {
                    e.preventDefault();
                    browse(next, true);
                  }
                }}
                onClick={() => choose(d.iso)}
              >
                {d.n}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
        <div class="tg-range-footer" aria-live="polite">
          {anchor.value ? "请选择结束日期" : "点击两次选择日期范围"}
          <button type="button" disabled={p.disabled || !g.value.canToday} onClick={() => choose(g.value.today)}>
            今天
          </button>
        </div>
      </Glass>
    );
  },
});
export const DockLayout = defineComponent({
  name: "DockLayout",
  props: {
    items: { type: Array as PropType<DockLayoutItem[]>, required: true },
    value: Object as PropType<DockLayoutState>,
    defaultValue: Object as PropType<DockLayoutState>,
    label: String,
    renderPanel: Function as PropType<(item: DockLayoutItem) => VNodeChild>,
  },
  emits: { "update:value": (_v: DockLayoutState) => true, valueChange: (_v: DockLayoutState) => true },
  setup(p, { slots, emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      normalizeDock(p.items, p.defaultValue),
      (v: DockLayoutState) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const state = computed(() => normalizeDock(p.items, raw.value));
    const over = ref<DockArea>(),
      dragging = ref<string>(),
      root = ref<HTMLDivElement>(),
      rootId = useId();
    function focus(id: string) {
      Array.from(root.value?.querySelectorAll<HTMLButtonElement>("[data-dock-tab]") ?? [])
        .find((el) => el.dataset.dockTab === id)
        ?.focus({ preventScroll: true });
    }
    function move(id: string, area: DockArea, focusTab = false) {
      set(dockMove(state.value, id, area));
      if (focusTab) void nextTick(() => focus(id));
      over.value = undefined;
      dragging.value = undefined;
    }
    function pane(area: DockArea) {
      const id = state.value.active[area],
        index = (tab: string) => p.items.findIndex((item) => item.id === tab);
      return (
        <Glass
          key={area}
          class="tg-dock-pane"
          data-dock-area={area}
          data-drop-over={over.value === area || undefined}
          {...{
            onDragover: (e: DragEvent) => {
              if (dragging.value && e.dataTransfer?.types.includes(dockDragType)) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                over.value = area;
              }
            },
            onDragleave: (e: DragEvent) => {
              if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) over.value = undefined;
            },
            onDrop: (e: DragEvent) => {
              if (!dragging.value) return;
              e.preventDefault();
              const tab = e.dataTransfer?.getData(dockDragType);
              if (tab === dragging.value) move(tab, area);
            },
          }}
        >
          <div class="tg-dock-toolbar">
            <span>{dockAreaLabels[area]}</span>
            {id && (
              <label class="tg-dock-move-label">
                <span class="tg-dock-sr">移动当前标签</span>
                <select
                  aria-label={"移动 " + p.items.find((item) => item.id === id)?.label}
                  value={area}
                  onChange={(e: Event) => move(id, (e.currentTarget as HTMLSelectElement).value as DockArea, true)}
                >
                  {dockAreas.map((target) => (
                    <option key={target} value={target}>
                      {dockAreaLabels[target]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div class="tg-dock-tabs" role="tablist" aria-label={dockAreaLabels[area] + "标签"}>
            {state.value.panes[area].map((tab) => {
              const item = p.items[index(tab)]!,
                i = index(tab);
              return (
                <button
                  type="button"
                  key={tab}
                  data-dock-tab={tab}
                  id={rootId + "-tab-" + i}
                  role="tab"
                  aria-controls={rootId + "-panel-" + i}
                  aria-selected={id === tab}
                  tabindex={id === tab ? 0 : -1}
                  draggable
                  onDragstart={(e: DragEvent) => {
                    e.dataTransfer?.setData(dockDragType, tab);
                    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                    dragging.value = tab;
                  }}
                  onDragend={() => {
                    dragging.value = undefined;
                    over.value = undefined;
                  }}
                  onClick={() => set(dockSelect(state.value, area, tab))}
                  onKeydown={(e: KeyboardEvent) => {
                    const next = dockTabKey(state.value.panes[area], tab, e.key);
                    if (next) {
                      e.preventDefault();
                      set(dockSelect(state.value, area, next));
                      focus(next);
                    }
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {state.value.panes[area].map((tab) => {
            const item = p.items[index(tab)]!,
              i = index(tab);
            return (
              <div
                class="tg-dock-content"
                key={tab}
                role="tabpanel"
                id={rootId + "-panel-" + i}
                aria-labelledby={rootId + "-tab-" + i}
                tabindex={0}
                hidden={tab !== id}
              >
                {slots.panel ? (
                  slots.panel({ item })
                ) : p.renderPanel ? (
                  p.renderPanel(item)
                ) : (
                  <>
                    <strong>{item.label}</strong>
                    <p>{item.description}</p>
                  </>
                )}
              </div>
            );
          })}
          {!id && <div class="tg-workspace-empty">拖入标签到此处</div>}
        </Glass>
      );
    }
    return () => (
      <div ref={root} class="tg-workspace-dock" role="region" aria-label={p.label ?? "可停靠工作区"}>
        <Resizable
          first={pane("left")}
          second={
            <Resizable
              first={pane("center")}
              second={pane("right")}
              value={state.value.centerSize}
              min={35}
              max={85}
              label="调整中央与右侧宽度"
              onValueChange={(centerSize: number) => set({ ...state.value, centerSize })}
            />
          }
          value={state.value.leftSize}
          min={15}
          max={65}
          label="调整左侧宽度"
          onValueChange={(leftSize: number) => set({ ...state.value, leftSize })}
        />
      </div>
    );
  },
});
