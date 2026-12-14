import { attachHold } from "./interactions";
import { floating } from "./floating";
import { listen, plateOf } from "./menu";

export function attachHoldMenu(
  button: HTMLButtonElement,
  card: HTMLElement,
  plate: HTMLElement,
  delay: number,
  choose: (index: number) => void,
  notify: (open: boolean) => void,
) {
  const events = new AbortController(),
    { signal } = events;
  const pop = floating(button, card);
  const mark = plateOf(card, plate);
  const rows = () => Array.from(card.querySelectorAll<HTMLButtonElement>(".lg-menu-item:not(:disabled)"));
  let pending: number | undefined, drag: number | undefined;
  function close(restore = true) {
    if (!pop.open) return;
    drag = undefined;
    mark(null);
    pop.hide();
    button.setAttribute("aria-expanded", "false");
    if (restore && button.isConnected) button.focus({ preventScroll: true });
    notify(false);
  }
  function open(last = false, scrub = false) {
    if (pop.open || button.disabled) return;
    const choices = rows();
    if (!choices.length) return;
    pop.show();
    button.setAttribute("aria-expanded", "true");
    if (scrub) drag = pending;
    const focus = scrub ? card : last ? choices.at(-1)! : choices[0]!;
    focus.focus({ preventScroll: true });
    notify(true);
  }
  const off = listen(card, mark, {
    close,
    choose(index) {
      if (!pop.open) return;
      close();
      choose(index);
    },
  });
  const rowAt = (event: PointerEvent) => {
    const row = document.elementFromPoint?.(event.clientX, event.clientY)?.closest<HTMLButtonElement>(".lg-menu-item");
    return row && card.contains(row) && !row.disabled ? row : null;
  };
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button === 0 && e.isPrimary !== false) pending = e.pointerId;
    },
    { signal },
  );
  const stopHold = attachHold(
    button,
    delay,
    () => open(false, true),
    () => (pop.open ? close() : open()),
  );
  button.addEventListener(
    "pointermove",
    (e) => {
      if (drag === e.pointerId && pop.open) mark(rowAt(e));
    },
    { signal },
  );
  button.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId !== drag || !pop.open) return;
      drag = undefined;
      mark(null);
      const row = rowAt(e);
      if (row) row.click();
    },
    { signal },
  );
  for (const type of ["pointercancel", "lostpointercapture"] as const)
    button.addEventListener(
      type,
      (e) => {
        if (drag === e.pointerId) close();
      },
      { signal },
    );
  button.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || (e.shiftKey && e.key === "F10") || e.key === "ContextMenu") {
        e.preventDefault();
        open(e.key === "ArrowUp");
      }
    },
    { signal },
  );
  const away = (e: Event) => {
    if (!pop.open || !(e.target instanceof Node) || button.contains(e.target) || card.contains(e.target)) return;
    close(false);
  };
  document.addEventListener("pointerdown", away, { signal, capture: true });
  document.addEventListener("focusin", away, { signal });
  window.addEventListener("blur", () => close(false), { signal });
  const state = new MutationObserver(() => {
    if (pop.open && (button.disabled || !rows().length)) close(false);
  });
  state.observe(button, { attributeFilter: ["disabled"] });
  state.observe(card, { subtree: true, childList: true, attributeFilter: ["disabled"] });
  return () => {
    state.disconnect();
    events.abort();
    stopHold();
    off();
    pop.dispose();
    button.setAttribute("aria-expanded", "false");
  };
}
