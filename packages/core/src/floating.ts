import { createSpring } from "@tideglass/motion/spring";
import { placeBubble } from "./surfaces";

export function floating(anchor: HTMLElement, card: HTMLElement, above = false) {
  let shown = false;
  const events = new AbortController(),
    { signal } = events;
  if (typeof card.showPopover === "function") card.setAttribute("popover", "manual");
  function place() {
    if (!shown) return;
    const box = anchor.getBoundingClientRect();
    const zoom = Number((card as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom) || 1;
    const width = card.offsetWidth * zoom,
      height = card.offsetHeight * zoom;
    const result = placeBubble(box, width, height, innerWidth, innerHeight);
    if (above && box.top > height + 22) {
      result.top = box.top - height - 12;
      result.up = true;
    }
    const parent = card.offsetParent;
    if (parent instanceof HTMLElement && getComputedStyle(card).position !== "fixed") {
      const origin = parent.getBoundingClientRect();
      result.left -= origin.left;
      result.top -= origin.top;
    }
    card.dataset.side = result.up ? "above" : "below";
    card.style.left = result.left / zoom + "px";
    card.style.top = result.top / zoom + "px";
    card.style.setProperty("--tg-tip", result.tip / zoom + "px");
  }
  const observer = new ResizeObserver(place);
  const reveal = createSpring(0, 245, 21, (t) => {
    if (!shown && t <= 0.002) {
      reveal.stop();
      finish();
      return;
    }
    const pinch = 1 - t,
      up = card.dataset.side === "above";
    card.style.transform =
      t === 1
        ? ""
        : "translateY(" +
          (up ? 1 : -1) * 12 * pinch +
          "px) scale(" +
          (1 - 0.43 * pinch) +
          "," +
          (1 - 0.72 * pinch) +
          ")";
    card.style.opacity = t === 1 ? "" : String(Math.min(1, Math.max(0, t * 2.3)));
  });
  function finish() {
    if (card.hasAttribute("popover") && card.matches(":popover-open")) card.hidePopover();
    card.hidden = true;
    card.inert = false;
    card.style.removeProperty("transform");
    card.style.removeProperty("opacity");
  }
  function show() {
    if (shown) return;
    shown = true;
    const entering = card.hidden;
    card.hidden = false;
    card.inert = false;
    if (card.hasAttribute("popover")) {
      try {
        card.showPopover();
      } catch {
        card.removeAttribute("popover");
      }
    }
    observer.observe(anchor);
    observer.observe(card);
    window.addEventListener("resize", place, { signal });
    window.addEventListener("scroll", place, { capture: true, signal });
    place();
    reveal.tune(245, 21);
    reveal.paint();
    reveal.set(1, !card.offsetWidth, entering ? 0 : undefined);
  }
  function hide() {
    if (!shown) return;
    shown = false;
    observer.disconnect();
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
    card.inert = true;
    reveal.tune(335, 29);
    reveal.set(0, !card.offsetWidth);
  }
  return {
    show,
    hide,
    get open() {
      return shown;
    },
    dispose() {
      hide();
      reveal.stop();
      finish();
      events.abort();
      card.removeAttribute("popover");
    },
  };
}
