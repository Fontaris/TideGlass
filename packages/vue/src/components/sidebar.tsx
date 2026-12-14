import { focusSidebar, focusTrigger, stepSidebar, watchSidebarSelection } from "@tideglass/core/sidebar";
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  ref,
  Teleport,
  useId,
  watch,
  type InjectionKey,
  type PropType,
  type VNodeChild,
} from "vue";
import { listener, mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useControllable } from "../internal/controllable";
import { useLayout } from "../internal/layout";
import { slotOrProp } from "../internal/nodes";
import { useRefraction } from "../internal/refraction";
import { Button } from "./button";

export type SidebarCollapsible = "offcanvas" | "icon" | "none";

export interface SidebarContextValue {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
}

interface Shared extends SidebarContextValue {
  id: string;
}

const SidebarKey: InjectionKey<Shared> = Symbol("tideglass-sidebar");

function requireSidebar(): Shared {
  const context = inject(SidebarKey, null);
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider.");
  return context;
}

export function useSidebar(): SidebarContextValue {
  return requireSidebar();
}

export interface SidebarProviderProps {
  defaultOpen?: boolean;
  open?: boolean;
  shortcut?: string | false;
  breakpoint?: number;
}

export const SidebarProvider = defineComponent({
  name: "SidebarProvider",
  inheritAttrs: false,
  props: {
    defaultOpen: { type: Boolean, default: true },
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    shortcut: { type: [String, Boolean] as PropType<string | false>, default: "b" },
    breakpoint: { type: Number, default: 768 },
  },
  emits: ["update:open", "openChange"],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLDivElement | null>(null);
    const id = useId();
    const [open, setOpen] = useControllable(
      () => props.open,
      props.defaultOpen ?? true,
      () => (next: boolean) => {
        emit("update:open", next);
        emit("openChange", next);
      },
    );
    const openMobile = ref(false);
    const isMobile = ref(false);
    const context: Shared = {
      id,
      get state() {
        return open.value ? "expanded" : "collapsed";
      },
      get open() {
        return open.value;
      },
      setOpen,
      get openMobile() {
        return openMobile.value;
      },
      setOpenMobile(next) {
        openMobile.value = next;
      },
      get isMobile() {
        return isMobile.value;
      },
      toggleSidebar() {
        if (isMobile.value) openMobile.value = !openMobile.value;
        else setOpen(!open.value);
      },
    };
    provide(SidebarKey, context);

    useLayout(() => {
      const wrapper = root.value;
      if (!wrapper) return;
      const narrow = () => wrapper.offsetWidth > 0 && wrapper.offsetWidth < props.breakpoint;
      let was = narrow();
      let settled = 0;
      isMobile.value = was;
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => {
        const now = narrow();
        if (now === was) return;
        was = now;
        wrapper.setAttribute("data-resizing", "");
        isMobile.value = now;
        cancelAnimationFrame(settled);
        settled = requestAnimationFrame(() => {
          settled = requestAnimationFrame(() => wrapper.removeAttribute("data-resizing"));
        });
      });
      observer.observe(wrapper);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(settled);
        wrapper.removeAttribute("data-resizing");
      };
    }, [() => props.breakpoint]);

    watch(
      () => props.shortcut,
      (shortcut, _previous, onCleanup) => {
        if (!shortcut || typeof shortcut !== "string") return;
        const pressed = (event: KeyboardEvent) => {
          const key = props.shortcut;
          if (!key || typeof key !== "string") return;
          if (
            event.key.toLowerCase() !== key.toLowerCase() ||
            !(event.metaKey || event.ctrlKey) ||
            event.altKey ||
            event.shiftKey
          )
            return;
          event.preventDefault();
          context.toggleSidebar();
        };
        window.addEventListener("keydown", pressed);
        onCleanup(() => window.removeEventListener("keydown", pressed));
      },
      { immediate: true },
    );

    return () => (
      <div
        ref={root}
        {...restAttrs(attrs)}
        class={mergeClass(attrs, "lg-sidebar-wrapper")}
        data-state={context.state}
        style={mergeStyle(attrs)}
      >
        {slots.default?.()}
      </div>
    );
  },
});

interface Within {
  collapsible: SidebarCollapsible;
  icons: boolean;
  value: string | null;
  select: (value: string) => void;
  bar?: HTMLElement | null;
  claim?: () => () => void;
}

const fallbackWithin: Within = {
  collapsible: "none",
  icons: false,
  value: null,
  select() {},
};

const WithinKey: InjectionKey<Within> = Symbol("tideglass-sidebar-within");

export function useWithin(): Within {
  return inject(WithinKey, fallbackWithin);
}

export interface SidebarProps {
  side?: "start" | "end";
  collapsible?: SidebarCollapsible;
  value?: string | null;
  defaultValue?: string | null;
}

