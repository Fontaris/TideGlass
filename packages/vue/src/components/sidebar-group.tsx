import { defineComponent, inject, provide, useId, type InjectionKey, type PropType } from "vue";
import { listener, mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useControllable } from "../internal/controllable";
import { useWithin } from "./sidebar";

export const chevron = () => (
  <svg
    class="lg-sidebar-chevron"
    width="10"
    height="10"
    viewBox="0 0 10 10"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 1.5 3.5 3.5-3.5 3.5" />
  </svg>
);

export function part(name: string, className: string) {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => (
        <div {...restAttrs(attrs)} class={mergeClass(attrs, className)} style={mergeStyle(attrs)}>
          {slots.default?.()}
        </div>
      );
    },
  });
}

export const SidebarInset = defineComponent({
  name: "SidebarInset",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => (
      <main {...restAttrs(attrs)} class={mergeClass(attrs, "lg-sidebar-inset")} style={mergeStyle(attrs)}>
        {slots.default?.()}
      </main>
    );
  },
});

export const SidebarHeader = part("SidebarHeader", "lg-sidebar-header");
export const SidebarFooter = part("SidebarFooter", "lg-sidebar-footer");
export const SidebarContent = part("SidebarContent", "lg-sidebar-content");

export const SidebarSeparator = defineComponent({
  name: "SidebarSeparator",
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => (
      <hr {...restAttrs(attrs)} class={mergeClass(attrs, "lg-sidebar-separator")} style={mergeStyle(attrs)} />
    );
  },
});

interface Disclosure {
  collapsible: boolean;
  open: boolean;
  toggle: (open?: boolean) => void;
  content: string;
  label: string;
}

export interface SidebarCollapses {
  collapsible?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
}

export function useDisclosure(source: SidebarCollapses, onChange: (open: boolean) => void): Disclosure {
  const id = useId();
  const [open, setOpen] = useControllable(
    () => source.open,
    source.defaultOpen ?? true,
    () => (next: boolean) => onChange(next),
  );
  return {
    get collapsible() {
      return !!source.collapsible;
    },
    get open() {
      return open.value || !source.collapsible;
    },
    toggle(to?: boolean) {
      const next = to === undefined ? !open.value : to;
      if (source.collapsible && next !== open.value) setOpen(next);
    },
    content: `${id}content`,
    label: `${id}label`,
  };
}

export const Collapse = defineComponent({
  name: "SidebarCollapse",
  props: {
    open: Boolean,
  },
  setup(props, { slots }) {
    return () => (
      <div class="lg-sidebar-collapse" data-lg-collapsed={props.open ? undefined : ""}>
        {slots.default?.()}
      </div>
    );
  },
});

const GroupKey: InjectionKey<Disclosure> = Symbol("tideglass-sidebar-group");
export const ItemKey: InjectionKey<Disclosure> = Symbol("tideglass-sidebar-item");

export interface SidebarGroupProps extends SidebarCollapses {}

export const SidebarGroup = defineComponent({
  name: "SidebarGroup",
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
    provide(GroupKey, disclosure);
    return () => (
      <div
        data-open={disclosure.open ? "" : undefined}
        {...restAttrs(attrs)}
        class={mergeClass(attrs, "lg-sidebar-group")}
        style={mergeStyle(attrs)}
      >
        {slots.default?.()}
      </div>
    );
  },
});

export const SidebarGroupLabel = defineComponent({
  name: "SidebarGroupLabel",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const group = inject(GroupKey, null);
    return () => {
      if (!group?.collapsible) {
        return (
          <div
            id={group?.label}
            {...restAttrs(attrs)}
            class={mergeClass(attrs, "lg-sidebar-group-label")}
            style={mergeStyle(attrs)}
          >
            {slots.default?.()}
          </div>
        );
      }
      return (
        <button
          type="button"
          id={group.label}
          class={mergeClass(attrs, "lg-sidebar-group-label")}
          style={mergeStyle(attrs)}
          data-lg-sidebar-row=""
          aria-expanded={group.open}
          aria-controls={group.content}
          {...restAttrs(attrs, ["onClick"])}
          onClick={(event: MouseEvent) => {
            listener<MouseEvent>(attrs, "onClick")?.(event);
            if (!event.defaultPrevented) group.toggle();
          }}
        >
          <span>{slots.default?.()}</span>
          {chevron()}
        </button>
      );
    };
  },
});

export const SidebarGroupAction = defineComponent({
  name: "SidebarGroupAction",
  inheritAttrs: false,
  props: {
    type: { type: String as PropType<"button" | "submit" | "reset">, default: "button" },
  },
  setup(props, { attrs, slots }) {
    return () => (
      <button
        type={props.type}
        {...restAttrs(attrs)}
        class={mergeClass(attrs, "lg-sidebar-group-action")}
        style={mergeStyle(attrs)}
      >
        {slots.default?.()}
      </button>
    );
  },
});

export const SidebarGroupContent = defineComponent({
  name: "SidebarGroupContent",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const group = inject(GroupKey, null);
    const within = useWithin();
    return () => {
      const content = (
        <div
          id={group?.content}
          {...restAttrs(attrs)}
          class={mergeClass(attrs, "lg-sidebar-group-content")}
          style={mergeStyle(attrs)}
        >
          {slots.default?.()}
        </div>
      );
      return group?.collapsible ? <Collapse open={group.open || within.icons}>{content}</Collapse> : content;
    };
  },
});
