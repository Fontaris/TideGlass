import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { captions, enterOnce, marks, percent, revealState } from "@tideglass/motion/feedback";
import { Glass } from "./glass";
import { Button } from "./button";
import { ResultMark } from "./results";
import { useControllable } from "./internal/controllable";

import { useWater } from "./internal/water";

export interface LiquidProgressProps {
  value?: number;
  label?: string;
  paused?: boolean;
}
export function LiquidProgress({ value, label = "进度", paused }: LiquidProgressProps): ReactElement {
  const canvas = useWater("progress");
  const current = value == null ? undefined : percent(value);
  return (
    <Glass
      variant="clear"
      className="tg-meter"
      data-paused={paused || undefined}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={current}
      data-mode={current === undefined ? "busy" : current === 100 ? "complete" : "known"}
    >
      <span className="tg-fill" style={{ width: current === undefined ? "38%" : current + "%" }} />
      <canvas ref={canvas} className="tg-water" aria-hidden="true" data-level={current} />
    </Glass>
  );
}

export interface LiquidLoaderProps {
  label?: string;
  paused?: boolean;
}
export function LiquidLoader({ label = "加载中", paused = false }: LiquidLoaderProps): ReactElement {
  const canvas = useWater("loader");
  return (
    <span role="status" className="tg-orbit" data-paused={paused || undefined}>
      <span className="tg-sr">{label}</span>
      <span className="tg-rotor" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <canvas ref={canvas} className="tg-water" aria-hidden="true" />
    </span>
  );
}

export interface FaceFeedbackProps {
  state: "idle" | "scanning" | "success" | "error";
  label?: string;
}
export function FaceFeedback({ state, label }: FaceFeedbackProps): ReactElement {
  return (
    <Glass variant="clear" className="tg-face" role="status" aria-atomic="true" data-state={state}>
      <span className="tg-sr">{label ?? captions[state]}</span>
      <svg viewBox="0 0 96 96" aria-hidden="true">
        <path className="tg-frame" d={marks.corners} />
        <path className="tg-smile" d={marks.face} />
        {state === "success" && <path className="tg-outcome" pathLength={1} d={marks.check} />}
        {state === "error" && <path className="tg-outcome" pathLength={1} d={marks.cross} />}
      </svg>
      {state === "scanning" && <i className="tg-scan" aria-hidden="true" />}
    </Glass>
  );
}

export interface BrightnessProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  label?: string;
  disabled?: boolean;
}
export function Brightness({
  value,
  defaultValue = 60,
  onValueChange,
  label = "亮度",
  disabled,
}: BrightnessProps): ReactElement {
  const canvas = useWater("brightness");
  const [raw, set] = useControllable(value, defaultValue, onValueChange);
  const n = Math.round(percent(raw));
  return (
    <Glass className="tg-bright" variant="clear" data-disabled={disabled || undefined}>
      <span aria-hidden="true" className="tg-pool" style={{ height: n + "%" }} />
      <canvas ref={canvas} className="tg-water" aria-hidden="true" data-level={n} />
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
        disabled={disabled}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuetext={n + "%"}
        onChange={(event) => set(event.currentTarget.valueAsNumber)}
      />
    </Glass>
  );
}

export interface LazyRevealProps {
  children?: ReactNode;
  ready?: boolean;
  error?: boolean;
  lazy?: boolean;
  rootMargin?: string;
  onEnter?: () => void;
  onRetry?: () => void;
  label?: string;
  fallback?: ReactNode;
}
export function LazyReveal({
  children,
  ready = true,
  error = false,
  lazy = true,
  rootMargin = "0px",
  onEnter,
  onRetry,
  label = "内容加载中",
  fallback,
}: LazyRevealProps): ReactElement {
  const host = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const notify = useRef(onEnter);
  useEffect(() => {
    notify.current = onEnter;
  });
  const called = useRef(false);
  useEffect(() => {
    if (called.current || !host.current) return;
    const enter = () => {
      called.current = true;
      setEntered(true);
      notify.current?.();
    };
    if (!lazy) {
      enter();
      return;
    }
    return enterOnce(host.current, rootMargin, enter);
  }, [lazy, rootMargin]);
  const state = revealState(!lazy || entered, ready, error);
  return (
    <div className="tg-lazy" ref={host} aria-busy={state === "loading"}>
      <Glass className="tg-lazy-surface" variant="clear" data-state={state}>
        {state === "error" ? (
          <div className="tg-failed" key="error">
            <ResultMark state="error" />
            <span role="alert">加载失败</span>
            {onRetry && <Button onClick={onRetry}>重试</Button>}
          </div>
        ) : state === "loading" ? (
          (fallback ?? (
            <div className="tg-skeleton" role="status" key="loading">
              <span className="tg-sr">{label}</span>
              <i className="tg-bone tg-bone-avatar" />
              <i className="tg-bone tg-bone-title" />
              <i className="tg-bone tg-bone-detail" />
            </div>
          ))
        ) : (
          <div className="tg-content" key="success">
            {children}
          </div>
        )}
      </Glass>
    </div>
  );
}
