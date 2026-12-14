import {
  forwardRef,
  useId,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";

export interface RadioGroupItem {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  items: RadioGroupItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  orientation?: "vertical" | "horizontal";
}

export const RadioGroup: ForwardRefExoticComponent<RadioGroupProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  RadioGroupProps
>(function RadioGroup(
  {
    items,
    value: controlled,
    defaultValue = null,
    onValueChange,
    name,
    disabled,
    orientation = "vertical",
    className,
    ...props
  },
  ref,
) {
  const own = useId();
  const [value, setValue] = useControllable<string | null, string>(controlled, defaultValue, onValueChange);

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-orientation={orientation}
      className={cx("lg-radio-group", className)}
      data-orientation={orientation}
      {...props}
    >
      {items.map((item) => (
        <label key={item.value} className="lg-radio" data-disabled={disabled || item.disabled ? "" : undefined}>
          <input
            type="radio"
            name={name ?? own}
            value={item.value}
            checked={item.value === value}
            disabled={disabled || item.disabled}
            onChange={() => setValue(item.value)}
          />
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );
});
