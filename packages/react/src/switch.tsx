import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ButtonHTMLAttributes,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";

import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { attachSwitch, type SwitchController } from "@tideglass/core/switch";

export interface SwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "defaultValue" | "defaultChecked" | "onChange"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export const Switch: ForwardRefExoticComponent<SwitchProps & RefAttributes<HTMLButtonElement>> = forwardRef<
  HTMLButtonElement,
  SwitchProps
>(function Switch(
  { checked: checkedProp, defaultChecked = false, onCheckedChange, className, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLButtonElement>(null);
  const [checked, setChecked] = useControllable(checkedProp, defaultChecked, onCheckedChange);
  const controller = useRef<SwitchController | null>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);

  useEffect(() => {
    const current = attachSwitch(ref.current!, checked, setChecked);
    controller.current = current;
    return () => {
      current.dispose();
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    controller.current?.update(checked, setChecked);
  }, [checked, setChecked]);

  useEffect(() => {
    if (!props.disabled) controller.current?.retry();
  }, [props.disabled]);

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      className={cx("lg-switch", className)}
      {...props}
    >
      <span className="lg-switch-bed" aria-hidden>
        <span className="lg-switch-track">
          <span className="lg-switch-fill" />
        </span>
      </span>
      <span className="lg-switch-bed lg-switch-inset" aria-hidden>
        <span className="lg-switch-track">
          <span className="lg-switch-fill" />
        </span>
      </span>
      <span className="lg-switch-thumb" aria-hidden>
        <span className="lg-thumb-face" />
      </span>
    </button>
  );
});
