import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type PointerEvent,
  type RefAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { usePress } from "./internal/press";
import { useRefraction } from "./internal/refraction";

export interface StepperProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  name?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
}

export const Stepper: ForwardRefExoticComponent<StepperProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  StepperProps
>(function Stepper(
  {
    value: controlled,
    defaultValue = 0,
    onValueChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    name,
    disabled,
    size,
    className,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  usePress(ref);
  useRefraction(ref);
  const [value, setValue] = useControllable(controlled, defaultValue, onValueChange);

  const latest = useRef({ value, defaultValue, setValue });
  latest.current = { value, defaultValue, setValue };
  useEffect(() => {
    const form = ref.current!.closest("form");
    if (!form || name == null) return;
    const reset = () => {
      const { value, defaultValue, setValue } = latest.current;
      if (value !== defaultValue) setValue(defaultValue);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [name]);

  const places = (String(step).split(".")[1] ?? "").length;
  const by = (direction: 1 | -1) => {
    const next = Math.min(max, Math.max(min, Number((value + direction * step).toFixed(places))));
    if (next !== value) setValue(next);
  };

  const again = useRef(by);
  again.current = by;
  const held = useRef(0);
  const release = () => {
    clearTimeout(held.current);
    clearInterval(held.current);
  };
  useEffect(() => release, []);
  const hold = (direction: 1 | -1) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    release();
    held.current = window.setTimeout(() => {
      held.current = window.setInterval(() => again.current(direction), 100);
    }, 450);
  };

  const button = (direction: 1 | -1, label: string, path: string) => {
    const spent = direction < 0 ? value <= min : value >= max;
    return (
      <button
        type="button"
        aria-label={label}
        aria-disabled={spent || undefined}
        disabled={disabled}
        onClick={(event) => event.detail === 0 && by(direction)}
        onPointerDown={(event) => {
          if (event.button !== 0 || spent) return;
          by(direction);
          hold(direction)(event);
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={path} />
        </svg>
      </button>
    );
  };

  return (
    <div
      ref={ref}
      role="group"
      className={cx("lg-glass lg-stepper", className)}
      data-disabled={disabled ? "" : undefined}
      data-size={size}
      {...props}
    >
      {button(-1, "Decrease", "M3.5 8h9")}
      {button(1, "Increase", "M3.5 8h9M8 3.5v9")}
      {}
      <output className="lg-stepper-value" aria-live="polite">
        {value}
      </output>
      {name != null && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
});
