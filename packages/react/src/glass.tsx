import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type RefAttributes,
} from "react";

import { cx } from "@tideglass/core/cx";
import { usePress } from "./internal/press";
import { useRefraction } from "./internal/refraction";

export interface GlassProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "regular" | "clear";
  interactive?: boolean;
  tint?: string;
}

export const Glass: ForwardRefExoticComponent<GlassProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  GlassProps
>(function Glass({ variant, interactive = false, tint, className, style, ...props }, forwardedRef) {
  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  usePress(ref, interactive);
  useRefraction(ref);
  return (
    <div
      ref={ref}
      className={cx("lg-glass", className)}
      data-variant={variant}
      data-interactive={interactive ? "" : undefined}
      data-tint={tint ? "" : undefined}
      style={tint ? ({ ...style, "--lg-tint": tint } as CSSProperties) : style}
      {...props}
    />
  );
});
