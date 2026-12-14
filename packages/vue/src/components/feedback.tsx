import { defineComponent, onMounted, onScopeDispose, ref, watch, type PropType } from "vue";
import { captions, enterOnce, marks, percent, revealState } from "@tideglass/motion/feedback";
import { Glass } from "./glass";
import { Button } from "./button";
import { resultMark } from "./results";
import { useControllable } from "../internal/controllable";

import { useWater } from "../internal/water";

export const LiquidProgress = defineComponent({
  name: "LiquidProgress",
  props: { value: Number, paused: Boolean, label: { type: String, default: "进度" } },
  setup(props) {
    const canvas = useWater("progress");
    return () => {
      const n = props.value == null ? undefined : percent(props.value);
      return (
        <Glass
          variant="clear"
          class="tg-meter"
          data-paused={props.paused || undefined}
          role="progressbar"
          aria-label={props.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={n}
          data-mode={n === undefined ? "busy" : n === 100 ? "complete" : "known"}
        >
          <span class="tg-fill" style={{ width: n === undefined ? "38%" : n + "%" }} />
          <canvas ref={canvas} class="tg-water" aria-hidden="true" data-level={n} />
        </Glass>
      );
    };
  },
});

export const LiquidLoader = defineComponent({
  name: "LiquidLoader",
  props: { label: { type: String, default: "加载中" }, paused: Boolean },
  setup(props) {
    const canvas = useWater("loader");
    return () => (
      <span role="status" class="tg-orbit" data-paused={props.paused || undefined}>
        <span class="tg-sr">{props.label}</span>
        <span class="tg-rotor" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <canvas ref={canvas} class="tg-water" aria-hidden="true" />
      </span>
    );
  },
});

export const FaceFeedback = defineComponent({
  name: "FaceFeedback",
  props: {
    state: { type: String as PropType<"idle" | "scanning" | "success" | "error">, required: true },
    label: String,
  },
  setup(props) {
    return () => (
      <Glass variant="clear" class="tg-face" role="status" aria-atomic="true" data-state={props.state}>
        <span class="tg-sr">{props.label ?? captions[props.state]}</span>
        <svg viewBox="0 0 96 96" aria-hidden="true">
          <path class="tg-frame" d={marks.corners} />
          <path class="tg-smile" d={marks.face} />
          {props.state === "success" && <path class="tg-outcome" pathLength={1} d={marks.check} />}
          {props.state === "error" && <path class="tg-outcome" pathLength={1} d={marks.cross} />}
        </svg>
        {props.state === "scanning" && <i class="tg-scan" aria-hidden="true" />}
      </Glass>
    );
  },
});

export const Brightness = defineComponent({
  name: "Brightness",
  props: {
    value: Number,
    defaultValue: { type: Number, default: 60 },
    label: { type: String, default: "亮度" },
    disabled: Boolean,
  },
  emits: {
    "update:value": (n: number) => Number.isFinite(n),
    valueChange: (n: number) => Number.isFinite(n),
  },
  setup(props, { emit }) {
    const canvas = useWater("brightness");
    const [raw, set] = useControllable(
      () => props.value,
      props.defaultValue,
      (n: number) => {
        emit("update:value", n);
        emit("valueChange", n);
      },
    );
    return () => {
      const n = Math.round(percent(raw.value));
      return (
        <Glass class="tg-bright" variant="clear" data-disabled={props.disabled || undefined}>
          <span aria-hidden="true" class="tg-pool" style={{ height: n + "%" }} />
          <canvas ref={canvas} class="tg-water" aria-hidden="true" data-level={n} />
          <svg aria-hidden="true" viewBox="0 0 48 48" style={{ transform: "rotate(" + n * 0.9 + "deg)" }}>
            <circle cx="24" cy="24" r={7 + n / 33} />
            <path d={marks.rays} />
          </svg>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={n}
            disabled={props.disabled}
            aria-label={props.label}
            aria-orientation="vertical"
            aria-valuetext={n + "%"}
            onInput={(event: Event) => set((event.currentTarget as HTMLInputElement).valueAsNumber)}
          />
        </Glass>
      );
    };
  },
});

export const LazyReveal = defineComponent({
  name: "LazyReveal",
  props: {
    ready: { type: Boolean, default: true },
    error: Boolean,
    lazy: { type: Boolean, default: true },
    rootMargin: { type: String, default: "0px" },
    label: { type: String, default: "内容加载中" },
    onRetry: Function as PropType<() => void>,
  },
  emits: ["enter"],
  setup(props, { slots, emit }) {
    const host = ref<HTMLDivElement | null>(null);
    const entered = ref(false);
    let cancel: (() => void) | undefined;
    const enter = () => {
      entered.value = true;
      emit("enter");
    };
    const sync = () => {
      cancel?.();
      if (!host.value || entered.value) return;
      if (!props.lazy) enter();
      else cancel = enterOnce(host.value, props.rootMargin, enter);
    };
    onMounted(sync);
    watch(() => [props.lazy, props.rootMargin], sync);
    onScopeDispose(() => cancel?.());
    return () => {
      const state = revealState(!props.lazy || entered.value, props.ready, props.error);
      return (
        <div class="tg-lazy" ref={host} aria-busy={state === "loading"}>
          <Glass class="tg-lazy-surface" variant="clear" data-state={state}>
            {state === "error" ? (
              <div class="tg-failed" key="error">
                {resultMark("error")}
                <span role="alert">加载失败</span>
                {props.onRetry && <Button onClick={() => props.onRetry?.()}>重试</Button>}
              </div>
            ) : state === "loading" ? (
              (slots.fallback?.() ?? (
                <div class="tg-skeleton" role="status" key="loading">
                  <span class="tg-sr">{props.label}</span>
                  <i class="tg-bone tg-bone-avatar" />
                  <i class="tg-bone tg-bone-title" />
                  <i class="tg-bone tg-bone-detail" />
                </div>
              ))
            ) : (
              <div class="tg-content" key="success">
                {slots.default?.()}
              </div>
            )}
          </Glass>
        </div>
      );
    };
  },
});
