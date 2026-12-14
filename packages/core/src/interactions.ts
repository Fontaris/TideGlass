import { prefersReducedMotion } from "@tideglass/motion/spring";
import { disturb } from "./surface-waves";
export function attachHold(button: HTMLButtonElement, delay: number, expand: () => void, tap: () => void) {
  const events = new AbortController(),
    { signal } = events;
  let timer: number | undefined;
  let press: { x: number; y: number; id: number } | undefined;
  let suppress = false;
  function cancel() {
    if (press) suppress = true;
    press = undefined;
    clearTimeout(timer);
    delete button.dataset.holding;
  }
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      cancel();
      suppress = false;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      button.setPointerCapture(e.pointerId);
      button.dataset.holding = "";
      timer = window.setTimeout(
        () => {
          cancel();
          expand();
        },
        Math.max(200, delay),
      );
    },
    { signal },
  );
  button.addEventListener(
    "pointermove",
    (e) => {
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancel();
    },
    { signal },
  );
  button.addEventListener(
    "pointerup",
    (e) => {
      if (press?.id !== e.pointerId) return;
      press = undefined;
      cancel();
    },
    { signal },
  );
  button.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  button.addEventListener(
    "click",
    (e) => {
      if (!suppress || e.detail === 0) tap();
      suppress = false;
    },
    { signal },
  );
  for (const name of ["pointercancel", "lostpointercapture", "blur"]) button.addEventListener(name, cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
  return () => {
    cancel();
    events.abort();
  };
}

export function attachRefresh(view: HTMLElement, busy: () => boolean, refresh: () => void) {
  const events = new AbortController(),
    { signal } = events;
  const threshold = 62;
  const surface = view.closest<HTMLElement>(".tg-refresh");
  let wasBusy = surface?.getAttribute("aria-busy") === "true";
  const activity =
    surface &&
    new MutationObserver(() => {
      const next = surface.getAttribute("aria-busy") === "true";
      if (wasBusy && !next) disturb(surface, 0.5, 0.12);
      wasBusy = next;
    });
  if (surface) activity?.observe(surface, { attributes: true, attributeFilter: ["aria-busy"] });
  signal.addEventListener("abort", () => activity?.disconnect(), { once: true });
  let start: { x: number; y: number; id: number } | undefined;
  let distance = 0;
  const reset = () => {
    start = undefined;
    distance = 0;
    delete view.dataset.pulling;
    delete view.dataset.armed;
    view.style.removeProperty("--tg-pull");
    view.style.removeProperty("--tg-charge");
  };
  const begin = (x: number, y: number, id: number, target: EventTarget | null) => {
    if (busy() || start || view.scrollTop > 0) return;
    if (target instanceof Element && target.closest("button,a,input,textarea,select,[contenteditable]")) return;
    start = { x, y, id };
  };
  const move = (x: number, y: number, id: number) => {
    if (!start || start.id !== id) return false;
    const dy = y - start.y;
    if (busy() || view.scrollTop > 0 || dy < 0 || Math.abs(x - start.x) > Math.max(10, dy)) {
      reset();
      return false;
    }
    if (dy < 4 && !distance) return false;
    distance = Math.min(92, dy * 0.68);
    view.dataset.pulling = "";
    view.toggleAttribute("data-armed", distance >= threshold);
    view.style.setProperty("--tg-pull", distance + "px");
    view.style.setProperty("--tg-charge", String(Math.min(1, distance / threshold)));
    return true;
  };
  const release = (id: number) => {
    if (!start || id !== start.id) return;
    const ready = distance >= threshold && !busy() && view.scrollTop <= 0;
    reset();
    if (ready) refresh();
  };
  view.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      begin(e.clientX, e.clientY, e.pointerId, e.target);
      if (start) view.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  view.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "touch") move(e.clientX, e.clientY, e.pointerId);
    },
    { signal },
  );
  view.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType !== "touch") release(e.pointerId);
    },
    { signal },
  );
  for (const name of ["pointercancel", "lostpointercapture"] as const)
    view.addEventListener(
      name,
      (e) => {
        if (e.pointerType !== "touch") reset();
      },
      { signal },
    );
  view.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      if (t && e.touches.length === 1) begin(t.clientX, t.clientY, t.identifier, e.target);
      else reset();
    },
    { signal, passive: true },
  );
  view.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (t && move(t.clientX, t.clientY, t.identifier) && e.cancelable) e.preventDefault();
    },
    { signal, passive: false },
  );
  view.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches[0];
      if (t) release(t.identifier);
    },
    { signal },
  );
  view.addEventListener("touchcancel", reset, { signal });
  window.addEventListener("blur", reset, { signal });
  return () => {
    reset();
    events.abort();
  };
}

export function noticeQueue(messages: readonly string[]) {
  return [...new Set(messages.filter((text) => text.trim().length > 0))];
}

export function noticeTimer(node: HTMLElement, duration: number, dismiss: () => void) {
  let remaining = duration,
    started = 0,
    timer: number | undefined;
  let hover = node.matches(":hover"),
    focus = node.contains(document.activeElement);
  const events = new AbortController(),
    { signal } = events;
  let exit: Animation | undefined;
  function leave() {
    if (signal.aborted) return;
    events.abort();
    clearTimeout(timer);
    const card = node.matches(".tg-notice") ? node : node.querySelector<HTMLElement>(".tg-notice");
    if (!card?.offsetWidth || !card.animate || document.hidden || prefersReducedMotion()) return dismiss();
    exit = card.animate(
      [
        { transform: "translateY(0) scale(1)", opacity: 1 },
        { transform: "translateY(2px) scale(1.028,.94)", opacity: 1, offset: 0.25 },
        { transform: "translateY(-16px) scale(.68,.50)", opacity: 0 },
      ],
      { duration: 235, easing: "cubic-bezier(.32,.02,.42,1)" },
    );
    exit.onfinish = dismiss;
  }
  node.addEventListener(
    "click",
    (e) => {
      if (e.target instanceof Element && e.target.closest("[data-tg-dismiss]")) leave();
    },
    { signal },
  );
  function sync() {
    if (duration <= 0) return;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
      remaining -= Date.now() - started;
    }
    if (hover || focus || document.hidden) return;
    started = Date.now();
    timer = window.setTimeout(leave, Math.max(0, remaining));
  }
  node.addEventListener(
    "mouseenter",
    () => {
      hover = true;
      sync();
    },
    { signal },
  );
  node.addEventListener(
    "mouseleave",
    () => {
      hover = false;
      sync();
    },
    { signal },
  );
  node.addEventListener(
    "focusin",
    () => {
      focus = true;
      sync();
    },
    { signal },
  );
  node.addEventListener(
    "focusout",
    () => {
      focus = false;
      sync();
    },
    { signal },
  );
  document.addEventListener("visibilitychange", sync, { signal });
  sync();
  return () => {
    if (exit) {
      exit.onfinish = null;
      exit.cancel();
    }
    events.abort();
    clearTimeout(timer);
  };
}
