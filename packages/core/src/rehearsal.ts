import { findBackdrop, onBackdropChange } from "./backdrop";
import { onPress, unseen, whenCalm } from "./lens";
import { onThemeChange } from "./material-observer";

const line: Array<() => void> = [];
let turn: (() => void) | null = null;
const pass = (from: () => void): void => {
  if (turn !== from) return;
  turn = null;
  line.shift()?.();
};

const SETTLE = 300;
const SETTLED = 2400;

const rehearsed = new Map<string, number>();
const marks = new WeakMap<Element, number>();
let marking = 0;

export function kindOf(control: HTMLElement, lens: Element = control): string {
  const behind = findBackdrop(control);
  if (behind && !marks.has(behind)) marks.set(behind, ++marking);
  const box = control.getBoundingClientRect();
  const scaled = (drawn: number, laid: number) => (laid ? (drawn / laid).toFixed(1) : "1.0");
  return [
    control.className,
    control.dataset.variant ?? "",
    "destructive" in control.dataset ? "destructive" : "",
    "tint" in control.dataset ? control.style.getPropertyValue("--lg-tint") : "",
    control.closest<HTMLElement>("[data-theme]")?.dataset.theme ?? "",
    Math.round(lens.getBoundingClientRect().height),
    scaled(box.width, control.offsetWidth),
    scaled(box.height, control.offsetHeight),
    behind ? marks.get(behind) : 0,
  ].join("|");
}

export type Rehearsal = (() => void) & { retry(): void };

export function rehearsing(
  run: (done: (drew?: boolean) => void) => void,
  end: () => void,
  kind: () => string,
  control?: Element | null,
): Rehearsal {
  let cancel = (): void => {};
  let wait = 0;
  let settle = SETTLE;
  let changed = -Infinity;
  let settling = false;
  let stood: string | null = null;
  let running = false;
  const stand = (of: string) => {
    stood = of;
    rehearsed.set(of, (rehearsed.get(of) ?? 0) + 1);
  };
  const leave = () => {
    if (stood === null) return;
    const left = rehearsed.get(stood)! - 1;
    if (left) rehearsed.set(stood, left);
    else rehearsed.delete(stood);
    stood = null;
  };
  const go = () => {
    turn = go;
    cancel = whenCalm(() => {
      const of = kind();
      if (rehearsed.has(of)) {
        stand(of);
        return pass(go);
      }
      running = true;
      run((drew) => {
        running = false;
        if (drew) stand(of);
        pass(go);
      });
    });
  };
  const queue = () => {
    settling = false;
    if (turn) line.push(go);
    else go();
  };
  const off = () => {
    running = false;
    clearTimeout(wait);
    cancel();
    end();
    const at = line.indexOf(go);
    if (at >= 0) line.splice(at, 1);
    pass(go);
  };
  const again = () => {
    off();
    leave();
    const now = performance.now();
    if (!settling) settle = now - changed > 4 * SETTLED ? SETTLE : Math.min(settle * 2, SETTLED);
    changed = now;
    settling = true;
    wait = window.setTimeout(queue, settle);
  };
  const shown = () => document.hidden || again();
  document.addEventListener("visibilitychange", shown);
  const pressed = () => {
    if (!running) return;
    off();
    queue();
  };
  const stops = [onBackdropChange(again), onThemeChange(again), onPress(pressed)];
  queue();
  let stopped = false;
  const stop = () => {
    stopped = true;
    off();
    leave();
    document.removeEventListener("visibilitychange", shown);
    stops.forEach((stop) => stop());
  };
  const retry = () => {
    if (stopped || stood !== null || settling || turn === go || line.includes(go)) return;
    queue();
  };
  if (control && typeof ResizeObserver !== "undefined") {
    let was = !unseen(control);
    const laid = new ResizeObserver(() => {
      const now = !unseen(control);
      if (now && !was) retry();
      was = now;
    });
    laid.observe(control);
    stops.push(() => laid.disconnect());
  }
  return Object.assign(stop, { retry });
}
