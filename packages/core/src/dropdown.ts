import { listen, plateOf, type MenuCard } from "./menu";
import { menuOpen } from "@tideglass/motion/tide";
import { createSpring, type Spring } from "@tideglass/motion/spring";

const STEPS = 20;
const LIT = 16;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

const FALL = [
  0, 0.02, 0.07, 0.13, 0.21, 0.3, 0.38, 0.47, 0.56, 0.65, 0.73, 0.82, 0.89, 0.95, 0.99, 1, 0.98, 0.92, 0.78, 0.5, 0,
];
const INSET = [
  0, 0.07, 0.24, 0.46, 0.69, 0.88, 1, 0.98, 0.89, 0.8, 0.72, 0.64, 0.57, 0.52, 0.42, 0.31, 0.21, 0.1, 0, 0, 0,
];
const TILT = [0, 0.4, 0.8, 4.5, 9.5, 11.1, 10.1, 8.4, 6.8, 4.9, 2.9, 1.9, 1.1, 0.2, 0, 0, 0, 0, 0, 0, 0];
const LEAN = Math.max(...TILT);
const curve = (points: number[], at: number) => {
  const index = Math.min(points.length - 2, Math.floor(at * (points.length - 1)));
  return points[index]! + (points[index + 1]! - points[index]!) * (at * (points.length - 1) - index);
};

function rises(trigger: HTMLElement, height: number): boolean {
  const at = trigger.getBoundingClientRect();
  let top = 0;
  let bottom = innerHeight;
  for (let around = trigger.parentElement; around; around = around.parentElement) {
    const flow = getComputedStyle(around).overflowY;
    if (!flow || flow === "visible") continue;
    const rect = around.getBoundingClientRect();
    top = Math.max(top, rect.top);
    bottom = Math.min(bottom, rect.bottom);
  }
  const below = bottom - at.top - height;
  const above = at.bottom - height - top;
  return below < 8 && above > below;
}

interface Dropdown extends MenuCard {
  trigger: HTMLElement;
  glyph: HTMLElement;
}

