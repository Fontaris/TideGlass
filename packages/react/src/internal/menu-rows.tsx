import type { JSX, ReactNode, RefObject } from "react";

import { useRefraction } from "./refraction";

export interface MenuItem {
  label: ReactNode;
  icon?: ReactNode;
  onSelect?: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export type MenuEntry = MenuItem | "separator";

export function Surface({ at }: { at: RefObject<HTMLSpanElement | null> }): JSX.Element {
  useRefraction(at);
  return <span ref={at} className="lg-glass lg-menu-surface" aria-hidden />;
}

export function Rows({ items, plate }: { items: MenuEntry[]; plate: RefObject<HTMLSpanElement | null> }): JSX.Element {
  const icons = items.some((item) => item !== "separator" && item.icon != null);
  return (
    <>
      <span ref={plate} className="lg-menu-plate" aria-hidden />
      {items.map((item, index) =>
        item === "separator" ? (
          <div key={index} role="separator" className="lg-menu-separator" />
        ) : (
          <button
            key={index}
            type="button"
            role="menuitem"
            className="lg-menu-item"
            data-index={index}
            data-destructive={item.destructive ? "" : undefined}
            disabled={item.disabled}
          >
            {icons && (
              <span className="lg-menu-icon" aria-hidden>
                {item.icon}
              </span>
            )}
            {item.label}
          </button>
        ),
      )}
    </>
  );
}
