import { useRef, type HTMLAttributes, type ReactElement } from "react";
import { attachGlassText, clockWidth } from "@tideglass/core/glass-text";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";

export interface GlassTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  text: string;
  face?: "text" | "clock";
}

export function GlassText({ text, face, className, style, ...props }: GlassTextProps): ReactElement {
  const root = useRef<HTMLSpanElement>(null);
  const width = clockWidth(text, face);
  useLayout(() => {
    if (root.current) return attachGlassText(root.current);
  }, [text, face]);
  return (
    <span
      {...props}
      ref={root}
      className={cx("tg-glass-text", className)}
      data-clock={width ? "" : undefined}
      style={width ? { width, ...style } : style}
    >
      <span className="tg-glass-ink">{text}</span>
    </span>
  );
}
