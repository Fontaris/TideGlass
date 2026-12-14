import { bounded, type Component } from "./component";
import { glyph } from "./action-icons";
import type { LiquidBadgeOptions, SwipeConfirmOptions } from "./contracts";
import { drag, type Drag } from "./pointer";
import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";

export const liquidBadge: Component<LiquidBadgeOptions, { dismissed: number | null }> = {
  name: "LiquidBadge",
  initial: () => ({ dismissed: null }),
  render({ p, state, h, slot, press }) {
    const count = Math.max(0, Math.floor(p.count));
    const shown = count > 0 && state.dismissed !== p.count;
    return h(
      "div",
      { class: "tg-bead-host" },
      slot,
      h(
        "div",
        { class: "tg-bead-anchor", hidden: !shown },
        h("svg", { class: "tg-bead-link", width: 1, height: 1, "aria-hidden": "true" }, h("path", {})),
        press(
          {
            class: "tg-bead",
            disabled: p.disabled,
            "aria-label": p.label ?? "清除 " + count + " 条未读提醒",
          },
          count > 99 ? "99+" : String(count),
        ),
      ),
    );
  },
  mount(root, read, set) {
    const button = root.querySelector<HTMLButtonElement>(".tg-bead")!;
    const path = root.querySelector<SVGPathElement>(".tg-bead-link path")!;
    const anchor = button.parentElement!;
    let running: Animation | undefined;
    let scale = 1;
    const reset = () => {
      anchor.removeAttribute("data-stretch");
      anchor.removeAttribute("data-break");
      button.style.removeProperty("translate");
      path.removeAttribute("d");
    };
    const commit = () => {
      const { p, state } = read();
      if (p.disabled || p.count <= 0 || state.dismissed === p.count) return;
      if (!prefersReducedMotion()) {
        const dot = document.createElement("span");
        dot.className = "tg-pop";
        const b = button.getBoundingClientRect(),
          host = root.getBoundingClientRect();
        dot.style.left = (b.left + b.width / 2 - host.left) / scale + "px";
        dot.style.top = (b.top + b.height / 2 - host.top) / scale + "px";
        root.append(dot);
        const a = dot.animate?.(
          [
            { scale: ".3", opacity: 0.9 },
            { scale: "1.55", opacity: 0 },
          ],
          { duration: 310, easing: "ease-out" },
        );
        if (a) a.onfinish = () => dot.remove();
        else dot.remove();
      }
      set({ dismissed: p.count });
      p.onDismiss?.();
    };
    const limit = () => bounded(read().p.threshold ?? 74, 28, 260);
    const length = ({ dx, dy }: Drag) => Math.hypot(dx, dy) / scale;
    const move = (point: Drag) => {
      const d = length(point);
      const x = point.dx / scale,
        y = point.dy / scale;
      button.style.translate = x + "px " + y + "px";
      const broken = d >= limit();
      anchor.toggleAttribute("data-break", broken);
      if (d < 1 || broken) {
        path.removeAttribute("d");
        return;
      }
      const r = 10 - (7 * d) / limit(),
        nx = -y / d,
        ny = x / d;
      const v = (amount: number, at: number) => x * at + nx * amount + " " + (y * at + ny * amount);
      path.setAttribute(
        "d",
        "M" +
          v(r, 0) +
          " Q" +
          v(-r * 0.1, 0.55) +
          " " +
          v(12, 1) +
          " L" +
          v(-12, 1) +
          " Q" +
          v(r * 0.1, 0.55) +
          " " +
          v(-r, 0) +
          " A" +
          r +
          " " +
          r +
          " 0 0 1 " +
          v(r, 0) +
          " Z",
      );
    };
    const cancel = () => {
      const from = button.style.translate;
      reset();
      running?.cancel();
      if (from && !prefersReducedMotion())
        running = button.animate?.([{ translate: from }, { translate: "0px 0px" }], {
          duration: 395,
          easing: "cubic-bezier(.21,1.45,.35,1)",
        });
    };
    const binding = drag(button, {
      start() {
        if (button.disabled || anchor.hidden) return false;
        running?.cancel();
        scale = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
        anchor.setAttribute("data-stretch", "");
      },
      move,
      end(point) {
        if (length(point) < limit()) return cancel();
        move(point);
        commit();
        reset();
      },
      cancel,
    });
    const activate = (e: MouseEvent) => {
      if (!e.detail) commit();
    };
    button.addEventListener("click", activate);
    return {
      sync() {
        const { p, state } = read();
        if (p.disabled || anchor.hidden) binding.abort();
        if (state.dismissed !== null && state.dismissed !== p.count) set({ dismissed: null });
      },
      dispose() {
        binding.dispose();
        running?.cancel();
        button.removeEventListener("click", activate);
      },
    };
  },
};

export const swipeConfirm: Component<SwipeConfirmOptions, { done: boolean }> = {
  name: "SwipeConfirm",
  initial: () => ({ done: false }),
  render({ p, h, glass, press, state }) {
    const text = state.done ? (p.successLabel ?? "已确认") : (p.label ?? "滑动确认");
    return glass(
      { class: "tg-swipe-rail", "data-done": state.done ? "" : undefined },
      h("span", { role: "status" }, text),
      press(
        {
          class: "tg-swipe-knob",
          "data-tg-lens": "",
          disabled: !!p.disabled || state.done,
          "aria-label": text,
        },
        glyph(h, state.done ? "check" : "arrow"),
      ),
    );
  },
  mount(root, read, set) {
    const knob = root.querySelector<HTMLButtonElement>(".tg-swipe-knob")!;
    const rail = knob.parentElement!;
    let range = 1,
      dir = 1,
      scale = 1,
      position = 0,
      origin = 0,
      locked = false;
    const slide = createSpring(0, 360, 27, (progress) => {
      position = bounded(progress, 0, 1);
      rail.style.setProperty("--tg-drag", String(position));
    });
    let release: ReturnType<typeof setTimeout> | undefined;
    const reset = () => {
      rail.removeAttribute("data-drag");
      slide.set(locked ? 1 : 0);
    };
    const confirm = () => {
      if (locked || knob.disabled || read().p.disabled) return;
      locked = true;
      set({ done: true });
      reset();
      release = setTimeout(() => {
        locked = false;
        set({ done: false });
        reset();
      }, 1550);
      read().p.onConfirm?.();
    };
    const travel = (d: Drag) => bounded(origin + (dir * d.dx) / scale / range, 0, 1);
    const events = drag(knob, {
      start() {
        if (locked || knob.disabled) return false;
        dir = getComputedStyle(rail).direction === "rtl" ? -1 : 1;
        scale = rail.getBoundingClientRect().width / (rail.offsetWidth || 1) || 1;
        range = Math.max(1, rail.clientWidth - knob.offsetWidth - 12);
        origin = position;
        slide.set(origin, true);
        rail.setAttribute("data-drag", "");
      },
      move(d) {
        slide.set(travel(d), true);
      },
      end(d) {
        if (dir * d.dx > 0 && travel(d) >= bounded(read().p.threshold ?? 0.9, 0.5, 1)) confirm();
        else reset();
      },
      cancel: reset,
    });
    const activate = (e: MouseEvent) => {
      if (e.detail === 0) confirm();
    };
    knob.addEventListener("click", activate);
    return {
      sync() {
        if (knob.disabled) events.abort();
      },
      dispose() {
        clearTimeout(release);
        events.dispose();
        slide.stop();
        knob.removeEventListener("click", activate);
      },
    };
  },
};
