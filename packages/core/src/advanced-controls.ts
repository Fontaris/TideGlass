/** Shared, framework-independent contracts for profile, rating and number controls. */
export interface AvatarItem {
  name: string;
  src?: string;
  fallback?: string;
}

export function avatarInitials(name: string): string {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return "?";
  return (
    words.length > 1
      ? Array.from(words[0]!)[0]! + Array.from(words.at(-1)!)[0]!
      : Array.from(words[0]!).slice(0, 2).join("")
  ).toLocaleUpperCase();
}

export function ratingLimit(max: number): number {
  return Number.isFinite(max) ? Math.max(1, Math.min(20, Math.round(max))) : 5;
}

export function ratingValue(value: number, max: number): number {
  return Number.isFinite(value) ? Math.min(ratingLimit(max), Math.max(0, Math.round(value))) : 0;
}

export function nextRating(key: string, current: number, max: number, rtl = false): number | undefined {
  const limit = ratingLimit(max);
  if (key === "Home") return 1;
  if (key === "End") return limit;
  const delta =
    key === "ArrowUp" || (rtl ? key === "ArrowLeft" : key === "ArrowRight")
      ? 1
      : key === "ArrowDown" || (rtl ? key === "ArrowRight" : key === "ArrowLeft")
        ? -1
        : 0;
  return delta ? ((Math.max(1, current) - 1 + delta + limit) % limit) + 1 : undefined;
}

export function numberBounds(min: number, max: number): [number, number] {
  const lower = Number.isFinite(min) ? min : -Infinity;
  const upper = Number.isFinite(max) ? max : Infinity;
  return [lower, Math.max(lower, upper)];
}

export function clampNumber(value: number, min: number, max: number): number {
  const [lower, upper] = numberBounds(min, max);
  return Math.min(upper, Math.max(lower, Number.isFinite(value) ? value : 0));
}

export function parseNumberDraft(draft: string): number | undefined {
  if (draft.trim() === "") return undefined;
  const n = Number(draft);
  return Number.isFinite(n) ? n : undefined;
}

/** Round only arithmetic noise; do not round a typed value to the step grid. */
export function stepNumber(value: number, step: number, direction: 1 | -1, min: number, max: number): number {
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const next = Number((value + direction * increment).toPrecision(15));
  return clampNumber(next, min, max);
}

export const ratingStarPath =
  "m12 2.4 2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.42l-5.88 3.09 1.12-6.55-4.76-4.64 6.58-.96L12 2.4Z";

interface HoverCardController {
  open(): boolean;
  setOpen(value: boolean): void;
  disabled(): boolean;
  openDelay(): number;
  closeDelay(): number;
}

/** Keeps pointer, focus, dismissal and touch handling identical in React and Vue. */
export function attachHoverCard(root: HTMLElement, trigger: HTMLButtonElement, state: HoverCardController): () => void {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view) return () => {};
  let timer: number | undefined;
  let pointerInside = false;
  let lastPointer = "";
  let suppressFocus = false;
  const clear = () => {
    if (timer !== undefined) view.clearTimeout(timer);
    timer = undefined;
  };
  const set = (open: boolean) => {
    if (open && state.disabled()) return;
    if (open !== state.open()) state.setOpen(open);
  };
  const later = (open: boolean, delay: number) => {
    clear();
    timer = view.setTimeout(
      () => {
        timer = undefined;
        if (!open && root.contains(doc.activeElement)) return;
        set(open);
      },
      Math.min(2000, Math.max(0, Number.isFinite(delay) ? delay : 0)),
    );
  };
  const enter = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointerInside = true;
    later(true, state.openDelay());
  };
  const leave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointerInside = false;
    later(false, state.closeDelay());
  };
  const pointerdown = (event: PointerEvent) => {
    lastPointer = event.pointerType;
    clear();
  };
  const click = () => {
    clear();
    if (lastPointer === "touch") set(!state.open());
    else set(true);
    lastPointer = "";
  };
  const focus = () => {
    if (suppressFocus || lastPointer === "touch") return;
    clear();
    set(true);
  };
  const blur = (event: FocusEvent) => {
    if (!root.contains(event.relatedTarget as Node | null) && !pointerInside) later(false, state.closeDelay());
  };
  const cancelPointer = () => {
    lastPointer = "";
  };
  const outside = (event: PointerEvent) => {
    if (root.contains(event.target as Node)) return;
    clear();
    set(false);
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !state.open()) return;
    event.preventDefault();
    event.stopPropagation();
    clear();
    suppressFocus = true;
    set(false);
    if (root.contains(doc.activeElement)) trigger.focus();
    suppressFocus = false;
  };
  root.addEventListener("pointerenter", enter);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("focusin", focus);
  root.addEventListener("focusout", blur);
  root.addEventListener("keydown", escape);
  trigger.addEventListener("pointerdown", pointerdown);
  trigger.addEventListener("click", click);
  trigger.addEventListener("pointercancel", cancelPointer);
  doc.addEventListener("pointerdown", outside);
  return () => {
    clear();
    root.removeEventListener("pointerenter", enter);
    root.removeEventListener("pointerleave", leave);
    root.removeEventListener("focusin", focus);
    root.removeEventListener("focusout", blur);
    root.removeEventListener("keydown", escape);
    trigger.removeEventListener("pointerdown", pointerdown);
    trigger.removeEventListener("click", click);
    trigger.removeEventListener("pointercancel", cancelPointer);
    doc.removeEventListener("pointerdown", outside);
  };
}

/** Position the visible body near its trigger while keeping it inside the viewport. */
export function positionHoverCard(root: HTMLElement): () => void {
  const body = root.querySelector<HTMLElement>(".tg-hover-card-body");
  const view = root.ownerDocument.defaultView;
  if (!body || !view) return () => {};
  const measure = () => {
    const rootRect = root.getBoundingClientRect();
    const width = body.offsetWidth;
    const margin = 12;
    const viewportWidth = root.ownerDocument.documentElement.clientWidth || view.innerWidth;
    body.style.setProperty(
      "--tg-hover-shift",
      `${Math.max(margin - (rootRect.left + rootRect.width / 2 - width / 2), Math.min(0, viewportWidth - margin - (rootRect.left + rootRect.width / 2 + width / 2)))}px`,
    );
    const above = rootRect.top;
    const below = view.innerHeight - rootRect.bottom;
    const preferTop = root.dataset.side === "top";
    const top = preferTop ? body.offsetHeight <= above || above >= below : body.offsetHeight > below && above > below;
    body.dataset.placement = top ? "top" : "bottom";
  };
  measure();
  view.addEventListener("resize", measure);
  view.addEventListener("scroll", measure, { capture: true, passive: true });
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
  observer?.observe(body);
  return () => {
    view.removeEventListener("resize", measure);
    view.removeEventListener("scroll", measure, true);
    observer?.disconnect();
  };
}
