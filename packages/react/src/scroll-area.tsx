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
import { ScrollEdges } from "./internal/scroll";

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  bar?: number | string;
  foot?: number | string;
}

export const ScrollArea: ForwardRefExoticComponent<ScrollAreaProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  ScrollAreaProps
>(function ScrollArea({ bar, foot, className, style, children, ...props }, ref) {
  const view = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => view.current!, []);
  const length = (value: number | string) => (typeof value === "number" ? `${value}px` : value);
  const depth = {
    ...(bar == null ? undefined : { "--lg-edge-top-size": length(bar) }),
    ...(foot == null ? undefined : { "--lg-edge-bottom-size": length(foot) }),
  } as CSSProperties;
  return (
    <div
      className={cx("lg-scroll lg-scroll-area", className)}
      data-bar={bar == null ? undefined : ""}
      data-foot={foot == null ? undefined : ""}
      style={{ ...depth, ...style }}
    >
      <div {...props} ref={view} className="lg-scroll-view">
        {children}
      </div>
      <ScrollEdges view={view} bar={bar != null} foot={foot != null} />
    </div>
  );
});
