import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ForwardRefExoticComponent,
  type InputHTMLAttributes,
  type RefAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "defaultChecked" | "onChange"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  indeterminate?: boolean;
}

export const Checkbox: ForwardRefExoticComponent<CheckboxProps & RefAttributes<HTMLInputElement>> = forwardRef<
  HTMLInputElement,
  CheckboxProps
>(function Checkbox(
  { checked: controlled, defaultChecked = false, onCheckedChange, indeterminate = false, className, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLInputElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  const [checked, setChecked] = useControllable(controlled, defaultChecked, onCheckedChange);

  useEffect(() => {
    ref.current!.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      className={cx("lg-checkbox", className)}
      checked={checked}
      onChange={(event) => setChecked(event.target.checked)}
      {...props}
    />
  );
});
