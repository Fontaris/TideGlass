import {
  attachCombobox,
  GAP,
  holds,
  labelOf,
  positionOption,
  type ComboboxMotion,
  type Phase,
} from "@tideglass/core/combobox";
import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ForwardRefExoticComponent,
  type InputHTMLAttributes,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
  type RefAttributes,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import { Input } from "./input";
import { useControllable } from "./internal/controllable";
import { cx } from "@tideglass/core/cx";
import { useLayout } from "./internal/layout";
import { quiet, unseen } from "@tideglass/core/lens";
import { kindOf, rehearsing, useRefraction } from "./internal/refraction";

export interface ComboboxItem {
  value: string;
  label?: string;
  disabled?: boolean;
}

export interface ComboboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "size"> {
  items: ComboboxItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  inputValue?: string;
  onInputValueChange?: (text: string) => void;
  filter?: (item: ComboboxItem, text: string) => boolean;
  size?: "sm" | "md" | "lg";
  empty?: ReactNode;
  icon?: ReactNode;
  style?: CSSProperties;
}

function Surface({ at }: { at: RefObject<HTMLSpanElement | null> }): JSX.Element {
  useRefraction(at);
  return <span ref={at} className="lg-glass lg-menu-surface" aria-hidden />;
}

export const Combobox: ForwardRefExoticComponent<ComboboxProps & RefAttributes<HTMLInputElement>> = forwardRef<
  HTMLInputElement,
  ComboboxProps
