import {
  cloneVNode,
  defineComponent,
  isVNode,
  onMounted,
  onScopeDispose,
  onUpdated,
  ref,
  type PropType,
  type VNode,
  type VNodeChild,
  type VNodeRef,
} from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { quiet, unseen } from "@tideglass/core/lens";
import { attachDropdown } from "@tideglass/core/dropdown";
import type { MenuPhase as Phase } from "@tideglass/core/menu";
import type { Spring } from "@tideglass/motion/spring";
import { Rows, Surface, type MenuEntry, type MenuItem } from "../internal/menu-rows";
import { slotOrProp } from "../internal/nodes";
import { kindOf, rehearsing } from "../internal/refraction";
import { Button } from "./button";

export type { MenuEntry, MenuItem };

export interface MenuProps {
  items: MenuEntry[];
  "aria-label": string;
  icon?: VNodeChild;
  align?: "start" | "end";
}

const cloneTree = (node: VNode): VNode => {
  const cloned = cloneVNode(node) as VNode & { dynamicChildren: VNode[] | null };
  cloned.el = null;
  cloned.anchor = null;
  cloned.component = null;
  cloned.dynamicChildren = null;
  if (Array.isArray(node.children)) {
    cloned.children = node.children.map((child) => (isVNode(child) ? cloneTree(child) : child));
  }
  return cloned;
};

const cloneChild = (node: VNodeChild): VNodeChild => {
  if (isVNode(node)) return cloneTree(node);
  if (Array.isArray(node)) return node.map((child) => (isVNode(child) ? cloneTree(child) : child));
  return node;
};

const readLabel = (props: object): string => {
  const bag = props as Record<string, unknown>;
  const value = bag["aria-label"] ?? bag.ariaLabel;
  return typeof value === "string" ? value : "";
};

const ellipsis = (): VNodeChild => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3" cy="8" r="1.4" />
    <circle cx="8" cy="8" r="1.4" />
    <circle cx="13" cy="8" r="1.4" />
  </svg>
);

export const Menu = defineComponent({
  name: "Menu",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<MenuEntry[]>, required: true },
    "aria-label": { type: String, required: true },
    icon: { type: [String, Number, Object, Array] as PropType<VNodeChild> },
    align: { type: String as PropType<"start" | "end">, default: "end" },
  },
  setup(props, { attrs, slots }) {
    const phase = ref<Phase>("closed");
    const rootRef = ref<HTMLDivElement | null>(null);
    const triggerRef = ref<HTMLButtonElement | null>(null);
    const cardRef = ref<HTMLDivElement | null>(null);
    const surfaceRef = ref<HTMLSpanElement | null>(null);
    const glyphRef = ref<HTMLSpanElement | null>(null);
    const contentRef = ref<HTMLDivElement | null>(null);
    const plateRef = ref<HTMLSpanElement | null>(null);
    const morphRef: { current: Spring | null } = { current: null };
    const drawn: { current: ((drew?: boolean) => void) | null } = { current: null };
    const phaseNow: { current: Phase } = { current: "closed" };
    const seen = { phase: "closed" as Phase, mounted: false, ahead: false };
    let stopCard: (() => void) | undefined;
    let stopRehearsing: (() => void) | undefined;
    let alive = true;

    const setPhase = (next: Phase | ((now: Phase) => Phase)) => {
      if (!alive) return;
      const value = typeof next === "function" ? next(phase.value) : next;
      if (value !== phase.value) phase.value = value;
    };

    const bindTrigger: VNodeRef = (value) => {
      const el = value && typeof value === "object" && "$el" in value ? (value as { $el: unknown }).$el : null;
      triggerRef.value = el instanceof HTMLButtonElement ? el : null;
    };

    const attachCard = (): (() => void) => {
      return attachDropdown({
        trigger: triggerRef.value!,
        card: cardRef.value!,
        surface: surfaceRef.value!,
        glyph: glyphRef.value!,
        content: contentRef.value!,
        plate: plateRef.value!,
        ahead: phase.value === "ahead",
        springRef: morphRef,
        setPhase,
        itemAt: (index) => props.items[index],
      });
    };

    const commit = () => {
      const phaseValue = phase.value;
      const mountedNow = phaseValue !== "closed";
      const aheadNow = phaseValue === "ahead";
      const cardChanged = mountedNow !== seen.mounted || aheadNow !== seen.ahead;

      if (cardChanged) {
        stopCard?.();
        stopCard = undefined;
      }

      phaseNow.current = phaseValue;
      if (!aheadNow) {
        drawn.current?.(true);
        drawn.current = null;
      }

      if (phaseValue !== seen.phase) {
        if (phaseValue === "open") morphRef.current?.set(1);
        if (phaseValue === "leaving") morphRef.current?.set(0);
      }

      if (cardChanged && mountedNow) stopCard = attachCard();

      seen.phase = phaseValue;
      seen.mounted = mountedNow;
      seen.ahead = aheadNow;
    };

    onMounted(() => {
      if (!triggerRef.value) triggerRef.value = rootRef.value?.querySelector(":scope > button") ?? null;
      commit();
      const trigger = triggerRef.value;
      stopRehearsing = rehearsing(
        (done) => {
          if (quiet() || phaseNow.current !== "closed" || !triggerRef.value || unseen(triggerRef.value)) return done();
          drawn.current = done;
          setPhase("ahead");
        },
        () => setPhase((now) => (now === "ahead" ? "closed" : now)),
        () => `menu|${props.items.length}|${kindOf(triggerRef.value!)}`,
        trigger,
      );
    });
    onUpdated(commit);
    onScopeDispose(() => {
      alive = false;
      stopRehearsing?.();
      stopCard?.();
    });

    return () => {
      const label = readLabel(props);
      const icon = slotOrProp(slots.icon, props.icon);
      const paintIcon = (): VNodeChild => (icon === undefined ? ellipsis() : cloneChild(icon));
      const mounted = phase.value !== "closed";
      const ahead = phase.value === "ahead";
      return (
        <div {...restAttrs(attrs)} ref={rootRef} class={mergeClass(attrs, "lg-menu")} style={mergeStyle(attrs)}>
          <Button
            ref={bindTrigger}
            {...{
              icon: paintIcon(),
              "aria-label": label,
              "aria-haspopup": "menu",
              "aria-expanded": phase.value === "open" ? "true" : "false",
              onClick: () => setPhase(phase.value === "open" ? "leaving" : "open"),
            }}
          />
          {mounted ? (
            <div
              ref={cardRef}
              role="menu"
              aria-label={label}
              aria-hidden={ahead ? "true" : undefined}
              class="lg-menu-card"
              data-phase={phase.value}
              data-lg-extent=""
              data-align={props.align}
            >
              <Surface at={surfaceRef} />
              <span ref={glyphRef} class="lg-menu-glyph" aria-hidden="true">
                {paintIcon()}
              </span>
              <div ref={contentRef} role="none" class="lg-menu-content">
                {Rows(props.items, plateRef)}
              </div>
            </div>
          ) : null}
        </div>
      );
    };
  },
});
