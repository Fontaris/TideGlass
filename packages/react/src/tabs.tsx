import { useId, useRef, useState, type ReactNode, type ReactElement } from "react";
import type { TabItem } from "@tideglass/core/contracts";
import { activeTab, tabKey, attachTabMarker } from "@tideglass/core/tabs";
import { useControllable } from "./internal/controllable";
import { useLayout } from "./internal/layout";
import { Glass } from "./glass";

export interface TabsProps {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  label?: string;
  activation?: "auto" | "manual";
  lazy?: boolean;
  onValueChange?: (value: string) => void;
  children: (value: string) => ReactNode;
}

function Panel({
  active,
  lazy,
  tab,
  id,
  children,
}: {
  active: boolean;
  lazy: boolean;
  tab: string;
  id: string;
  children: () => ReactNode;
}): ReactElement {
  const [visited, keep] = useState(active || !lazy);
  useLayout(() => {
    if (active || !lazy) keep(true);
  }, [active, lazy]);
  return (
    <div role="tabpanel" id={id} aria-labelledby={tab} tabIndex={0} hidden={!active}>
      {(visited || active || !lazy) && children()}
    </div>
  );
}

export function Tabs(p: TabsProps): ReactElement {
  const base = useId(),
    bar = useRef<HTMLDivElement>(null);
  const [selected, set] = useControllable(p.value, p.defaultValue ?? activeTab(p.items)?.value, p.onValueChange);
  const current = activeTab(p.items, selected);
  useLayout(() => attachTabMarker(bar.current!), []);
  function choose(v: string) {
    if (v !== current?.value) set(v);
  }
  return (
    <div className="tg-tabs">
      <Glass className="tg-plaque tg-tabs-strip">
        <div role="tablist" ref={bar} aria-label={p.label ?? "标签"}>
          <span data-marker="" aria-hidden="true" />
          {p.items.map((item, i) => (
            <button
              type="button"
              key={item.value}
              id={base + "-tab-" + i}
              role="tab"
              aria-controls={base + "-panel-" + i}
              aria-selected={item === current}
              tabIndex={item === current ? 0 : -1}
              disabled={item.disabled}
              onClick={() => choose(item.value)}
              onKeyDown={(e) => {
                const next = tabKey(bar.current!, e.key, i);
                if (!next) return;
                e.preventDefault();
                next.focus();
                if (p.activation !== "manual") next.click();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </Glass>
      {p.items.map((item, i) => (
        <Panel
          key={item.value}
          active={current === item}
          lazy={p.lazy !== false}
          tab={base + "-tab-" + i}
          id={base + "-panel-" + i}
        >
          {() => p.children(item.value)}
        </Panel>
      ))}
    </div>
  );
}
