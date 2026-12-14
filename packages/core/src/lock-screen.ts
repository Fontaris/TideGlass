import type { LockScreenOptions } from "./contracts";
import { bounded, type Component } from "./component";
import { attachGlassText, clockWidth } from "./glass-text";
import { glyph } from "./action-icons";
import { drag } from "./pointer";
import { disturb } from "./surface-waves";

export const lockScreen: Component<LockScreenOptions, object> = {
  name: "LockScreen",
  initial: () => ({}),
  render({ p, h, press, glass }) {
    const width = clockWidth(p.time, "clock");
    return h(
      "section",
      { class: "tg-lockscreen", "aria-label": "锁屏预览" },
      h("div", { class: "tg-lock-date" }, p.date),
      h(
        "span",
        { class: "tg-glass-text tg-lock-time", "data-clock": width ? "" : undefined, style: { width } },
        h("span", { class: "tg-glass-ink" }, p.time),
      ),
      h(
        "div",
        { class: "tg-lock-feed" },
        ...(p.notifications ?? []).map((item) =>
          press(
            { class: "tg-lock-item", key: item.id, onClick: () => p.onSelect?.(item.id) },
            glyph(h, item.icon ?? "bell"),
            h(
              "span",
              { class: "tg-truncate" },
              h("strong", { class: "tg-truncate" }, item.title),
              item.detail ? h("small", { class: "tg-truncate" }, item.detail) : null,
            ),
            item.time ? h("small", {}, item.time) : null,
          ),
        ),
        p.track
          ? glass(
              { class: "tg-lock-music", "data-tg-waves": "" },
              glyph(h, "music"),
              h(
                "div",
                { class: "tg-truncate" },
                h("strong", { class: "tg-truncate" }, p.track),
                p.artist ? h("div", { class: "tg-soft-text tg-truncate" }, p.artist) : null,
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "tg-plain tg-round",
                  "aria-label": p.playing ? "暂停" : "播放",
                  onClick: (e: MouseEvent) => {
                    const card = (e.currentTarget as HTMLElement).parentElement!;
                    disturb(card, 0.84, 0.5);
                    p.onAction?.(p.playing ? "pause" : "play");
                  },
                },
                h("span", {
                  class: "tg-transport-icon",
                  "data-symbol": p.playing ? "pause" : "play",
                  "aria-hidden": true,
                }),
              ),
            )
          : null,
      ),
      h(
        "div",
        { class: "tg-lock-actions" },
        press({ class: "tg-round", "aria-label": "手电筒", onClick: () => p.onAction?.("light") }, glyph(h, "bulb")),
        press({ class: "tg-round", "aria-label": "相机", onClick: () => p.onAction?.("camera") }, glyph(h, "camera")),
      ),
      h(
        "button",
        {
          class: "tg-plain tg-unlock",
          type: "button",
          "aria-label": "上滑打开",
          onClick: (e: MouseEvent) => {
            if (!e.detail) p.onAction?.("unlock");
          },
        },
        h("span", {}),
      ),
    );
  },
  mount(root, read) {
    const clock = root.querySelector<HTMLElement>(".tg-lock-time")!;
    const handle = root.querySelector<HTMLElement>(".tg-unlock")!;
    let ticker: ReturnType<typeof attachGlassText> | undefined;
    let text: string | undefined;
    const reset = () => {
      root.removeAttribute("data-slide");
      root.style.removeProperty("--tg-swiping");
    };
    const binding = drag(handle, {
      start() {
        root.setAttribute("data-slide", "");
      },
      move: ({ dy }) => root.style.setProperty("--tg-swiping", String(bounded(-dy / 88, 0, 1))),
      end: ({ dy }) => {
        reset();
        if (dy < -44) read().p.onAction?.("unlock");
      },
      cancel: reset,
    });
    return {
      sync() {
        const { time } = read().p;
        if (text !== time) {
          ticker?.();
          text = time;
          ticker = time ? attachGlassText(clock) : undefined;
        }
      },
      dispose() {
        ticker?.();
        binding.dispose();
      },
    };
  },
};
