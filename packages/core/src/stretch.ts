import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";

export function rubber(distance: number, limit: number) {
  return Math.sign(distance) * limit * (1 - Math.exp((-Math.abs(distance) * 0.52) / limit));
}

export function attachStretch(view: HTMLElement, maximum: number) {
  const content = view.firstElementChild as HTMLElement;
  const events = new AbortController(),
    { signal } = events;
  const limit = Math.max(8, Math.min(140, Number.isFinite(maximum) ? maximum : 68));
  let drag: { id: number; x: number; y: number; owned: boolean } | undefined;
  let wheel = 0,
    timer: number | undefined;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const spring = createSpring(0, 350, 25, (value) => {
    if (Math.abs(value) < 0.01) {
      content.style.removeProperty("transform");
      content.style.removeProperty("transform-origin");
      return;
    }
    const amount = 1 + Math.min(0.035, Math.abs(value) / (limit * 30));
    content.style.transformOrigin = value > 0 ? "center top" : "center bottom";
    content.style.transform = "translateY(" + value + "px) scaleY(" + amount + ")";
  });
  const reset = () => {
    wheel = 0;
    drag = undefined;
    clearTimeout(timer);
    delete view.dataset.stretching;
    spring.set(0, prefersReducedMotion());
  };
  const atEdge = (dy: number) =>
    dy > 0 ? view.scrollTop <= 0.5 : dy < 0 && view.scrollTop + view.clientHeight >= view.scrollHeight - 0.5;
  function begin(x: number, y: number, id: number, target: EventTarget | null) {
    reset();
    if (
      motion.matches ||
      (target instanceof Element &&
        target.closest("a,button,input,textarea,select,[contenteditable],[role=slider],[data-no-stretch]"))
    )
      return;
    drag = { x, y, id, owned: false };
  }
  function move(x: number, y: number, id: number) {
    if (!drag || drag.id !== id) return false;
    const dy = y - drag.y;
    if (!drag.owned) {
      if (Math.hypot(x - drag.x, dy) < 5) return false;
      if (Math.abs(x - drag.x) > Math.abs(dy) || !atEdge(dy) || motion.matches) {
        reset();
        return false;
      }
      drag.owned = true;
      view.dataset.stretching = "";
    }
    spring.set(atEdge(dy) ? rubber(dy, limit) : 0, true);
    return true;
  }
  view.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch" && e.button === 0 && e.isPrimary !== false)
        begin(e.clientX, e.clientY, e.pointerId, e.target);
    },
    { signal },
  );
  view.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "touch" && move(e.clientX, e.clientY, e.pointerId)) {
        if (!view.hasPointerCapture?.(e.pointerId)) view.setPointerCapture?.(e.pointerId);
        e.preventDefault();
      }
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"] as const) {
    view.addEventListener(
      type,
      (e) => {
        if (e.pointerType !== "touch" && drag?.id === e.pointerId && (type !== "pointerleave" || !drag.owned)) reset();
      },
      { signal },
    );
  }
  view.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return reset();
      const t = e.touches[0]!;
      begin(t.clientX, t.clientY, t.identifier, e.target);
    },
    { signal, passive: true },
  );
  view.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 1 || !e.cancelable) return reset();
      const t = e.touches[0]!;
      if (move(t.clientX, t.clientY, t.identifier)) e.preventDefault();
    },
    { signal, passive: false },
  );
  for (const name of ["touchend", "touchcancel"]) view.addEventListener(name, reset, { signal });
  view.addEventListener(
    "wheel",
    (e) => {
      if (drag || e.ctrlKey || e.shiftKey || motion.matches || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (!atEdge(-e.deltaY)) return reset();
      wheel -= e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1);
      spring.set(rubber(wheel, limit));
      clearTimeout(timer);
      timer = window.setTimeout(reset, 100);
    },
    { signal, passive: true },
  );
  window.addEventListener("blur", reset, { signal });
  motion.addEventListener?.("change", reset);
  return () => {
    events.abort();
    clearTimeout(timer);
    motion.removeEventListener?.("change", reset);
    spring.stop();
    delete view.dataset.stretching;
    content.style.removeProperty("transform");
    content.style.removeProperty("transform-origin");
  };
}
