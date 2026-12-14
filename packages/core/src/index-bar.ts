import type { IndexBarOptions } from "./contracts";
import { bounded, listen, type Component } from "./component";
import { drag } from "./pointer";
function selected(items: readonly string[], v: string) {
  return Math.max(0, items.indexOf(v));
}
export const indexBar: Component<IndexBarOptions, { value: string }> = {
  name: "IndexBar",
  initial: (p) => ({ value: p.defaultValue ?? p.items[0] ?? "" }),
  render({ p, state, glass, h, id }) {
    const index = selected(p.items, p.value ?? state.value);
    const n = p.items.length;
    return glass(
      {
        class: "tg-index-strip tg-key",
        role: "listbox",
        tabIndex: n ? 0 : -1,
        "aria-label": p.label ?? "快速索引",
        "aria-activedescendant": n ? id + "-" + index : undefined,
        style: { "--tg-at": index, "--tg-rows": n || 1 },
      },
      ...p.items.map((name, i) =>
        h("span", { role: "option", key: i, id: id + "-" + i, "aria-selected": index === i }, name),
      ),
      glass({ class: "tg-index-hover", "aria-hidden": true }, p.items[index] ?? ""),
    );
  },
  mount(root, read, set) {
    const events = listen();
    const strip = root.querySelector<HTMLElement>(".tg-index-strip")!;
    const bubble = strip.querySelector<HTMLElement>(".tg-index-hover")!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const notify = (i: number) => {
      const { p, state } = read();
      const value = p.items[i];
      if (value === undefined) return;
      if (value !== (p.value ?? state.value)) {
        if (p.value === undefined) set({ value });
        p.onValueChange?.(value);
      }
    };
    const reveal = () => {
      clearTimeout(timer);
      const box = strip.getBoundingClientRect();
      strip.toggleAttribute(
        "data-right",
        box.left < bubble.offsetWidth + 20 && box.right + bubble.offsetWidth + 20 < innerWidth,
      );
      strip.setAttribute("data-active", "");
    };
    const hide = () => {
      strip.removeAttribute("data-tracking");
      clearTimeout(timer);
      timer = setTimeout(() => strip.removeAttribute("data-active"), 430);
    };
    const at = (y: number) => {
      const box = strip.getBoundingClientRect(),
        n = read().p.items.length;
      notify(bounded(Math.floor(((y - box.top) * n) / (box.height || 1)), 0, n - 1));
    };
    const binding = drag(strip, {
      start(point) {
        if (!read().p.items.length) return false;
        reveal();
        strip.setAttribute("data-tracking", "");
        at(point.y);
      },
      move: (point) => at(point.y),
      end: hide,
      cancel: hide,
    });
    strip.addEventListener(
      "click",
      (e) => {
        if (e.detail === 0 && e.target instanceof Element) {
          const option = e.target.closest("[role=option]");
          if (!option) return;
          reveal();
          notify(Array.from(strip.querySelectorAll("[role=option]")).indexOf(option));
          hide();
        }
      },
      { signal: events.signal },
    );
    strip.addEventListener(
      "keydown",
      (e) => {
        const { p, state } = read();
        const index = selected(p.items, p.value ?? state.value);
        const n = p.items.length;
        if (!n) return;
        const keys: Record<string, number> = {
          Home: 0,
          End: n - 1,
          ArrowUp: index - 1,
          ArrowDown: index + 1,
          PageUp: index - 5,
          PageDown: index + 5,
        };
        const next = Object.hasOwn(keys, e.key)
          ? keys[e.key]!
          : e.key.length === 1
            ? p.items.findIndex((k) => k.toLowerCase() === e.key.toLowerCase())
            : -1;
        if (next === -1 && e.key !== "ArrowUp") return;
        e.preventDefault();
        reveal();
        notify(bounded(next, 0, n - 1));
        hide();
      },
      { signal: events.signal },
    );
    return {
      dispose() {
        clearTimeout(timer);
        events.dispose();
        binding.dispose();
      },
    };
  },
};
