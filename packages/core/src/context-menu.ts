import { listen, plateOf, type MenuCard } from "./menu";
import { menuOpen } from "@tideglass/motion/tide";
import { floatingMaterial } from "./floating-material";
import { bindContextKeys } from "./mobile";
import { createSpring } from "@tideglass/motion/spring";

const STEPS = 12;
const EDGE = 8;
const HOLD = 500;
const STRAY = 10;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

type OpenAt = (x: number, y: number, keys?: boolean) => void;

export function bindContextHold(
  area: HTMLElement,
  card: () => HTMLElement | null,
  held: { current: number },
  pressed: { current: Element | null },
  openAt: OpenAt,
) {
  const stopKeys = bindContextKeys(area, openAt);
  let timer = 0;
  let from = { x: 0, y: 0 };
  const cancel = () => clearTimeout(timer);
  const down = (event: PointerEvent) => {
    cancel();
    held.current = -Infinity;
    pressed.current = document.activeElement;
    if (event.button !== 0 || !event.isPrimary || card()?.contains(event.target as Node)) return;
    from = { x: event.clientX, y: event.clientY };
    timer = window.setTimeout(() => {
      held.current = performance.now();
      openAt(from.x, from.y);
    }, HOLD);
  };
  const move = (event: PointerEvent) => {
    if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > STRAY) cancel();
  };
  const click = (event: MouseEvent) => {
    if (performance.now() - held.current > 1500 || card()?.contains(event.target as Node)) return;
    held.current = -Infinity;
    event.preventDefault();
    event.stopPropagation();
  };
  area.addEventListener("pointerdown", down);
  area.addEventListener("pointermove", move);
  area.addEventListener("pointerleave", cancel);
  area.addEventListener("pointerup", cancel);
  area.addEventListener("pointercancel", cancel);
  area.addEventListener("click", click, true);
  return () => {
    cancel();
    stopKeys();
    area.removeEventListener("pointerdown", down);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerleave", cancel);
    area.removeEventListener("pointerup", cancel);
    area.removeEventListener("pointercancel", cancel);
    area.removeEventListener("click", click, true);
  };
}

export function requestContextMenu(
  event: MouseEvent,
  area: HTMLElement,
  card: HTMLElement | null,
  heldAt: number,
  openAt: OpenAt,
) {
  event.preventDefault();
  if (card?.contains(event.target as Node)) return;
  if (performance.now() - heldAt < 1000) return;
  const pointer = (event as Partial<PointerEvent>).pointerType;
  const keys = event.button !== 2 && !event.ctrlKey && pointer !== "mouse" && pointer !== "touch" && pointer !== "pen";
  if (keys) {
    const focused = document.activeElement;
    const box = (focused && area.contains(focused) ? focused : area).getBoundingClientRect();
    openAt(box.left + Math.min(box.width / 2, 24), box.top + Math.min(box.height / 2, 24), true);
  } else {
    openAt(event.clientX, event.clientY);
  }
}

interface ContextCard extends MenuCard {
  anchor: HTMLElement;
  point: { x: number; y: number; keys: boolean };
  placed?: { left: number; top: number };
  before: Element | null;
}

