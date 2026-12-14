import type { ScrollIndicatorOptions } from "./contracts";
import { bounded, type Component } from "./component";
import { scrollThumb } from "./scroll-thumb";

export const scrollIndicator: Component<ScrollIndicatorOptions, object> = {
  name: "ScrollIndicator",
  initial: () => ({}),
  render({ p, h, glass, id, slot }) {
    const label = p.label ?? "滚动区域";
    return h(
      "div",
      { class: "tg-scroll-frame", "data-always": p.alwaysVisible ? "" : undefined },
      h(
        "div",
        {
          class: "tg-scroll-view tg-key",
          id,
          role: "region",
          tabIndex: 0,
          "aria-label": label,
          style: { height: bounded(p.height ?? 250, 70, 1400) + "px" },
        },
        h("div", { class: "tg-scroll-inner" }, slot),
      ),
      h(
        "div",
        {
          class: "tg-scroll-lane tg-key",
          role: "scrollbar",
          tabIndex: 0,
          "aria-label": label,
          "aria-controls": id,
          "aria-orientation": "vertical",
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": 0,
        },
        glass({ class: "tg-scroll-nub", "aria-hidden": true }),
      ),
    );
  },
  mount(root, read) {
    const view = root.querySelector<HTMLElement>(".tg-scroll-view")!;
    const lane = root.querySelector<HTMLElement>(".tg-scroll-lane")!;
    const thumb = scrollThumb(view, lane, (percent) => read().p.onProgress?.(percent));
    const observer = new ResizeObserver(thumb.sync);
    observer.observe(view);
    observer.observe(view.firstElementChild!);
    return {
      sync: thumb.sync,
      dispose() {
        observer.disconnect();
        thumb.dispose();
      },
    };
  },
};
