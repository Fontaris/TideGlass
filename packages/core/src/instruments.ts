import { rangeTravel } from "./rail-motion";
type Pair = [number, number];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
export function bounds(min = 0, max = 100, step = 1) {
  const low = Number.isFinite(min) ? min : 0,
    high = Number.isFinite(max) ? Math.max(low, max) : low;
  const stride = Number.isFinite(step) && step > 0 ? step : 1;
  function snap(n: number) {
    if (!Number.isFinite(n) || n <= low) return low;
    if (n >= high) return high;
    return clamp(Number((low + Math.round((n - low) / stride) * stride).toPrecision(13)), low, high);
  }
  function normalize(values: Pair): Pair {
    const a = snap(values[0]),
      b = snap(values[1]);
    return a > b ? [b, a] : [a, b];
  }
  function move(values: Pair, index: number, n: number): Pair {
    return index === 0 ? [Math.min(snap(n), values[1]), values[1]] : [values[0], Math.max(snap(n), values[0])];
  }
  return {
    low,
    high,
    stride,
    normalize,
    move,
    percent: (n: number) => ((n - low) / (high - low || 1)) * 100,
  };
}

function keyed(e: KeyboardEvent, value: number, start: number, end: number, step: number) {
  const options: Record<string, number> = {
    Home: start,
    End: end,
    ArrowLeft: value - step,
    ArrowDown: value - step,
    ArrowRight: value + step,
    ArrowUp: value + step,
    PageUp: value + 10 * step,
    PageDown: value - 10 * step,
  };
  if (!Object.hasOwn(options, e.key)) return;
  e.preventDefault();
  return options[e.key];
}

function drag(
  host: HTMLElement,
  signal: AbortSignal,
  start: (e: PointerEvent) => boolean,
  move: (e: PointerEvent) => void,
) {
  let active: number | undefined;
  const stop = () => {
    active = undefined;
    delete host.dataset.tracking;
  };
  host.addEventListener(
    "pointerdown",
    (e) => {
      if (active !== undefined || e.button !== 0 || e.isPrimary === false || !start(e)) return;
      active = e.pointerId;
      host.setPointerCapture?.(active);
      host.dataset.tracking = "";
      move(e);
    },
    { signal },
  );
  host.addEventListener(
    "pointermove",
    (e) => {
      if (active === e.pointerId) move(e);
    },
    { signal },
  );
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    host.addEventListener(name, stop, { signal });
  window.addEventListener("blur", stop, { signal });
}

type RangeState = {
  scale: ReturnType<typeof bounds>;
  values: Pair;
  disabled?: boolean;
  set: (n: Pair) => void;
};
export function attachRange(rail: HTMLElement, current: () => RangeState) {
  const ac = new AbortController(),
    { signal } = ac;
  const thumbs = rail.querySelectorAll<HTMLElement>('[role="slider"]');
  const stop = rangeTravel(rail, thumbs);
  signal.addEventListener("abort", stop, { once: true });
  let index = 0,
    offset = 0,
    joined = false;
  const point = (e: PointerEvent) => {
    const { low, high } = current().scale,
      box = rail.getBoundingClientRect();
    return low + clamp((e.clientX - box.left) / (box.width || 1), 0, 1) * (high - low);
  };
  function commit(i: number, n: number) {
    const { values, scale, set, disabled } = current();
    const next = scale.move(values, i, n);
    if (!disabled && (next[0] !== values[0] || next[1] !== values[1])) set(next);
  }
  thumbs.forEach((thumb, i) =>
    thumb.addEventListener(
      "keydown",
      (e) => {
        const { values, scale, disabled } = current();
        if (disabled) return;
        const n = keyed(e, values[i]!, scale.low, scale.high, scale.stride);
        if (n !== undefined) commit(i, n);
      },
      { signal },
    ),
  );
  drag(
    rail,
    signal,
    (e) => {
      const { values, disabled } = current();
      if (disabled) return false;
      const hit = Array.from(thumbs).findIndex((t) => t.contains(e.target as Node));
      const nearest = point(e) < (values[0] + values[1]) / 2 ? 0 : 1;
      joined = values[0] === values[1];
      index = hit < 0 || joined ? nearest : hit;
      offset = hit < 0 ? 0 : point(e) - values[index]!;
      thumbs[index]?.focus({ preventScroll: true });
      return true;
    },
    (e) => {
      const { values } = current(),
        x = point(e) - offset;
      if (joined && x !== values[0]) {
        index = x < values[0] ? 0 : 1;
        thumbs[index]?.focus({ preventScroll: true });
        joined = false;
      }
      commit(index, x);
    },
  );
  return () => ac.abort();
}

