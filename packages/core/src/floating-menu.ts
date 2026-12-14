import type { FloatingMenuOptions } from "./contracts";
import { listen, type Component } from "./component";
import { glyph } from "./action-icons";

export const floatingMenu: Component<FloatingMenuOptions, { open: boolean }> = {
  name: "FloatingMenu",
  initial: () => ({ open: false }),
  render({ h, press, p, state, set, id }) {
    const disabled = !!p.disabled || !p.items.some((i) => !i.disabled);
    const open = (p.open ?? state.open) && !disabled;
    const change = (value: boolean) => {
      if (p.open === undefined) set({ open: value });
      p.onOpenChange?.(value);
    };
    return h(
      "div",
      { class: "tg-fan", "data-open": open ? "" : undefined },
      press(
        {
          class: "tg-fan-origin",
          "aria-label": p.label ?? "快捷操作",
          "aria-expanded": open,
          "aria-controls": id,
          disabled,
          onClick: () => change(!open),
        },
        glyph(h, "plus"),
      ),
      h(
        "div",
        {
          id,
          class: "tg-fan-actions",
          role: "group",
          "aria-label": p.label ?? "快捷操作",
          "aria-hidden": !open,
        },
        ...p.items.map((item) => {
          return h(
            "div",
            { key: item.id, class: "tg-fan-arm" },
            press(
              {
                class: "tg-fan-button",
                disabled: !open || item.disabled,
                "aria-label": item.label,
                title: item.label,
                onClick: (e: MouseEvent) => {
                  if (!open || item.disabled) return;
                  (e.currentTarget as Element)
                    .closest(".tg-fan")
                    ?.querySelector<HTMLElement>(".tg-fan-origin")
                    ?.focus({ preventScroll: true });
                  change(false);
                  p.onSelect?.(item.id);
                },
              },
              glyph(h, item.icon ?? "plus"),
            ),
            h("span", { "aria-hidden": true }, item.label),
          );
        }),
      ),
    );
  },
  mount(root, read, set) {
    const events = listen();
    const origin = root.querySelector<HTMLButtonElement>(".tg-fan-origin")!;
    const fan = origin.parentElement!;
    const sign = () => (fan.matches(":dir(rtl)") ? -1 : 1);
    function measure() {
      const inline = sign();
      const x = origin.offsetLeft + origin.offsetWidth / 2;
      const y = origin.offsetTop + origin.offsetHeight / 2;
      const poses = Array.from(fan.querySelectorAll<HTMLElement>(".tg-fan-arm"), (arm) => {
        const button = arm.querySelector<HTMLElement>(".tg-fan-button")!;
        const centre = button.offsetTop + button.offsetHeight / 2;
        return { arm, centre, dx: x - arm.offsetLeft - arm.offsetWidth / 2, dy: y - arm.offsetTop - centre };
      });
      for (const { arm, centre, dx, dy } of poses) {
        arm.style.setProperty("--tg-cx", dx * inline + "px");
        arm.style.setProperty("--tg-cy", dy + "px");
        arm.style.setProperty("--tg-origin", centre + "px");
        arm.style.setProperty("--tg-arc", Math.min(16, (dx * dx) / 840) + "px");
        arm.style.setProperty("--tg-lag", Math.min(96, Math.abs(dx) * 0.37) + "ms");
      }
    }
    const observer = new ResizeObserver(measure);
    observer.observe(fan);
    function close() {
      const { p, state } = read();
      if (!(p.open ?? state.open)) return;
      if (p.open === undefined) set({ open: false });
      p.onOpenChange?.(false);
    }
    const outside = (e: Event) => {
      if (!root.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside, { signal: events.signal });
    document.addEventListener("focusin", outside, { signal: events.signal });
    root.addEventListener(
      "keydown",
      (e) => {
        if (!fan.hasAttribute("data-open")) return;
        if (e.key === "Escape") {
          e.preventDefault();
          origin.focus();
          close();
          return;
        }
        const list = Array.from(
          root.querySelectorAll<HTMLButtonElement>(".tg-fan-arm > .tg-fan-button:enabled:not([inert])"),
        );
        if (!list.length) return;
        const directions: Record<string, number> = {
          ArrowUp: 1,
          ArrowDown: -1,
          ArrowLeft: -sign(),
          ArrowRight: sign(),
        };
        const direction = Object.hasOwn(directions, e.key) ? directions[e.key]! : 0;
        const at = list.indexOf(e.target as HTMLButtonElement);
        if (!direction && e.key !== "Home" && e.key !== "End") return;
        e.preventDefault();
        let index = (at + direction + list.length) % list.length;
        if (at < 0) index = direction > 0 ? 0 : list.length - 1;
        if (e.key === "Home") index = 0;
        if (e.key === "End") index = list.length - 1;
        list[index]?.focus();
      },
      { signal: events.signal },
    );
    return {
      sync() {
        measure();
        if (origin.disabled && read().p.open === undefined) close();
      },
      dispose() {
        observer.disconnect();
        events.dispose();
      },
    };
  },
};
