const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const pad = (n: number) => String(n).padStart(2, "0");
const days = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const iso = (year: number, month: number, day: number) => [year, pad(month), pad(day)].join("-");

export function localDate(now = new Date()) {
  return iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
function validDate(s: string | undefined): s is string {
  if (!s || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(s)) return false;
  const year = +s.slice(0, 4),
    month = +s.slice(5, 7),
    day = +s.slice(8);
  return month >= 1 && month <= 12 && day >= 1 && day <= days(year, month);
}

export interface Column {
  name: string;
  min: number;
  max: number;
  selected: number;
  unit?: number;
  text: (n: number) => string;
  change: (n: number) => string;
}
export function dateLimits(value: string, min?: string, max?: string) {
  const start = validDate(min) ? min : "1900-01-01";
  const end = validDate(max) && max >= start ? max : start > "2100-12-31" ? start : "2100-12-31";
  const bound = (s: string) => (s < start ? start : s > end ? end : s);
  const selected = bound(validDate(value) ? value : localDate());
  return { start, end, selected, bound };
}

export function calendar(value: string, min?: string, max?: string): Column[] {
  const { start, end, selected, bound } = dateLimits(value, min, max);
  const year = +selected.slice(0, 4),
    month = +selected.slice(5, 7),
    day = +selected.slice(8);
  const adjust = (y: number, m: number) => bound(iso(y, m, Math.min(day, days(y, m))));
  return [
    {
      name: "年",
      min: +start.slice(0, 4),
      max: +end.slice(0, 4),
      selected: year,
      text: (n) => n + "年",
      change: (n) => adjust(n, month),
    },
    {
      name: "月",
      min: year === +start.slice(0, 4) ? +start.slice(5, 7) : 1,
      max: year === +end.slice(0, 4) ? +end.slice(5, 7) : 12,
      selected: month,
      text: (n) => n + "月",
      change: (n) => adjust(year, n),
    },
    {
      name: "日",
      min: start.slice(0, 7) === selected.slice(0, 7) ? +start.slice(8) : 1,
      max: end.slice(0, 7) === selected.slice(0, 7) ? +end.slice(8) : days(year, month),
      selected: day,
      text: (n) => n + "日",
      change: (n) => iso(year, month, n),
    },
  ];
}

export function clockColumns(value: string, minuteStep = 1): Column[] {
  const step = Number.isInteger(minuteStep) && minuteStep > 0 && 60 % minuteStep === 0 ? minuteStep : 1;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "00:00";
  const hour = +time.slice(0, 2),
    minute = Math.floor(+time.slice(3) / step);
  return [
    {
      name: "小时",
      min: 0,
      max: 23,
      selected: hour,
      text: pad,
      change: (n) => pad(n) + ":" + pad(minute * step),
    },
    {
      name: "分钟",
      unit: step,
      min: 0,
      max: 60 / step - 1,
      selected: minute,
      text: (n) => pad(n * step),
      change: (n) => pad(hour) + ":" + pad(n * step),
    },
  ];
}

export function optionsFor(column: Column) {
  return [-2, -1, 0, 1, 2].map((offset) => {
    const n = column.selected + offset;
    return { offset, text: n < column.min || n > column.max ? "" : column.text(n) };
  });
}

export function attachWheel(el: HTMLElement, read: () => Column, update: (value: string) => void) {
  const events = new AbortController();
  const { signal } = events;
  const select = (n: number) => {
    const col = read();
    const next = clamp(n, col.min, col.max);
    if (next !== col.selected) update(col.change(next));
  };
  let drag: { id: number; y: number; start: number; moved: boolean } | undefined;
  let accumulated = 0,
    lastWheel = 0;
  el.addEventListener(
    "keydown",
    (event) => {
      const { min, max, selected } = read();
      const values: Record<string, number> = {
        ArrowUp: selected - 1,
        ArrowDown: selected + 1,
        Home: min,
        End: max,
        PageUp: selected - 5,
        PageDown: selected + 5,
      };
      const next = values[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
    },
    { signal },
  );
  el.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      if (event.timeStamp - lastWheel > 160 || event.deltaY * accumulated < 0) accumulated = 0;
      lastWheel = event.timeStamp;
      accumulated += event.deltaY * (event.deltaMode ? 36 : 1);
      if (Math.abs(accumulated) >= 32) {
        select(read().selected + Math.sign(accumulated));
        accumulated = 0;
      }
    },
    { passive: false, signal },
  );
  const row = () => el.getBoundingClientRect().height / 5 || 40;
  el.addEventListener(
    "pointerdown",
    (event) => {
      if (drag || event.button !== 0 || event.isPrimary === false) return;
      el.focus({ preventScroll: true });
      el.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, y: event.clientY, start: read().selected, moved: false };
      el.dataset.dragging = "";
    },
    { signal },
  );
  el.addEventListener(
    "pointermove",
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const distance = event.clientY - drag.y;
      if (Math.abs(distance) > 5) drag.moved = true;
      const steps = Math.round(distance / row());
      select(drag.start - steps);
      el.style.setProperty("--tg-drift", (distance / row() - steps) * 100 + "%");
    },
    { signal },
  );
  function end(event?: PointerEvent) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    if (event?.type === "pointerup" && !drag.moved) {
      const offset = Math.floor((event.clientY - el.getBoundingClientRect().top) / row()) - 2;
      if (Math.abs(offset) <= 2) select(drag.start + offset);
    }
    drag = undefined;
    delete el.dataset.dragging;
    el.style.removeProperty("--tg-drift");
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    el.addEventListener(type, end, { signal });
  window.addEventListener("blur", () => end(), { signal });
  return () => events.abort();
}
