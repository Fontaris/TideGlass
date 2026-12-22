// Shared, renderer-independent state model for split panes, navigation, dates and docking.
import { dateLimits, localDate } from "./picker";

export type SplitDirection = "horizontal" | "vertical";
export interface SplitLimits {
  min: number;
  max: number;
}
export function splitLimits(min = 15, max = 85): SplitLimits {
  const low = Number.isFinite(min) ? Math.min(99, Math.max(1, min)) : 15;
  const high = Number.isFinite(max) ? Math.min(99, Math.max(1, max)) : 85;
  return { min: Math.min(low, high), max: Math.max(low, high) };
}
export function splitValue(value: number, limits: SplitLimits): number {
  return Math.round(Math.min(limits.max, Math.max(limits.min, Number.isFinite(value) ? value : 50)) * 10) / 10;
}
export function splitKey(
  current: number,
  key: string,
  direction: SplitDirection,
  limits: SplitLimits,
): number | undefined {
  if (key === "Home") return limits.min;
  if (key === "End") return limits.max;
  const backward = direction === "horizontal" ? "ArrowLeft" : "ArrowUp";
  const forward = direction === "horizontal" ? "ArrowRight" : "ArrowDown";
  if (key === backward) return splitValue(current - 5, limits);
  if (key === forward) return splitValue(current + 5, limits);
}
export interface SplitDrag {
  id: number;
  start: number;
  value: number;
  length: number;
}
export function beginSplit(
  pointer: PointerEvent,
  direction: SplitDirection,
  value: number,
  node: HTMLElement,
): SplitDrag | undefined {
  if (pointer.button !== 0 || pointer.isPrimary === false) return;
  const area = node.parentElement?.getBoundingClientRect();
  const handle = node.getBoundingClientRect();
  if (!area) return;
  const length = direction === "horizontal" ? area.width - handle.width : area.height - handle.height;
  if (length <= 0) return;
  node.setPointerCapture?.(pointer.pointerId);
  node.focus({ preventScroll: true });
  return {
    id: pointer.pointerId,
    start: direction === "horizontal" ? pointer.clientX : pointer.clientY,
    value,
    length,
  };
}
export function moveSplit(
  pointer: PointerEvent,
  direction: SplitDirection,
  drag: SplitDrag | undefined,
  limits: SplitLimits,
): number | undefined {
  if (!drag || drag.id !== pointer.pointerId) return;
  const point = direction === "horizontal" ? pointer.clientX : pointer.clientY;
  return splitValue(drag.value + ((point - drag.start) / drag.length) * 100, limits);
}

export interface NavPage {
  id: string;
  title: string;
  description?: string;
  links?: string[];
}
export function navStack(pages: readonly NavPage[], ids?: readonly string[]): string[] {
  const known = new Set(pages.map((page) => page.id));
  const valid = [...new Set(ids ?? [])].filter((id) => known.has(id));
  return valid.length ? valid : pages[0] ? [pages[0].id] : [];
}
export function navPush(stack: readonly string[], id: string, pages: readonly NavPage[]): string[] {
  if (!pages.some((p) => p.id === id)) return [...stack];
  const preceding = stack.indexOf(id);
  return preceding < 0 ? [...stack, id] : stack.slice(0, preceding + 1);
}

export interface DateRange {
  start: string;
  end: string;
}
export function normalizeRange(value?: DateRange, min?: string, max?: string): DateRange {
  const a = dateLimits(value?.start ?? localDate(), min, max).selected;
  const b = dateLimits(value?.end ?? a, min, max).selected;
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}
export function selectRange(
  anchor: string | undefined,
  date: string,
): { value: DateRange; anchor: string | undefined } {
  if (!anchor) return { value: { start: date, end: date }, anchor: date };
  return { value: anchor <= date ? { start: anchor, end: date } : { start: date, end: anchor }, anchor: undefined };
}
export function rangeKey(range: DateRange): string {
  return range.start + "/" + range.end;
}

export const dockAreas = ["left", "center", "right"] as const;
export type DockArea = (typeof dockAreas)[number];
export const dockAreaLabels: Record<DockArea, string> = { left: "左侧", center: "中央", right: "右侧" };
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
export const dockDragType = "application/x-tideglass-dock-tab";
export function normalizeDock(items: readonly DockLayoutItem[], incoming?: DockLayoutState): DockLayoutState {
  const panes: Record<DockArea, string[]> = { left: [], center: [], right: [] };
  const active: Record<DockArea, string> = { left: "", center: "", right: "" };
  const known = new Set(items.map((item) => item.id));
  for (const area of dockAreas)
    for (const id of incoming?.panes?.[area] ?? []) {
      if (known.delete(id)) panes[area].push(id);
    }
  for (const item of items) {
    if (!known.delete(item.id)) continue;
    panes[item.area && dockAreas.includes(item.area) ? item.area : "center"].push(item.id);
  }
  for (const area of dockAreas) {
    const chosen = incoming?.active?.[area] ?? "";
    active[area] = panes[area].includes(chosen) ? chosen : (panes[area][0] ?? "");
  }
  return {
    panes,
    active,
    leftSize: splitValue(incoming?.leftSize ?? 24, splitLimits(15, 65)),
    centerSize: splitValue(incoming?.centerSize ?? 66, splitLimits(35, 85)),
  };
}
export function dockSelect(state: DockLayoutState, area: DockArea, id: string): DockLayoutState {
  return state.panes[area].includes(id) ? { ...state, active: { ...state.active, [area]: id } } : state;
}
export function dockMove(state: DockLayoutState, id: string, to: DockArea): DockLayoutState {
  if (!dockAreas.some((area) => state.panes[area].includes(id)) || !dockAreas.includes(to)) return state;
  const panes = { left: [...state.panes.left], center: [...state.panes.center], right: [...state.panes.right] };
  const active = { ...state.active };
  const from = dockAreas.find((area) => panes[area].includes(id))!;
  if (from !== to) {
    const position = panes[from].indexOf(id);
    panes[from].splice(position, 1);
    if (active[from] === id) active[from] = panes[from][Math.min(position, panes[from].length - 1)] ?? "";
    panes[to].push(id);
  }
  active[to] = id;
  return { ...state, panes, active };
}
export function dockTabKey(ids: readonly string[], current: string, key: string): string | undefined {
  if (!ids.length) return;
  const at = ids.indexOf(current);
  if (key === "Home") return ids[0];
  if (key === "End") return ids.at(-1);
  if (key === "ArrowRight") return ids[(at + 1) % ids.length];
  if (key === "ArrowLeft") return ids[(at - 1 + ids.length) % ids.length];
}
