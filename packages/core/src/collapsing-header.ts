import type { CollapsingHeaderOptions } from "./contracts";
import { bounded, listen, type Component } from "./component";
import { glyph } from "./action-icons";

export const collapsingHeader: Component<CollapsingHeaderOptions, object> = {
  name: "CollapsingHeader",
  initial: () => ({}),
  render({ p, h, glass, slot, id }) {
    return h(
      "div",
      {
        class: "tg-folding tg-key",
        style: { height: bounded(p.height ?? 326, 144, 1300) + "px" },
        role: "region",
        tabIndex: 0,
        "aria-labelledby": id,
      },
      glass(
        { class: "tg-folding-head" },
        h(
          "div",
          { class: "tg-header-line" },
          h("strong", { id, class: "tg-truncate" }, p.title),
          p.actionLabel
            ? h(
                "button",
                {
                  class: "tg-plain tg-round",
                  type: "button",
                  "aria-label": p.actionLabel,
                  onClick: () => p.onAction?.(),
                },
                glyph(h, "plus"),
              )
            : null,
        ),
        p.subtitle ? h("span", { class: "tg-soft-text tg-truncate" }, p.subtitle) : null,
      ),
      h("div", { class: "tg-folding-content" }, slot),
    );
  },
  mount(root) {
    const events = listen();
    const view = root.querySelector<HTMLElement>(".tg-folding")!;
    const sync = () => view.style.setProperty("--tg-folded", String(bounded(view.scrollTop / 72, 0, 1)));
    view.addEventListener("scroll", sync, { signal: events.signal, passive: true });
    return { ...events, sync };
  },
};
