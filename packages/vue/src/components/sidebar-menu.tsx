import { floatingMaterial } from "@tideglass/core/floating-material";
import {
  defineComponent,
  h,
  inject,
  provide,
  ref,
  Teleport,
  type Component,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from "vue";
import { listener, mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useLayout } from "../internal/layout";
import { slotOrProp } from "../internal/nodes";
import { useRefraction } from "../internal/refraction";
import { useWithin } from "./sidebar";
import { part, type SidebarCollapses, useDisclosure, Collapse, chevron, ItemKey } from "./sidebar-group";

export const SidebarMenu = defineComponent({
  name: "SidebarMenu",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => (
      <ul {...restAttrs(attrs)} class={mergeClass(attrs, "lg-sidebar-menu")} style={mergeStyle(attrs)}>
        {slots.default?.()}
      </ul>
    );
  },
});

export interface SidebarMenuItemProps extends SidebarCollapses {}

export const SidebarMenuItem = defineComponent({
  name: "SidebarMenuItem",
  inheritAttrs: false,
  props: {
    collapsible: Boolean,
    defaultOpen: { type: Boolean, default: true },
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  emits: ["update:open", "openChange"],
  setup(props, { attrs, slots, emit }) {
    const disclosure = useDisclosure(props, (next) => {
      emit("update:open", next);
      emit("openChange", next);
    });
    provide(ItemKey, disclosure);
    return () => (
      <li
        data-open={disclosure.collapsible && disclosure.open ? "" : undefined}
        {...restAttrs(attrs)}
        class={mergeClass(attrs, "lg-sidebar-menu-item")}
        style={mergeStyle(attrs)}
      >
        {slots.default?.()}
        {disclosure.collapsible && (
          <button
            type="button"
            class="lg-sidebar-menu-disclosure"
            tabindex={-1}
            aria-labelledby={disclosure.label}
            aria-expanded={disclosure.open}
            aria-controls={disclosure.content}
            onClick={() => disclosure.toggle()}
          >
            {chevron()}
          </button>
        )}
      </li>
    );
  },
});

interface SidebarRowProps {
  isActive?: boolean;
  value?: string;
  as?: Component | string;
  href?: string;
}

function hostOf(value: unknown): HTMLElement | null {
  if (value instanceof HTMLElement) return value;
  if (value && typeof value === "object" && "$el" in value) {
    const el = (value as { $el?: unknown }).$el;
    if (el instanceof HTMLElement) return el;
  }
  return null;
}

const rowProps = {
  isActive: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  value: { type: String as PropType<string | undefined>, default: undefined },
  as: { type: [Object, String, Function] as PropType<Component | string>, default: undefined },
  href: String,
};

const Tip = defineComponent({
  name: "SidebarTip",
  props: {
    of: { type: Object as PropType<HTMLElement>, required: true },
  },
  setup(props, { slots }) {
    const tipRef = ref<HTMLDivElement | null>(null);
    useLayout(() => (tipRef.value ? floatingMaterial(props.of, tipRef.value) : undefined), [() => props.of]);
    useRefraction(tipRef);
    return () => {
      const of = props.of;
      const box = of.getBoundingClientRect();
      const rtl = getComputedStyle(of).direction === "rtl";
      const end = of.closest(".lg-sidebar")?.getAttribute("data-side") === "end";
      const style: CSSProperties = { top: box.top + box.height / 2 };
      if (rtl !== end) style.right = window.innerWidth - box.left + 10;
      else style.left = box.right + 10;
      return (
        <Teleport to="body">
          <div ref={tipRef} role="tooltip" class="lg-glass lg-sidebar-tooltip" style={style}>
            {slots.default?.()}
          </div>
        </Teleport>
      );
    };
  },
});

export interface SidebarMenuButtonProps extends SidebarRowProps {
  size?: "sm" | "default" | "lg";
  tooltip?: VNodeChild;
}

export const SidebarMenuButton = defineComponent({
  name: "SidebarMenuButton",
  inheritAttrs: false,
  props: {
    ...rowProps,
    size: { type: String as PropType<"sm" | "default" | "lg">, default: "default" },
    tooltip: { type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const elRef = ref<HTMLElement | null>(null);
    const item = inject(ItemKey, null);
    const within = useWithin();
    const tipped = ref(false);

    return () => {
      const disclosure = item;
      const icons = within.icons;
      const parent =
        !!disclosure?.collapsible && props.value === undefined && props.as == null && props.href == null && !icons;
      const active = props.isActive ?? (props.value !== undefined && props.value === within.value);
      const tooltip = slotOrProp(slots.tooltip, props.tooltip);
      const tips = tooltip != null && icons;
      const show = () => {
        tipped.value = true;
      };
      const hide = () => {
        tipped.value = false;
      };
      const Comp = (props.as ?? (props.href != null ? "a" : "button")) as Component | string;
      const onClick = (event: MouseEvent) => {
        listener<MouseEvent>(attrs, "onClick")?.(event);
        if (parent && !event.defaultPrevented) disclosure!.toggle();
        if (props.value !== undefined && !event.defaultPrevented) within.select(props.value);
      };
      const onKeydown = (event: KeyboardEvent) => {
        listener<KeyboardEvent>(attrs, "onKeydown", "onKeyDown")?.(event);
        if (event.defaultPrevented || !disclosure?.collapsible || icons) return;
        const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl";
        const opens = event.key === (rtl ? "ArrowLeft" : "ArrowRight");
        const closes = event.key === (rtl ? "ArrowRight" : "ArrowLeft");
        if ((opens && !disclosure.open) || (closes && disclosure.open)) {
          event.preventDefault();
          disclosure.toggle(opens);
        }
      };
      const node = h(
        Comp,
        {
          ref: elRef,
          ...(Comp === "button" ? { type: "button" } : {}),
          href: props.href,
          id: disclosure?.collapsible ? disclosure.label : undefined,
          class: mergeClass(attrs, "lg-sidebar-menu-button"),
          style: mergeStyle(attrs),
          "data-size": props.size === "default" ? undefined : props.size,
          "aria-expanded": disclosure?.collapsible ? disclosure.open : undefined,
          onPointerenter: tips ? show : undefined,
          onPointerleave: tips ? hide : undefined,
          onFocus: tips ? show : undefined,
          onBlur: tips ? hide : undefined,
          ...restAttrs(attrs, ["onClick", "onKeydown", "onKeyDown"]),
          "data-lg-sidebar-row": "",
          "data-active": active ? "" : undefined,
          "aria-current": active ? "page" : undefined,
          onKeydown,
          onClick,
        },
        slots.default?.(),
      );
      const host = hostOf(elRef.value);
      return (
        <>
          {node}
          {tips && tipped.value && host ? <Tip of={host}>{tooltip}</Tip> : null}
        </>
      );
    };
  },
});

export interface SidebarMenuActionProps {
  showOnHover?: boolean;
  type?: "button" | "submit" | "reset";
}

export const SidebarMenuAction = defineComponent({
  name: "SidebarMenuAction",
  inheritAttrs: false,
  props: {
    showOnHover: Boolean,
    type: { type: String as PropType<"button" | "submit" | "reset">, default: "button" },
  },
  setup(props, { attrs, slots }) {
    return () => (
      <button
        {...restAttrs(attrs)}
        type={props.type}
        class={mergeClass(attrs, "lg-sidebar-menu-action")}
        style={mergeStyle(attrs)}
        data-hover={props.showOnHover ? "" : undefined}
      >
        {slots.default?.()}
      </button>
    );
  },
});

export const SidebarMenuBadge = part("SidebarMenuBadge", "lg-sidebar-menu-badge");

export const SidebarMenuSub = defineComponent({
  name: "SidebarMenuSub",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const item = inject(ItemKey, null);
    const within = useWithin();
    return () => {
      const list = (
        <ul
          id={item?.content}
          {...restAttrs(attrs)}
          class={mergeClass(attrs, "lg-sidebar-menu-sub")}
          style={mergeStyle(attrs)}
        >
          {slots.default?.()}
        </ul>
      );
      return item?.collapsible ? <Collapse open={item.open || within.icons}>{list}</Collapse> : list;
    };
  },
});

export const SidebarMenuSubItem = defineComponent({
  name: "SidebarMenuSubItem",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => (
      <li {...restAttrs(attrs)} class={mergeClass(attrs, "lg-sidebar-menu-sub-item")} style={mergeStyle(attrs)}>
        {slots.default?.()}
      </li>
    );
  },
});

export interface SidebarMenuSubButtonProps extends SidebarRowProps {}

export const SidebarMenuSubButton = defineComponent({
  name: "SidebarMenuSubButton",
  inheritAttrs: false,
  props: { ...rowProps },
  setup(props, { attrs, slots }) {
    const elRef = ref<HTMLElement | null>(null);
    const within = useWithin();
    return () => {
      const active = props.isActive ?? (props.value !== undefined && props.value === within.value);
      const Comp = (props.as ?? (props.href != null ? "a" : "button")) as Component | string;
      return h(
        Comp,
        {
          ref: elRef,
          ...(Comp === "button" ? { type: "button" } : {}),
          href: props.href,
          class: mergeClass(attrs, "lg-sidebar-menu-sub-button"),
          style: mergeStyle(attrs),
          ...restAttrs(attrs, ["onClick"]),
          "data-lg-sidebar-row": "",
          "data-active": active ? "" : undefined,
          "aria-current": active ? "page" : undefined,
          onClick: (event: MouseEvent) => {
            listener<MouseEvent>(attrs, "onClick")?.(event);
            if (props.value !== undefined && !event.defaultPrevented) within.select(props.value);
          },
        },
        slots.default?.(),
      );
    };
  },
});
