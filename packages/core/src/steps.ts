import type { LiquidStepsOptions } from "./contracts";
import { bounded, type Component } from "./component";
import { glyph } from "./action-icons";

export const liquidSteps: Component<LiquidStepsOptions, object> = {
  name: "LiquidSteps",
  initial: () => ({}),
  render({ p, h, glass }) {
    const n = p.items.length,
      at = Math.round(bounded(p.value, 0, n));
    const span = n > 1 ? (Math.min(at, n - 1) * 100) / (n - 1) : 0;
    return h(
      "div",
      {
        class: "tg-steps",
        role: "group",
        "aria-label": p.label ?? "进度",
        "data-finished": at === n ? "" : undefined,
        style: { "--tg-count": Math.max(1, n), "--tg-span": span + "%" },
      },
      n > 1
        ? h(
            "div",
            { class: "tg-steps-line", "aria-hidden": true },
            h("span", { class: "tg-step-path" }, h("i", {})),
            glass({ class: "tg-step-current" }),
          )
        : null,
      ...p.items.map((step, i) =>
        h(
          "button",
          {
            type: "button",
            key: i,
            class: "tg-plain tg-step",
            "aria-current": at === i ? "step" : undefined,
            "data-past": i < at ? "" : undefined,
            "aria-label": i + 1 + " · " + step + (i < at ? "，已完成" : ""),
            onClick: () => p.onValueChange?.(i),
          },
          h("span", { class: "tg-step-icon" }, h("span", {}, String(i + 1)), glyph(h, "check")),
          h("span", {}, step),
        ),
      ),
    );
  },
};
