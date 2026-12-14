function horizontalDrag(host: HTMLElement, move: (dx: number) => void, finish: (dx: number | null) => void) {
  const ac = new AbortController(),
    { signal } = ac;
  let press: { id: number; x: number; y: number; dragging: boolean } | undefined;
  let suppress = false;
  const cancel = () => {
    const dragging = press?.dragging;
    press = undefined;
    if (dragging) finish(null);
  };
  host.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      suppress = false;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!press || press.id !== e.pointerId) return;
      const dx = e.clientX - press.x,
        dy = e.clientY - press.y;
      if (!press.dragging) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          cancel();
          return;
        }
        press.dragging = true;
        suppress = true;
        host.setPointerCapture?.(e.pointerId);
      }
      move(dx);
    },
    { signal },
  );
  window.addEventListener(
    "pointerup",
    (e) => {
      if (!press || press.id !== e.pointerId) return;
      const old = press;
      press = undefined;
      if (old.dragging) finish(e.clientX - old.x);
    },
    { signal },
  );
  window.addEventListener("pointercancel", cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
  host.addEventListener(
    "click",
    (e) => {
      if (suppress && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
      suppress = false;
    },
    { signal, capture: true },
  );
  return () => ac.abort();
}

export function attachSwipe(row: HTMLElement, change: (open: boolean) => void) {
  const distance = () => Math.min(88, row.clientWidth * 0.35);
  const open = () => row.dataset.open === "true";
  return horizontalDrag(
    row,
    (dx) => {
      const size = distance();
      const offset = Math.max(-size, Math.min(0, dx - (open() ? size : 0)));
      row.style.setProperty("--tg-slide", offset + "px");
      row.style.setProperty("--tg-reveal-fraction", String(-offset / (size || 1)));
      row.dataset.dragging = "";
    },
    (dx) => {
      delete row.dataset.dragging;
      row.style.removeProperty("--tg-reveal-fraction");
      row.style.removeProperty("--tg-slide");
      if (dx !== null && Math.abs(dx) > distance() * 0.4) change(dx < 0);
    },
  );
}

export function attachViewer(frame: HTMLElement, next: (by: number) => void) {
  return horizontalDrag(
    frame,
    (dx) => {
      frame.style.setProperty("--tg-shift", Math.min(95, Math.max(-95, dx * 0.66)) + "px");
      frame.dataset.dragging = "";
    },
    (dx) => {
      frame.style.removeProperty("--tg-shift");
      delete frame.dataset.dragging;
      if (dx !== null && Math.abs(dx) > 48) next(dx < 0 ? 1 : -1);
    },
  );
}

export function bindContextKeys(area: HTMLElement, open: (x: number, y: number, keys: boolean) => void) {
  function onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) return;
    if (!(event.target instanceof HTMLElement) || event.target.closest('[role="menu"]')) return;
    event.preventDefault();
    const box = event.target.getBoundingClientRect();
    open(box.left + Math.min(24, box.width / 2), box.top + Math.min(24, box.height / 2), true);
  }
  area.addEventListener("keydown", onKey);
  return () => area.removeEventListener("keydown", onKey);
}
