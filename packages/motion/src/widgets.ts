import { percent } from "./feedback";

export const symbols = {
  sound: "M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  play: "M7 4 20 12 7 20Z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  previous: "M5 5h2v14H5z M19 5 8 12l11 7z",
  next: "M17 5h2v14h-2z M5 5l11 7-11 7z",
  music: "M10 17V6l10-2v11 M10 17a3 3 0 1 1-3-3h3 M20 15a3 3 0 1 1-3-3h3",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7z",
  online: "M2 8q10-9 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 19v.3",
  offline: "M3 3l18 18M2 8q2-2 4-2M11 4q6 0 11 4M5 12q3-3 7-2M9 16q3-3 6 0M12 19v.3",
  close: "M6 6l12 12M6 18 18 6",
  arrow: "M6 9l6 6 6-6",
  info: "M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20M12 11v6m0-10v.3",
  empty: "M3 10l4-6h10l4 6v9H3zM3 11h5l2 3h4l2-3h5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  error: "M12 3 2 20h20z M12 9v4m0 3v.2",
};
export const connectionLabels = { online: "已连接", offline: "未连接", connecting: "正在连接" };
export const emptyLabels = { empty: "暂无内容", search: "没有匹配结果", error: "加载失败" };

export const level = (n: number) => Math.round(percent(n));
const countOf = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

export function batteryStatus(value?: number, charging = false) {
  const n = value == null || !Number.isFinite(value) ? null : level(value);
  const status = n === null ? "电量未知" : charging ? "充电中" : n <= 20 ? "低电量" : "电量充足";
  return { status, text: n === null ? "—" : n + "%", n };
}

export function badgeText(value: number | undefined, max: number, showZero: boolean) {
  if (value === undefined) return null;
  const n = countOf(value),
    limit = Math.max(1, countOf(max));
  return !n && !showZero ? "" : n > limit ? limit + "+" : String(n);
}

export function pageWindow(total: number, value: number) {
  const count = Math.max(1, countOf(total));
  const page = Math.max(1, Math.min(count, countOf(value)));
  const size = Math.min(count, 9);
  const first = Math.max(1, Math.min(page - 4, count - size + 1));
  return { page, count, dots: Array.from({ length: size }, (_, i) => first + i) };
}

export function pageKey(key: string, page: number, count: number) {
  switch (key) {
    case "Home":
      return 1;
    case "End":
      return count;
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(1, page - 1);
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(count, page + 1);
  }
}

export const skeletonRows = (n: number) => Array.from({ length: Math.max(1, Math.min(10, countOf(n))) }, (_, i) => i);
