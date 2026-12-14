import { floatingMaterial } from "./floating-material";
import { createSpring } from "@tideglass/motion/spring";

interface ComboboxItem {
  value: string;
  label?: string;
  disabled?: boolean;
}

export type Phase = "closed" | "ahead" | "open" | "leaving";

export const GAP = 6;
const STEPS = 12;
const START = 0.5;
const FADE = 0.5;
const SPRING = [1296, 72] as const;
const THROW = 8;
const GIVE = 0.2;
export const labelOf = (item: ComboboxItem) => item.label ?? item.value;
export const holds = (item: ComboboxItem, text: string) =>
  labelOf(item).toLowerCase().includes(text.trim().toLowerCase());

const finite = (by: number) => (Number.isFinite(by) ? by : 0);

export function positionOption(plate: HTMLElement | null, activeId: string | undefined, lit: boolean) {
  const row = plate && activeId ? document.getElementById(activeId) : null;
  if (!plate || !row) {
    if (plate) plate.style.opacity = "0";
    return false;
  }
  const first = !lit;
  plate.style.height = `${row.offsetHeight}px`;
  if (first) plate.style.transition = "none";
  plate.style.transform = `translateY(${row.offsetTop}px)`;
  plate.style.opacity = "1";
  if (first) {
    void plate.offsetWidth;
    plate.style.transition = "";
  }
  return true;
}

export type ComboboxMotion = ReturnType<typeof attachCombobox>;

export function attachCombobox(
  root: HTMLElement,
  card: HTMLElement,
  surface: HTMLElement,
  list: HTMLElement,
  isAhead: boolean,
  finish: (phase: "ahead" | "leaving") => void,
) {
  const unbindMaterial = floatingMaterial(root, card);
  if (typeof card.showPopover === "function" && !card.hasAttribute("popover")) {
    card.setAttribute("popover", "manual");
    try {
      card.showPopover();
    } catch {
      card.removeAttribute("popover");
    }
  }
  let over: boolean | null = null;
  const view = window.visualViewport;
  const placeCard = () => {
    const field = root.getBoundingClientRect();
    const set = getComputedStyle(card);
    const found = card.getBoundingClientRect();
    const dx = finite(found.left - parseFloat(set.left));
    const dy = finite(found.top - parseFloat(set.top));
    const top = view ? view.offsetTop + dy : 0;
    const bottom = view ? view.offsetTop + dy + view.height : window.innerHeight;
    const below = bottom - field.bottom - GAP - 8;
    const above = field.top - top - GAP - 8;
    over ??= card.offsetHeight > below && above > below;
    card.dataset.side = over ? "top" : "bottom";
    card.style.left = `${field.left - dx}px`;
    card.style.width = `${field.width}px`;
    card.style.top = over ? "auto" : `${field.bottom + GAP - dy}px`;
    card.style.bottom = over
      ? `${(document.documentElement.clientHeight || window.innerHeight) - field.top + GAP + dy}px`
      : "auto";
    card.style.setProperty("--lg-combobox-room", `${Math.max(80, over ? above : below)}px`);
  };
  const fit = () => {
    over = null;
    placeCard();
  };
  placeCard();
  window.addEventListener("scroll", placeCard, true);
  window.addEventListener("resize", placeCard);
  view?.addEventListener("resize", fit);
  view?.addEventListener("scroll", placeCard);

  const clamp = (at: number) => Math.min(1, Math.max(0, at));
  let at = 0;
  let gone: number | null = null;
  const shape = createSpring(0, ...SPRING, (springValue) => {
    at = springValue;
    const t = clamp(springValue);
    const settled = springValue === 1;
    const fade = gone === null ? 1 : clamp((springValue - gone) / GIVE);
    const scale = settled ? "" : `scale(${START + (1 - START) * t})`;
    surface.style.transform = scale;
    list.style.transform = scale;
    surface.style.opacity = String(clamp(t / FADE) * fade);
    list.style.opacity = String(clamp((t - 0.2) / 0.6) * fade * fade);
    list.style.filter = t === 1 ? "" : `blur(${4 * (1 - t)}px)`;
    if (card.dataset.phase === "leaving" && fade < 0.03) finish("leaving");
  });
  const open = () => shape.set(1, false, at < 0.05 ? THROW : undefined);

  shape.paint();
  let frame = 0;
  if (isAhead) {
    let step = 0;
    frame = requestAnimationFrame(function next() {
      if (step === STEPS) {
        finish("ahead");
        return;
      }
      shape.set(++step / STEPS, true);
      frame = requestAnimationFrame(next);
    });
  } else open();
  card.inert = isAhead;

  return {
    place: placeCard,
    sync(phase: Phase) {
      if (phase === "open") open();
      if (phase === "leaving") {
        gone = at - GIVE;
        shape.set(gone);
      }
    },
    dispose() {
      unbindMaterial();
      cancelAnimationFrame(frame);
      shape.stop();
      window.removeEventListener("scroll", placeCard, true);
      window.removeEventListener("resize", placeCard);
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", placeCard);
    },
  };
}
