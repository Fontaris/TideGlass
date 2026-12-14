import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";
import { listen, type Bindings } from "./component";

export function panelDialog(
  node: HTMLDialogElement,
  read: () => boolean,
  dismiss: () => void,
  focus: () => HTMLElement | null,
): Bindings {
  const events = listen();
  const { signal } = events;
  let shown = false;
  let previous: HTMLElement | null = null;
  const sheet = node.classList.contains("tg-action-panel");
  const clear = () => {
    node.style.removeProperty("transform");
    node.style.removeProperty("opacity");
    node.style.removeProperty("--tg-scrim");
  };
  const close = (restore: boolean) => {
    if (node.open) node.close();
    node.removeAttribute("data-leaving");
    clear();
    if (restore && previous?.isConnected) previous.focus({ preventScroll: true });
    previous = null;
  };
  const spring = createSpring(0, 198, 21, (t) => {
    if (!shown && t < 0.003) {
      spring.stop();
      close(true);
      return;
    }
    if (t === 1) {
      clear();
      return;
    }
    const k = 1 - t;
    node.style.transform = sheet
      ? "translateY(" + k * 107 + "%) scale(" + (1 - k * 0.095) + "," + (1 + k * 0.055) + ")"
      : "translateY(" + -25 * k + "px) scale(" + (1 - k * 0.16) + "," + (1 - k * 0.25) + ")";
    node.style.opacity = String(Math.max(0, Math.min(1, t * (sheet ? 3 : 1.65))));
    node.style.setProperty("--tg-scrim", String(Math.max(0, Math.min(1, t))));
  });
  node.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      if (shown) dismiss();
    },
    { signal },
  );
  node.addEventListener(
    "keydown",
    (e) => {
      if (shown && e.key === "Escape" && !e.defaultPrevented && !e.isComposing) {
        e.preventDefault();
        dismiss();
      }
    },
    { signal },
  );
  node.addEventListener(
    "click",
    (e) => {
      if (shown && e.target === node) dismiss();
    },
    { signal },
  );
  return {
    sync() {
      const next = read();
      if (shown === next) return;
      shown = next;
      const fresh = next && !node.open;
      if (fresh) {
        previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        node.showModal();
      }
      node.toggleAttribute("data-leaving", !next);
      if (next) focus()?.focus({ preventScroll: true });
      spring.tune(next ? 198 : 285, next ? 21 : 25);
      if (fresh) spring.paint();
      spring.set(next ? 1 : 0, !node.offsetWidth || prefersReducedMotion(), fresh ? 0 : undefined);
    },
    dispose() {
      events.dispose();
      spring.stop();
      close(false);
    },
  };
}
