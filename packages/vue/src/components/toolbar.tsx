import { defineComponent, isVNode, ref, type PropType, type VNodeChild } from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { slotOrProp } from "../internal/nodes";
import { usePress } from "../internal/press";
import { useRefraction } from "../internal/refraction";

export interface ToolbarItem {
  label: string;
  icon?: VNodeChild;
  onSelect?: () => void;
  href?: string;
  target?: string;
  disabled?: boolean;
  pressed?: boolean;
}

export type ToolbarEntry = ToolbarItem[] | VNodeChild | "spacer";

const isGroup = (entry: ToolbarEntry): entry is ToolbarItem[] =>
  Array.isArray(entry) &&
  entry.every((item) => item != null && typeof item === "object" && !isVNode(item) && "label" in item);

const ToolbarGroup = defineComponent({
  name: "ToolbarGroup",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<ToolbarItem[]>, required: true },
  },
  setup(props) {
    const groupRef = ref<HTMLDivElement | null>(null);
    usePress(groupRef);
    useRefraction(groupRef);
    return () => (
      <div ref={groupRef} role="group" class="lg-glass lg-toolbar-group">
        {props.items.map((item, index) => {
          const name = item.icon == null ? undefined : item.label;
          const content = item.icon ?? item.label;
          return item.href != null && !item.disabled ? (
            <a
              key={index}
              href={item.href}
              target={item.target}
              rel={item.target === "_blank" ? "noopener" : undefined}
              draggable="false"
              class="lg-toolbar-item"
              aria-label={name}
              title={name}
              onClick={item.onSelect}
            >
              {content}
            </a>
          ) : (
            <button
              key={index}
              type="button"
              class="lg-toolbar-item"
              aria-label={name}
              title={name}
              aria-pressed={item.pressed === undefined ? undefined : item.pressed ? "true" : "false"}
              disabled={item.disabled || undefined}
              onClick={item.onSelect}
            >
              {content}
            </button>
          );
        })}
      </div>
    );
  },
});

const call = (handler: unknown, event: Event) => {
  if (typeof handler === "function") handler(event);
};

export const ToolbarTitle = defineComponent({
  name: "ToolbarTitle",
  inheritAttrs: false,
  props: {
    title: { type: [Object, String, Number, Array] as PropType<VNodeChild> },
    subtitle: { type: [Object, String, Number, Array] as PropType<VNodeChild> },
  },
  setup(props, { attrs, slots }) {
    const rootRef = ref<HTMLDivElement | null>(null);
    return () => {
      const title = slotOrProp(slots.title, props.title);
      const subtitle = props.subtitle;
      return (
        <div
          {...restAttrs(attrs)}
          ref={rootRef}
          class={mergeClass(attrs, "lg-toolbar-title")}
          style={mergeStyle(attrs)}
        >
          <span class="lg-toolbar-title-text">{title}</span>
          {subtitle != null && subtitle !== false ? <span class="lg-toolbar-subtitle">{subtitle}</span> : null}
        </div>
      );
    };
  },
});

export const Toolbar = defineComponent({
  name: "Toolbar",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<ToolbarEntry[]>, required: true },
  },
  setup(props, { attrs }) {
    const rootRef = ref<HTMLDivElement | null>(null);

    const onKeydown = (event: KeyboardEvent) => {
      call(attrs.onKeydown ?? attrs.onKeyDown, event);
      const root = rootRef.value;
      const target = event.target;
      if (event.defaultPrevented || !root || !(target instanceof Element) || !target.matches(".lg-toolbar-item"))
        return;
      const forward = getComputedStyle(root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
      const back = forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
      const by = event.key === forward ? 1 : event.key === back ? -1 : 0;
      const edge = event.key === "Home" ? 0 : event.key === "End" ? -1 : null;
      if (!by && edge === null) return;
      const buttons = [...root.querySelectorAll<HTMLElement>(".lg-toolbar-item:not(:disabled)")];
      const to = edge === null ? buttons[buttons.indexOf(target as HTMLElement) + by] : buttons.at(edge);
      if (!to) return;
      event.preventDefault();
      to.focus();
    };

    return () => (
      <div
        {...restAttrs(attrs, ["onKeydown", "onKeyDown"])}
        ref={rootRef}
        role={typeof attrs.role === "string" ? attrs.role : "toolbar"}
        class={mergeClass(attrs, "lg-toolbar")}
        style={mergeStyle(attrs)}
        onKeydown={onKeydown}
      >
        {props.items.map((entry, index) =>
          entry === "spacer" ? (
            <span key={index} class="lg-toolbar-spacer" />
          ) : isGroup(entry) ? (
            <ToolbarGroup key={index} items={entry} />
          ) : (
            <div key={index} class="lg-toolbar-slot">
              {entry}
            </div>
          ),
        )}
      </div>
    );
  },
});
