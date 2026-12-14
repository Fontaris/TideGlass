import type { FloatingWindowOptions } from "./contracts";
import { bounded, listen, type Component } from "./component";
import { createSpring } from "@tideglass/motion/spring";
import { drag } from "./pointer";
import { glyph } from "./action-icons";

export const floatingWindow: Component<FloatingWindowOptions, { mini: boolean; closed: boolean }> = {
  name: "FloatingWindow",
  initial: (p) => ({ mini: p.defaultMinimized ?? false, closed: false }),
  render({ p, h, glass, slot, set, state, id, press }) {
    const { mini, closed } = state;
    const toggle = () => {
      set({ mini: !mini });
      p.onMinimizeChange?.(!mini);
    };
    return h(
      "div",
      { class: "tg-float-area", "data-mini": mini ? "" : undefined, "data-closed": closed ? "" : undefined },
      glass(
        {
          class: "tg-float-card",
          role: "region",
          "aria-label": p.title,
          inert: closed ? true : undefined,
          "aria-hidden": closed,
        },
        h(
          "div",
          { class: "tg-float-title" },
          h(
            "button",
            {
              type: "button",
              class: "tg-plain tg-window-grab",
              "aria-label": "移动" + p.title,
              "aria-describedby": id,
            },
            glyph(h, "grip"),
            h("span", { class: "tg-truncate" }, p.title),
          ),
          h(
            "button",
            {
              type: "button",
              class: "tg-plain tg-round",
              "aria-label": mini ? "还原" : "最小化",
              "aria-expanded": !mini,
              onClick: toggle,
            },
            glyph(h, mini ? "expand" : "minus"),
          ),
          h(
            "button",
            {
              type: "button",
              class: "tg-plain tg-round",
              "aria-label": "关闭",
              onClick: () => {
                set({ closed: true });
                p.onClose?.();
              },
            },
            glyph(h, "close"),
          ),
        ),
        h("div", { class: "tg-window-body", "aria-hidden": mini, inert: mini ? true : undefined }, h("div", {}, slot)),
        h("span", { id, class: "tg-assist" }, "使用方向键移动，Home 和 End 停靠两侧"),
      ),
      press(
        { class: "tg-restore-window", hidden: !closed, onClick: () => set({ closed: false }) },
        glyph(h, "expand"),
        p.title,
      ),
    );
  },
  mount(root, read) {
    const events = listen();
    const area = root.querySelector<HTMLElement>(".tg-float-area")!;
    const card = area.querySelector<HTMLElement>(".tg-float-card")!;
    const handle = card.querySelector<HTMLButtonElement>(".tg-window-grab")!;
    const restore = area.querySelector<HTMLButtonElement>(".tg-restore-window")!;
    let x = 0,
      y = 0,
      x0 = 0,
      y0 = 0,
      sx = 0,
      sy = 0,
      zoom = 1,
      start = true,
      closed = false;
    let edge: 0 | 1 | undefined;
    const move = () => {
      card.style.transform = "translate(" + x + "px," + y + "px)";
    };
    const left = createSpring(0, 321, 26, (v) => {
      x = bounded(v, 0, sx);
      move();
    });
    const top = createSpring(0, 321, 26, (v) => {
      y = bounded(v, 0, sy);
      move();
    });
    const place = (a: number, b: number, instant = false) => {
      left.set(bounded(a, 0, sx), instant);
      top.set(bounded(b, 0, sy), instant);
    };
    function measure() {
      sx = Math.max(0, area.clientWidth - card.offsetWidth);
      sy = Math.max(0, area.clientHeight - card.offsetHeight);
      zoom = area.getBoundingClientRect().width / (area.offsetWidth || 1) || 1;
      if (start && area.clientWidth) {
        place(sx / 2, sy / 2, true);
        start = false;
      } else place(edge === undefined ? x : edge * sx, y, true);
    }
    const binding = drag(handle, {
      start() {
        if (read().state.closed) return false;
        measure();
        x0 = x;
        y0 = y;
        edge = undefined;
        area.setAttribute("data-moving", "");
      },
      move: (d) => place(x0 + d.dx / zoom, y0 + d.dy / zoom, true),
      end: (d) => {
        area.removeAttribute("data-moving");
        if (Math.hypot(d.dx, d.dy) < 3) return;
        edge = x < sx / 2 ? 0 : 1;
        place(edge * sx, y);
      },
      cancel() {
        area.removeAttribute("data-moving");
        place(x0, y0);
      },
    });
    handle.addEventListener(
      "keydown",
      (e) => {
        const step = e.shiftKey ? 40 : 12;
        const destinations: Record<string, [number, number]> = {
          ArrowLeft: [x - step, y],
          ArrowRight: [x + step, y],
          ArrowUp: [x, y - step],
          ArrowDown: [x, y + step],
          Home: [0, y],
          End: [sx, y],
        };
        if (!Object.hasOwn(destinations, e.key)) return;
        e.preventDefault();
        edge = e.key === "Home" ? 0 : e.key === "End" ? 1 : undefined;
        place(...destinations[e.key]!);
      },
      { signal: events.signal },
    );
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(card);
    measure();
    return {
      sync() {
        const current = read().state.closed;
        if (closed !== current) {
          closed = current;
          binding.abort();
          (closed ? restore : handle).focus({ preventScroll: true });
        }
      },
      dispose() {
        events.dispose();
        binding.dispose();
        observer.disconnect();
        left.stop();
        top.stop();
      },
    };
  },
};
