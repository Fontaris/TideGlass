import { GAP, holds, labelOf, type Phase } from "@tideglass/core/combobox";
import {
  computed,
  defineComponent,
  onMounted,
  onScopeDispose,
  ref,
  Teleport,
  useId,
  watch,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from "vue";
import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useControllable } from "../internal/controllable";
import { slotOrProp } from "../internal/nodes";
import { Input } from "./input";
import { useComboboxPopup } from "../internal/combobox-popup";

export interface ComboboxItem {
  value: string;
  label?: string;
  disabled?: boolean;
}

const call = (handler: unknown, event: Event) => {
  if (typeof handler === "function") handler(event);
};

const textAttr = (attrs: Record<string, unknown>, name: "aria-label" | "aria-labelledby") => {
  const camel = name === "aria-label" ? "ariaLabel" : "ariaLabelledby";
  const value = attrs[name] ?? attrs[camel];
  return typeof value === "string" ? value : undefined;
};

export const Combobox = defineComponent({
  name: "Combobox",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<ComboboxItem[]>, required: true },
    value: { type: String as PropType<string | null | undefined>, default: undefined },
    defaultValue: { type: String as PropType<string | null | undefined>, default: undefined },
    inputValue: { type: String as PropType<string | undefined>, default: undefined },
    filter: { type: Function as PropType<(item: ComboboxItem, text: string) => boolean>, default: undefined },
    size: String as PropType<"sm" | "md" | "lg">,
    empty: { type: [String, Object, Number, Array] as PropType<VNodeChild>, default: "No results" },
    icon: { type: [Object, String, Number, Array] as PropType<VNodeChild> },
    name: String,
    disabled: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  emits: ["valueChange", "update:value", "inputValueChange", "update:inputValue"],
  setup(props, { attrs, slots, emit }) {
    const id = useId();
    const [value, setValue] = useControllable(
      () => props.value,
      props.defaultValue ?? null,
      () => (next: string | null) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    const chosen = computed(() => props.items.find((item) => item.value === value.value));
    const read: { value: string | null; label: string | null } = {
      value: value.value,
      label: chosen.value ? labelOf(chosen.value) : null,
    };
    const [text, setText] = useControllable(
      () => props.inputValue,
      read.label ?? "",
      () => (next: string) => {
        emit("update:inputValue", next);
        emit("inputValueChange", next);
      },
    );

    const phase = ref<Phase>("closed");
    const typed = ref(false);
    const active = ref<string | null>(null);
    const open = computed(() => phase.value === "open");
    const filterOf = (item: ComboboxItem, query: string) => (props.filter ?? holds)(item, query);
    const listed = computed(() => {
      const query = text.value;
      return typed.value && query.trim() ? props.items.filter((item) => filterOf(item, query)) : props.items;
    });
    const reachable = computed(() => listed.value.filter((item) => !item.disabled));
    const activeItem = computed(() =>
      open.value ? reachable.value.find((item) => item.value === active.value) : undefined,
    );
    const optionId = (item: ComboboxItem) => `${id}-option-${props.items.indexOf(item)}`;
    const activeId = computed(() => (activeItem.value ? optionId(activeItem.value) : undefined));
    const { rootRef, cardRef, surfaceRef, listRef, plateRef, mounted, ahead } = useComboboxPopup(
      phase,
      activeId,
      listed,
      () => props.items.length,
    );

    let laid: CSSProperties | undefined;
    let stopReset: (() => void) | undefined;

    const fieldEl = () => rootRef.value?.querySelector<HTMLInputElement>("input:not([type='hidden'])") ?? null;

    const show = (at?: string | null) => {
      const current = chosen.value;
      const next = at === undefined ? (current && !current.disabled ? current.value : null) : at;
      typed.value = false;
      active.value = next;
      phase.value = "open";
    };

    const leave = () => {
      if (phase.value === "open") phase.value = "leaving";
      typed.value = false;
      const current = text.value;
      if (current.trim() === "") {
        if (value.value !== null) {
          read.value = null;
          read.label = null;
          setValue(null);
        }
        if (current !== "") setText("");
      } else {
        const label = chosen.value ? labelOf(chosen.value) : null;
        if (current !== (label ?? "")) setText(label ?? "");
      }
    };

    const choose = (item: ComboboxItem) => {
      const label = labelOf(item);
      read.value = item.value;
      read.label = label;
      if (item.value !== value.value) setValue(item.value);
      if (text.value !== label) setText(label);
      typed.value = false;
      phase.value = "leaving";
    };

    const onText = (next: string) => {
      setText(next);
      typed.value = true;
      const matches = next.trim() ? props.items.filter((item) => filterOf(item, next)) : props.items;
      active.value = next.trim() ? (matches.find((item) => !item.disabled)?.value ?? null) : null;
      phase.value = "open";
    };

    const onKeydown = (event: KeyboardEvent) => {
      call(attrs.onKeydown ?? attrs.onKeyDown, event);
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const down = event.key === "ArrowDown";
        if (!open.value) {
          const all = props.items.filter((item) => !item.disabled);
          const edge = down ? all[0] : all[all.length - 1];
          const current = chosen.value;
          show(current && !current.disabled ? current.value : (edge?.value ?? null));
          return;
        }
        if (!reachable.value.length) return;
        const index = reachable.value.findIndex((item) => item.value === active.value);
        const next =
          index < 0
            ? down
              ? 0
              : reachable.value.length - 1
            : (index + (down ? 1 : -1) + reachable.value.length) % reachable.value.length;
        const item = reachable.value[next];
        if (item) active.value = item.value;
      } else if (event.key === "Enter") {
        const item = activeItem.value;
        if (!item) return;
        event.preventDefault();
        choose(item);
      } else if (event.key === "Escape") {
        if (!open.value) return;
        event.preventDefault();
        event.stopPropagation();
        leave();
      }
    };

    const onFieldClick = (event: MouseEvent) => {
      call(attrs.onClick, event);
      if (!open.value && !event.defaultPrevented) show();
    };

    const onFieldBlur = (event: FocusEvent) => {
      call(attrs.onBlur, event);
      leave();
    };

    watch(
      () => [value.value, chosen.value ? labelOf(chosen.value) : null] as const,
      ([current, label]) => {
        if (read.value === current && read.label === label) return;
        read.value = current;
        read.label = label;
        if (phase.value !== "open" && text.value !== (label ?? "")) setText(label ?? "");
      },
    );

    onMounted(() => {
      const input = fieldEl();
      const form = input?.form;
      if (input && form) {
        const reset = () =>
          setTimeout(() => {
            const next = props.defaultValue ?? null;
            const item = props.items.find((candidate) => candidate.value === next);
            const label = item ? labelOf(item) : "";
            read.value = next;
            read.label = item ? label : null;
            if (value.value !== next) setValue(next);
            setText(label);
            input.value = label;
            typed.value = false;
            if (phase.value === "open") phase.value = "leaving";
          });
        form.addEventListener("reset", reset);
        stopReset = () => form.removeEventListener("reset", reset);
      }
    });
    onScopeDispose(() => stopReset?.());

    return () => {
      if (!mounted.value) laid = undefined;
      else if (!laid) {
        const field = rootRef.value?.getBoundingClientRect();
        if (field) laid = { left: field.left, top: field.bottom + GAP, width: field.width };
      }
      const portalTo = (rootRef.value?.closest("dialog") as HTMLElement | null) ?? "body";
      const theme = rootRef.value?.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined;
      const icon = slotOrProp(slots.icon, props.icon);
      return (
        <div
          ref={rootRef}
          class={mergeClass(attrs, "lg-combobox")}
          style={mergeStyle(attrs)}
          data-disabled={props.disabled ? "" : undefined}
        >
          <Input
            {...({
              role: "combobox",
              "aria-haspopup": "listbox",
              "aria-expanded": open.value ? "true" : "false",
              "aria-controls": open.value ? `${id}-list` : undefined,
              "aria-autocomplete": "list",
              "aria-activedescendant": activeId.value,
              autocomplete: "off",
              autocorrect: "off",
              spellcheck: "false",
              ...restAttrs(attrs, ["onKeydown", "onKeyDown", "onClick", "onBlur"]),
              onKeydown,
              onClick: onFieldClick,
              onBlur: onFieldBlur,
            } as Record<string, unknown>)}
            class="lg-combobox-field"
            icon={icon == null || icon === false ? undefined : icon}
            size={props.size}
            disabled={props.disabled || undefined}
            value={text.value}
            onValueChange={(next: unknown) => {
              const field = fieldEl();
              const nextText = typeof next === "string" ? next : field?.value;
              if (nextText !== undefined) onText(nextText);
            }}
          />
          <button
            type="button"
            class="lg-combobox-toggle"
            tabindex={-1}
            aria-label="Show options"
            aria-expanded={open.value ? "true" : "false"}
            disabled={props.disabled || undefined}
            onMousedown={(event: MouseEvent) => event.preventDefault()}
            onClick={() => {
              fieldEl()?.focus();
              if (open.value) leave();
              else show();
            }}
          >
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M4.5 6.5 8 10l3.5-3.5" />
            </svg>
          </button>
          {props.name != null ? (
            <input type="hidden" name={props.name} value={value.value ?? ""} disabled={props.disabled || undefined} />
          ) : null}
          {mounted.value ? (
            <Teleport to={portalTo}>
              <div
                ref={cardRef}
                class="lg-combobox-card"
                data-phase={phase.value}
                data-lg-extent=""
                aria-hidden={ahead.value ? "true" : undefined}
                style={laid}
                data-theme={theme}
                onMousedown={(event: MouseEvent) => event.preventDefault()}
              >
                <span ref={surfaceRef} class="lg-glass lg-menu-surface" aria-hidden="true" />
                <div
                  ref={listRef}
                  id={`${id}-list`}
                  role="listbox"
                  aria-label={textAttr(attrs, "aria-label")}
                  aria-labelledby={textAttr(attrs, "aria-labelledby")}
                  class="lg-combobox-list"
                >
                  <span ref={plateRef} class="lg-menu-plate" aria-hidden="true" />
                  {listed.value.map((item) => (
                    <div
                      key={item.value}
                      id={optionId(item)}
                      role="option"
                      aria-selected={item.value === value.value ? "true" : "false"}
                      aria-disabled={item.disabled ? "true" : undefined}
                      class="lg-combobox-option"
                      data-active={activeItem.value === item ? "" : undefined}
                      onPointermove={() => {
                        if (!item.disabled && active.value !== item.value) active.value = item.value;
                      }}
                      onClick={() => {
                        if (!item.disabled) choose(item);
                      }}
                    >
                      <span>{labelOf(item)}</span>
                      {item.value === value.value ? (
                        <svg
                          viewBox="0 0 16 16"
                          width="16"
                          height="16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.75"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m3.5 8.5 3 3 6-7" />
                        </svg>
                      ) : null}
                    </div>
                  ))}
                  {!listed.value.length ? (
                    <div class="lg-combobox-empty">{slotOrProp(slots.empty, props.empty)}</div>
                  ) : null}
                </div>
              </div>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
});
