import {
  forwardRef,
  useRef,
  useId,
  useImperativeHandle,
  type ReactElement,
  type ReactNode,
  type ButtonHTMLAttributes,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import { attachStretch } from "@tideglass/core/stretch";
import { attachHoldMenu } from "@tideglass/core/hold-menu";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";
import { Rows, Surface, type MenuEntry } from "./internal/menu-rows";
import { usePress } from "./internal/press";
import { useRefraction } from "./internal/refraction";
import { Glass } from "./glass";

export interface PressSurfaceProps extends ButtonHTMLAttributes<HTMLButtonElement> {}
export const PressSurface: ForwardRefExoticComponent<PressSurfaceProps & RefAttributes<HTMLButtonElement>> = forwardRef<
  HTMLButtonElement,
  PressSurfaceProps
>(function PressSurface({ className, type = "button", ...props }, ref) {
  const button = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => button.current!, []);
  usePress(button);
  useRefraction(button);
  return <button {...props} ref={button} type={type} className={cx("lg-glass tg-press-surface", className)} />;
});

export interface LongPressMenuProps {
  label: string;
  items: MenuEntry[];
  delay?: number;
  disabled?: boolean;
  children?: ReactNode;
  onOpenChange?: (open: boolean) => void;
}
export function LongPressMenu(p: LongPressMenuProps): ReactElement {
  const id = useId(),
    trigger = useRef<HTMLButtonElement>(null),
    card = useRef<HTMLDivElement>(null),
    plate = useRef<HTMLSpanElement>(null),
    surface = useRef<HTMLSpanElement>(null);
  const latest = useRef(p);
  useLayout(() => {
    latest.current = p;
  });
  useLayout(
    () =>
      attachHoldMenu(
        trigger.current!,
        card.current!,
        plate.current!,
        p.delay ?? 440,
        (i) => {
          const item = latest.current.items[i];
          if (item && item !== "separator" && !item.disabled) item.onSelect?.();
        },
        (open) => latest.current.onOpenChange?.(open),
      ),
    [p.delay],
  );
  return (
    <div className="tg-menu-host">
      <PressSurface
        ref={trigger}
        aria-label={p.label}
        className="tg-hold-button"
        aria-haspopup="menu"
        aria-expanded="false"
        aria-controls={id}
        disabled={p.disabled || !p.items.some((item) => item !== "separator" && !item.disabled)}
      >
        {p.children ?? p.label}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </PressSurface>
      <div
        ref={card}
        id={id}
        className="lg-menu-card tg-floating tg-hold-card"
        tabIndex={-1}
        role="menu"
        aria-label={p.label}
        hidden
      >
        <Surface at={surface} />
        <div role="none" className="lg-menu-content">
          <Rows items={p.items} plate={plate} />
        </div>
      </div>
    </div>
  );
}

export interface EdgeStretchProps {
  label?: string;
  maxDistance?: number;
  disabled?: boolean;
  children?: ReactNode;
}
export function EdgeStretch({
  label = "弹性滚动",
  maxDistance = 68,
  disabled,
  children,
}: EdgeStretchProps): ReactElement {
  const view = useRef<HTMLDivElement>(null);
  useLayout(() => (disabled ? undefined : attachStretch(view.current!, maxDistance)), [disabled, maxDistance]);
  return (
    <Glass className="tg-plaque tg-stretch">
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        ref={view}
        className="tg-stretch-view"
        data-enabled={!disabled || undefined}
      >
        <div className="tg-stretch-items">{children}</div>
      </div>
    </Glass>
  );
}
