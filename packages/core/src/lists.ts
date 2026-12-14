import { attachRefresh } from "./interactions";
import { layoutMotion } from "./layout-motion";

type Phase = "idle" | "loading" | "error";
type LoadOptions = { done?: boolean; pull?: boolean; load: () => Promise<void> | void };
export function attachLoad(view: HTMLElement, read: () => LoadOptions, publish: (s: Phase) => void) {
  let state: Phase = "idle",
    disposed = false;
  const blocked = () => disposed || state === "loading" || !!read().done;
  const set = (phase: Phase) => {
    state = phase;
    publish(phase);
  };
  async function request() {
    if (blocked()) return;
    const { load, pull } = read(),
      height = view.scrollHeight;
    set("loading");
    try {
      await load();
      if (disposed) return;
      set("idle");
      if (pull)
        requestAnimationFrame(() => {
          if (!disposed && view.scrollTop === 0) view.scrollTop = Math.max(0, view.scrollHeight - height);
        });
    } catch {
      if (!disposed) set("error");
    }
  }
  const off = attachRefresh(view, () => !read().pull || blocked() || state === "error", request);
  const scroll = () => {
    if (
      !read().pull &&
      state === "idle" &&
      view.scrollTop > 0 &&
      view.scrollHeight - view.clientHeight - view.scrollTop < 30
    )
      void request();
  };
  view.addEventListener("scroll", scroll);
  return {
    request,
    dispose() {
      disposed = true;
      off();
      view.removeEventListener("scroll", scroll);
    },
  };
}

export function reordered<T>(items: readonly T[], from: number, to: number) {
  const copy = items.slice();
  if (from !== to && from >= 0 && from < items.length && to >= 0 && to < items.length) {
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item!);
  }
  return copy;
}

export function attachOrder(list: HTMLElement, commit: (from: number, to: number) => void) {
  const ac = new AbortController(),
    { signal } = ac;
  const motion = layoutMotion(list, ":scope > li");
  const rows = () => Array.from(list.querySelectorAll<HTMLElement>(":scope > li"));
  let drag:
    | {
        id: number;
        from: number;
        to: number;
        y: number;
        items: HTMLElement[];
        boxes: DOMRect[];
        zoom: number;
      }
    | undefined;
  function finish(save = false) {
    if (!drag) return;
    const { from, to, items, id } = drag;
    drag = undefined;
    motion.capture();
    delete list.dataset.sorting;
    for (const row of items) {
      row.style.removeProperty("transform");
      delete row.dataset.moving;
    }
    if (list.hasPointerCapture?.(id)) list.releasePointerCapture(id);
    if (
      save &&
      from !== to &&
      list.children.length === items.length &&
      items.every((row, i) => list.children[i] === row)
    )
      commit(from, to);
  }
  function handle(target: EventTarget | null) {
    return target instanceof Element ? target.closest<HTMLElement>("[data-reorder]") : null;
  }
  list.addEventListener(
    "pointerdown",
    (e) => {
      const grip = handle(e.target);
      if (!grip || e.button !== 0 || e.isPrimary === false || drag) return;
      const items = rows(),
        from = items.indexOf(grip.closest("li")!);
      if (from < 0) return;
      const top = items[from]!.getBoundingClientRect().top;
      motion.cancel();
      const boxes = items.map((item) => item.getBoundingClientRect());
      const offset = top - boxes[from]!.top;
      drag = {
        id: e.pointerId,
        from,
        to: from,
        y: e.clientY - offset,
        items,
        boxes,
        zoom: boxes[from]!.height / (items[from]!.offsetHeight || boxes[from]!.height) || 1,
      };
      list.setPointerCapture?.(e.pointerId);
      grip.focus({ preventScroll: true });
      list.dataset.sorting = "";
      items[from]!.dataset.moving = "";
      if (offset) items[from]!.style.transform = "translateY(" + offset / drag.zoom + "px)";
    },
    { signal },
  );
  list.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { items, boxes, from, y, zoom } = drag;
      const dy = e.clientY - y,
        center = boxes[from]!.top + boxes[from]!.height / 2 + dy;
      const to = boxes.reduce(
        (best, b, i) =>
          Math.abs(center - b.top - b.height / 2) < Math.abs(center - boxes[best]!.top - boxes[best]!.height / 2)
            ? i
            : best,
        0,
      );
      drag.to = to;
      items.forEach((el, i) => {
        const height = boxes[from]!.height;
        const offset = i === from ? dy : i > from && i <= to ? -height : i < from && i >= to ? height : 0;
        el.style.transform = "translateY(" + offset / zoom + "px)";
      });
    },
    { signal },
  );
  list.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId === drag?.id) finish(true);
    },
    { signal },
  );
  const cancel = () => finish();
  for (const name of ["pointercancel", "lostpointercapture"]) list.addEventListener(name, cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
  list.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && drag) {
        e.preventDefault();
        cancel();
        return;
      }
      const grip = handle(e.target);
      if (!grip || drag) return;
      const items = rows(),
        from = items.indexOf(grip.closest("li")!);
      const actions: Record<string, number> = {
        ArrowUp: from - 1,
        ArrowDown: from + 1,
        Home: 0,
        End: items.length - 1,
      };
      if (!Object.hasOwn(actions, e.key)) return;
      e.preventDefault();
      const to = actions[e.key]!;
      if (to < 0 || to === from || to >= items.length) return;
      motion.capture();
      commit(from, to);
      requestAnimationFrame(() => {
        if (!signal.aborted && list.contains(grip)) grip.focus({ preventScroll: true });
      });
    },
    { signal },
  );
  list.addEventListener(
    "click",
    (e) => {
      if (e.target instanceof Element && e.target.closest("li > button:enabled")) motion.capture();
    },
    { capture: true, signal },
  );
  return () => {
    cancel();
    motion.cancel();
    ac.abort();
  };
}