>(function Combobox(
  {
    items,
    value: controlled,
    defaultValue = null,
    onValueChange,
    inputValue,
    onInputValueChange,
    filter = holds,
    empty = "No results",
    name,
    className,
    style,
    onKeyDown,
    onBlur,
    onClick,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLSpanElement>(null);
  const litRef = useRef(false);
  const motionRef = useRef<ComboboxMotion | null>(null);
  useImperativeHandle(forwardedRef, () => inputRef.current!);

  const [value, setValue] = useControllable<string | null>(controlled, defaultValue, onValueChange);
  const chosen = items.find((item) => item.value === value);
  const [text, setText] = useControllable(inputValue, chosen ? labelOf(chosen) : "", onInputValueChange);
  const [phase, setPhase] = useState<Phase>("closed");
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const open = phase === "open";
  const mounted = phase !== "closed";
  const ahead = phase === "ahead";
  const laid = useRef<CSSProperties | undefined>(undefined);
  if (!mounted) laid.current = undefined;
  else if (!laid.current) {
    const field = rootRef.current?.getBoundingClientRect();
    laid.current = field && { left: field.left, top: field.bottom + GAP, width: field.width };
  }
  const listed = typed && text.trim() ? items.filter((item) => filter(item, text)) : items;
  const reachable = listed.filter((item) => !item.disabled);
  const activeItem = open ? reachable.find((item) => item.value === active) : undefined;
  const optionId = (item: ComboboxItem) => `${id}-option-${items.indexOf(item)}`;

  const label = chosen ? labelOf(chosen) : null;
  const read = useRef({ value, label });
  useEffect(() => {
    if (read.current.value === value && read.current.label === label) return;
    read.current = { value, label };
    if (!open && text !== (label ?? "")) setText(label ?? "");
  });

  const latest = useRef({ value, defaultValue, items, setValue, setText });
  latest.current = { value, defaultValue, items, setValue, setText };
  useEffect(() => {
    const input = inputRef.current!;
    const form = input.form;
    if (!form) return;
    const reset = () =>
      setTimeout(() => {
        const { value, defaultValue, items, setValue, setText } = latest.current;
        const item = items.find((item) => item.value === defaultValue);
        const label = item ? labelOf(item) : "";
        read.current = { value: defaultValue, label: item ? label : null };
        if (value !== defaultValue) setValue(defaultValue);
        setText(label);
        input.value = label;
        setTyped(false);
        setPhase((now) => (now === "open" ? "leaving" : now));
      });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  const drawn = useRef<((drew?: boolean) => void) | null>(null);
  const phaseNow = useRef(phase);
  useEffect(() => {
    phaseNow.current = phase;
    if (ahead) return;
    drawn.current?.(true);
    drawn.current = null;
  });
  useEffect(
    () =>
      rehearsing(
        (done) => {
          if (quiet() || phaseNow.current !== "closed" || unseen(rootRef.current!)) return done();
          drawn.current = done;
          setPhase("ahead");
        },
        () => setPhase((now) => (now === "ahead" ? "closed" : now)),
        () => `combobox|${latest.current.items.length}|${rootRef.current!.offsetWidth}|${kindOf(rootRef.current!)}`,
        rootRef.current,
      ),
    [],
  );

  const show = (at: string | null = chosen && !chosen.disabled ? chosen.value : null) => {
    setTyped(false);
    setActive(at);
    setPhase("open");
  };

  const leave = () => {
    setPhase((now) => (now === "open" ? "leaving" : now));
    setTyped(false);
    if (text.trim() === "") {
      if (value !== null) {
        read.current = { value: null, label: null };
        setValue(null);
      }
      if (text !== "") setText("");
    } else if (text !== (label ?? "")) {
      setText(label ?? "");
    }
  };

  const choose = (item: ComboboxItem) => {
    read.current = { value: item.value, label: labelOf(item) };
    if (item.value !== value) setValue(item.value);
    if (text !== labelOf(item)) setText(labelOf(item));
    setTyped(false);
    setPhase("leaving");
  };

  const key = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const down = event.key === "ArrowDown";
      if (!open) {
        const all = items.filter((item) => !item.disabled);
        return show(chosen && !chosen.disabled ? chosen.value : ((down ? all[0] : all[all.length - 1])?.value ?? null));
      }
      if (!reachable.length) return;
      const index = reachable.findIndex((item) => item.value === active);
      const next =
        index < 0 ? (down ? 0 : reachable.length - 1) : (index + (down ? 1 : -1) + reachable.length) % reachable.length;
      setActive(reachable[next]!.value);
    } else if (event.key === "Enter") {
      if (!activeItem) return;
      event.preventDefault();
      choose(activeItem);
    } else if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      leave();
    }
  };

  useEffect(() => {
    if (!mounted) return;
    const root = rootRef.current!;
    const card = cardRef.current!;
    const motion = attachCombobox(root, card, surfaceRef.current!, listRef.current!, ahead, (expected) => {
      setPhase((current) => (current === expected ? "closed" : current));
    });
    motionRef.current = motion;
    return () => {
      motion.dispose();
      motionRef.current = null;
    };
  }, [mounted, ahead]);

  useEffect(() => motionRef.current?.sync(phase), [phase]);
  useEffect(() => motionRef.current?.place(), [listed.length]);

  const activeId = activeItem ? optionId(activeItem) : undefined;

  useLayout(() => {
    litRef.current = positionOption(plateRef.current, activeId, litRef.current);
  }, [activeId, listed, mounted]);
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  return (
    <div
      ref={rootRef}
      className={cx("lg-combobox", className)}
      style={style}
      data-disabled={props.disabled ? "" : undefined}
    >
      <Input
        ref={inputRef}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        {...props}
        className="lg-combobox-field"
        value={text}
        onValueChange={(next) => {
          setText(next);
          setTyped(true);
          const matches = next.trim() ? items.filter((item) => filter(item, next)) : items;
          setActive(next.trim() ? (matches.find((item) => !item.disabled)?.value ?? null) : null);
          setPhase("open");
        }}
        onKeyDown={key}
        onClick={(event) => {
          onClick?.(event);
          if (!open && !event.defaultPrevented) show();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          leave();
        }}
      />
      <button
        type="button"
        className="lg-combobox-toggle"
        tabIndex={-1}
        aria-label="Show options"
        aria-expanded={open}
        disabled={props.disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          inputRef.current?.focus();
          if (open) leave();
          else show();
        }}
      >
        <svg
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4.5 6.5 8 10l3.5-3.5" />
        </svg>
      </button>
      {name != null && <input type="hidden" name={name} value={value ?? ""} disabled={props.disabled} />}
      {mounted &&
        createPortal(
          <div
            ref={cardRef}
            className="lg-combobox-card"
            data-phase={phase}
            data-lg-extent=""
            aria-hidden={ahead || undefined}
            style={laid.current}
            data-theme={rootRef.current?.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Surface at={surfaceRef} />
            <div
              ref={listRef}
              id={`${id}-list`}
              role="listbox"
              aria-label={props["aria-label"]}
              aria-labelledby={props["aria-labelledby"]}
              className="lg-combobox-list"
            >
              <span ref={plateRef} className="lg-menu-plate" aria-hidden />
              {listed.map((item) => (
                <div
                  key={item.value}
                  id={optionId(item)}
                  role="option"
                  aria-selected={item.value === value}
                  aria-disabled={item.disabled || undefined}
                  className="lg-combobox-option"
                  data-active={activeItem === item ? "" : undefined}
                  onPointerMove={() => !item.disabled && active !== item.value && setActive(item.value)}
                  onClick={() => !item.disabled && choose(item)}
                >
                  <span>{labelOf(item)}</span>
                  {item.value === value && (
                    <svg
                      viewBox="0 0 16 16"
                      width="16"
                      height="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  )}
                </div>
              ))}
              {!listed.length && <div className="lg-combobox-empty">{empty}</div>}
            </div>
          </div>,
          rootRef.current?.closest("dialog") ?? document.body,
        )}
    </div>
  );
});
