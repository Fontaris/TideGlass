import type { Component } from "./component";
import type { CollectButtonOptions, MessageBubbleOptions, MorphButtonOptions } from "./contracts";
import { glyph } from "./action-icons";

const statusText = { sending: "发送中", sent: "已送达", read: "已读", failed: "发送失败" };
export const messageBubble: Component<MessageBubbleOptions, object> = {
  name: "MessageBubble",
  initial: () => ({}),
  render({ p, h, glass }) {
    return h(
      "div",
      { class: "tg-message", "data-side": p.side ?? "outgoing", key: p.replayKey ?? 0 },
      glass({ class: "tg-chat-text" }, p.text),
      p.status
        ? h(
            "div",
            { class: "tg-chat-meta", role: "status" },
            h("span", { key: p.status, class: "tg-soft-text" }, statusText[p.status]),
            p.status === "failed"
              ? h("button", { type: "button", class: "tg-plain", onClick: () => p.onRetry?.() }, "重试")
              : null,
          )
        : null,
    );
  },
};
export const collectButton: Component<CollectButtonOptions, { checked: boolean }> = {
  name: "CollectButton",
  initial: (p) => ({ checked: p.defaultChecked ?? false }),
  render({ p, state, set, h, press }) {
    const saved = p.checked ?? state.checked;
    function choose() {
      if (p.disabled) return;
      if (p.checked === undefined) set({ checked: !saved });
      p.onCheckedChange?.(!saved);
    }
    return press(
      {
        class: "tg-collect",
        "aria-pressed": saved,
        "aria-label": p.label ?? "收藏",
        disabled: p.disabled,
        onClick: choose,
      },
      h(
        "span",
        { class: "tg-bookmark-icon", "aria-hidden": true },
        glyph(h, "save"),
        glyph(h, "star"),
        ...[0, 1, 2, 3, 4, 5].map((i) => h("i", { key: i, style: { rotate: i * 60 + "deg" } })),
      ),
      h("span", { key: String(saved) }, p.label ?? (saved ? "已收藏" : "收藏")),
    );
  },
};
const labels = { play: "播放", pause: "暂停", stop: "停止" };
export const morphButton: Component<MorphButtonOptions, object> = {
  name: "MorphButton",
  initial: () => ({}),
  render({ p, h, press }) {
    const next = p.value === "play" ? "pause" : "play";
    return press(
      {
        class: "tg-morph",
        "data-symbol": p.value,
        "aria-label": p.label ?? labels[p.value],
        disabled: p.disabled,
        onClick: () => {
          if (!p.disabled) p.onValueChange?.(next);
        },
      },
      h("span", { class: "tg-transport-icon", "data-symbol": p.value, "aria-hidden": true }),
    );
  },
};
