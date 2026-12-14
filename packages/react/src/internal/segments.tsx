import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ElementType,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from "react";

import { useControllable } from "./controllable";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./layout";
import { useRefraction } from "./refraction";
import { attach, LENS, SEGMENT_LENS, type Controller } from "@tideglass/core/segments";

interface SegmentItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  href?: string;
}

interface SegmentsProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  kind: "tab-bar" | "segmented";
  items: SegmentItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  link?: ElementType;
}

function content(item: SegmentItem): ReactNode {
  if (item.icon === undefined) return <span className="lg-tab-text">{item.label}</span>;
  return (
    <>
      <span className="lg-tab-icon" aria-hidden>
        {item.icon}
      </span>
      <span className="lg-tab-label">{item.label}</span>
    </>
  );
}

export const Segments: ForwardRefExoticComponent<SegmentsProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  SegmentsProps
>(function Segments(
  { kind, items, value: valueProp, defaultValue = null, onValueChange, link: Link = "a", className, style, ...props },
  forwardedRef,
) {
  const segmented = kind === "segmented";
  const barRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => barRef.current!);
  const glassRef = useRef<HTMLSpanElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const labelsRef = useRef<HTMLSpanElement>(null);
  const lensedRef = useRef<HTMLSpanElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const tintRef = useRef<HTMLSpanElement>(null);
  const rowRef = useRef<HTMLSpanElement>(null);
  const controller = useRef<Controller | null>(null);
  const [value, setValue] = useControllable<string | null, string>(valueProp, defaultValue, onValueChange);
  const selected = items.findIndex((item) => item.value === value);
  const latest = useRef({ items, selected, setValue });
  const signature = items.map((item) => item.value).join("\n");
  const navigation = !segmented && items.every((item) => item.href !== undefined);
  const icons = !segmented && items.some((item) => item.icon !== undefined);

  useRefraction(glassRef);
  useRefraction(lensRef, true, segmented);

  useEffect(() => {
    latest.current = { items, selected, setValue };
  });

  useEffect(() => {
    const instance = attach(
      {
        bar: barRef.current!,
        glass: glassRef.current!,
        thumb: thumbRef.current,
        labels: labelsRef.current!,
        lensed: lensedRef.current!,
        lens: lensRef.current!,
        tint: tintRef.current!,
        row: rowRef.current!,
      },
      segmented ? SEGMENT_LENS : LENS,
      !segmented,
      (index) => {
        const item = latest.current.items[index];
        if (item) latest.current.setValue(item.value);
      },
    );
    instance.setActive(latest.current.selected);
    controller.current = instance;
    return () => {
      instance.destroy();
      controller.current = null;
    };
  }, [signature, segmented]);

  useLayout(() => {
    controller.current?.setActive(selected);
  }, [selected]);

  return (
    <div
      ref={barRef}
      role={segmented ? "radiogroup" : navigation ? "navigation" : "tablist"}
      data-icons={icons ? "" : undefined}
      className={cx(segmented ? "lg-segmented" : "lg-tab-bar", className)}
      style={{ ...style, "--lg-index": Math.max(selected, 0), "--lg-tabs": items.length } as CSSProperties}
      {...props}
    >
      <span ref={glassRef} className="lg-glass lg-tab-bar-glass" aria-hidden />
      {segmented && <span ref={thumbRef} className="lg-segmented-thumb" aria-hidden />}
      <span ref={labelsRef} className="lg-tab-labels" role="none">
        {items.map((item, index) =>
          item.href !== undefined ? (
            <Link
              key={item.value}
              href={item.href}
              className="lg-tab"
              data-selected={index === selected ? "" : undefined}
              aria-current={index === selected ? "page" : undefined}
              draggable={false}
            >
              <span className="lg-tab-face">{content(item)}</span>
            </Link>
          ) : (
            <button
              key={item.value}
              type="button"
              role={segmented ? "radio" : "tab"}
              className="lg-tab"
              data-selected={index === selected ? "" : undefined}
              aria-selected={segmented ? undefined : index === selected}
              aria-checked={segmented ? index === selected : undefined}
              tabIndex={index === selected || (selected < 0 && index === 0) ? 0 : -1}
            >
              <span className="lg-tab-face">{content(item)}</span>
            </button>
          ),
        )}
      </span>
      <span ref={lensedRef} className="lg-tab-labels lg-tab-lensed" aria-hidden>
        {items.map((item, index) => (
          <span key={item.value} className="lg-tab-copy" data-selected={index === selected ? "" : undefined}>
            {content(item)}
          </span>
        ))}
      </span>
      <span ref={tintRef} className="lg-tab-tint" aria-hidden>
        <span ref={rowRef} className="lg-tab-row">
          {items.map((item) => (
            <span key={item.value} className="lg-tab-copy">
              {content(item)}
            </span>
          ))}
        </span>
      </span>
      <span ref={lensRef} className="lg-glass lg-tab-lens" aria-hidden>
        <span className="lg-tab-rim" />
      </span>
    </div>
  );
});
