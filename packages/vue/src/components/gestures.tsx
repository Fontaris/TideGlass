import { defineComponent, ref, useId, watch, type PropType } from "vue";
import { attachStretch } from "@tideglass/core/stretch";
import { attachHoldMenu } from "@tideglass/core/hold-menu";
import { Rows, Surface, type MenuEntry } from "../internal/menu-rows";
import { usePress } from "../internal/press";
import { useRefraction } from "../internal/refraction";
import { Glass } from "./glass";

function useSurface() {
  const node = ref<HTMLButtonElement | null>(null);
  usePress(node);
  useRefraction(node);
  return node;
}
export const PressSurface = defineComponent({
  name: "PressSurface",
  props: {
    disabled: Boolean,
    type: { type: String as PropType<"button" | "submit" | "reset">, default: "button" },
  },
  emits: { click: (_e: MouseEvent) => true },
  setup(p, { slots, emit }) {
    const button = useSurface();
    return () => (
      <button
        ref={button}
        disabled={p.disabled}
        type={p.type}
        class="lg-glass tg-press-surface"
        onClick={(e) => {
          if (!p.disabled) emit("click", e);
        }}
      >
        {slots.default?.()}
      </button>
    );
  },
});
export const LongPressMenu = defineComponent({
  name: "LongPressMenu",
  props: {
    label: { type: String, required: true },
    items: { type: Array as PropType<MenuEntry[]>, required: true },
    delay: { type: Number, default: 440 },
    disabled: Boolean,
  },
  emits: { openChange: (_v: boolean) => true },
  setup(p, { slots, emit }) {
    const id = useId(),
      trigger = useSurface(),
      card = ref<HTMLDivElement>(),
      plate = ref<HTMLSpanElement | null>(null),
      surface = ref<HTMLSpanElement | null>(null);
    watch(
      [trigger, card, plate, () => p.delay],
      ([button, panel, marker, delay], _, clean) => {
        if (button && panel && marker)
          clean(
            attachHoldMenu(
              button,
              panel,
              marker,
              delay,
              (i) => {
                const item = p.items[i];
                if (item && item !== "separator" && !item.disabled) item.onSelect?.();
              },
              (open) => emit("openChange", open),
            ),
          );
      },
      { flush: "sync" },
    );
    return () => (
      <div class="tg-menu-host">
        <button
          type="button"
          ref={trigger}
          aria-label={p.label}
          class="lg-glass tg-press-surface tg-hold-button"
          aria-haspopup="menu"
          aria-expanded="false"
          aria-controls={id}
          disabled={p.disabled || !p.items.some((item) => item !== "separator" && !item.disabled)}
        >
          {slots.default?.() ?? p.label}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
        <div
          ref={card}
          id={id}
          class="lg-menu-card tg-floating tg-hold-card"
          tabindex={-1}
          role="menu"
          aria-label={p.label}
          hidden
        >
          <Surface at={surface} />
          <div role="none" class="lg-menu-content">
            {Rows(p.items, plate)}
          </div>
        </div>
      </div>
    );
  },
});
export const EdgeStretch = defineComponent({
  name: "EdgeStretch",
  props: { label: String, maxDistance: { type: Number, default: 68 }, disabled: Boolean },
  setup(p, { slots }) {
    const view = ref<HTMLDivElement>();
    watch(
      [view, () => p.disabled, () => p.maxDistance],
      ([el, disabled, distance], _, clean) => {
        if (el && !disabled) clean(attachStretch(el, distance));
      },
      { flush: "sync" },
    );
    return () => (
      <Glass class="tg-plaque tg-stretch">
        <div
          role="region"
          aria-label={p.label ?? "弹性滚动"}
          tabindex={0}
          ref={view}
          class="tg-stretch-view"
          data-enabled={!p.disabled || undefined}
        >
          <div class="tg-stretch-items">{slots.default?.()}</div>
        </div>
      </Glass>
    );
  },
});
