import { defineComponent, ref, watch, type PropType } from "vue";
import { Glass } from "./glass";
import { Slider } from "./slider";
import { Spinner } from "./spinner";
import { useControllable } from "../internal/controllable";
import { level, batteryStatus, connectionLabels } from "@tideglass/motion/widgets";
import { SymbolIcon } from "../internal/symbol-icon";

export const Volume = defineComponent({
  name: "Volume",
  props: {
    value: { type: Number },
    defaultValue: { type: Number, default: 60 },
    disabled: { type: Boolean },
    label: { type: String, default: "音量" },
  },
  emits: { valueChange: (_value: number) => true, "update:value": (_value: number) => true },
  setup(p, { emit }) {
    const [current, set] = useControllable(
      () => p.value,
      p.defaultValue,
      (n: number) => {
        emit("valueChange", n);
        emit("update:value", n);
      },
    );
    const last = ref(level(p.defaultValue) || 60);
    watch(
      current,
      (n) => {
        if (level(n)) last.value = level(n);
      },
      { immediate: true, flush: "sync" },
    );
    const toggle = () => set(level(current.value) ? 0 : last.value);
    return () => {
      const volume = level(current.value);
      return (
        <Glass class="tg-plaque tg-volume" role="group" aria-label={p.label}>
          <button
            class="tg-action"
            type="button"
            disabled={p.disabled}
            aria-label={volume ? "静音" : "恢复音量"}
            onClick={toggle}
          >
            <SymbolIcon name={volume ? "sound" : "mute"} />
          </button>
          <Slider value={volume} aria-label={p.label} disabled={p.disabled} onValueChange={set} />
          <span aria-hidden="true">{volume}%</span>
        </Glass>
      );
    };
  },
});

export const Battery = defineComponent({
  name: "Battery",
  props: { value: { type: Number }, charging: { type: Boolean } },
  setup(p) {
    return () => {
      const { n, status, text } = batteryStatus(p.value, p.charging);
      return (
        <Glass class="tg-plaque tg-battery" role="status" aria-atomic="true">
          <div class="tg-cell" data-low={n !== null && n <= 20 && !p.charging ? "true" : undefined} aria-hidden="true">
            <i style={{ width: (n ?? 0) + "%" }} />
            {p.charging && n !== null && <SymbolIcon name="bolt" />}
          </div>
          <div>
            <strong>{text}</strong>
            <span>{status}</span>
          </div>
        </Glass>
      );
    };
  },
});

export const Connectivity = defineComponent({
  name: "Connectivity",
  props: {
    state: { type: String as PropType<"online" | "offline" | "connecting">, required: true },
    name: { type: String, default: "无线网络" },
    retryable: { type: Boolean },
  },
  emits: { retry: () => true },
  setup(p, { emit }) {
    return () => {
      return (
        <Glass class="tg-plaque tg-connection">
          {p.state === "connecting" ? <Spinner aria-hidden="true" /> : <SymbolIcon name={p.state} />}
          <div role="status" aria-atomic="true">
            <strong>{p.name}</strong>
            <span>{connectionLabels[p.state]}</span>
          </div>
          {p.retryable && p.state === "offline" && (
            <button type="button" class="tg-inline-action" onClick={() => emit("retry")}>
              重试
            </button>
          )}
        </Glass>
      );
    };
  },
});

export const NowPlaying = defineComponent({
  name: "NowPlaying",
  props: {
    title: { type: String, required: true },
    artist: { type: String },
    artwork: { type: String },
    playing: { type: Boolean },
    buffering: { type: Boolean },
    disablePrevious: { type: Boolean },
    disableNext: { type: Boolean },
  },
  emits: { previous: () => true, toggle: () => true, next: () => true },
  setup(p, { emit, slots }) {
    return () => {
      return (
        <Glass class="tg-plaque tg-player" role="group" aria-label="媒体控制">
          <div class="tg-track" aria-live="polite">
            <div class="tg-art">{p.artwork ? <img alt="" src={p.artwork} /> : <SymbolIcon name="music" />}</div>
            <div class="tg-track-info" key={p.title}>
              <strong>{p.title}</strong>
              <span>{p.buffering ? "缓冲中" : p.artist}</span>
            </div>
          </div>
          {slots.default?.()}
          <div class="tg-transport">
            <button
              type="button"
              class="tg-action"
              aria-label="上一首"
              disabled={p.disablePrevious || p.buffering}
              onClick={() => emit("previous")}
            >
              <SymbolIcon name="previous" />
            </button>
            <button
              type="button"
              class="tg-action tg-play"
              aria-label={p.buffering ? "缓冲中" : p.playing ? "暂停" : "播放"}
              disabled={p.buffering}
              onClick={() => emit("toggle")}
            >
              {p.buffering ? (
                <Spinner aria-hidden="true" />
              ) : (
                <span class="tg-transport-icon" data-symbol={p.playing ? "pause" : "play"} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              class="tg-action"
              aria-label="下一首"
              disabled={p.disableNext || p.buffering}
              onClick={() => emit("next")}
            >
              <SymbolIcon name="next" />
            </button>
          </div>
        </Glass>
      );
    };
  },
});