export function attachContextMenu({
  card,
  surface,
  content,
  plate,
  anchor,
  point,
  before,
  placed,
  ahead,
  springRef,
  itemAt,
  setPhase,
}: ContextCard) {
  const highlight = plateOf(card, plate);
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  const seed = Math.min(2 * radius, width, height);

  let leaving = false;
  let heldOpen = 1;
  let shown = 0;
  const spring = createSpring(0, ...menuOpen, (value) => {
    const fade = leaving ? clamp((value / heldOpen - 0.1) / 0.9) : 1;
    const t = leaving ? heldOpen : (shown = clamp(value));
    const settled = t === 1;
    const grown = t ** 1.45;
    const w = seed + (width - seed) * grown;
    const h = seed + (height - seed) * grown;
    const scale = Math.min(1, 0.85 + 0.195 * grown);
    card.style.transform =
      value > 1 ? `scale(${1 + (value - 1) * 0.38})` : fade === 1 ? "" : `scale(${0.96 + 0.04 * fade})`;
    surface.style.width = settled ? "" : `${w}px`;
    surface.style.height = settled ? "" : `${h}px`;
    surface.style.opacity = String(clamp(t / 0.08) * fade);
    content.style.opacity = String(clamp((t - 0.3) / 0.4) * fade);
    content.style.transform = settled ? "" : `scale(${scale})`;
    content.style.filter = settled || t < 0.3 ? "" : `blur(${6 * (1 - grown)}px)`;
    const across = Math.max(0, width - w / scale);
    const down = Math.max(0, height - h / scale);
    const [top, bottom] = card.dataset.y === "end" ? [down, 0] : [0, down];
    const [left, right] = card.dataset.x === "end" ? [across, 0] : [0, across];
    content.style.clipPath = settled
      ? ""
      : `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius / scale}px)`;
    if (leaving && !fade) setPhase((now) => (now === "leaving" ? "closed" : now));
  });
  spring.paint();

  if (ahead) {
    card.inert = true;
    const area = anchor.getBoundingClientRect();
    card.style.left = `${Math.max(0, Math.min(area.left, innerWidth - width))}px`;
    card.style.top = `${Math.max(0, Math.min(area.top, innerHeight - height))}px`;
    let step = 0;
    let frame = requestAnimationFrame(function next() {
      if (step === STEPS) return setPhase((now) => (now === "ahead" ? "closed" : now));
      spring.set(++step / STEPS, true);
      frame = requestAnimationFrame(next);
    });
    return () => {
      cancelAnimationFrame(frame);
      spring.stop();
    };
  }

  if (typeof card.showPopover === "function") {
    card.setAttribute("popover", "manual");
    try {
      card.showPopover();
    } catch {
      card.removeAttribute("popover");
    }
  }
  const { x, y, keys } = point;
  const back = x + width > innerWidth - EDGE && x - width >= EDGE;
  const up = y + height > innerHeight - EDGE && y - height >= EDGE;
  card.dataset.x = back ? "end" : "start";
  card.dataset.y = up ? "end" : "start";
  card.style.transformOrigin = `${back ? "100%" : "0"} ${up ? "100%" : "0"}`;
  const left = Math.max(EDGE, Math.min(back ? x - width : x, innerWidth - EDGE - width));
  const top = Math.max(EDGE, Math.min(up ? y - height : y, innerHeight - EDGE - height));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  if (placed) Object.assign(placed, { left, top });

  springRef.current = {
    ...spring,
    set(target, instant) {
      if (target === 0 && !leaving) heldOpen = Math.max(shown, 0.05);
      leaving = target === 0;
      if (leaving) spring.tune(900, 60);
      else spring.tune(...menuOpen);
      spring.set(target, instant);
    },
  };
  spring.set(1);
  ((keys && card.querySelector<HTMLElement>(".lg-menu-item:not(:disabled)")) || card).focus({ preventScroll: true });
  const opened = performance.now();

  const close = (restoreFocus = true) => {
    setPhase((now) => (now === "open" ? "leaving" : now));
    if (restoreFocus && before instanceof HTMLElement) before.focus({ preventScroll: true });
  };
  const choose = (index: number) => {
    const item = itemAt(index);
    if (!item || item === "separator") return;
    close();
    item.onSelect?.();
  };
  const unlisten = listen(card, highlight, { choose, close: () => close() });

  const released = (event: PointerEvent) => {
    if (event.button !== 2 || performance.now() - opened < 350) return;
    const row = (event.target as Element).closest<HTMLButtonElement>(".lg-menu-item");
    if (row && !row.disabled) choose(Number(row.dataset.index));
  };
  const outside = (event: Event) => {
    if (!(event.target instanceof Node && card.contains(event.target))) close(false);
  };
  const unbindMaterial = floatingMaterial(anchor, card);
  const away = () => close(false);
  card.addEventListener("pointerup", released);
  document.addEventListener("pointerdown", outside, true);
  addEventListener("scroll", outside, true);
  addEventListener("resize", away);
  addEventListener("blur", away);
  return () => {
    spring.stop();
    unlisten();
    unbindMaterial();
    springRef.current = null;
    card.removeEventListener("pointerup", released);
    document.removeEventListener("pointerdown", outside, true);
    removeEventListener("scroll", outside, true);
    removeEventListener("resize", away);
    removeEventListener("blur", away);
  };
}
