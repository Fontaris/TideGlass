import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";
import { listen, type Component } from "./component";
import type { MagneticDropOptions } from "./contracts";
import { glyph } from "./action-icons";
import { drag, type Drag } from "./pointer";
import { disturb } from "./surface-waves";

export const magneticDrop: Component<MagneticDropOptions, object> = {
  name: "MagneticDrop",
  initial: () => ({}),
  render({ p, press, h, glass, id }) {
    const target = p.targetLabel ?? "收藏夹";
    return h(
      "div",
      { class: "tg-magnetic" },
      h(
        "div",
        { class: "tg-drop-start" },
        press(
          {
            class: "tg-drop-drag",
            "aria-label": (p.label ?? "照片") + "移入" + target,
            "aria-describedby": id,
            disabled: p.disabled,
          },
          glyph(h, "photo"),
        ),
        h("span", {}, p.label ?? "照片"),
      ),
      h("span", { class: "tg-drop-guide", "aria-hidden": true }, glyph(h, "arrow")),
      h(
        "div",
        { class: "tg-drop-end" },
        glass({ class: "tg-drop-target", "data-tg-waves": "" }, glyph(h, "folder")),
        h("span", {}, target),
      ),
      h("span", { class: "tg-assist", id }, "拖到目标后松开，或按回车完成"),
    );
  },
  mount(root, read) {
    const events = listen();
    const origin = root.querySelector<HTMLElement>(".tg-drop-start")!;
    const button = root.querySelector<HTMLButtonElement>(".tg-drop-drag")!;
    const target = root.querySelector<HTMLElement>(".tg-drop-target")!;
    let x = 0,
      y = 0,
      k = 1,
      tx = 0,
      ty = 0,
      reach = 1;
    let committed = false;
    let animation: Animation | undefined;
    function measure() {
      const b = origin.getBoundingClientRect(),
        d = target.getBoundingClientRect();
      k = b.width / (origin.offsetWidth || 1) || 1;
      tx = (d.x + d.width / 2 - b.x - b.width / 2) / k;
      ty = (d.y + d.height / 2 - b.y) / k - button.offsetHeight / 2;
      reach = Math.max(42, target.offsetWidth * 0.78);
    }
    const position = () => {
      button.style.translate = x + "px " + y + "px";
    };
    const springX = createSpring(0, 354, 22, (n) => {
      x = n;
      position();
    });
    const springY = createSpring(0, 354, 22, (n) => {
      y = n;
      position();
    });
    const stop = () => {
      delete root.dataset.drag;
      delete root.dataset.near;
    };
    const reset = () => {
      stop();
      springX.set(0);
      springY.set(0);
    };
    const inRange = (point: Drag) => Math.hypot(point.dx / k - tx, point.dy / k - ty) < reach;
    function move(point: Drag) {
      const near = inRange(point);
      root.toggleAttribute("data-near", near);
      const pull = near ? 0.78 : 0;
      springX.set((point.dx / k) * (1 - pull) + tx * pull, !near);
      springY.set((point.dy / k) * (1 - pull) + ty * pull, !near);
    }
    const drop = () => {
      if (committed || read().p.disabled) return;
      committed = true;
      stop();
      springX.stop();
      springY.stop();
      const from = { translate: x + "px " + y + "px", scale: "1", opacity: 1 };
      const to = tx + "px " + ty + "px";
      springX.set(0, true);
      springY.set(0, true);
      const finish = () => {
        committed = false;
        if (animation) animation.onfinish = null;
        animation = undefined;
      };
      if (!prefersReducedMotion())
        animation = button.animate?.(
          [
            from,
            { translate: to, scale: "1.09 .86", offset: 0.41, opacity: 1 },
            { translate: to, scale: ".12", offset: 0.59, opacity: 0 },
            { translate: "0px 0px", scale: ".36", offset: 0.6, opacity: 0 },
            { translate: "0px 0px", scale: "1.08", offset: 0.87, opacity: 1 },
            { translate: "0px 0px", scale: "1", opacity: 1 },
          ],
          { duration: 630, easing: "ease-in-out" },
        );
      if (animation) animation.onfinish = finish;
      else finish();
      disturb(target);
      read().p.onDrop?.();
    };
    const binding = drag(button, {
      start() {
        if (committed || button.disabled) return false;
        measure();
        root.dataset.drag = "";
      },
      move,
      end: (d) => (inRange(d) ? drop() : reset()),
      cancel: reset,
    });
    button.addEventListener(
      "click",
      (e) => {
        if (!e.detail) {
          measure();
          drop();
        }
      },
      { signal: events.signal },
    );
    return {
      sync() {
        if (button.disabled) binding.abort();
      },
      dispose() {
        binding.dispose();
        events.dispose();
        animation?.cancel();
        springX.stop();
        springY.stop();
      },
    };
  },
};
