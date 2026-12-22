import { defineComponent, onMounted, onScopeDispose, ref, useId, watch, type PropType } from "vue";
import {
  attachHoverCard,
  avatarInitials,
  clampNumber,
  nextRating,
  numberBounds,
  parseNumberDraft,
  positionHoverCard,
  ratingLimit,
  ratingStarPath,
  ratingValue,
  stepNumber,
} from "@tideglass/core/advanced-controls";
import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useControllable } from "../internal/controllable";
import { useRefraction } from "../internal/refraction";
import { Glass } from "./glass";

type ControlSize = "sm" | "md" | "lg";
export interface AvatarItem {
  name: string;
  src?: string;
  fallback?: string;
}

export const Avatar = defineComponent({
  name: "Avatar",
  inheritAttrs: false,
  props: {
    name: { type: String, required: true },
    src: String,
    fallback: String,
    size: { type: String as PropType<ControlSize>, default: "md" },
  },
  setup(props, { attrs }) {
    const loaded = ref<string>();
    return () => (
      <Glass
        {...restAttrs(attrs)}
        style={mergeStyle(attrs)}
        role="img"
        aria-label={props.name}
        {...{ title: (attrs.title as string) ?? props.name }}
        class={mergeClass(attrs, "tg-avatar")}
        data-size={props.size}
      >
        <span aria-hidden="true">{props.fallback ?? avatarInitials(props.name)}</span>
        {props.src && (
          <img
            key={props.src}
            src={props.src}
            alt=""
            aria-hidden="true"
            data-loaded={loaded.value === props.src ? "" : undefined}
            onLoad={() => {
              loaded.value = props.src;
            }}
            onError={() => {
              loaded.value = undefined;
            }}
          />
        )}
      </Glass>
    );
  },
});

export const AvatarGroup = defineComponent({
  name: "AvatarGroup",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly AvatarItem[]>, required: true },
    max: { type: Number, default: 4 },
    size: { type: String as PropType<ControlSize>, default: "md" },
  },
  setup(props, { attrs }) {
    return () => {
      const visible = props.items.slice(0, Math.max(0, Number.isFinite(props.max) ? Math.floor(props.max) : 4));
      const remaining = props.items.length - visible.length;
      return (
        <div
          {...restAttrs(attrs)}
          style={mergeStyle(attrs)}
          class={mergeClass(attrs, "tg-avatar-group")}
          role="group"
          aria-label={(attrs["aria-label"] as string) ?? "Avatars"}
        >
          {visible.map((item, index) => (
            <Avatar {...item} key={index} size={props.size} />
          ))}
          {remaining > 0 && <Avatar name={`${remaining} more people`} fallback={`+${remaining}`} size={props.size} />}
        </div>
      );
    };
  },
});

