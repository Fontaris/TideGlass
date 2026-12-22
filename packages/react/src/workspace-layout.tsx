import { useId, useRef, useState, type ReactElement, type ReactNode, type CSSProperties } from "react";
import { useControllable } from "./internal/controllable";
import { useLayout } from "./internal/layout";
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

export interface ResizableProps {
  first?: ReactNode;
  second?: ReactNode;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  direction?: SplitDirection;
  label?: string;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
}
export function Resizable(p: ResizableProps): ReactElement {
  const direction = p.direction ?? "horizontal",
    limits = splitLimits(p.min, p.max);
  const [raw, set] = useControllable(p.value, p.defaultValue ?? 50, p.onValueChange);
  const value = splitValue(raw, limits),
    drag = useRef<SplitDrag | undefined>(undefined);
  const [dragging, active] = useState(false);
  const firstId = useId(),
    secondId = useId();
  const change = (v: number | undefined) => {
    if (!p.disabled && v !== undefined && v !== value) set(v);
  };
  function stop(pointerId: number) {
    if (drag.current?.id === pointerId) {
      drag.current = undefined;
      active(false);
    }
  }
  return (
    <div
      className="tg-split"
      data-direction={direction}
      data-dragging={dragging || undefined}
      style={{ "--tg-split-value": value + "fr", "--tg-split-rest": 100 - value + "fr" } as CSSProperties}
    >
      <div className="tg-split-panel" id={firstId}>
        {p.first}
      </div>
      <div
        className="tg-split-handle"
        role="separator"
        aria-label={p.label ?? "调整分栏"}
        aria-orientation={direction === "horizontal" ? "vertical" : "horizontal"}
        aria-controls={firstId + " " + secondId}
        aria-valuemin={limits.min}
        aria-valuemax={limits.max}
        aria-valuenow={value}
        aria-valuetext={Math.round(value) + "%"}
        aria-disabled={p.disabled || undefined}
        tabIndex={p.disabled ? -1 : 0}
        onPointerDown={(e) => {
          if (p.disabled || drag.current) return;
          drag.current = beginSplit(e.nativeEvent, direction, value, e.currentTarget);
          if (drag.current) {
            e.preventDefault();
            active(true);
          }
        }}
        onPointerMove={(e) => change(moveSplit(e.nativeEvent, direction, drag.current, limits))}
        onPointerUp={(e) => stop(e.pointerId)}
        onPointerCancel={(e) => stop(e.pointerId)}
        onLostPointerCapture={(e) => stop(e.pointerId)}
        onKeyDown={(e) => {
          const next = splitKey(value, e.key, direction, limits);
          if (next !== undefined) {
            e.preventDefault();
            change(next);
          }
        }}
      >
        <span className="tg-split-grip" aria-hidden="true" />
      </div>
      <div className="tg-split-panel" id={secondId}>
        {p.second}
      </div>
    </div>
  );
}

