import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type ReactElement,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import { cx } from "@tideglass/core/cx";
import {
  attachHoverCard,
  avatarInitials,
  clampNumber,
  nextRating,
  numberBounds,
  parseNumberDraft,
  positionHoverCard,
  ratingLimit,
  ratingStarPath,
  ratingValue,
  stepNumber,
} from "@tideglass/core/advanced-controls";
import { useControllable } from "./internal/controllable";
import { useRefraction } from "./internal/refraction";
import { Glass } from "./glass";

type ControlSize = "sm" | "md" | "lg";
export interface AvatarItem {
  name: string;
  src?: string;
  fallback?: string;
}

export interface AvatarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, AvatarItem {
  size?: ControlSize;
}
export function Avatar({ name, src, fallback, size = "md", className, ...attrs }: AvatarProps): ReactElement {
  const [loaded, setLoaded] = useState<string>();
  return (
    <Glass
      {...attrs}
      role="img"
      aria-label={name}
      title={attrs.title ?? name}
      className={cx("tg-avatar", className)}
      data-size={size}
    >
      <span aria-hidden="true">{fallback ?? avatarInitials(name)}</span>
      {src && (
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden="true"
          data-loaded={loaded === src ? "" : undefined}
          onLoad={() => setLoaded(src)}
          onError={() => setLoaded(undefined)}
        />
      )}
    </Glass>
  );
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  items: readonly AvatarItem[];
  max?: number;
  size?: ControlSize;
}
export function AvatarGroup({ items, max = 4, size = "md", className, ...attrs }: AvatarGroupProps): ReactElement {
  const visible = items.slice(0, Math.max(0, Number.isFinite(max) ? Math.floor(max) : 4));
  return (
    <div
      {...attrs}
      className={cx("tg-avatar-group", className)}
      role="group"
      aria-label={attrs["aria-label"] ?? "Avatars"}
    >
      {visible.map((item, index) => (
        <Avatar key={index} {...item} size={size} />
      ))}
      {items.length > visible.length && (
        <Avatar
          name={`${items.length - visible.length} more people`}
          fallback={`+${items.length - visible.length}`}
          size={size}
        />
      )}
    </div>
  );
}

export interface RatingProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  max?: number;
  onValueChange?: (value: number) => void;
  label?: string;
  readOnly?: boolean;
  disabled?: boolean;
  size?: ControlSize;
  name?: string;
}
export function Rating({
  value: controlled,
  defaultValue = 0,
  max = 5,
  onValueChange,
  label = "Rating",
  readOnly,
  disabled,
  size = "md",
  name,
  className,
  ...attrs
}: RatingProps): ReactElement {
  const limit = ratingLimit(max);
  const [value, setValue] = useControllable(controlled, defaultValue, onValueChange);
  const selected = ratingValue(value, limit);
  const [hover, setHover] = useState<number>();
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  useRefraction(root);
  const choose = (next: number) => {
    if (!readOnly && !disabled && next !== selected) setValue(next);
  };
  const reset = useRef(() => choose(ratingValue(defaultValue, limit)));
  reset.current = () => choose(ratingValue(defaultValue, limit));
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form || !name) return;
    const handle = () => reset.current();
    form.addEventListener("reset", handle);
    return () => form.removeEventListener("reset", handle);
  }, [name]);
  return (
    <div
      {...attrs}
      ref={root}
      className={cx("lg-glass tg-rating", className)}
      data-size={size}
      role={readOnly ? "img" : "radiogroup"}
      aria-label={readOnly ? `${attrs["aria-label"] ?? label}: ${selected}/${limit}` : (attrs["aria-label"] ?? label)}
      aria-disabled={disabled || undefined}
      onPointerLeave={() => setHover(undefined)}
    >
      {Array.from({ length: limit }, (_, index) => {
        const n = index + 1;
        const filled = n <= (disabled || readOnly ? selected : (hover ?? selected));
        const star = (
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={ratingStarPath} />
          </svg>
        );
        return readOnly ? (
          <span key={n} className="tg-rating-star" data-filled={filled ? "" : undefined}>
            {star}
          </span>
        ) : (
          <button
            key={n}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            className="tg-rating-star"
            type="button"
            role="radio"
            aria-label={`${n}/${limit}`}
            aria-checked={n === selected}
            tabIndex={n === (selected || 1) && !disabled ? 0 : -1}
            disabled={disabled}
            data-filled={filled ? "" : undefined}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setHover(n);
            }}
            onClick={() => {
              choose(n);
              setHover(undefined);
            }}
            onKeyDown={(event) => {
              const next = nextRating(event.key, n, limit, getComputedStyle(event.currentTarget).direction === "rtl");
              if (next === undefined) return;
              event.preventDefault();
              choose(next);
              setHover(undefined);
              buttons.current[next - 1]?.focus();
            }}
          >
            {star}
          </button>
        );
      })}
      {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
    </div>
  );
}

