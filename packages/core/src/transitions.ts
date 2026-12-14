import { prefersReducedMotion } from "@tideglass/motion/spring";
import { bounded, type Component } from "./component";
import type { DissolveOptions, RippleTransitionOptions } from "./contracts";
import { disturb } from "./surface-waves";

const length = (value: number | undefined, standard: number) => bounded(value ?? standard, 0, 4000);
export const rippleTransition: Component<RippleTransitionOptions, object> = {
  name: "RippleTransition",
  initial: () => ({}),
  render({ h, glass, slot }) {
    return glass({ class: "tg-wash", "data-tg-waves": "" }, h("div", { class: "tg-wash-content" }, slot));
  },
  mount(root, read) {
    const card = root.querySelector<HTMLElement>(".tg-wash")!;
    const content = card.querySelector<HTMLElement>(".tg-wash-content")!;
    let key = read().p.trigger;
    let motion: Animation | undefined;
    const cancel = () => {
      if (motion) {
        motion.onfinish = null;
        motion.cancel();
        motion = undefined;
      }
    };
    return {
      sync() {
        const { p } = read();
        if (p.trigger === key) return;
        key = p.trigger;
        cancel();
        const x = bounded(p.x ?? 0.5, 0, 1),
          y = bounded(p.y ?? 0.5, 0, 1);
        const duration = length(p.duration, 670);
        if (!content.animate || !duration || prefersReducedMotion()) {
          p.onFinish?.();
          return;
        }
        const r = Math.ceil(
          Math.hypot(content.offsetWidth * Math.max(x, 1 - x), content.offsetHeight * Math.max(y, 1 - y)),
        );
        const clip = (radius: number) => "circle(" + radius + "px at " + x * 100 + "% " + y * 100 + "%)";
        disturb(card, x, y);
        motion = content.animate(
          [
            { clipPath: clip(0), opacity: 0.5, scale: ".94" },
            { clipPath: clip(r * 0.7), opacity: 1, scale: "1.02", offset: 0.55 },
            { clipPath: clip(r + 2), opacity: 1, scale: "1" },
          ],
          { duration, easing: "cubic-bezier(.2,.65,.2,1)" },
        );
        motion.onfinish = () => {
          motion = undefined;
          read().p.onFinish?.();
        };
      },
      dispose: cancel,
    };
  },
};
export const dissolve: Component<DissolveOptions, object> = {
  name: "Dissolve",
  initial: () => ({}),
  render({ p, h, slot }) {
    return h(
      "div",
      { class: "tg-dissolve", "aria-hidden": p.hidden, inert: p.hidden ? true : undefined },
      h("div", { class: "tg-dissolve-content" }, slot),
      h(
        "div",
        { class: "tg-spray", "aria-hidden": true },
        ...Array.from({ length: 12 }, (_, i) =>
          h("i", {
            key: i,
            style: {
              "--tg-dx": (i % 2 ? 1 : -1) * (22 + (i % 3) * 14) + "px",
              "--tg-dy": -(24 + (i % 4) * 17) + "px",
              left: 7 + ((i * 29) % 89) + "%",
              top: 12 + ((i * 41) % 83) + "%",
              width: 5 + ((i * 7) % 11) + "px",
            },
          }),
        ),
      ),
    );
  },
  mount(root, read) {
    const card = root.querySelector<HTMLElement>(".tg-dissolve-content")!;
    const dots = Array.from(root.querySelectorAll<HTMLElement>(".tg-spray i"));
    let hidden = read().p.hidden;
    let active: Animation | undefined;
    const sprays: Animation[] = [];
    const cancel = () => {
      if (active) {
        active.onfinish = null;
        active.cancel();
        active = undefined;
      }
      for (const spray of sprays) spray.cancel();
      sprays.length = 0;
    };
    return {
      sync() {
        const { p } = read();
        if (hidden === p.hidden) return;
        hidden = p.hidden;
        const duration = length(p.duration, 600);
        if (!card.animate || !duration || prefersReducedMotion()) {
          cancel();
          p.onFinish?.(hidden);
          return;
        }
        if (active && active.playState !== "finished") {
          active.reverse();
          for (const spray of sprays) spray.reverse();
          return;
        }
        cancel();
        const frames: Keyframe[] = [
          { opacity: 1, filter: "blur(0px)", transform: "scale(1)" },
          { opacity: 0.82, filter: "blur(1.5px)", transform: "scale(1.035,.95)", offset: 0.28 },
          { opacity: 0, filter: "blur(8px)", transform: "translateY(-8px) scale(.53,.48)" },
        ];
        active = card.animate(frames, {
          duration,
          direction: hidden ? "normal" : "reverse",
          easing: "ease-in-out",
        });
        for (const dot of dots) {
          const s = getComputedStyle(dot);
          const travel = "translate(" + s.getPropertyValue("--tg-dx") + "," + s.getPropertyValue("--tg-dy") + ")";
          sprays.push(
            dot.animate(
              [
                { transform: "scale(.12)", opacity: 0 },
                { transform: "scale(1)", opacity: 0.86, offset: 0.41 },
                { transform: travel + " scale(.35)", opacity: 0 },
              ],
              { duration, direction: hidden ? "normal" : "reverse", easing: "ease-out" },
            ),
          );
        }
        active.onfinish = () => {
          active = undefined;
          sprays.length = 0;
          read().p.onFinish?.(hidden);
        };
      },
      dispose: cancel,
    };
  },
};