export interface NavStackProps {
  pages: NavPage[];
  value?: string[];
  defaultValue?: string[];
  label?: string;
  onValueChange?: (stack: string[]) => void;
  renderPage?: (page: NavPage, push: (id: string) => void, pop: () => void) => ReactNode;
}
export function NavStack(p: NavStackProps): ReactElement {
  const [raw, set] = useControllable(p.value, navStack(p.pages, p.defaultValue), p.onValueChange);
  const stack = navStack(p.pages, raw),
    current = stack.at(-1),
    root = useRef<HTMLDivElement>(null);
  const previous = useRef(current),
    previousDepth = useRef(stack.length);
  const reverse = stack.length < previousDepth.current;
  useLayout(() => {
    if (current !== previous.current)
      root.current?.querySelector<HTMLElement>("[data-nav-current] [data-nav-heading]")?.focus({ preventScroll: true });
    previous.current = current;
    previousDepth.current = stack.length;
  }, [current, stack.length]);
  function push(id: string) {
    const next = navPush(stack, id, p.pages);
    if (next.join("\0") !== stack.join("\0")) set(next);
  }
  function pop() {
    if (stack.length > 1) set(stack.slice(0, -1));
  }
  return (
    <Glass className="tg-nav-stack" role="region" aria-label={p.label ?? "页面导航"}>
      <header className="tg-nav-bar">
        <Button disabled={stack.length < 2} onClick={pop} aria-label="返回上页">
          ‹ 返回
        </Button>
        <span className="tg-nav-trail" aria-live="polite">
          {stack.map((id) => p.pages.find((page) => page.id === id)?.title).join(" / ")}
        </span>
      </header>
      <div ref={root} className="tg-nav-main" data-direction={reverse ? "back" : "forward"}>
        {stack.map((id) => {
          const page = p.pages.find((item) => item.id === id)!;
          const shown = id === current;
          return (
            <section className="tg-nav-page" key={id} hidden={!shown} data-nav-current={shown || undefined}>
              <h3 data-nav-heading="" tabIndex={-1}>
                {page.title}
              </h3>
              {p.renderPage ? (
                p.renderPage(page, push, pop)
              ) : (
                <>
                  <p>{page.description}</p>
                  <div className="tg-nav-links">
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
        {!current && <p className="tg-workspace-empty">暂无页面</p>}
      </div>
    </Glass>
  );
}

export interface DateRangePickerProps {
  value?: DateRange;
  defaultValue?: DateRange;
  min?: string;
  max?: string;
  label?: string;
  disabled?: boolean;
  onValueChange?: (range: DateRange) => void;
}
export function DateRangePicker(p: DateRangePickerProps): ReactElement {
  const [raw, set] = useControllable(p.value, normalizeRange(p.defaultValue, p.min, p.max), p.onValueChange);
  const range = normalizeRange(raw, p.min, p.max);
  const key = rangeKey(range);
  const [view, update] = useState({ source: key, date: range.start, anchor: undefined as string | undefined });
  const anchor = view.source === key ? view.anchor : undefined;
  const g = monthGrid(range.start, view.source === key ? view.date : range.start, p.min, p.max);
  const grid = useRef<HTMLDivElement>(null),
    pendingFocus = useRef(false);
  function browse(date: string, focus = false) {
    pendingFocus.current = focus;
    update({ source: key, date, anchor });
  }
  function choose(date: string) {
    if (p.disabled) return;
    const next = selectRange(anchor, date);
    update({ source: rangeKey(next.value), date, anchor: next.anchor });
    if (rangeKey(next.value) !== key) set(next.value);
  }
  useLayout(() => {
    if (pendingFocus.current) {
      pendingFocus.current = false;
      if (grid.current) focusDay(grid.current, g.focus);
    }
  }, [view, g.focus]);
  return (
    <Glass className="tg-plaque tg-calendar tg-range-calendar" role="group" aria-label={p.label ?? "日期范围"}>
      <div className="tg-range-summary">
        <span>
          <small>开始日期</small>
          <strong>{range.start}</strong>
        </span>
        <span>
          <small>结束日期</small>
          <strong>{anchor ? "待选择" : range.end}</strong>
        </span>
      </div>
      <div className="tg-month">
        <button
          type="button"
          aria-label="上个月"
          disabled={p.disabled || g.prev === g.focus}
          onClick={() => browse(g.prev)}
        >
          ‹
        </button>
        <strong aria-live="polite">{g.title}</strong>
        <button
          type="button"
          aria-label="下个月"
          disabled={p.disabled || g.next === g.focus}
          onClick={() => browse(g.next)}
        >
          ›
        </button>
      </div>
      <div className="tg-month-days" ref={grid} role="group" aria-label={g.title}>
        {weekdays.map((w) => (
          <small key={w}>{w}</small>
        ))}
        {g.cells.map((d, i) =>
          d ? (
            <button
              type="button"
              key={d.iso}
              data-day={d.iso}
              disabled={p.disabled || d.disabled}
              data-in-range={(d.iso >= range.start && d.iso <= range.end) || undefined}
              data-endpoint={d.iso === range.start || (!anchor && d.iso === range.end) || undefined}
              aria-label={d.iso}
              aria-pressed={d.iso >= range.start && d.iso <= range.end}
              aria-current={d.iso === g.today ? "date" : undefined}
              tabIndex={d.iso === g.focus ? 0 : -1}
              onKeyDown={(e) => {
                const next = g.navigate(e.key);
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
      <div className="tg-range-footer" aria-live="polite">
        {anchor ? "请选择结束日期" : "点击两次选择日期范围"}
        <button type="button" disabled={p.disabled || !g.canToday} onClick={() => choose(g.today)}>
          今天
        </button>
      </div>
    </Glass>
  );
}

export interface DockLayoutProps {
  items: DockLayoutItem[];
  value?: DockLayoutState;
  defaultValue?: DockLayoutState;
  label?: string;
  onValueChange?: (layout: DockLayoutState) => void;
  renderPanel?: (item: DockLayoutItem) => ReactNode;
}
export function DockLayout(p: DockLayoutProps): ReactElement {
  const [raw, set] = useControllable(p.value, normalizeDock(p.items, p.defaultValue), p.onValueChange);
  const state = normalizeDock(p.items, raw);
  const [over, setOver] = useState<DockArea | undefined>(undefined);
  const [dragging, setDragging] = useState<string | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null),
    pending = useRef<string | undefined>(undefined),
    rootId = useId();
  function focus(id: string) {
    Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-dock-tab]") ?? [])
      .find((el) => el.dataset.dockTab === id)
      ?.focus({ preventScroll: true });
  }
  function move(id: string, area: DockArea, focusTab = false) {
    if (focusTab) pending.current = id;
    set(dockMove(state, id, area));
    setOver(undefined);
    setDragging(undefined);
  }
  useLayout(() => {
    if (pending.current) {
      focus(pending.current);
      pending.current = undefined;
    }
  }, [state.panes, state.active]);
  function pane(area: DockArea) {
    const id = state.active[area];
    const index = (tab: string) => p.items.findIndex((item) => item.id === tab);
    return (
      <Glass
        key={area}
        className="tg-dock-pane"
        data-dock-area={area}
        data-drop-over={over === area || undefined}
        onDragOver={(e) => {
          if (dragging && e.dataTransfer.types.includes(dockDragType)) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            setOver(area);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(undefined);
        }}
        onDrop={(e) => {
          if (!dragging) return;
          e.preventDefault();
          const tab = e.dataTransfer.getData(dockDragType);
          if (tab === dragging) move(tab, area);
        }}
      >
        <div className="tg-dock-toolbar">
          <span>{dockAreaLabels[area]}</span>
          {id && (
            <label className="tg-dock-move-label">
              <span className="tg-dock-sr">移动当前标签</span>
              <select
                aria-label={"移动 " + p.items.find((item) => item.id === id)?.label}
                value={area}
                onChange={(e) => move(id, e.currentTarget.value as DockArea, true)}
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
        <div className="tg-dock-tabs" role="tablist" aria-label={dockAreaLabels[area] + "标签"}>
          {state.panes[area].map((tab) => {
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
                tabIndex={id === tab ? 0 : -1}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(dockDragType, tab);
                  e.dataTransfer.effectAllowed = "move";
                  setDragging(tab);
                }}
                onDragEnd={() => {
                  setDragging(undefined);
                  setOver(undefined);
                }}
                onClick={() => set(dockSelect(state, area, tab))}
                onKeyDown={(e) => {
                  const next = dockTabKey(state.panes[area], tab, e.key);
                  if (next) {
                    e.preventDefault();
                    set(dockSelect(state, area, next));
                    focus(next);
                  }
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {state.panes[area].map((tab) => {
          const item = p.items[index(tab)]!,
            i = index(tab);
          return (
            <div
              className="tg-dock-content"
              key={tab}
              role="tabpanel"
              id={rootId + "-panel-" + i}
              aria-labelledby={rootId + "-tab-" + i}
              tabIndex={0}
              hidden={tab !== id}
            >
              {p.renderPanel ? (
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
        {!id && <div className="tg-workspace-empty">拖入标签到此处</div>}
      </Glass>
    );
  }
  return (
    <div ref={root} className="tg-workspace-dock" role="region" aria-label={p.label ?? "可停靠工作区"}>
      <Resizable
        first={pane("left")}
        second={
          <Resizable
            first={pane("center")}
            second={pane("right")}
            value={state.centerSize}
            min={35}
            max={85}
            label="调整中央与右侧宽度"
            onValueChange={(centerSize) => set({ ...state, centerSize })}
          />
        }
        value={state.leftSize}
        min={15}
        max={65}
        label="调整左侧宽度"
        onValueChange={(leftSize) => set({ ...state, leftSize })}
      />
    </div>
  );
}
