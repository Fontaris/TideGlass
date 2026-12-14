import { bubbleMotion } from "./bubble-motion";
import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";

export function attachDock(bar: HTMLElement) {
  const ac = new AbortController(),
    { signal } = ac;
  const items = Array.from(bar.querySelectorAll("button"));
  const springs = items.map((button) =>
    createSpring(0, 405, 26, (value) => {
      button.style.setProperty("--tg-lift", String(value));
    }),
  );
  function aim(at: number) {
    springs.forEach((s, i) => s.set(Math.max(0, 1 - Math.abs(i - at) / 1.85) ** 1.55, prefersReducedMotion()));
  }
  const reset = () => aim(-5);
  bar.addEventListener(
    "pointermove",
    (e) => {
      if (!items.length || prefersReducedMotion()) return;
      const a = items[0]!.getBoundingClientRect(),
        b = items.at(-1)!.getBoundingClientRect();
      const stride = (b.left - a.left) / Math.max(1, items.length - 1);
      aim((e.clientX - a.left - a.width / 2) / (stride || 1));
    },
    { signal },
  );
  bar.addEventListener("pointerleave", reset, { signal });
  bar.addEventListener("pointercancel", reset, { signal });
  bar.addEventListener("focusout", reset, { signal });
  items.forEach((item, i) => {
    item.addEventListener(
      "focus",
      () => {
        if (item.matches(":focus-visible") && !prefersReducedMotion()) aim(i);
      },
      { signal },
    );
    item.addEventListener(
      "keydown",
      (e) => {
        const keys: Record<string, number> = {
          Home: 0,
          End: items.length - 1,
          ArrowLeft: (i + items.length - 1) % items.length,
          ArrowRight: (i + 1) % items.length,
        };
        if (!Object.hasOwn(keys, e.key)) return;
        e.preventDefault();
        items[keys[e.key]!]!.focus();
      },
      { signal },
    );
  });
  return () => {
    ac.abort();
    springs.forEach((s) => s.stop());
  };
}

export function placeBubble(anchor: DOMRect, width: number, height: number, vw: number, vh: number) {
  const pad = 10,
    gap = 12,
    below = vh - anchor.bottom - gap - pad,
    above = anchor.top - gap - pad;
  const up = below < height && above > below;
  const center = anchor.left + anchor.width / 2;
  const left = Math.max(pad, Math.min(center - width / 2, vw - width - pad));
  const top = Math.max(pad, Math.min(up ? anchor.top - height - gap : anchor.bottom + gap, vh - height - pad));
  return { up, left, top, tip: Math.max(22, Math.min(width - 22, center - left)) };
}

export function attachSurface(button: HTMLButtonElement, panel: HTMLElement, notify: (open: boolean) => void) {
  const ac = new AbortController(),
    { signal } = ac;
  const modal = panel instanceof HTMLDialogElement;
  const native = !modal && typeof panel.showPopover === "function";
  if (native) panel.setAttribute("popover", "manual");
  let open = false,
    animation: Animation | undefined;
  let refocus = false;
  const bubble = modal ? null : bubbleMotion(button, panel, () => finish(refocus));
  const position = () => {
    if (!open || modal) return;
    const zoom = Number((panel as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom) || 1;
    const anchor = button.getBoundingClientRect();
    const { left, top, up, tip } = placeBubble(
      anchor,
      panel.offsetWidth * zoom,
      panel.offsetHeight * zoom,
      innerWidth,
      innerHeight,
    );
    panel.style.left = left / zoom + "px";
    panel.style.top = top / zoom + "px";
    panel.dataset.side = up ? "above" : "below";
    bubble?.measure({
      width: panel.offsetWidth,
      height: panel.offsetHeight,
      tip: tip / zoom,
      gap: (up ? anchor.top - top - panel.offsetHeight * zoom : top - anchor.bottom) / zoom,
      origin: Math.max(1, Math.min(40, (anchor.height * 0.74) / zoom)),
      up,
    });
  };
  const size = new ResizeObserver(position);
  function finish(focus: boolean) {
    animation?.cancel();
    animation = undefined;
    if (modal && panel.open) panel.close();
    else if (native && panel.matches(":popover-open")) panel.hidePopover();
    panel.hidden = true;
    if (focus && button.isConnected) button.focus({ preventScroll: true });
  }
  function show(next: boolean, focus = true) {
    if (next === open) return;
    open = next;
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      panel.hidden = false;
      if (modal && !panel.open) panel.showModal();
      else if (native && !panel.matches(":popover-open")) panel.showPopover();
      position();
      size.observe(button);
      size.observe(panel);
      panel.querySelector<HTMLElement>("[data-dismiss]")?.focus({ preventScroll: true });
    } else size.disconnect();
    if (bubble) {
      refocus = focus;
      panel.toggleAttribute("data-closing", !open);
      bubble.play(open);
      notify(open);
      return;
    }
    const interrupted = animation ? getComputedStyle(panel).transform : null;
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = undefined;
    }
    const from = button.getBoundingClientRect(),
      to = panel.getBoundingClientRect();
    if (!prefersReducedMotion() && panel.animate && to.width && to.height) {
      const zoom = Number((panel as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom) || 1;
      const dx = (from.left + from.width / 2 - to.left - to.width / 2) / zoom,
        dy = (from.top + from.height / 2 - to.top - to.height / 2) / zoom;
      const small =
        "translate(" + dx + "px," + dy + "px) scale(" + from.width / to.width + "," + from.height / to.height + ")";
      const frames = [
        { transform: small, opacity: 0.74 },
        { transform: "none", opacity: 1 },
      ];
      if (!open) frames.reverse();
      if (interrupted && interrupted !== "none") frames[0]!.transform = interrupted;
      animation = panel.animate(frames, {
        duration: open ? 425 : 245,
        easing: open ? "cubic-bezier(.2,1.23,.35,1)" : "cubic-bezier(.36,0,.48,1)",
      });
      animation.onfinish = () => {
        animation = undefined;
        if (!open) finish(focus);
      };
    } else if (!open) finish(focus);
    notify(open);
  }
  button.addEventListener("click", () => show(!open), { signal });
  panel.addEventListener(
    "click",
    (e) => {
      if ((e.target instanceof Element && e.target.closest("[data-dismiss]")) || (modal && e.target === panel))
        show(false);
    },
    { signal },
  );
  panel.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      show(false);
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (open && e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        show(false);
      }
    },
    { signal, capture: true },
  );
  if (!modal) {
    const away = (e: Event) => {
      if (open && !panel.contains(e.target as Node) && !button.contains(e.target as Node)) show(false, false);
    };
    document.addEventListener("pointerdown", away, { signal, capture: true });
    document.addEventListener("focusin", away, { signal });
    window.addEventListener("resize", position, { signal });
    window.addEventListener("scroll", position, { signal, capture: true });
  }
  return () => {
    ac.abort();
    size.disconnect();
    bubble?.dispose();
    finish(false);
  };
}
