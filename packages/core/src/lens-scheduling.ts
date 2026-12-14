import { springing, within } from "@tideglass/motion/spring";

export function whenIdle(callback: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const handle = requestIdleCallback(callback, { timeout: 500 });
    return () => cancelIdleCallback(handle);
  }
  const handle = setTimeout(callback, 50);
  return () => clearTimeout(handle);
}

let touched = -Infinity;
let held = false;
let listening = false;
const pressing = new Set<() => void>();
const releasing = new Set<() => void>();
const touch = () => {
  touched = Date.now();
};
const listen = () => {
  if (listening) return;
  listening = true;
  const options = { capture: true, passive: true };
  for (const type of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(type, touch, options);
  window.addEventListener(
    "pointerdown",
    () => {
      held = true;
      for (const pressed of [...pressing]) pressed();
    },
    options,
  );
  const release = () => {
    if (!held) return;
    held = false;
    for (const released of [...releasing]) released();
  };
  for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, release, options);
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.buttons) {
        held = true;
        touch();
      } else release();
    },
    options,
  );
};

export function onPress(callback: () => void): () => void {
  listen();
  pressing.add(callback);
  return () => void pressing.delete(callback);
}

const CALM = 600;
const PATIENCE = 4000;

export function whenCalm(callback: () => void): () => void {
  listen();
  let since = Date.now();
  let cancel = (): void => {};
  let timer = 0;
  const check = () => {
    if (held) {
      const released = () => {
        releasing.delete(released);
        since = Date.now();
        check();
      };
      releasing.add(released);
      cancel = () => void releasing.delete(released);
      return;
    }
    if ((within(touched, CALM) || springing()) && within(since, PATIENCE)) {
      timer = window.setTimeout(check, 100);
      return;
    }
    cancel = whenIdle(callback);
  };
  check();
  return () => {
    clearTimeout(timer);
    cancel();
  };
}

function whenShown(callback: () => void): () => void {
  let cancel = (): void => {};
  const start = () => {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", start);
    cancel = whenIdle(callback);
  };
  document.addEventListener("visibilitychange", start);
  start();
  return () => {
    document.removeEventListener("visibilitychange", start);
    cancel();
  };
}

export const quiet = (): boolean =>
  document.hidden ||
  matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more), (prefers-reduced-motion: reduce)")
    .matches;

export const unseen = (control: Element): boolean => !control.getClientRects().length;

const over = (control: HTMLElement): string => {
  const style = getComputedStyle(control);
  const edge = (side: "Top" | "Right" | "Bottom" | "Left") => parseFloat(style[`border${side}Width`]) || 0;
  return (
    `position:absolute;inset:${-edge("Top")}px auto auto ${-edge("Left")}px;box-sizing:border-box;` +
    `width:calc(100% + ${edge("Left") + edge("Right")}px);height:calc(100% + ${edge("Top") + edge("Bottom")}px);` +
    `margin:0;opacity:0.01;pointer-events:none`
  );
};

const HOOKS = ["data-testid", "data-test-id", "data-test", "data-cy", "data-qa"];

export function understudy(control: HTMLElement): HTMLElement {
  const copy = control.cloneNode(true) as HTMLElement;
  for (const named of [copy, ...copy.querySelectorAll("*")]) {
    for (const name of ["id", "role", "name", ...HOOKS]) named.removeAttribute(name);
  }
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText += `;${over(control)}`;
  control.append(copy);
  return copy;
}

export function liftAhead(lift: (amount: number) => void, held: () => boolean): () => void {
  let frames = 0;
  const cancel = whenShown(() => {
    if (held() || quiet()) return;
    frames = 4;
    lift(0.02);
    const next = () => {
      if (!frames) return;
      if (--frames) return void requestAnimationFrame(next);
      if (!held()) lift(0);
    };
    requestAnimationFrame(next);
  });
  return () => {
    cancel();
    frames = 0;
  };
}
