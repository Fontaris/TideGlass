import { defineComponent, type PropType, type Ref, type VNodeChild } from "vue";

import { useRefraction } from "./refraction";

export interface MenuItem {
  label: VNodeChild;
  icon?: VNodeChild;
  onSelect?: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export type MenuEntry = MenuItem | "separator";

export const Surface = defineComponent({
  name: "MenuSurface",
  props: {
    at: { type: Object as PropType<Ref<HTMLSpanElement | null>>, required: true },
  },
  setup(props) {
    useRefraction(props.at);
    return () => <span ref={props.at} class="lg-glass lg-menu-surface" aria-hidden="true" />;
  },
});

export function Rows(items: MenuEntry[], plate: Ref<HTMLSpanElement | null>): VNodeChild {
  const icons = items.some((item) => item !== "separator" && item.icon != null);
  return (
    <>
      <span ref={plate} class="lg-menu-plate" aria-hidden="true" />
      {items.map((item, index) =>
        item === "separator" ? (
          <div key={index} role="separator" class="lg-menu-separator" />
        ) : (
          <button
            key={index}
            type="button"
            role="menuitem"
            class="lg-menu-item"
            data-index={index}
            data-destructive={item.destructive ? "" : undefined}
            disabled={item.disabled}
          >
            {icons && (
              <span class="lg-menu-icon" aria-hidden="true">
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
