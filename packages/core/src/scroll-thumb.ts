import { bounded, listen } from "./component";
import { drag } from "./pointer";

export function scrollThumb(view: HTMLElement, lane: HTMLElement, onProgress?: (percent: number) => void) {
  const events = listen();
  const { signal } = events;
  const thumb = lane.firstElementChild as HTMLElement;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let grab = 0,
    last = -1;
  const total = () => Math.max(0, view.scrollHeight - view.clientHeight);
  const travel = () => Math.max(0, lane.clientHeight - thumb.offsetHeight);
  const wake = () => {
    clearTimeout(timer);
    lane.setAttribute("data-active", "");
    timer = setTimeout(() => lane.removeAttribute("data-active"), 820);
  };
  function sync() {
    const max = total();
    if (lane.hidden !== max <= 0) lane.hidden = max <= 0;
    const ratio = max ? bounded(view.scrollTop / max, 0, 1) : 0;
    const length = lane.clientHeight;
    const size = Math.min(length, Math.max(27, (length * view.clientHeight) / (view.scrollHeight || 1)));
    const pos = (length - size) * ratio;
    const pixels = size + "px";
    if (thumb.style.height !== pixels) thumb.style.height = pixels;
    thumb.style.transform = "translateY(" + pos + "px)";
    const level = Math.round(ratio * 100);
    if (lane.getAttribute("role") === "scrollbar") lane.setAttribute("aria-valuenow", String(level));
    if (last !== level) {
      if (last !== -1) onProgress?.(level);
      last = level;
    }
  }
  const finish = () => {
    lane.removeAttribute("data-held");
    wake();
  };
  const adjust = (y: number) => {
    const box = lane.getBoundingClientRect();
    view.scrollTop =
      total() * bounded((((y - box.top) * lane.clientHeight) / (box.height || 1) - grab) / (travel() || 1), 0, 1);
    sync();
  };
  const binding = drag(lane, {
    start(point, e) {
      if (!total()) return false;
      e.preventDefault();
      lane.setAttribute("data-held", "");
      const b = thumb.getBoundingClientRect();
      grab =
        point.y >= b.top && point.y <= b.bottom
          ? ((point.y - b.top) * thumb.offsetHeight) / (b.height || 1)
          : thumb.offsetHeight / 2;
      adjust(point.y);
    },
    move: (point) => adjust(point.y),
    end: (point) => {
      adjust(point.y);
      finish();
    },
    cancel: finish,
  });
  lane.addEventListener(
    "keydown",
    (e) => {
      const n = view.scrollTop,
        step = view.clientHeight * 0.85;
      const keys: Record<string, number> = {
        ArrowUp: n - 36,
        ArrowDown: n + 36,
        PageUp: n - step,
        PageDown: n + step,
        Home: 0,
        End: total(),
      };
      if (!Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      view.scrollTop = keys[e.key]!;
      sync();
      wake();
    },
    { signal },
  );
  view.addEventListener(
    "scroll",
    () => {
      sync();
      wake();
    },
    { signal, passive: true },
  );

  return {
    sync,
    dispose() {
      events.dispose();
      clearTimeout(timer);
      binding.dispose();
    },
  };
}