export const Rating = defineComponent({
  name: "Rating",
  inheritAttrs: false,
  props: {
    value: { type: Number as PropType<number | undefined>, default: undefined },
    defaultValue: { type: Number, default: 0 },
    max: { type: Number, default: 5 },
    label: { type: String, default: "Rating" },
    readOnly: Boolean,
    disabled: Boolean,
    size: { type: String as PropType<ControlSize>, default: "md" },
    name: String,
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, emit }) {
    const [value, setValue] = useControllable(
      () => props.value,
      props.defaultValue,
      (next: number) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    const hover = ref<number>();
    const root = ref<HTMLDivElement | null>(null);
    const buttons: Array<HTMLButtonElement | null> = [];
    useRefraction(root);
    const choose = (next: number) => {
      if (!props.readOnly && !props.disabled && next !== ratingValue(value.value, props.max)) setValue(next);
    };
    let stopReset: (() => void) | undefined;
    onMounted(() => {
      const form = root.value?.closest("form");
      if (!form || !props.name) return;
      const handle = () => choose(ratingValue(props.defaultValue, props.max));
      form.addEventListener("reset", handle);
      stopReset = () => form.removeEventListener("reset", handle);
    });
    onScopeDispose(() => stopReset?.());
    return () => {
      const limit = ratingLimit(props.max),
        selected = ratingValue(value.value, limit);
      const label = (attrs["aria-label"] as string) ?? props.label;
      return (
        <div
          {...restAttrs(attrs)}
          style={mergeStyle(attrs)}
          ref={root}
          class={mergeClass(attrs, "lg-glass tg-rating")}
          data-size={props.size}
          role={props.readOnly ? "img" : "radiogroup"}
          aria-label={props.readOnly ? `${label}: ${selected}/${limit}` : label}
          aria-disabled={props.disabled || undefined}
          onPointerleave={() => {
            hover.value = undefined;
          }}
        >
          {Array.from({ length: limit }, (_, index) => {
            const n = index + 1;
            const filled = n <= (props.disabled || props.readOnly ? selected : (hover.value ?? selected));
            const star = (
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d={ratingStarPath} />
              </svg>
            );
            return props.readOnly ? (
              <span key={n} class="tg-rating-star" data-filled={filled ? "" : undefined}>
                {star}
              </span>
            ) : (
              <button
                key={n}
                ref={(el) => {
                  buttons[index] = el as HTMLButtonElement | null;
                }}
                class="tg-rating-star"
                type="button"
                role="radio"
                aria-label={`${n}/${limit}`}
                aria-checked={n === selected}
                tabindex={n === (selected || 1) && !props.disabled ? 0 : -1}
                disabled={props.disabled}
                data-filled={filled ? "" : undefined}
                onPointerenter={(event: PointerEvent) => {
                  if (event.pointerType !== "touch") hover.value = n;
                }}
                onClick={() => {
                  choose(n);
                  hover.value = undefined;
                }}
                onKeydown={(event: KeyboardEvent) => {
                  const next = nextRating(
                    event.key,
                    n,
                    limit,
                    getComputedStyle(event.currentTarget as Element).direction === "rtl",
                  );
                  if (next === undefined) return;
                  event.preventDefault();
                  choose(next);
                  hover.value = undefined;
                  buttons[next - 1]?.focus();
                }}
              >
                {star}
              </button>
            );
          })}
          {props.name && <input type="hidden" name={props.name} value={selected} disabled={props.disabled} />}
        </div>
      );
    };
  },
});

export const NumberInput = defineComponent({
  name: "NumberInput",
  inheritAttrs: false,
  props: {
    value: { type: Number as PropType<number | undefined>, default: undefined },
    defaultValue: { type: Number, default: 0 },
    min: { type: Number, default: -Infinity },
    max: { type: Number, default: Infinity },
    step: { type: Number, default: 1 },
    name: String,
    label: { type: String, default: "Number" },
    disabled: Boolean,
    readOnly: Boolean,
    required: Boolean,
    size: { type: String as PropType<ControlSize>, default: "md" },
  },
  emits: ["update:value", "valueChange"],
  setup(props, { attrs, emit, expose }) {
    const root = ref<HTMLDivElement | null>(null),
      input = ref<HTMLInputElement | null>(null);
    useRefraction(root);
    expose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), input });
    const [value, setValue] = useControllable(
      () => props.value,
      props.defaultValue,
      (next: number) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    const draft = ref<string>();
    const current = () => clampNumber(value.value, props.min, props.max);
    const locked = () => props.disabled || props.readOnly;
    const publish = (next: number) => {
      if (!locked() && next !== current()) setValue(next);
    };
    let stopReset: (() => void) | undefined;
    onMounted(() => {
      const form = input.value?.form;
      if (!form || !props.name) return;
      const handle = () => {
        draft.value = undefined;
        publish(clampNumber(props.defaultValue, props.min, props.max));
      };
      form.addEventListener("reset", handle);
      stopReset = () => form.removeEventListener("reset", handle);
    });
    onScopeDispose(() => stopReset?.());
    const commit = () => {
      const next = parseNumberDraft(draft.value ?? "");
      if (next !== undefined) publish(clampNumber(next, props.min, props.max));
      draft.value = undefined;
    };
    const adjust = (direction: 1 | -1) => {
      if (locked()) return;
      const next = stepNumber(
        parseNumberDraft(draft.value ?? "") ?? current(),
        props.step,
        direction,
        props.min,
        props.max,
      );
      publish(next);
      if (draft.value !== undefined) draft.value = String(next);
    };
    return () => {
      const [lower, upper] = numberBounds(props.min, props.max);
      const button = (direction: 1 | -1) => (
        <button
          type="button"
          disabled={locked() || (direction === -1 ? current() <= lower : current() >= upper)}
          aria-label={direction < 0 ? "Decrease" : "Increase"}
          onPointerdown={(event: PointerEvent) => {
            if (input.value === document.activeElement) event.preventDefault();
          }}
          onClick={() => adjust(direction)}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <path d={direction < 0 ? "M3.5 8h9" : "M3.5 8h9M8 3.5v9"} />
          </svg>
        </button>
      );
      return (
        <div
          {...restAttrs(attrs)}
          style={mergeStyle(attrs)}
          ref={root}
          class={mergeClass(attrs, "lg-glass tg-number-input")}
          data-size={props.size}
          data-disabled={props.disabled ? "" : undefined}
        >
          {button(-1)}
          <input
            ref={input}
            type="number"
            inputmode="decimal"
            name={props.name}
            min={Number.isFinite(lower) ? lower : undefined}
            max={Number.isFinite(upper) ? upper : undefined}
            step="any"
            disabled={props.disabled}
            readonly={props.readOnly}
            required={props.required}
            aria-label={(attrs["aria-label"] as string) ?? props.label}
            value={draft.value ?? String(current())}
            onFocus={() => {
              draft.value = String(current());
            }}
            onInput={(event: Event) => {
              const text = (event.currentTarget as HTMLInputElement).value;
              draft.value = text;
              const next = parseNumberDraft(text);
              if (next !== undefined && next >= lower && next <= upper) publish(next);
            }}
            onBlur={commit}
            onKeydown={(event: KeyboardEvent) => {
              if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                adjust(event.key === "ArrowUp" ? 1 : -1);
              } else if (event.key === "Enter") commit();
              else if (event.key === "Escape") draft.value = undefined;
            }}
          />
          {button(1)}
        </div>
      );
    };
  },
});

