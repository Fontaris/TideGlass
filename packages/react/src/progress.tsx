import {
  forwardRef,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type RefAttributes,
} from "react";

import { cx } from "@tideglass/core/cx";
import { Glass } from "./glass";

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
}

export const Progress: ForwardRefExoticComponent<ProgressProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  ProgressProps
>(function Progress({ value, max = 1, className, style, ...props }, ref) {
  const done = value == null ? undefined : Math.min(1, Math.max(0, max > 0 ? value / max : 0));
  return (
    <Glass
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value == null ? undefined : Math.min(max, Math.max(0, value))}
      className={cx("lg-progress", className)}
      data-indeterminate={done === undefined ? "" : undefined}
      style={done === undefined ? style : ({ ...style, "--lg-progress": done } as CSSProperties)}
      {...props}
    >
      <span className="lg-progress-fill" />
    </Glass>
  );
});
