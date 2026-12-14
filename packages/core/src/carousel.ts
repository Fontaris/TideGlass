import { pageKey, pageWindow } from "@tideglass/motion/widgets";
import { rubber } from "./stretch";

interface PageState {
  page: number;
  count: number;
  set: (page: number) => void;
}
export function slides(total: number, value: number) {
  const { page, count } = pageWindow(total, value);
  const pages =
    Number.isFinite(total) && total >= 1 ? [page - 1, page, page + 1].filter((p) => p >= 1 && p <= count) : [];
  return { count: pages.length ? count : 0, page, pages };
}
const rtl = (el: HTMLElement) => getComputedStyle(el).direction === "rtl";
export function pageDirection(root: HTMLElement, key: string, page: number, count: number) {
  const arrow =
    rtl(root) && (key === "ArrowLeft" || key === "ArrowRight")
      ? key === "ArrowLeft"
        ? "ArrowRight"
        : "ArrowLeft"
      : key;
  return pageKey(arrow, page, count);
}

interface Track {
  move: (dx: number) => void;
  finish: (dx: number, elapsed: number, committed: boolean) => void;
}
function track(root: HTMLElement, start: (event: PointerEvent) => Track | undefined) {
  const events = new AbortController(),
    { signal } = events;
  let active: { id: number; x: number; y: number; time: number; session: Track; owned: boolean } | undefined;
  let suppress = false;
  function finish(accept: boolean, event?: PointerEvent) {
    const drag = active;
    if (!drag || (event && event.pointerId !== drag.id)) return;
    active = undefined;
    delete root.dataset.scrubbing;
    if (drag.owned) {
      suppress = accept;
      drag.session.finish(
        event ? event.clientX - drag.x : 0,
        event ? Math.max(1, event.timeStamp - drag.time) : 0,
        accept,
      );
    }
    if (root.hasPointerCapture?.(drag.id)) root.releasePointerCapture(drag.id);
  }
  root.addEventListener(
    "pointerdown",
    (e) => {
      suppress = false;
      if (active) {
        finish(false);
        return;
      }
      if (e.button !== 0 || e.isPrimary === false) return;
      const session = start(e);
      if (session) active = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp, owned: false, session };
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (e) => {
      if (!active || e.pointerId !== active.id) return;
      const dx = e.clientX - active.x,
        dy = e.clientY - active.y;
      if (!active.owned) {
        if (Math.hypot(dx, dy) < 6) return;
        if (Math.abs(dx) <= Math.abs(dy)) return finish(false);
        active.owned = true;
        root.dataset.scrubbing = "";
        root.setPointerCapture?.(e.pointerId);
      }
      e.preventDefault();
      active.session.move(dx);
    },
    { signal },
  );
  root.addEventListener("pointerup", (e) => finish(true, e), { signal });
  for (const name of ["pointercancel", "lostpointercapture"] as const)
    root.addEventListener(name, (e) => finish(false, e), { signal });
  root.addEventListener(
    "pointerleave",
    (e) => {
      if (!active?.owned) finish(false, e);
    },
    { signal },
  );
  root.addEventListener(
    "dragstart",
    (e) => {
      if (active) e.preventDefault();
    },
    { signal },
  );
  root.addEventListener(
    "click",
    (e) => {
      if (suppress && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
        suppress = false;
      }
    },
    { capture: true, signal },
  );
  window.addEventListener("blur", () => finish(false), { signal });
  return () => {
    events.abort();
    finish(false);
  };
}

export function attachPageScrub(root: HTMLElement, read: () => PageState) {
  return track(root, (e) => {
    const { page, count } = read();
    if (count <= 1) return;
    const button = (e.target as Element).closest<HTMLButtonElement>("button[data-page]");
    const initial = Number(button?.dataset.page) || page;
    const step = button?.getBoundingClientRect().width || 27;
    const direction = rtl(root) ? -1 : 1;
    let last = page;
    function move(dx: number) {
      const model = read();
      const target = Math.max(1, Math.min(model.count, initial + Math.round((direction * dx) / step)));
      if (target === last) return;
      last = target;
      model.set(target);
    }
    return {
      move,
      finish(dx, _, commit) {
        if (commit) move(dx);
        if (root.contains(document.activeElement))
          queueMicrotask(() =>
            root.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true }),
          );
      },
    };
  });
}

export function attachCarousel(root: HTMLElement, read: () => PageState) {
  const key = (e: KeyboardEvent) => {
    if (e.target !== root || e.altKey || e.ctrlKey || e.metaKey || e.key === "ArrowUp" || e.key === "ArrowDown") return;
    const { page, count, set } = read();
    const next = pageDirection(root, e.key, page, count);
    if (next === undefined || count < 2) return;
    e.preventDefault();
    if (next !== page) set(next);
  };
  root.addEventListener("keydown", key);
  const off = track(root, (event) => {
    if (
      (event.target as Element).closest(
        "input,textarea,select,a,button,[contenteditable],[role=slider],[data-no-swipe]",
      )
    )
      return;
    const { page, count } = read();
    const width = root.getBoundingClientRect().width;
    if (count <= 1 || !width) return;
    const direction = rtl(root) ? -1 : 1;
    const adjust = root.clientWidth / width || 1;
    return {
      move(dx) {
        const outside = direction * dx > 0 ? page === 1 : page === count;
        const x = outside ? rubber(dx, Math.min(64, width / 4)) : Math.max(-width, Math.min(width, dx));
        root.style.setProperty("--tg-drag", adjust * x + "px");
      },
      finish(dx, elapsed, commit) {
        root.style.removeProperty("--tg-drag");
        const model = read();
        if (!commit || model.page !== page || count !== model.count) return;
        const far = Math.abs(dx) >= width * 0.23;
        const fast = Math.abs(dx) >= 18 && Math.abs(dx) / elapsed >= 0.45;
        const next = page - Math.sign(dx) * direction;
        if ((far || fast) && next >= 1 && next <= count) model.set(next);
      },
    };
  });
  return () => {
    off();
    root.removeEventListener("keydown", key);
  };
}