export function attachDropdown({
  trigger,
  card,
  surface,
  glyph,
  content,
  plate,
  ahead,
  springRef,
  itemAt,
  setPhase,
}: Dropdown) {
  const from = { width: trigger.offsetWidth, height: trigger.offsetHeight };
  const to = { width: card.offsetWidth, height: card.offsetHeight };
  const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius);
  const trailing = (card.dataset.align !== "start") !== (getComputedStyle(card).direction === "rtl");
  card.dataset.held = trailing ? "end" : "start";
  const up = !ahead && rises(trigger, to.height);
  card.dataset.side = up ? "top" : "bottom";
  const side = (trailing ? 1 : -1) * (up ? -1 : 1);
  const drop = Math.min(1.85 * from.height, 0.3 * Math.max(0, to.height - from.height));
  content.style.transformOrigin = "0 0";
  glyph.style.width = `${from.width}px`;
  glyph.style.height = `${from.height}px`;
  let leaving = false;
  const shape = createSpring(0, ...menuOpen, (value) => {
    const t = clamp(value);
    card.style.scale = value > 1 ? String(1 + (value - 1) * 0.38) : "";
    const settled = t === 1;
    const dip = t < 0.4 ? Math.sin((Math.PI * t) / 0.4) ** 2 : 0;
    const grown = clamp((t - 0.27) / 0.73) ** 1.45;
    const width = from.width * (1 - 0.32 * dip) + (to.width - from.width) * grown;
    const fall = drop * curve(FALL, t);
    const tall = Math.min(width * (1 + 0.45 * clamp(t / 0.18) * clamp((0.9 - t) / 0.4)), to.height - fall);
    const height = Math.max(from.height * (1 - 0.2 * dip) + (to.height - from.height) * grown, tall);
    const left = trailing
      ? to.width - width - 0.41 * from.width * curve(INSET, t)
      : 0.41 * from.width * curve(INSET, t);
    const top = up ? to.height - fall - height : fall;
    const lean = side * curve(TILT, t);
    const round = Math.min(width, height) / 2;
    const corner = round + (radius - round) * clamp((t - 0.9) / 0.09) ** 2;
    const egg = curve(TILT, t) / LEAN;
    const head = corner + ((up ? 0.38 : 0.62) * height - corner) * egg;
    const foot = corner + ((up ? 0.62 : 0.38) * height - corner) * egg;
    const corners = (by: number) => `${corner / by}px / ${head / by}px ${head / by}px ${foot / by}px ${foot / by}px`;
    const x = left + width / 2;
    const y = top + height / 2;
    if (settled || t === 0) delete card.dataset.morphing;
    else card.dataset.morphing = "";
    surface.style.width = settled ? "" : `${width}px`;
    surface.style.height = settled ? "" : `${height}px`;
    surface.style.transform = settled
      ? ""
      : `translate(${left - (trailing ? to.width - width : 0)}px, ${top}px) rotate(${lean}deg)`;
    surface.style.borderRadius = settled ? "" : corners(1);
    surface.style.setProperty("--lg-landed", settled ? "" : String(clamp((t - 0.9) / 0.09) ** 2));
    surface.style.opacity = String(clamp(t / 0.08));
    trigger.style.opacity = t === 0 || ahead ? "" : String(1 - clamp(t / 0.08));
    glyph.style.opacity = String(1 - clamp((t - 0.06) / 0.16));
    glyph.style.transform = `translate(${x - (trailing ? to.width - from.width / 2 : from.width / 2)}px, ${y - from.height / 2}px) rotate(${lean}deg) scale(${width / from.width})`;
    glyph.style.filter = t === 0 ? "" : `blur(${5 * clamp(t / 0.2)}px)`;
    const scale = to.width ? Math.min(1, (1.3 * width) / to.width) : 1;
    const across = left + (width - to.width * scale) / 2;
    content.style.opacity = String(leaving ? clamp((t - 0.55) / 0.45) : clamp((t - 0.3) / 0.4));
    const start = up ? top + height - to.height * scale : top;
    const hidden = Math.max(0, to.height - height / scale);
    content.style.transform = settled
      ? ""
      : `translate(${x}px, ${y}px) rotate(${lean}deg) translate(${across - x}px, ${start - y}px) scale(${scale})`;
    content.style.filter = settled || t < 0.3 ? "" : `blur(${6 * (1 - grown)}px)`;
    content.style.clipPath = settled
      ? ""
      : `inset(${up ? hidden : 0}px ${to.width - (left + width - across) / scale}px ${up ? 0 : hidden}px ${(left - across) / scale}px round ${corners(scale)})`;
    if (leaving && value <= 0) setPhase("closed");
  });
  const morph: Spring = {
    ...shape,
    set(target, instant) {
      leaving = target === 0;
      if (leaving) shape.tune(121, 15.4);
      else shape.tune(...menuOpen);
      shape.set(target, instant);
    },
  };
  shape.paint();

  const highlight = plateOf(card, plate);

  if (ahead) {
    card.inert = true;
    const row = card.querySelector<HTMLButtonElement>(".lg-menu-item:not(:disabled)");
    let step = 0;
    let frame = requestAnimationFrame(function next() {
      if (step === STEPS + LIT) return setPhase((now) => (now === "ahead" ? "closed" : now));
      if (++step === STEPS + 1) highlight(row);
      shape.set(step > STEPS ? 1 - (0.4 * (STEPS + LIT - step)) / LIT : step / STEPS, true);
      frame = requestAnimationFrame(next);
    });
    return () => {
      cancelAnimationFrame(frame);
      shape.stop();
      card.inert = false;
    };
  }
  springRef.current = morph;
  morph.set(1);
  card.querySelector<HTMLButtonElement>(".lg-menu-item:not(:disabled)")?.focus({ preventScroll: true });

  const close = (restoreFocus = true) => {
    setPhase("leaving");
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };
  const unlisten = listen(card, highlight, {
    choose(index) {
      const item = itemAt(index);
      if (!item || item === "separator") return;
      close();
      item.onSelect?.();
    },
    close,
  });

  const outside = (event: PointerEvent) => {
    const target = event.target as Node;
    if (!card.contains(target) && !trigger.contains(target)) close(false);
  };
  document.addEventListener("pointerdown", outside, true);
  return () => {
    shape.stop();
    unlisten();
    springRef.current = null;
    trigger.style.opacity = "";
    document.removeEventListener("pointerdown", outside, true);
  };
}
