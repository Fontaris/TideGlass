import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type RefAttributes,
  type SelectHTMLAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { useRefraction } from "./internal/refraction";

export interface SelectItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "defaultValue" | "onChange" | "multiple" | "size"> {
  items: SelectItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  style?: CSSProperties;
  size?: "sm" | "md" | "lg";
}

export const Select: ForwardRefExoticComponent<SelectProps & RefAttributes<HTMLSelectElement>> = forwardRef<
  HTMLSelectElement,
  SelectProps
>(function Select(
  { items, value: controlled, defaultValue, onValueChange, size, className, style, ...props },
  forwardedRef,
) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  useImperativeHandle(forwardedRef, () => selectRef.current!);
  useRefraction(rootRef);
  const initial = defaultValue ?? items[0]?.value ?? "";
  const [value, setValue] = useControllable(controlled, initial, onValueChange);

  const latest = useRef({ value, initial, setValue });
  latest.current = { value, initial, setValue };
  useEffect(() => {
    const select = selectRef.current!;
    const form = select.form;
    if (!form) return;
    const reset = () =>
      setTimeout(() => {
        const { value, initial, setValue } = latest.current;
        if (value !== initial) setValue(initial);
        select.value = initial;
      });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  return (
    <span
      ref={rootRef}
      className={cx("lg-glass lg-select", className)}
      style={style}
      data-disabled={props.disabled ? "" : undefined}
      data-size={size}
    >
      <select ref={selectRef} value={value} onChange={(event) => setValue(event.target.value)} {...props}>
        {items.map((item) => (
          <option key={item.value} value={item.value} disabled={item.disabled}>
            {item.label}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" />
      </svg>
    </span>
  );
});
