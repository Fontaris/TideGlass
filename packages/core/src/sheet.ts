import { createSpring } from "@tideglass/motion/spring";
import { AHEAD, hide, lock } from "./modal";

type SnapPoint = string | number;

const CLOSE = 0.25;
const FLICK = 0.4;
const SLOP = 4;
const SCROLL_LOCK = 100;
const SETTLE = [380, 39] as const;
const THROWN = [380, 31] as const;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

const band = (past: number, room: number): number => (1 - 1 / ((past * 0.55) / room + 1)) * room;

export interface SheetState {
  open: boolean;
  snapPoints: SnapPoint[] | undefined;
  activeSnapPoint: SnapPoint | null | undefined;
  setActiveSnapPoint: ((snapPoint: SnapPoint | null) => void) | undefined;
  dismissible: boolean;
  fadeFromIndex: number | undefined;
  ask(open: boolean): void;
  left(): void;
  drawn(): void;
}

export interface SheetController {
  settle(): void;
  next(): void;
}

export function attachSheet(
  root: HTMLDialogElement,
  panel: HTMLElement,
  scrim: HTMLElement,
  latest: { current: SheetState },
  sheet: { current: SheetController | null },
  ahead: boolean,
): () => void {
  if (!ahead && !root.open) {
    const grabber = panel.querySelector<HTMLButtonElement>(":scope > button.lg-sheet-handle");
    if (grabber) grabber.disabled = true;
    root.showModal();
    if (grabber) grabber.disabled = false;
  }

  let rests = [0];
  let closed = 0;
  let at = 0;
  let y = 0;
  let leaving = false;
  let gone = false;

  const measure = () => {
    const { snapPoints, activeSnapPoint } = latest.current;
    const heights = snapPoints?.length
      ? snapPoints.map((point) => (typeof point === "number" ? point * window.innerHeight : parseFloat(point)))
      : null;
    panel.style.height = "";
    const below = Math.max(0, panel.offsetTop + panel.offsetHeight - root.clientHeight);
    panel.style.height = heights ? `${Math.max(...heights) + below}px` : "";
    const height = panel.offsetHeight - below;
    rests = heights ? heights.map((visible) => Math.max(0, height - visible)) : [0];
    closed = root.clientHeight - panel.offsetTop + 48;
    const chosen = snapPoints && activeSnapPoint != null ? snapPoints.indexOf(activeSnapPoint) : -1;
    if (chosen >= 0) at = chosen;
    at = Math.min(at, rests.length - 1);
  };

  const paint = (value: number) => {
    y = value;
    panel.style.transform = `translateY(${value}px)`;
    const from = Math.min(latest.current.fadeFromIndex ?? rests.length - 1, rests.length - 1);
    const [clear, dim] = from > 0 ? [rests[from - 1]!, rests[from]!] : [closed, rests[0]!];
    scrim.style.opacity = String(clamp((clear - value) / Math.max(1, clear - dim)));
    if (leaving && value >= closed - 8 && !gone) {
      gone = true;
      if (root.open) root.close();
      latest.current.left();
    }
  };

  if (ahead) {
    const show = hide(root);
    measure();
    let step = 0;
    let frame = requestAnimationFrame(function next() {
      if (step === AHEAD) return latest.current.drawn();
      paint(closed + (rests[at]! - closed) * (++step / AHEAD));
      frame = requestAnimationFrame(next);
    });
    return () => {
      cancelAnimationFrame(frame);
      show();
    };
  }

  const release = lock();
  const spring = createSpring(0, ...SETTLE, paint);

  const rest = (velocity?: number) => {
    const top = at === rests.length - 1;
    if (top) panel.dataset.top = "";
    else delete panel.dataset.top;
    const [stiffness, damping] = velocity === undefined ? SETTLE : THROWN;
    spring.tune(stiffness, damping);
    spring.set(rests[at]!, false, velocity);
  };
  let drag: {
    id: number;
    from: number;
    start: number;
    held: boolean;
    trail: [number, number][];
    under: Element[];
  } | null = null;
  let scrolledAt = -Infinity;
  const settle = (velocity?: number) => {
    leaving = !latest.current.open;
    if (drag?.held) return;
    if (!leaving) return rest(velocity);
    spring.tune(...SETTLE);
    spring.set(closed, false, velocity);
  };
  sheet.current = {
    settle: () => (measure(), settle()),
    next() {
      if (leaving || rests.length < 2) return;
      at = (at + 1) % rests.length;
      rest();
      const { snapPoints, setActiveSnapPoint } = latest.current;
      setActiveSnapPoint?.(snapPoints?.[at] ?? null);
    },
  };

  measure();
  spring.set(closed, true);
  settle();

  let size = panel.offsetHeight;
  const fit = () => {
    const resting = y === (leaving ? closed : rests[at]);
    measure();
    if (!drag?.held) spring.set(leaving ? closed : rests[at]!, resting);
  };
  window.addEventListener("resize", fit);
  const sized = new ResizeObserver(() => {
    if (panel.offsetHeight === size) return;
    size = panel.offsetHeight;
    fit();
  });
  sized.observe(panel);

  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || gone) return;
    const target = event.target as Element;
    if (target.closest("input, textarea, select, [contenteditable], [data-lg-no-drag]")) return;
    const under: Element[] = [];
    if (event.pointerType !== "mouse") {
      for (let box: Element | null = target; box && box !== panel; box = box.parentElement) {
        if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) under.push(box);
      }
    }
    drag = { id: event.pointerId, from: y, start: event.clientY, held: false, trail: [], under };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
  const held = (event: DragEvent) => {
    if (drag) event.preventDefault();
  };
  const unfollow = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
  };

  const claim = (clientY: number, time: number): boolean => {
    if (!drag) return false;
    if (drag.held) return true;
    const by = clientY - drag.start;
    if (Math.abs(by) < SLOP) return false;
    if (drag.under.length) {
      const down = by > 0 && drag.under.every((box) => box.scrollTop <= 0) && time - scrolledAt > SCROLL_LOCK;
      if (!down) {
        drag = null;
        unfollow();
        return false;
      }
    }
    drag.held = true;
    drag.start += Math.sign(by) * SLOP;
    drag.from = y;
    spring.stop();
    if (leaving) {
      leaving = false;
      latest.current.ask(true);
    }
    panel.setPointerCapture(drag.id);
    panel.dataset.dragging = "";
    getSelection()?.removeAllRanges();
    return true;
  };

  const move = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!claim(event.clientY, event.timeStamp) || !drag) return;
    const top = rests[rests.length - 1]!;
    const low = rests[0]!;
    const room = Math.max(1, panel.offsetHeight);
    let next = drag.from + event.clientY - drag.start;
    if (next < top) next = top - band(top - next, room);
    else if (!latest.current.dismissible && next > low) next = low + band(next - low, room);
    drag.trail.push([event.timeStamp, event.clientY]);
    if (drag.trail.length > 6) drag.trail.shift();
    spring.set(next, true);
  };

  const end = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { held, trail } = drag;
    drag = null;
    unfollow();
    if (!held) return;
    delete panel.dataset.dragging;
    if (panel.hasPointerCapture(event.pointerId)) panel.releasePointerCapture(event.pointerId);
    const swallow = (click: Event) => click.stopPropagation();
    panel.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => panel.removeEventListener("click", swallow, { capture: true }));

    const recent = trail.filter(([time]) => event.timeStamp - time <= 100);
    const [first, last] = [recent[0], recent[recent.length - 1]];
    const speed = first && last && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0;

    const { dismissible, snapPoints, setActiveSnapPoint } = latest.current;
    if (!latest.current.open) return settle(speed * 1000);
    const low = rests[0]!;
    let to: number | "closed";
    if (Math.abs(speed) > FLICK) {
      const places = rests.map((_, index) => index);
      const next =
        speed > 0
          ? places.filter((index) => rests[index]! > y + 1).pop()
          : places.find((index) => rests[index]! < y - 1);
      to = next ?? (speed < 0 ? rests.length - 1 : dismissible ? "closed" : 0);
    } else {
      to = rests.reduce(
        (nearest, place, index) => (Math.abs(place - y) < Math.abs(rests[nearest]! - y) ? index : nearest),
        0,
      );
      if (dismissible && y - low > CLOSE * (closed - low)) to = "closed";
    }
    if (to === "closed") {
      rest(speed * 1000);
      return latest.current.ask(false);
    }
    const moved = to !== at;
    at = to;
    rest(speed * 1000);
    if (moved) setActiveSnapPoint?.(snapPoints?.[at] ?? null);
  };

  const touch = (event: TouchEvent) => {
    const finger = event.changedTouches[0];
    if (finger && claim(finger.clientY, event.timeStamp) && event.cancelable) event.preventDefault();
  };
  const scrolled = (event: Event) => {
    scrolledAt = event.timeStamp;
  };

  const cancel = (event: Event) => {
    event.preventDefault();
    if (latest.current.dismissible && latest.current.open) latest.current.ask(false);
  };
  const shut = () => {
    if (gone || root.open) return;
    gone = true;
    if (latest.current.open) latest.current.ask(false);
    latest.current.left();
  };
  const outside = () => latest.current.dismissible && latest.current.open && latest.current.ask(false);

  panel.addEventListener("pointerdown", down);
  panel.addEventListener("touchmove", touch, { passive: false });
  panel.addEventListener("scroll", scrolled, { capture: true, passive: true });
  panel.addEventListener("dragstart", held);
  root.addEventListener("cancel", cancel);
  root.addEventListener("close", shut);
  scrim.addEventListener("click", outside);

  return () => {
    sheet.current = null;
    gone = true;
    spring.stop();
    sized.disconnect();
    window.removeEventListener("resize", fit);
    panel.removeEventListener("pointerdown", down);
    panel.removeEventListener("touchmove", touch);
    panel.removeEventListener("scroll", scrolled, { capture: true });
    panel.removeEventListener("dragstart", held);
    unfollow();
    root.removeEventListener("cancel", cancel);
    root.removeEventListener("close", shut);
    scrim.removeEventListener("click", outside);
    release();
    if (root.open) root.close();
  };
}
