/** Shared scroll and chart geometry; both framework adapters render the same model. */
export interface ScrollSnapshot {
  top: number;
  height: number;
  pinned: boolean;
  anchor: string | undefined;
  anchorOffset: number;
}
export function atScrollBottom(view: HTMLElement, threshold = 20): boolean {
  return view.scrollHeight - view.clientHeight - view.scrollTop <= Math.max(0, threshold);
}
function messageRows(view: HTMLElement): HTMLElement[] {
  return Array.from(view.querySelectorAll<HTMLElement>("[data-tg-message-id]"));
}
export function captureMessageScroll(view: HTMLElement, threshold: number): ScrollSnapshot {
  const top = view.getBoundingClientRect().top;
  const anchor = messageRows(view).find((row) => row.getBoundingClientRect().bottom > top);
  return {
    top: view.scrollTop,
    height: view.scrollHeight,
    pinned: atScrollBottom(view, threshold),
    anchor: anchor?.dataset.tgMessageId,
    anchorOffset: anchor ? anchor.getBoundingClientRect().top - top : 0,
  };
}
export interface MessageScrollChange {
  appended: number;
  prepended: boolean;
  retained: boolean;
}
export function messageScrollChange(before: readonly string[], after: readonly string[]): MessageScrollChange {
  const first = before[0];
  const last = before.at(-1);
  const firstIndex = first === undefined ? -1 : after.indexOf(first);
  const lastIndex = last === undefined ? -1 : after.lastIndexOf(last);
  const survivors = new Set(after);
  const retained = before.some((id) => survivors.has(id));
  return {
    appended: lastIndex < 0 ? 0 : after.length - lastIndex - 1,
    prepended: firstIndex > 0,
    retained,
  };
}
export function scrollMessagesToEnd(view: HTMLElement): void {
  view.scrollTop = Math.max(0, view.scrollHeight - view.clientHeight);
}
export function restoreMessageScroll(view: HTMLElement, snapshot: ScrollSnapshot, change: MessageScrollChange): void {
  if (snapshot.pinned || !change.retained) {
    scrollMessagesToEnd(view);
    return;
  }
  // Compare the exact surviving row rather than using a total-height delta (which
  // also includes newly appended messages and can have variable heights).
  const anchor = messageRows(view).find((row) => row.dataset.tgMessageId === snapshot.anchor);
  if (anchor) {
    const nextOffset = anchor.getBoundingClientRect().top - view.getBoundingClientRect().top;
    view.scrollTop += nextOffset - snapshot.anchorOffset;
  } else {
    view.scrollTop = snapshot.top + (change.prepended && !change.appended ? view.scrollHeight - snapshot.height : 0);
  }
}

export const chartBounds = { width: 520, height: 238, x: 52, right: 498, y: 18, bottom: 200 } as const;
interface InputPoint {
  label: string;
  value: number;
}
interface ChartModelPoint extends InputPoint {
  index: number;
  x: number;
  y: number;
  showLabel: boolean;
}
export interface ChartModel {
  points: ChartModelPoint[];
  ticks: { value: number; y: number }[];
  zero: number;
  barWidth: number;
  step: number;
  line: string;
  area: string;
}
export function chartModel(data: readonly InputPoint[]): ChartModel {
  const finite = data.flatMap((p, index) => (Number.isFinite(p.value) ? [{ ...p, index }] : []));
  const { x, right, y, bottom } = chartBounds;
  const magnitude = finite.reduce((m, p) => Math.max(m, Math.abs(p.value)), 1);
  // Scaling before calculating a range avoids overflow for large finite numbers.
  let max = 0;
  let min = 0;
  for (const point of finite) {
    max = Math.max(max, point.value / magnitude);
    min = Math.min(min, point.value / magnitude);
  }
  if (min === max) max = 1;
  const project = (value: number) => bottom - ((value - min) / (max - min)) * (bottom - y);
  const step = (right - x) / Math.max(1, finite.length);
  const interval = Math.ceil(finite.length / 6);
  const points = finite.map((point, i) => ({
    ...point,
    x: x + step * (i + 0.5),
    y: project(point.value / magnitude),
    showLabel: i % Math.max(1, interval) === 0 || i === finite.length - 1,
  }));
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const fraction = min + ((max - min) * i) / 4;
    return { value: fraction * magnitude, y: project(fraction) };
  });
  const zero = project(0);
  const line = points.map((p, i) => (i ? "L" : "M") + p.x + "," + p.y).join(" ");
  const first = points[0];
  const last = points.at(-1);
  const area = first && last ? line + " L" + last.x + "," + zero + " L" + first.x + "," + zero + " Z" : "";
  return { points, ticks, zero, step, barWidth: Math.max(0.1, Math.min(42, step * 0.65)), line, area };
}
export function chartKey(key: string, current: number, length: number): number | undefined {
  if (length === 0) return undefined;
  if (key === "ArrowLeft" || key === "ArrowUp") return Math.max(0, current - 1);
  if (key === "ArrowRight" || key === "ArrowDown") return Math.min(length - 1, current + 1);
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  return undefined;
}
export function chartFormat(value: number): string {
  return Intl.NumberFormat(undefined, {
    maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 0.01 ? 8 : 2,
    notation: Math.abs(value) >= 10000 ? "compact" : "standard",
  }).format(value);
}
