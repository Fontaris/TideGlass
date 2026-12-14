import type { QuickAction, SharePanelOptions } from "./contracts";
import type { Component } from "./component";
import { panelDialog } from "./panel-dialog";
import { glyph } from "./action-icons";

export const sharePanel: Component<SharePanelOptions, { open: boolean }> = {
  name: "SharePanel",
  initial: () => ({ open: false }),
  render({ p, state, set, id, h, glass, press }) {
    const open = p.open ?? state.open;
    const change = (next: boolean) => {
      if (p.open === undefined) set({ open: next });
      p.onOpenChange?.(next);
    };
    const item = (entry: QuickAction, person: boolean) => {
      return h(
        "button",
        {
          class: "tg-plain",
          key: entry.id,
          type: "button",
          disabled: entry.disabled,
          onClick: () => {
            change(false);
            p.onSelect?.(entry.id);
          },
        },
        person ? glass({ class: "tg-person" }, glyph(h, entry.icon ?? "person")) : glyph(h, entry.icon ?? "share"),
        h("span", { class: "tg-truncate" }, entry.label),
      );
    };
    return h(
      "div",
      {},
      press(
        {
          class: "tg-share-open",
          "aria-haspopup": "dialog",
          "aria-expanded": open,
          "aria-controls": id,
          onClick: () => change(true),
        },
        glyph(h, "share"),
        p.label ?? "分享",
      ),
      h(
        "dialog",
        { class: "tg-panel-dialog tg-action-panel", id, "aria-labelledby": id + "-name" },
        glass(
          { class: "tg-share-body" },
          h(
            "div",
            { class: "tg-panel-heading" },
            h(
              "div",
              {},
              h("strong", { id: id + "-name" }, p.title),
              p.detail ? h("small", { class: "tg-soft-text" }, p.detail) : null,
            ),
            h(
              "button",
              {
                class: "tg-plain tg-round",
                type: "button",
                "aria-label": "关闭",
                onClick: () => change(false),
              },
              glyph(h, "close"),
            ),
          ),
          p.contacts?.length
            ? h(
                "div",
                { class: "tg-people", role: "group", "aria-label": "联系人" },
                ...p.contacts.map((a) => item(a, true)),
              )
            : null,
          h(
            "div",
            { class: "tg-share-list", role: "group", "aria-label": "分享操作" },
            ...p.actions.map((a) => item(a, false)),
          ),
        ),
      ),
    );
  },
  mount(root, read, set) {
    const dialog = root.querySelector("dialog")!;
    return panelDialog(
      dialog,
      () => read().p.open ?? read().state.open,
      () => {
        const { p } = read();
        if (p.open === undefined) set({ open: false });
        p.onOpenChange?.(false);
      },
      () => dialog.querySelector(".tg-share-list button:enabled,.tg-people button:enabled,button:enabled"),
    );
  },
};
