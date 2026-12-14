import { dateLimits, localDate } from "./picker";

export function boundedInt(n: number | undefined, min: number, max: number, fallback: number) {
  return Math.min(max, Math.max(min, Number.isFinite(n) ? Math.trunc(n!) : fallback));
}
export function codeSize(length?: number) {
  return boundedInt(length, 4, 8, 6);
}
export function digits(raw: string, size: number) {
  return raw.replace(/[^0-9]/g, "").slice(0, size);
}
export function keys(numeric: boolean, shift: boolean) {
  if (numeric)
    return [
      ["1", "2", "3"],
      ["4", "5", "6"],
      ["7", "8", "9"],
      ["Clear", "0", "Backspace"],
    ];
  const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((s) => Array.from(shift ? s.toUpperCase() : s));
  return [rows[0]!, rows[1]!, ["Shift", ...rows[2]!, "Backspace"], ["Clear", " ", "Enter"]];
}
const names: Record<string, string> = {
  Shift: "切换大小写",
  Backspace: "退格",
  Clear: "清空",
  " ": "空格",
  Enter: "换行",
};
export const keyName = (k: string) => names[k] ?? k;
export const keyText = (k: string) => (k === "Shift" ? "⇧" : k === "Backspace" ? "⌫" : keyName(k));
export function editText(value: string, key: string) {
  if (key === "Clear") return "";
  if (key === "Backspace") return Array.from(value).slice(0, -1).join("");
  return value + (key === "Enter" ? "\n" : key);
}

export function grow(el: HTMLTextAreaElement, rows?: number, maxRows?: number) {
  const min = boundedInt(rows, 1, 100, 3),
    max = boundedInt(maxRows, min, 100, 8);
  const line = getComputedStyle(el).lineHeight;
  const height = line.endsWith("px") ? parseFloat(line) : 24;
  el.style.height = "0px";
  const next = Math.max(min * height, Math.min(max * height, el.scrollHeight));
  el.style.height = next + "px";
  el.style.overflowY = el.scrollHeight > next + 1 ? "auto" : "hidden";
}
export function observeWidth(el: HTMLTextAreaElement, measure: () => void) {
  let width = -1;
  const observer = new ResizeObserver(() => {
    if (el.clientWidth !== width) {
      width = el.clientWidth;
      measure();
    }
  });
  observer.observe(el);
  return () => observer.disconnect();
}

export const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
const pad = (n: number) => String(n).padStart(2, "0");
function stamp(date: Date) {
  const year = date.getUTCFullYear();
  if (year < 1000) return "1000-01-01";
  if (year > 9999) return "9999-12-31";
  return year + "-" + pad(date.getUTCMonth() + 1) + "-" + pad(date.getUTCDate());
}
export function monthGrid(value: string, cursor?: string, min?: string, max?: string) {
  const { selected, start, end, bound } = dateLimits(value, min, max);
  const focus = dateLimits(cursor ?? selected, start, end).selected;
  const month = focus.slice(0, 7),
    year = +focus.slice(0, 4),
    m = +focus.slice(5, 7),
    day = +focus.slice(8);
  const first = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const cells = Array.from({ length: 42 }, (_, i) => {
    const n = i - first + 1;
    if (n < 1 || n > length) return null;
    const iso = month + "-" + pad(n);
    return { iso, n, disabled: iso < start || iso > end };
  });
  function offset(by: number) {
    const last = new Date(Date.UTC(year, m + by, 0)).getUTCDate();
    return bound(stamp(new Date(Date.UTC(year, m + by - 1, Math.min(last, day)))));
  }
  function navigate(key: string) {
    if (key === "PageUp" || key === "PageDown") return offset(key === "PageUp" ? -1 : 1);
    const weekday = (first + day - 1) % 7;
    const changes: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekday,
      End: 6 - weekday,
    };
    if (!Object.hasOwn(changes, key)) return;
    return bound(stamp(new Date(Date.UTC(year, m - 1, day + changes[key]!))));
  }
  const today = localDate();
  return {
    cells,
    selected,
    focus,
    title: year + " 年 " + m + " 月",
    today,
    canToday: start <= today && today <= end,
    prev: start.startsWith(month) ? focus : offset(-1),
    next: end.startsWith(month) ? focus : offset(1),
    navigate,
  };
}
export function focusDay(grid: HTMLElement, date: string) {
  grid.querySelector<HTMLButtonElement>('[data-day="' + date + '"]')?.focus({ preventScroll: true });
}

export function pages(value: number, total: number) {
  const count = boundedInt(total, 0, Number.MAX_SAFE_INTEGER, 0);
  const active = count ? boundedInt(value, 1, count, 1) : 0;
  const start = Math.max(1, Math.min(count - 4, active - 2));
  const numbers = Array.from({ length: Math.min(5, count) }, (_, i) => start + i);
  return { count, active, numbers };
}
