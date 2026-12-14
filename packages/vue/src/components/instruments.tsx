import { ref, defineComponent, onMounted, onScopeDispose, watch, computed, type PropType } from "vue";
import { useControllable } from "../internal/controllable";
import { bounds, attachRange, attachTimer, timerStart, timeText, attachMerge } from "@tideglass/core/instruments";
import { attachWater } from "@tideglass/core/water";
import { Glass } from "./glass";
type Pair = [number, number];
export const RangeSlider = defineComponent({
  name: "RangeSlider",
  props: {
    min: Number,
    max: Number,
    step: Number,
    disabled: Boolean,
    label: String,
    value: Array as unknown as PropType<Pair>,
    defaultValue: Array as unknown as PropType<Pair>,
  },
  emits: { valueChange: (_v: Pair) => true, "update:value": (_v: Pair) => true },
  setup(p, { emit }) {
    const rail = ref<HTMLDivElement>();
    const limits = computed(() => bounds(p.min, p.max, p.step));
    const [raw, set] = useControllable<Pair>(
      () => p.value,
      p.defaultValue ?? [limits.value.low, limits.value.high],
      (v: Pair) => {
        emit("valueChange", v);
        emit("update:value", v);
      },
    );
    const current = () => ({
      scale: limits.value,
      values: limits.value.normalize(raw.value),
      set,
      disabled: p.disabled,
    });
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachRange(rail.value!, current);
    });
    onScopeDispose(() => off?.());
    return () => {
      const { scale, values } = current();
      return (
        <div class="tg-range" role="group" aria-label={p.label ?? "区间"} data-disabled={p.disabled || undefined}>
          <div class="tg-range-rail" data-tg-optic-group="" ref={rail}>
            <span class="tg-range-line" data-tg-optic-layer="" />
            <span
              class="tg-range-line tg-range-fill"
              data-tg-optic-layer=""
              style={{
                left: "var(--tg-lo," + scale.percent(values[0]) + "%)",
                width: "var(--tg-span," + (scale.percent(values[1]) - scale.percent(values[0])) + "%)",
              }}
            />
            {values.map((v, i) => (
              <div
                key={i}
                class="tg-range-slot"
                tabindex={p.disabled ? -1 : 0}
                role="slider"
                aria-label={i === 0 ? "下限" : "上限"}
                aria-disabled={!!p.disabled}
                aria-valuenow={v}
                aria-valuemin={i === 0 ? scale.low : values[0]}
                aria-valuemax={i === 1 ? scale.high : values[1]}
                data-position={scale.percent(v)}
                style={{ left: "var(" + (i ? "--tg-hi" : "--tg-lo") + "," + scale.percent(v) + "%)" }}
              >
                <Glass class="tg-range-bead" data-tg-optic-thumb="" variant="clear">
                  <i data-grip="" />
                </Glass>
              </div>
            ))}
          </div>
        </div>
      );
    };
  },
});
export const TimerDial = defineComponent({
  name: "TimerDial",
  props: { duration: Number, max: Number },
  emits: ["finish"],
  setup(p, { emit }) {
    const ring = ref<HTMLDivElement>(),
      snapshot = ref(timerStart(p.duration, p.max));
    let api: ReturnType<typeof attachTimer> | undefined;
    watch(
      [ring, () => p.duration, () => p.max],
      ([el, d, m], _, clean) => {
        if (!el) return;
        api = attachTimer(
          el,
          timerStart(d, m),
          (s) => (snapshot.value = s),
          () => emit("finish"),
        );
        clean(api.dispose);
      },
      { flush: "post" },
    );
    return () => {
      const state = snapshot.value,
        fraction = state.remaining / state.limit;
      return (
        <Glass class="tg-plaque tg-clock">
          <div
            class="tg-dial"
            ref={ring}
            role="slider"
            tabindex={state.running ? -1 : 0}
            aria-label="倒计时时长"
            aria-valuemin={0}
            aria-valuemax={state.limit}
            aria-valuenow={state.remaining}
            aria-valuetext={timeText(state.remaining)}
            aria-disabled={state.running}
          >
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="83" stroke-dasharray="1 4.215" stroke-width="7" opacity=".46" />
              <circle cx="100" cy="100" r="93" stroke-width="5" opacity=".2" />
              <circle
                cx="100"
                cy="100"
                r="93"
                stroke-width="5"
                stroke-linecap="round"
                pathLength="100"
                stroke-dasharray={fraction * 100 + " 100"}
              />
            </svg>
            <span style={{ transform: "rotate(" + fraction * 360 + "deg)" }} class="tg-needle">
              <Glass class="tg-clock-dot" variant="clear" />
            </span>
            <strong>{timeText(state.remaining)}</strong>
            <small role="status">
              {state.done ? "计时结束" : state.running ? "倒计时" : state.paused ? "已暂停" : "拖动刻度"}
            </small>
          </div>
          <div class="tg-clock-actions">
            <button type="button" class="tg-inline-action" onClick={() => api?.reset()}>
              重置
            </button>
            <button type="button" class="tg-inline-action" disabled={!state.total} onClick={() => api?.toggle()}>
              {state.running ? "暂停" : state.done ? "再来一次" : state.paused ? "继续" : "开始"}
            </button>
          </div>
        </Glass>
      );
    };
  },
});
export const LiquidMerge = defineComponent({
  name: "LiquidMerge",
  props: { label: String, value: Number, defaultValue: Number },
  emits: { valueChange: (_v: number) => true, "update:value": (_v: number) => true },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      p.defaultValue ?? 44,
      (v: number) => {
        emit("valueChange", v);
        emit("update:value", v);
      },
    );
    const current = () => Math.min(100, Math.max(0, raw.value || 0));
    const canvas = ref<HTMLCanvasElement>();
    let stop: (() => void) | undefined;
    onMounted(() => {
      const el = canvas.value!,
        water = attachWater(el, "merge"),
        off = attachMerge(el, current, set);
      stop = () => {
        water();
        off();
      };
    });
    onScopeDispose(() => stop?.());
    return () => {
      const amount = current();
      return (
        <div
          class="tg-merge"
          role="slider"
          tabindex={0}
          aria-label={p.label ?? "融合程度"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={amount}
        >
          <span class="tg-merge-fallback" aria-hidden="true" />
          <canvas ref={canvas} aria-hidden="true" class="tg-water" data-level={amount} />
        </div>
      );
    };
  },
});