export const HoverCard = defineComponent({
  name: "HoverCard",
  inheritAttrs: false,
  props: {
    trigger: String,
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    openDelay: { type: Number, default: 150 },
    closeDelay: { type: Number, default: 180 },
    side: { type: String as PropType<"top" | "bottom">, default: "bottom" },
  },
  emits: ["update:open", "openChange"],
  setup(props, { attrs, slots, emit }) {
    const [open, setOpen] = useControllable(
      () => props.open,
      props.defaultOpen,
      (next: boolean) => {
        emit("update:open", next);
        emit("openChange", next);
      },
    );
    const root = ref<HTMLDivElement | null>(null),
      button = ref<HTMLButtonElement | null>(null);
    useRefraction(button);
    const id = useId();
    let stop: (() => void) | undefined;
    let stopPlacement: (() => void) | undefined;
    onMounted(() => {
      if (!root.value || !button.value) return;
      if (open.value && !props.disabled) stopPlacement = positionHoverCard(root.value);
      stop = attachHoverCard(root.value, button.value, {
        open: () => open.value,
        setOpen,
        disabled: () => props.disabled,
        openDelay: () => props.openDelay,
        closeDelay: () => props.closeDelay,
      });
    });
    onScopeDispose(() => {
      stop?.();
      stopPlacement?.();
    });
    watch(
      () => [open.value && !props.disabled, props.side],
      ([shown], _, onCleanup) => {
        stopPlacement?.();
        stopPlacement = undefined;
        if (shown && root.value) onCleanup(positionHoverCard(root.value));
      },
      { flush: "post" },
    );
    return () => {
      const shown = open.value && !props.disabled;
      return (
        <div
          {...restAttrs(attrs)}
          style={mergeStyle(attrs)}
          ref={root}
          class={mergeClass(attrs, "tg-hover-card")}
          data-side={props.side}
        >
          <button
            ref={button}
            type="button"
            class="lg-glass tg-hover-card-trigger"
            aria-expanded={shown}
            aria-controls={shown ? id : undefined}
            disabled={props.disabled}
          >
            {slots.trigger?.() ?? props.trigger}
          </button>
          {shown && (
            <div id={id} class="tg-hover-card-body">
              <Glass class="tg-hover-card-panel">{slots.default?.()}</Glass>
            </div>
          )}
        </div>
      );
    };
  },
});
