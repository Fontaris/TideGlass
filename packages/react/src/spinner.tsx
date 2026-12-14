import { forwardRef, type ForwardRefExoticComponent, type HTMLAttributes, type RefAttributes } from "react";

import { cx } from "@tideglass/core/cx";

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg";
}

const SPOKES = [0, 1, 2, 3, 4, 5, 6, 7];

export const Spinner: ForwardRefExoticComponent<SpinnerProps & RefAttributes<HTMLSpanElement>> = forwardRef<
  HTMLSpanElement,
  SpinnerProps
>(function Spinner({ size, className, ...props }, ref) {
  return (
    <span
      ref={ref}
      role="progressbar"
      aria-label={props["aria-labelledby"] ? undefined : "Loading"}
      className={cx("lg-spinner", className)}
      data-size={size}
      {...props}
    >
      {SPOKES.map((spoke) => (
        <span key={spoke} aria-hidden />
      ))}
    </span>
  );
});