export function attachMerge(canvas: HTMLCanvasElement, read: () => number, change: (n: number) => void) {
  const host = canvas.parentElement!,
    ac = new AbortController(),
    { signal } = ac;
  let previous = 0,
    position = 0,
    side = 1;
  drag(
    host,
    signal,
    (e) => {
      const box = host.getBoundingClientRect();
      previous = e.clientX;
      position = read();
      side = e.clientX < box.left + box.width / 2 ? 1 : -1;
      host.focus({ preventScroll: true });
      return true;
    },
    (e) =>
      change(
        clamp(
          Math.round(
            position + (side * (e.clientX - previous) * 100) / (host.getBoundingClientRect().width * 0.3 || 1),
          ),
          0,
          100,
        ),
      ),
  );
  host.addEventListener(
    "keydown",
    (e) => {
      const n = keyed(e, read(), 0, 100, 5);
      if (n !== undefined) change(clamp(n, 0, 100));
    },
    { signal },
  );
  return () => ac.abort();
}

const durationOf = (n: number, max: number) => clamp(Math.round(Number.isFinite(n) ? n : 0), 0, max);
export function timerStart(duration = 90, max = 300) {
  const limit = Math.max(1, durationOf(max, 86400));
  const total = durationOf(duration, limit);
  return { total, remaining: total, limit, running: false, paused: false, done: false };
}
type TimerState = ReturnType<typeof timerStart>;
export function timeText(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    (seconds >= 3600 ? Math.floor(seconds / 3600) + ":" : "") +
    pad(Math.floor(seconds / 60) % 60) +
    ":" +
    pad(seconds % 60)
  );
}
export function attachTimer(
  ring: HTMLElement,
  initial: TimerState,
  publish: (s: TimerState) => void,
  finish: () => void,
) {
  const ac = new AbortController(),
    { signal } = ac;
  let state = initial,
    deadline = 0,
    timeout = 0,
    left = state.total * 1000;
  function set(next: Partial<TimerState>) {
    state = { ...state, ...next };
    publish(state);
  }
  function tick() {
    clearTimeout(timeout);
    if (!state.running) return;
    left = Math.max(0, deadline - Date.now());
    if (!left) {
      set({ remaining: 0, done: true, running: false });
      finish();
      return;
    }
    const remaining = Math.ceil(left / 1000);
    if (state.remaining !== remaining) set({ remaining });
    timeout = window.setTimeout(tick, left - (remaining - 1) * 1000);
  }
  function pick(seconds: number) {
    if (state.running) return;
    const total = durationOf(seconds, state.limit);
    left = total * 1000;
    set({ total, remaining: total, paused: false, done: false });
  }
  function toggle() {
    if (state.running) {
      tick();
      clearTimeout(timeout);
      if (state.running) set({ running: false, paused: true });
      return;
    }
    if (!state.total) return;
    if (!left) left = state.total * 1000;
    deadline = Date.now() + left;
    set({ running: true, paused: false, done: false });
    tick();
  }
  function reset() {
    clearTimeout(timeout);
    left = state.total * 1000;
    set({ running: false, paused: false, done: false, remaining: state.total });
  }
  ring.addEventListener(
    "keydown",
    (e) => {
      if (state.running) return;
      const n = keyed(e, state.remaining, 0, state.limit, 1);
      if (n !== undefined) pick(n);
    },
    { signal },
  );
  drag(
    ring,
    signal,
    () => !state.running,
    (e) => {
      const b = ring.getBoundingClientRect(),
        x = e.clientX - b.left - b.width / 2,
        y = e.clientY - b.top - b.height / 2;
      if (Math.hypot(x, y) < Math.min(b.width, b.height) * 0.22) return;
      const ratio = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
      pick((ratio === 0 ? 1 : ratio) * state.limit);
    },
  );
  document.addEventListener("visibilitychange", tick, { signal });
  publish(state);
  return {
    toggle,
    reset,
    dispose() {
      ac.abort();
      clearTimeout(timeout);
    },
  };
}
