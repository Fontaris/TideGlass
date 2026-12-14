import { percent, type Component } from "./component";
import type { ImageCompareOptions } from "./contracts";

export const imageCompare: Component<ImageCompareOptions, { value: number }> = {
  name: "ImageCompare",
  initial: (p) => ({ value: percent(p.defaultValue ?? 50) }),
  render({ p, state, set, h, glass }) {
    const value = percent(p.value ?? state.value);
    const before = p.beforeLabel ?? "之前",
      after = p.afterLabel ?? "之后";
    const label = (name: string, side: string) => glass({ class: "tg-photo-label", "data-side": side }, name);
    return h(
      "div",
      { class: "tg-compare", style: { "--tg-split": value + "%" } },
      h("img", { src: p.after, alt: after, draggable: false }),
      h("img", { src: p.before, alt: before, draggable: false, class: "tg-before" }),
      label(before, "start"),
      label(after, "end"),
      h(
        "div",
        { class: "tg-compare-line", "aria-hidden": true },
        glass(
          { class: "tg-compare-knob" },
          h(
            "svg",
            {
              width: 26,
              height: 24,
              viewBox: "0 0 26 24",
              class: "tg-mark",
              fill: "none",
              stroke: "currentColor",
            },
            h("path", { d: "m9 7-5 5 5 5M17 7l5 5-5 5" }),
          ),
        ),
      ),
      h("input", {
        type: "range",
        min: 0,
        max: 100,
        step: 1,
        value,
        dir: "ltr",
        "aria-label": before + "和" + after + "对比",
        "aria-valuetext": before + " " + value + "%，" + after + " " + (100 - value) + "%",
        onInput: (e: Event) => {
          const next = percent((e.currentTarget as HTMLInputElement).valueAsNumber);
          if (p.value === undefined) set({ value: next });
          p.onValueChange?.(next);
        },
      }),
    );
  },
};
