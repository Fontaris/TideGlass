import { RESIZE_SETTLE_MS } from "./backdrop";
import { whenIdle } from "./lens";

export interface Fitting {
  refit(): void;
  stop(): void;
}

const SPARE = 100;
const BURST = 1000;
let burst = -Infinity;
let spent = 0;

const arriving = (element: HTMLElement): boolean =>
  !!element.closest("dialog, [popover], .lg-menu-card, .lg-combobox-card");

function onScreen(element: HTMLElement): boolean {
  const box = element.getBoundingClientRect();
  return !(
    !box.width ||
    !box.height ||
    box.bottom <= 0 ||
    box.right <= 0 ||
    box.top >= innerHeight ||
    box.left >= innerWidth
  );
}

export function refitting(
  element: HTMLElement,
  fit: () => void,
  properties: string[],
  sized?: () => void,
  resized?: () => void,
  patient = false,
  early = false,
): Fitting {
  let cancel: (() => void) | undefined;
  let fitted = false;
  let seen = false;
  const first = () => {
    fitted = true;
    fit();
  };
  const onceStill = (then: () => void) => {
    const still = setTimeout(() => {
      cancel = whenIdle(then);
    }, RESIZE_SETTLE_MS);
    cancel = () => clearTimeout(still);
  };
  const observer = new ResizeObserver(() => {
    sized?.();
    if (!fitted && seen && !patient) return;
    cancel?.();
    if (fitted && resized) {
      resized();
      return onceStill(fit);
    }
    const now = performance.now();
    if (now - burst > BURST) {
      burst = now;
      spent = 0;
    }
    const opening = !fitted && arriving(element);
    if (!fitted && (early || (!opening && spent < SPARE)) && onScreen(element)) {
      cancel = undefined;
      fitted = true;
      fit();
      spent += performance.now() - now;
      return;
    }
    if (!fitted && patient && (seen || opening)) return onceStill(first);
    seen = true;
    cancel = whenIdle(first);
  });
  observer.observe(element);
  return {
    refit: () => {
      if (fitted) fit();
    },
    stop: () => {
      cancel?.();
      observer.disconnect();
      for (const name of properties) element.style.removeProperty(name);
    },
  };
}

export const NONE: Fitting = { refit() {}, stop() {} };
