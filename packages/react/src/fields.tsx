import { useEffect, useState, useRef, type ReactElement } from "react";
import { useControllable } from "./internal/controllable";
import { useLayout } from "./internal/layout";
import {
  digits,
  codeSize,
  keys,
  keyName,
  keyText,
  editText,
  grow,
  observeWidth,
  boundedInt,
} from "@tideglass/core/fields";
import { Glass } from "./glass";
export interface LiquidKeyboardProps {
  layout?: "text" | "numeric";
  disabled?: boolean;
  onKey: (key: string) => void;
}
export function LiquidKeyboard(p: LiquidKeyboardProps): ReactElement {
  const numeric = p.layout === "numeric";
  const [shift, setShift] = useState(false);
  function press(key: string) {
    if (key === "Shift") return setShift(!shift);
    p.onKey(key);
    if (shift) setShift(false);
  }
  return (
    <Glass
      className="tg-plaque tg-keyboard"
      role="group"
      aria-label={numeric ? "数字键盘" : "字母键盘"}
      data-layout={numeric ? "numeric" : "text"}
    >
      {keys(numeric, shift).map((row, i) => (
        <div className="tg-key-row" key={i}>
          {row.map((key) => (
            <button
              type="button"
              disabled={p.disabled}
              key={key}
              aria-label={keyName(key)}
              aria-pressed={key === "Shift" ? shift : undefined}
              data-key={key === " " ? "Space" : key}
              data-fn={key.length > 1 || undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => press(key)}
            >
              {keyText(key)}
            </button>
          ))}
        </div>
      ))}
    </Glass>
  );
}
export interface PasscodeInputProps {
  value?: string;
  length?: number;
  keypad?: boolean;
  disabled?: boolean;
  label?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}
export function PasscodeInput(p: PasscodeInputProps): ReactElement {
  const [raw, set] = useControllable(p.value, "", p.onValueChange);
  const size = codeSize(p.length),
    value = digits(raw, size);
  function change(text: string) {
    const next = digits(text, size);
    if (next === value || p.disabled) return;
    set(next);
    if (next.length === size) p.onComplete?.(next);
  }
  return (
    <div className="tg-pin">
      <Glass className="tg-plaque tg-pin-dots">
        {Array.from({ length: size }, (_, i) => (
          <span key={i} aria-hidden="true" data-filled={i < value.length || undefined} />
        ))}
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          aria-label={p.label ?? "数字密码"}
          disabled={p.disabled}
          value={value}
          onChange={(e) => change(e.currentTarget.value)}
        />
      </Glass>
      {p.keypad && (
        <LiquidKeyboard layout="numeric" disabled={p.disabled} onKey={(key) => change(editText(value, key))} />
      )}
    </div>
  );
}
export interface TextAreaProps {
  value?: string;
  defaultValue?: string;
  label?: string;
  rows?: number;
  maxRows?: number;
  maxLength?: number;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}
export function TextArea(p: TextAreaProps): ReactElement {
  const [value, set] = useControllable(p.value, p.defaultValue ?? "", p.onValueChange);
  const field = useRef<HTMLTextAreaElement>(null);
  useLayout(() => grow(field.current!, p.rows, p.maxRows), [value, p.rows, p.maxRows, p.placeholder]);
  useEffect(() => observeWidth(field.current!, () => grow(field.current!, p.rows, p.maxRows)), [p.rows, p.maxRows]);
  return (
    <Glass className="tg-plaque tg-memo">
      <textarea
        ref={field}
        aria-label={p.label ?? "多行输入"}
        value={value}
        placeholder={p.placeholder}
        maxLength={p.maxLength}
        rows={boundedInt(p.rows, 1, 100, 3)}
        readOnly={p.readOnly}
        disabled={p.disabled}
        onChange={(e) => set(e.currentTarget.value)}
      />
      {p.maxLength != null && (
        <small>
          {value.length} / {p.maxLength}
        </small>
      )}
    </Glass>
  );
}