export interface NumberInputProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  name?: string;
  label?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  size?: ControlSize;
}
export const NumberInput: ForwardRefExoticComponent<NumberInputProps & RefAttributes<HTMLInputElement>> = forwardRef<
  HTMLInputElement,
  NumberInputProps
>(function NumberInput(
  {
    value: controlled,
    defaultValue = 0,
    onValueChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    label = "Number",
    name,
    disabled,
    readOnly,
    required,
    size = "md",
    className,
    ...attrs
  },
  forwardedRef,
) {
  const [lower, upper] = numberBounds(min, max);
  const [value, setValue] = useControllable(controlled, defaultValue, onValueChange);
  const current = clampNumber(value, lower, upper);
  const [draft, setDraft] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useRefraction(root);
  const locked = disabled || readOnly;
  const publish = (next: number) => {
    if (!locked && next !== current) setValue(next);
  };
  const reset = useRef(() => {});
  reset.current = () => {
    setDraft(undefined);
    publish(clampNumber(defaultValue, lower, upper));
  };
  useEffect(() => {
    const form = input.current?.form;
    if (!form || !name) return;
    const handle = () => reset.current();
    form.addEventListener("reset", handle);
    return () => form.removeEventListener("reset", handle);
  }, [name]);
  const commit = () => {
    const next = parseNumberDraft(draft ?? "");
    if (next !== undefined) publish(clampNumber(next, lower, upper));
    setDraft(undefined);
  };
  const adjust = (direction: 1 | -1) => {
    if (locked) return;
    const next = stepNumber(parseNumberDraft(draft ?? "") ?? current, step, direction, lower, upper);
    publish(next);
    if (draft !== undefined) setDraft(String(next));
  };
  const button = (direction: 1 | -1) => (
    <button
      type="button"
      disabled={locked || (direction === -1 ? current <= lower : current >= upper)}
      aria-label={direction < 0 ? "Decrease" : "Increase"}
      onPointerDown={(event) => {
        if (input.current === document.activeElement) event.preventDefault();
      }}
      onClick={() => adjust(direction)}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16">
        <path d={direction < 0 ? "M3.5 8h9" : "M3.5 8h9M8 3.5v9"} />
      </svg>
    </button>
  );
  return (
    <div
      {...attrs}
      ref={root}
      className={cx("lg-glass tg-number-input", className)}
      data-size={size}
      data-disabled={disabled ? "" : undefined}
    >
      {button(-1)}
      <input
        ref={(element) => {
          input.current = element;
          if (typeof forwardedRef === "function") forwardedRef(element);
          else if (forwardedRef) forwardedRef.current = element;
        }}
        type="number"
        inputMode="decimal"
        name={name}
        min={Number.isFinite(lower) ? lower : undefined}
        max={Number.isFinite(upper) ? upper : undefined}
        step="any"
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        aria-label={attrs["aria-label"] ?? label}
        value={draft ?? String(current)}
        onFocus={() => setDraft(String(current))}
        onChange={(event) => {
          const text = event.currentTarget.value;
          setDraft(text);
          const next = parseNumberDraft(text);
          if (next !== undefined && next >= lower && next <= upper) publish(next);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            adjust(event.key === "ArrowUp" ? 1 : -1);
          } else if (event.key === "Enter") commit();
          else if (event.key === "Escape") setDraft(undefined);
        }}
      />
      {button(1)}
    </div>
  );
});

export interface HoverCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  openDelay?: number;
  closeDelay?: number;
  side?: "top" | "bottom";
}
export function HoverCard({
  trigger,
  children,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  disabled,
  openDelay = 150,
  closeDelay = 180,
  side = "bottom",
  className,
  ...attrs
}: HoverCardProps): ReactElement {
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useRefraction(button);
  const state = useRef({ open, setOpen, disabled, openDelay, closeDelay });
  state.current = { open, setOpen, disabled, openDelay, closeDelay };
  useEffect(
    () =>
      attachHoverCard(root.current!, button.current!, {
        open: () => state.current.open,
        setOpen: (next) => state.current.setOpen(next),
        disabled: () => !!state.current.disabled,
        openDelay: () => state.current.openDelay,
        closeDelay: () => state.current.closeDelay,
      }),
    [],
  );
  const shown = open && !disabled;
  useEffect(() => (shown && root.current ? positionHoverCard(root.current) : undefined), [shown, side]);
  return (
    <div {...attrs} ref={root} className={cx("tg-hover-card", className)} data-side={side}>
      <button
        ref={button}
        type="button"
        className="lg-glass tg-hover-card-trigger"
        aria-expanded={shown}
        aria-controls={shown ? id : undefined}
        disabled={disabled}
      >
        {trigger}
      </button>
      {shown && (
        <div id={id} className="tg-hover-card-body">
          <Glass className="tg-hover-card-panel">{children}</Glass>
        </div>
      )}
    </div>
  );
}
