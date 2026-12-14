import { listen } from "./component";

export interface Drag {
  startX: number;
  startY: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}
interface Handlers {
  capture?: (event: PointerEvent) => HTMLElement;
  start: (point: Drag, e: PointerEvent) => boolean | void;
  move: (point: Drag, e: PointerEvent) => void;
  end: (point: Drag, e: PointerEvent) => void;
  cancel: () => void;
}
export function drag(node: HTMLElement, handlers: Handlers) {
  const { signal, dispose } = listen();
  let start: { x: number; y: number; id: number; owner: HTMLElement } | undefined;
  function point(e: PointerEvent): Drag {
    const { x, y } = start!;
    return { startX: x, startY: y, x: e.clientX, y: e.clientY, dx: e.clientX - x, dy: e.clientY - y };
  }
  const stop = () => {
    const old = start;
    start = undefined;
    if (old && old.owner.hasPointerCapture?.(old.id)) old.owner.releasePointerCapture(old.id);
  };
  const abort = () => {
    if (!start) return;
    stop();
    handlers.cancel();
  };
  const lost = (e: PointerEvent) => {
    if (e.pointerId === start?.id) abort();
  };
  node.addEventListener(
    "pointerdown",
    (e) => {
      if (start || e.button !== 0 || e.isPrimary === false || e.defaultPrevented) return;
      const owner = handlers.capture?.(e) ?? node;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, owner };
      if (handlers.start(point(e), e) === false) {
        start = undefined;
        return;
      }
      if (!owner.hasPointerCapture || owner.hasPointerCapture(e.pointerId)) return;
      try {
        owner.setPointerCapture(e.pointerId);
      } catch {}
    },
    { signal },
  );
  node.addEventListener(
    "pointermove",
    (e) => {
      if (start && start.id === e.pointerId) handlers.move(point(e), e);
    },
    { signal },
  );
  node.addEventListener(
    "pointerup",
    (e) => {
      if (!start || start.id !== e.pointerId) return;
      const pos = point(e);
      stop();
      handlers.end(pos, e);
    },
    { signal },
  );
  node.addEventListener("pointercancel", lost, { signal });
  node.addEventListener("lostpointercapture", lost, { signal });
  document.addEventListener(
    "keydown",
    (e) => {
      if (start && e.key === "Escape") {
        e.preventDefault();
        abort();
      }
    },
    { signal },
  );
  window.addEventListener("blur", abort, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) abort();
    },
    { signal },
  );
  return {
    abort,
    dispose: () => {
      dispose();
      stop();
    },
  };
}
