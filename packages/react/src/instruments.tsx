import { useRef, useEffect, useState, type ReactElement } from "react";
import { useControllable } from "./internal/controllable";
import { bounds, attachRange, attachTimer, timerStart, timeText, attachMerge } from "@tideglass/core/instruments";
import { attachWater } from "@tideglass/core/water";
import { Glass } from "./glass";
export interface RangeSliderProps {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  label?: string;
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
}
export function RangeSlider(p: RangeSliderProps): ReactElement {
  const scale = bounds(p.min, p.max, p.step);
  const [raw, set] = useControllable<[number, number]>(
    p.value,
    p.defaultValue ?? [scale.low, scale.high],
    p.onValueChange,
  );
  const values = scale.normalize(raw),
    rail = useRef<HTMLDivElement>(null);
  const latest = useRef({ scale, values, disabled: p.disabled, set });
  useEffect(() => {
    latest.current = { scale, values, disabled: p.disabled, set };
  });
  useEffect(() => attachRange(rail.current!, () => latest.current), []);
  return (
    <div className="tg-range" role="group" aria-label={p.label ?? "区间"} data-disabled={p.disabled || undefined}>
      <div className="tg-range-rail" data-tg-optic-group="" ref={rail}>
        <span className="tg-range-line" data-tg-optic-layer="" />
        <span
          className="tg-range-line tg-range-fill"
          data-tg-optic-layer=""
          style={{
            left: "var(--tg-lo," + scale.percent(values[0]) + "%)",
            width: "var(--tg-span," + (scale.percent(values[1]) - scale.percent(values[0])) + "%)",
          }}
        />
        {values.map((v, i) => (
          <div
            key={i}
            className="tg-range-slot"
            tabIndex={p.disabled ? -1 : 0}
            role="slider"
            aria-label={i === 0 ? "下限" : "上限"}
            aria-disabled={!!p.disabled}
            aria-valuenow={v}
            aria-valuemin={i === 0 ? scale.low : values[0]}
            aria-valuemax={i === 1 ? scale.high : values[1]}
            data-position={scale.percent(v)}
            style={{ left: "var(" + (i ? "--tg-hi" : "--tg-lo") + "," + scale.percent(v) + "%)" }}
          >
            <Glass className="tg-range-bead" data-tg-optic-thumb="" variant="clear">
              <i data-grip="" />
            </Glass>
          </div>
        ))}
      </div>
    </div>
  );
}
export interface TimerDialProps {
  duration?: number;
  max?: number;
  onFinish?: () => void;
}
export function TimerDial(p: TimerDialProps): ReactElement {
  const ring = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof attachTimer> | null>(null);
  const latest = useRef(p.onFinish);
  const [state, set] = useState(() => timerStart(p.duration, p.max));
  useEffect(() => {
    latest.current = p.onFinish;
  });
  useEffect(() => {
    const timer = attachTimer(ring.current!, timerStart(p.duration, p.max), set, () => latest.current?.());
    api.current = timer;
    return timer.dispose;
  }, [p.duration, p.max]);
  const fraction = state.remaining / state.limit;
  return (
    <Glass className="tg-plaque tg-clock">
      <div
        className="tg-dial"
        ref={ring}
        role="slider"
        tabIndex={state.running ? -1 : 0}
        aria-label="倒计时时长"
        aria-valuemin={0}
        aria-valuemax={state.limit}
        aria-valuenow={state.remaining}
        aria-valuetext={timeText(state.remaining)}
        aria-disabled={state.running}
      >
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="83" strokeDasharray="1 4.215" strokeWidth="7" opacity=".46" />
          <circle cx="100" cy="100" r="93" strokeWidth="5" opacity=".2" />
          <circle
            cx="100"
            cy="100"
            r="93"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={fraction * 100 + " 100"}
          />
        </svg>
        <span style={{ transform: "rotate(" + fraction * 360 + "deg)" }} className="tg-needle">
          <Glass className="tg-clock-dot" variant="clear" />
        </span>
        <strong>{timeText(state.remaining)}</strong>
        <small role="status">
          {state.done ? "计时结束" : state.running ? "倒计时" : state.paused ? "已暂停" : "拖动刻度"}
        </small>
      </div>
      <div className="tg-clock-actions">
        <button type="button" className="tg-inline-action" onClick={() => api.current?.reset()}>
          重置
        </button>
        <button
          type="button"
          className="tg-inline-action"
          disabled={!state.total}
          onClick={() => api.current?.toggle()}
        >
          {state.running ? "暂停" : state.done ? "再来一次" : state.paused ? "继续" : "开始"}
        </button>
      </div>
    </Glass>
  );
}
export interface LiquidMergeProps {
  label?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (n: number) => void;
}
export function LiquidMerge(p: LiquidMergeProps): ReactElement {
  const [raw, set] = useControllable(p.value, p.defaultValue ?? 44, p.onValueChange);
  const amount = Math.min(100, Math.max(0, raw || 0));
  const canvas = useRef<HTMLCanvasElement>(null),
    latest = useRef(amount);
  useEffect(() => {
    latest.current = amount;
  });
  useEffect(() => {
    const el = canvas.current!,
      stop = attachWater(el, "merge"),
      off = attachMerge(el, () => latest.current, set);
    return () => {
      off();
      stop();
    };
  }, [set]);
  return (
    <div
      className="tg-merge"
      role="slider"
      tabIndex={0}
      aria-label={p.label ?? "融合程度"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={amount}
    >
      <span className="tg-merge-fallback" aria-hidden="true" />
      <canvas ref={canvas} aria-hidden="true" className="tg-water" data-level={amount} />
    </div>
  );
}
