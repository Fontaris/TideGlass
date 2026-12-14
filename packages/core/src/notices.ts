import { listen, type Component } from "./component";
import { prefersReducedMotion } from "@tideglass/motion/spring";
import { drag } from "./pointer";
import { glyph } from "./action-icons";
import type { NotificationCenterOptions } from "./contracts";

export const notificationCenter: Component<NotificationCenterOptions, { expanded: boolean }> = {
  name: "NotificationCenter",
  initial: (p) => ({ expanded: p.defaultExpanded ?? false }),
  render({ p, state, h, glass, set, id }) {
    const n = p.items.length;
    const expanded = state.expanded || n < 2;
    const title = p.label ?? "通知中心";
    return h(
      "section",
      { class: "tg-notices", "aria-label": title, "data-expanded": expanded ? "" : undefined },
      h(
        "div",
        { class: "tg-notices-heading" },
        h("strong", {}, title),
        n > 1
          ? h(
              "button",
              {
                class: "tg-plain",
                type: "button",
                "aria-controls": id,
                "aria-expanded": expanded,
                onClick: () => set({ expanded: !state.expanded }),
              },
              expanded ? "收起" : "展开 " + n + " 条",
            )
          : null,
        n
          ? h(
              "button",
              { class: "tg-plain tg-round", type: "button", "aria-label": "清除全部", "data-clear": "" },
              glyph(h, "close"),
            )
          : null,
      ),
      h(
        "div",
        {
          class: "tg-notice-stack",
          id,
          role: "list",
          style: { "--tg-count": n, "--tg-visible": Math.max(0, Math.min(2, n - 1)) },
        },
        !n ? glass({ class: "tg-notice-empty", role: "status", tabIndex: -1 }, "暂无通知") : null,
        ...p.items.map((item, i) =>
          h(
            "div",
            {
              class: "tg-notice-layer",
              key: item.id,
              role: "listitem",
              "data-index": i,
              "aria-hidden": !expanded && i > 0,
              inert: !expanded && i > 0 ? true : undefined,
              style: { "--tg-index": i, "--tg-layer": Math.min(2, i), zIndex: n - i },
            },
            glass(
              { class: "tg-notice-row" },
              h(
                "button",
                {
                  class: "tg-plain tg-open-notice",
                  type: "button",
                  "data-open-item": "",
                  onClick: () => {
                    if (!expanded) set({ expanded: true });
                    else p.onSelect?.(item.id);
                  },
                },
                glyph(h, item.icon ?? "bell"),
                h(
                  "span",
                  { class: "tg-truncate" },
                  h("strong", { class: "tg-truncate" }, item.title),
                  item.detail ? h("span", { class: "tg-truncate tg-soft-text" }, item.detail) : null,
                ),
                item.time ? h("small", {}, item.time) : null,
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "tg-plain tg-round",
                  "data-close-item": "",
                  "aria-label": "清除" + item.title,
                },
                glyph(h, "close"),
              ),
            ),
          ),
        ),
      ),
    );
  },
  mount(root, read) {
    const events = listen();
    const stack = root.querySelector<HTMLElement>(".tg-notice-stack")!;
    let row: HTMLElement | undefined,
      scale = 1,
      ignore = false;
    const leaving = new Map<HTMLElement, Animation>();
    let pending: { owner: Element; index: number; close: boolean } | undefined;
    function restoreFocus() {
      if (!pending) return;
      const { owner, index, close } = pending;
      const active = root.ownerDocument.activeElement;
      if (active === owner && root.contains(owner) && !owner.closest("[inert]")) return;
      pending = undefined;
      if (active !== owner && active !== root.ownerDocument.body) return;
      const rows = stack.querySelectorAll<HTMLElement>(".tg-notice-layer:not([inert])");
      const next = rows[Math.min(index, rows.length - 1)];
      const target = next
        ? next.querySelector<HTMLElement>(close ? "[data-close-item]" : "[data-open-item]")
        : stack.querySelector<HTMLElement>(".tg-notice-empty");
      target?.focus({ preventScroll: true });
    }
    function remove(target: HTMLElement, dir: number) {
      if (leaving.has(target) || leaving.has(stack)) return;
      if (target === stack) {
        binding.abort();
        for (const motion of leaving.values()) {
          motion.onfinish = null;
          motion.cancel();
        }
        leaving.clear();
      }
      const id = read().p.items[Number(target.dataset.index)]?.id;
      const commit = () => {
        const { p } = read();
        const owner = root.ownerDocument.activeElement;
        if (owner && (target.contains(owner) || (target === stack && root.contains(owner)))) {
          pending = {
            owner,
            index: Number(target.dataset.index) || 0,
            close: owner.hasAttribute("data-close-item"),
          };
        }
        if (target === stack) p.onClear?.();
        else if (id !== undefined && p.items.some((item) => item.id === id)) p.onDismiss?.(id);
      };
      const face = target === stack ? stack : target.querySelector<HTMLElement>(".tg-notice-row")!;
      if (!face.animate || !face.offsetWidth || prefersReducedMotion()) {
        commit();
        return;
      }
      const from = getComputedStyle(face).transform;
      face.style.removeProperty("transform");
      const to =
        target === stack ? "translateY(-20px) scale(.74,.64)" : "translateX(" + dir * 110 + "%) scale(.92,.74)";
      const frames: Keyframe[] = [{ transform: from, opacity: 1 }];
      if (target === stack) frames.push({ transform: "translateY(3px) scale(1.015,.97)", opacity: 1, offset: 0.2 });
      frames.push({ transform: to, opacity: 0 });
      const animation = face.animate(frames, {
        duration: target === stack ? 312 : 267,
        easing: "cubic-bezier(.25,.35,.22,1)",
      });
      leaving.set(target, animation);
      animation.onfinish = () => {
        leaving.delete(target);
        commit();
      };
    }
    const reset = () => {
      const face = row?.querySelector<HTMLElement>(".tg-notice-row");
      if (face) {
        face.removeAttribute("data-drag");
        face.style.removeProperty("transform");
      }
      row = undefined;
    };
    const binding = drag(stack, {
      capture: (e) =>
        e.target instanceof Element ? (e.target.closest<HTMLElement>("[data-open-item]") ?? stack) : stack,
      start(_, e) {
        if (!(e.target instanceof Element) || e.target.closest("[data-close-item]")) return false;
        const layer = e.target.closest<HTMLElement>(".tg-notice-layer");
        if (!layer || layer.inert || leaving.has(layer) || leaving.has(stack)) return false;
        row = layer;
        ignore = false;
        scale = stack.getBoundingClientRect().width / (stack.offsetWidth || 1) || 1;
        return true;
      },
      move: ({ dx, dy }) => {
        if (!row || Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
        ignore = true;
        const face = row.querySelector<HTMLElement>(".tg-notice-row")!;
        face.setAttribute("data-drag", "");
        face.style.transform = "translateX(" + dx / scale + "px)";
      },
      end: ({ dx, dy }) => {
        if (
          row &&
          ignore &&
          Math.abs(dx) > Math.abs(dy) &&
          Math.abs(dx) / scale > Math.min(90, Math.max(32, row.offsetWidth * 0.32))
        )
          remove(row, Math.sign(dx));
        reset();
      },
      cancel: reset,
    });
    root.addEventListener(
      "click",
      (e) => {
        if (!(e.target instanceof Element)) return;
        const opening = e.target.closest("[data-open-item]");
        const item = e.target.closest<HTMLElement>(".tg-notice-layer");
        if (opening && ((ignore && e.detail > 0) || leaving.has(stack) || (item && leaving.has(item)))) {
          ignore = false;
          e.stopPropagation();
          return;
        }
        if (e.target.closest("[data-clear]")) remove(stack, 1);
        if (item && e.target.closest("[data-close-item]")) remove(item, 1);
      },
      { signal: events.signal, capture: true },
    );
    root.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Delete" || !(e.target instanceof Element)) return;
        const item = e.target.closest<HTMLElement>(".tg-notice-layer");
        if (item) {
          e.preventDefault();
          remove(item, 1);
        }
      },
      { signal: events.signal },
    );
    return {
      sync() {
        if (!read().state.expanded && stack.scrollTop) stack.scrollTop = 0;
        restoreFocus();
      },
      dispose() {
        events.dispose();
        binding.dispose();
        for (const a of leaving.values()) {
          a.onfinish = null;
          a.cancel();
        }
        leaving.clear();
      },
    };
  },
};
