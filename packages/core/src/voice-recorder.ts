import { bounded, listen, type Component } from "./component";
import type { VoiceRecorderOptions, VoiceCancelReason } from "./contracts";
import { glyph } from "./action-icons";
import { drag } from "./pointer";

interface Session {
  active: boolean;
  cancel: boolean;
  seconds: number;
}
export const voiceRecorder: Component<VoiceRecorderOptions, Session> = {
  name: "VoiceRecorder",
  initial: () => ({ active: false, cancel: false, seconds: 0 }),
  render({ p, state, h, press, glass, id }) {
    const { active, cancel, seconds } = state;
    const title = p.label ?? "按住说话";
    const text = cancel ? "松开取消" : active ? "松开发送" : title;
    const count = 16;
    return h(
      "div",
      { class: "tg-recorder", "data-live": active ? "" : undefined, "data-cancel": cancel ? "" : undefined },
      glass(
        { class: "tg-voice-pop", "aria-hidden": true },
        glyph(h, cancel ? "trash" : "microphone"),
        h(
          "span",
          { class: "tg-record-meter", "data-demo": p.levels?.length ? undefined : "" },
          ...Array.from({ length: count }, (_, i) => {
            const values = p.levels;
            const amplitude = values?.length
              ? bounded(values[Math.floor((i * values.length) / count)] ?? 0, 0, 1)
              : 0.6;
            return h("i", {
              key: i,
              style: { height: 4 + 29 * amplitude + "px", animationDelay: -((i * 107) % 760) + "ms" },
            });
          }),
        ),
        h("time", {}, Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")),
      ),
      press(
        { class: "tg-record-button", "aria-pressed": active, "aria-describedby": id, disabled: p.disabled },
        glyph(h, cancel ? "close" : "microphone"),
        text,
      ),
      h(
        "span",
        { class: "tg-soft-text", id, role: "status" },
        cancel ? "移回按钮继续" : active ? "上滑取消 · Esc 取消" : "回车开始，再按一次完成",
      ),
    );
  },
  mount(root, read, set) {
    const events = listen();
    const { signal } = events;
    const button = root.querySelector<HTMLButtonElement>(".tg-record-button")!;
    let started: number | undefined,
      cancel = false,
      fromKey = false;
    let clock: ReturnType<typeof setTimeout> | undefined;
    const limit = () => Math.round(bounded(read().p.maxSeconds ?? 60, 1, 3600) * 1000);
    function finish(reason?: VoiceCancelReason) {
      if (started === undefined) return;
      const duration = Math.round(bounded(performance.now() - started, 0, limit()));
      clearTimeout(clock);
      started = undefined;
      cancel = false;
      fromKey = false;
      set({ active: false, cancel: false, seconds: 0 });
      const { p } = read();
      if (reason) p.onCancel?.(reason);
      else p.onFinish?.(duration);
    }
    function tick() {
      if (started === undefined) return;
      const ms = performance.now() - started;
      if (ms >= limit()) return finish(cancel ? "slide" : undefined);
      set({ seconds: Math.floor(ms / 1000) });
      clock = setTimeout(tick, Math.min(1000 - (ms % 1000), limit() - ms) + 2);
    }
    function begin(key: boolean) {
      if (started !== undefined || read().p.disabled) return false;
      started = performance.now();
      fromKey = key;
      set({ active: true, seconds: 0, cancel: false });
      tick();
      read().p.onStart?.();
    }
    const threshold = () => 58 * (root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1);
    const binding = drag(button, {
      start: () => begin(false),
      move: ({ dy }) => {
        if (started === undefined) return;
        const next = dy < -threshold();
        if (next !== cancel) {
          cancel = next;
          set({ cancel });
        }
      },
      end: ({ dy }) => finish(dy < -threshold() ? "slide" : undefined),
      cancel: () => finish("interrupted"),
    });
    button.addEventListener(
      "click",
      (e) => {
        if (e.detail !== 0) return;
        if (started === undefined) begin(true);
        else if (fromKey) finish();
      },
      { signal },
    );
    button.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    button.addEventListener(
      "blur",
      () => {
        if (fromKey) finish("interrupted");
      },
      { signal },
    );
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && started !== undefined) {
          e.preventDefault();
          finish("escape");
          binding.abort();
        }
      },
      { capture: true, signal },
    );
    window.addEventListener("blur", () => finish("interrupted"), { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) finish("interrupted");
      },
      { signal },
    );
    return {
      sync() {
        if (read().p.disabled && started !== undefined) {
          finish("disabled");
          binding.abort();
        }
      },
      dispose() {
        clearTimeout(clock);
        events.dispose();
        binding.dispose();
        if (started !== undefined) read().p.onCancel?.("interrupted");
        started = undefined;
      },
    };
  },
};
