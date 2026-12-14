import {
  forwardRef,
  isValidElement,
  useImperativeHandle,
  useRef,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefAttributes,
} from "react";

import { cx } from "@tideglass/core/cx";
import { usePress } from "./internal/press";
import { useRefraction } from "./internal/refraction";

export interface ToolbarItem {
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  target?: string;
  disabled?: boolean;
  pressed?: boolean;
}

export type ToolbarEntry = ToolbarItem[] | ReactNode | "spacer";

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  items: ToolbarEntry[];
}

export interface ToolbarTitleProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: ReactNode;
  subtitle?: ReactNode;
}

export const ToolbarTitle: ForwardRefExoticComponent<ToolbarTitleProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  ToolbarTitleProps
>(function ToolbarTitle({ title, subtitle, className, ...props }, ref) {
  return (
    <div ref={ref} className={cx("lg-toolbar-title", className)} {...props}>
      <span className="lg-toolbar-title-text">{title}</span>
      {subtitle != null && subtitle !== false && <span className="lg-toolbar-subtitle">{subtitle}</span>}
    </div>
  );
});

const isGroup = (entry: ToolbarEntry): entry is ToolbarItem[] =>
  Array.isArray(entry) &&
  entry.every((item) => item != null && typeof item === "object" && !isValidElement(item) && "label" in item);

function Group({ items }: { items: ToolbarItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  usePress(ref);
  useRefraction(ref);
  return (
    <div ref={ref} role="group" className="lg-glass lg-toolbar-group">
      {items.map((item, index) => {
        const shared = {
          className: "lg-toolbar-item",
          "aria-label": item.icon == null ? undefined : item.label,
          title: item.icon == null ? undefined : item.label,
          onClick: item.onSelect,
          children: item.icon ?? item.label,
        };
        return item.href != null && !item.disabled ? (
          <a
            key={index}
            href={item.href}
            target={item.target}
            rel={item.target === "_blank" ? "noopener" : undefined}
            draggable={false}
            {...shared}
          />
        ) : (
          <button key={index} type="button" aria-pressed={item.pressed} disabled={item.disabled} {...shared} />
        );
      })}
    </div>
  );
}

export const Toolbar: ForwardRefExoticComponent<ToolbarProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  ToolbarProps
>(function Toolbar({ items, className, onKeyDown, ...props }, forwardedRef) {
  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !(event.target as Element).matches(".lg-toolbar-item")) return;
    const forward = getComputedStyle(ref.current!).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    const by = event.key === forward ? 1 : event.key === back ? -1 : 0;
    const edge = event.key === "Home" ? 0 : event.key === "End" ? -1 : null;
    if (!by && edge === null) return;
    const buttons = [...ref.current!.querySelectorAll<HTMLElement>(".lg-toolbar-item:not(:disabled)")];
    const to = edge === null ? buttons[buttons.indexOf(event.target as HTMLElement) + by] : buttons.at(edge);
    if (!to) return;
    event.preventDefault();
    to.focus();
  };

  return (
    <div ref={ref} role="toolbar" className={cx("lg-toolbar", className)} onKeyDown={step} {...props}>
      {items.map((entry, index) =>
        entry === "spacer" ? (
          <span key={index} className="lg-toolbar-spacer" />
        ) : isGroup(entry) ? (
          <Group key={index} items={entry} />
        ) : (
          <div key={index} className="lg-toolbar-slot">
            {entry}
          </div>
        ),
      )}
    </div>
  );
});
