import { useId, useRef, useState, type ReactElement } from "react";
import { attachTokens, filters } from "@tideglass/core/filters";
import type { FilterItem, SelectionOptions } from "@tideglass/core/contracts";
import { useControllable } from "./internal/controllable";
import { SymbolIcon } from "./internal/symbol-icon";
import { useLayout } from "./internal/layout";
import { PressSurface } from "./gestures";
import { Glass } from "./glass";

export interface FilterChipsProps extends SelectionOptions {
  items: readonly FilterItem[];
  onValueChange?: (values: string[]) => void;
}
export function FilterChips(p: FilterChipsProps): ReactElement {
  const [values, update] = useControllable<readonly string[], string[]>(p.value, p.defaultValue ?? [], p.onValueChange);
  return (
    <div className="tg-filters" role="group" aria-label={p.label ?? "筛选条件"}>
      {filters(p.items, values, p.limit).map(({ item, active, disabled, next }) => (
        <PressSurface
          key={item.value}
          className="tg-filter"
          disabled={p.disabled || disabled}
          aria-pressed={active}
          onClick={() => update(next())}
        >
          <span>{item.label}</span>
          {item.count != null && <small>{item.count}</small>}
          <span aria-hidden="true">{active ? "✓" : "+"}</span>
        </PressSurface>
      ))}
    </div>
  );
}

export interface TokenFieldProps extends SelectionOptions {
  placeholder?: string;
  name?: string;
  onValueChange?: (values: string[]) => void;
}
export function TokenField(p: TokenFieldProps): ReactElement {
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const [values, update] = useControllable<readonly string[], string[]>(p.value, p.defaultValue ?? [], p.onValueChange);
  const [message, announce] = useState("");
  const latest = useRef({ values, update, announce, limit: p.limit, disabled: p.disabled });
  useLayout(() => {
    latest.current = { values, update, announce, limit: p.limit, disabled: p.disabled };
  });
  useLayout(() => attachTokens(host.current!, () => latest.current), []);
  return (
    <div className="tg-tokens" ref={host}>
      <Glass className="tg-plaque tg-token-box">
        {values.map((token, index) => (
          <button
            key={token + ":" + index}
            type="button"
            data-token=""
            disabled={p.disabled}
            aria-label={"移除 " + token}
          >
            <span>{token}</span>
            <SymbolIcon name="close" />
          </button>
        ))}
        <input
          type="text"
          aria-label={p.label ?? "添加标签"}
          aria-describedby={id}
          disabled={p.disabled}
          placeholder={p.placeholder ?? "输入标签"}
          autoComplete="off"
          enterKeyHint="done"
        />
        {p.name &&
          values.map((value, i) => <input type="hidden" disabled={p.disabled} name={p.name} key={i} value={value} />)}
      </Glass>
      <span className="tg-sr" id={id}>
        回车或逗号添加，空输入框按两次退格删除最后一项
      </span>
      <span className="tg-token-message" role="status" aria-atomic="true">
        {message}
      </span>
    </div>
  );
}
