import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type ReactNode,
  type RefAttributes,
} from "react";

import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";
import { usePress } from "./internal/press";
import { useRefraction } from "./internal/refraction";
import { createSpring, type Spring } from "@tideglass/motion/spring";
import { Spinner } from "./spinner";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  variant?: "glass" | "filled";
  destructive?: boolean;
  tint?: string;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
}

const widthOf = (el: HTMLElement): number => parseFloat(getComputedStyle(el).width) || el.offsetWidth;

export const Button: ForwardRefExoticComponent<ButtonProps & RefAttributes<HTMLButtonElement>> = forwardRef<
  HTMLButtonElement,
  ButtonProps
>(function Button(
  {
    icon,
    variant = "glass",
    destructive,
    tint,
    loading,
    size,
    children,
    className,
    style,
    type = "button",
    onClick,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLButtonElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  usePress(ref);
  useRefraction(ref);

  const slides = icon == null && children != null;
  const [spin, setSpin] = useState<"in" | "out" | null>(loading ? "in" : null);
  if (loading && spin !== "in") setSpin("in");
  else if (!loading && spin === "in") setSpin(slides ? "out" : null);
  if (spin) icon = <Spinner size="sm" aria-hidden className="lg-button-spinner" data-slide={slides ? "" : undefined} />;

  const springs = useRef<{ spin: Spring; width: Spring; spun: number; goal: number } | null>(null);
  const rest = useRef("");
  const shown = useRef<unknown[] | null>(null);
  const natural = useRef<number | null>(null);
  const holds = [children, icon, loading, size, spin];
  if (
    ref.current &&
    shown.current?.some((held, i) => held !== holds[i]) &&
    !ref.current.hasAttribute("data-morphing")
  ) {
    natural.current = widthOf(ref.current);
  }

  useEffect(() => {
    const el = ref.current!;
    const settle = () => {
      el.removeAttribute("data-morphing");
      el.style.width = rest.current;
    };
    const held = {
      spun: 1,
      goal: 0,
      spin: createSpring(1, 600, 46, (value) => {
        if (value === held.spun) {
          el.style.removeProperty("--lg-spin");
          if (!value) setSpin((now) => (now === "out" ? null : now));
        } else el.style.setProperty("--lg-spin", String(Math.min(1, Math.max(0, value))));
      }),
      width: createSpring(0, 600, 46, (value) => {
        if (value === held.goal) settle();
        else el.style.width = `${value}px`;
      }),
    };
    springs.current = held;

    return () => {
      held.spin.stop();
      held.width.stop();
      el.style.removeProperty("--lg-spin");
      if (el.hasAttribute("data-morphing")) settle();
      springs.current = null;
    };
  }, []);

  const entered = useRef(spin);
  useLayout(() => {
    const held = springs.current;
    const before = entered.current;
    entered.current = spin;
    if (!held || before === spin || !spin) return;
    held.spun = spin === "in" ? 1 : 0;
    if (before === null) held.spin.set(0, true);
    held.spin.set(held.spun);
  }, [spin]);

  useLayout(() => {
    const el = ref.current!;
    const held = springs.current;
    const before = natural.current;
    const first = shown.current === null;
    shown.current = holds;
    natural.current = null;
    if (!held || first || (before === null && !el.hasAttribute("data-morphing"))) return;

    const moving = el.hasAttribute("data-morphing");
    const from = moving ? widthOf(el) : before!;
    if (moving) el.style.width = rest.current;
    else rest.current = el.style.width;
    const spun = el.style.getPropertyValue("--lg-spin");
    if (spin) el.style.setProperty("--lg-spin", spin === "out" ? "0" : "1");
    const to = widthOf(el);
    if (spun) el.style.setProperty("--lg-spin", spun);
    else el.style.removeProperty("--lg-spin");

    if (!to || !from || from === to) {
      if (moving) {
        held.goal = to;
        held.width.set(to, true);
      }
      return;
    }
    el.setAttribute("data-morphing", "");
    el.style.width = `${from}px`;
    held.goal = to;
    if (!moving) held.width.set(from, true);
    held.width.set(to);
  }, [children, icon, loading, size, spin]);

  return (
    <button
      ref={ref}
      type={type}
      className={cx("lg-glass lg-button", className)}
      data-icon={icon == null ? undefined : children == null ? "only" : ""}
      data-variant={variant === "glass" ? undefined : variant}
      data-destructive={destructive ? "" : undefined}
      data-tint={tint ? "" : undefined}
      data-size={size}
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      style={tint ? ({ ...style, "--lg-tint": tint } as CSSProperties) : style}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
});