export const Sidebar = defineComponent({
  name: "Sidebar",
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<"start" | "end">, default: "start" },
    collapsible: { type: String as PropType<SidebarCollapsible>, default: "offcanvas" },
    value: { type: String as PropType<string | null>, default: undefined },
    defaultValue: { type: String as PropType<string | null>, default: null },
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, slots, emit }) {
    const panelRef = ref<HTMLElement | null>(null);
    useRefraction(panelRef);
    const shared = inject(SidebarKey, null);
    const collapsible = computed<SidebarCollapsible>(() => (shared ? props.collapsible : "none"));
    const isMobile = computed(() => !!shared?.isMobile && collapsible.value !== "none");
    const open = computed(() => (isMobile.value ? shared!.openMobile : collapsible.value === "none" || shared!.open));
    const icons = computed(() => !open.value && collapsible.value === "icon" && !isMobile.value);

    const barEl = ref<HTMLElement | null>(null);
    const triggers = ref(0);
    const claim = () => {
      triggers.value += 1;
      return () => {
        triggers.value -= 1;
      };
    };
    const [value, setValue] = useControllable<string | null, string>(
      () => props.value,
      props.defaultValue ?? null,
      () => (next: string) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    const select = (next: string) => {
      if (next !== value.value) setValue(next);
      if (isMobile.value) shared!.setOpenMobile(false);
    };
    const within: Within = {
      get collapsible() {
        return collapsible.value;
      },
      get icons() {
        return icons.value;
      },
      get value() {
        return value.value;
      },
      select,
      get bar() {
        return shared && collapsible.value !== "none" ? barEl.value : undefined;
      },
      claim,
    };
    provide(WithinKey, within);

    useLayout(() => (panelRef.value ? watchSidebarSelection(panelRef.value) : undefined), []);
    useLayout(() => {
      if (isMobile.value && open.value && panelRef.value)
        return focusSidebar(panelRef.value, () => shared!.setOpenMobile(false));
    }, [isMobile, open]);
    useLayout(() => {
      if (!open.value && collapsible.value === "offcanvas" && panelRef.value) focusTrigger(panelRef.value);
    }, [open, collapsible]);

    const step = (event: KeyboardEvent) => {
      listener<KeyboardEvent>(attrs, "onKeydown", "onKeyDown")?.(event);
      stepSidebar(panelRef.value, event);
    };

    return () => (
      <div
        class="lg-sidebar"
        data-state={open.value ? "expanded" : "collapsed"}
        data-collapsible={collapsible.value}
        data-side={props.side}
        data-mobile={isMobile.value ? "" : undefined}
        data-trigger={triggers.value > 0 ? "" : undefined}
      >
        {isMobile.value && (
          <div class="lg-sidebar-scrim" aria-hidden="true" onClick={() => shared!.setOpenMobile(false)} />
        )}
        <div ref={barEl} class="lg-sidebar-bar" />
        <nav
          ref={panelRef}
          id={shared?.id}
          tabindex={isMobile.value ? -1 : undefined}
          {...restAttrs(attrs, ["onKeydown", "onKeyDown"])}
          class={mergeClass(attrs, "lg-glass", "lg-sidebar-panel")}
          style={mergeStyle(attrs)}
          onKeydown={step}
        >
          {slots.default?.()}
        </nav>
      </div>
    );
  },
});

const sidebarIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect x="2.25" y="3.75" width="13.5" height="10.5" rx="2.75" />
    <path d="M6.75 3.75v10.5" />
  </svg>
);

export const SidebarTrigger = defineComponent({
  name: "SidebarTrigger",
  inheritAttrs: false,
  props: {
    icon: { type: [Object, String, Number, Array, Boolean] as PropType<VNodeChild>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const shared = requireSidebar();
    const within = useWithin();
    useLayout(() => {
      if (within.bar === undefined || !within.claim) return;
      return within.claim();
    }, [() => within.bar !== undefined, () => within.claim]);

    return () => {
      const provided = slotOrProp(slots.icon, props.icon);
      const icon = provided === undefined ? sidebarIcon() : provided;
      const shown = shared.isMobile ? shared.openMobile : shared.open;
      const button = h(
        Button,
        {
          icon,
          "aria-label": "Toggle Sidebar",
          "aria-controls": shared.id,
          "aria-expanded": shown,
          class: mergeClass(attrs, "lg-sidebar-trigger"),
          style: mergeStyle(attrs),
          ...restAttrs(attrs, ["onClick"]),
          onClick: (event: MouseEvent) => {
            listener<MouseEvent>(attrs, "onClick")?.(event);
            if (!event.defaultPrevented) shared.toggleSidebar();
          },
        },
        slots.default?.(),
      );
      if (within.bar === undefined) return button;
      return (
        <>
          <span class="lg-sidebar-trigger-slot" aria-hidden="true" />
          {within.bar ? <Teleport to={within.bar}>{button}</Teleport> : null}
        </>
      );
    };
  },
});
