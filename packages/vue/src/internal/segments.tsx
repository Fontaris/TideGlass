import {
  computed,
  defineComponent,
  onMounted,
  onScopeDispose,
  ref,
  watch,
  watchEffect,
  type Component,
  type PropType,
  type VNodeChild,
} from "vue";

import { mergeClass, mergeStyle, restAttrs } from "./attrs";
import { useControllable } from "./controllable";
import { useLayout } from "./layout";
import { useRefraction } from "./refraction";
import { attach, LENS, SEGMENT_LENS, type Controller } from "@tideglass/core/segments";

export interface SegmentItem {
  value: string;
  label: VNodeChild;
  icon?: VNodeChild;
  href?: string;
}

function content(item: SegmentItem): VNodeChild {
  if (item.icon === undefined) return <span class="lg-tab-text">{item.label}</span>;
  return (
    <>
      <span class="lg-tab-icon" aria-hidden>
        {item.icon}
      </span>
      <span class="lg-tab-label">{item.label}</span>
    </>
  );
}

export const Segments = defineComponent({
  name: "Segments",
  inheritAttrs: false,
  props: {
    kind: { type: String as PropType<"tab-bar" | "segmented">, required: true },
    items: { type: Array as PropType<SegmentItem[]>, required: true },
    value: { type: String as PropType<string | null>, default: undefined },
    defaultValue: { type: String as PropType<string | null>, default: null },
    link: { type: [Object, String, Function] as PropType<Component | string>, default: undefined },
  },
  emits: ["valueChange", "update:value"],
  setup(props, { attrs, emit }) {
    const segmented = props.kind === "segmented";
    const barRef = ref<HTMLDivElement | null>(null);
    const glassRef = ref<HTMLSpanElement | null>(null);
    const thumbRef = ref<HTMLSpanElement | null>(null);
    const labelsRef = ref<HTMLSpanElement | null>(null);
    const lensedRef = ref<HTMLSpanElement | null>(null);
    const lensRef = ref<HTMLSpanElement | null>(null);
    const tintRef = ref<HTMLSpanElement | null>(null);
    const rowRef = ref<HTMLSpanElement | null>(null);
    const controller = ref<Controller | null>(null);
    const [value, setValue] = useControllable<string | null, string>(
      () => props.value,
      props.defaultValue,
      (next) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    const selected = computed(() => props.items.findIndex((item) => item.value === value.value));
    const latest = ref({ items: props.items, selected: selected.value, setValue });
    watchEffect(() => {
      latest.value = { items: props.items, selected: selected.value, setValue };
    });

    useRefraction(glassRef);
    useRefraction(lensRef, true, segmented);

    let destroy: (() => void) | undefined;
    const mount = () => {
      const bar = barRef.value;
      const glass = glassRef.value;
      const labels = labelsRef.value;
      const lensed = lensedRef.value;
      const lens = lensRef.value;
      const tint = tintRef.value;
      const row = rowRef.value;
      if (!bar || !glass || !labels || !lensed || !lens || !tint || !row) return;
      destroy?.();
      const instance = attach(
        { bar, glass, thumb: thumbRef.value, labels, lensed, lens, tint, row },
        segmented ? SEGMENT_LENS : LENS,
        !segmented,
        (index) => {
          const item = latest.value.items[index];
          if (item) latest.value.setValue(item.value);
        },
      );
      instance.setActive(latest.value.selected);
      controller.value = instance;
      destroy = () => {
        instance.destroy();
        controller.value = null;
      };
    };
    onMounted(mount);
    watch(() => props.items.map((item) => item.value).join("\n"), mount, { flush: "post" });
    onScopeDispose(() => destroy?.());

    useLayout(() => {
      controller.value?.setActive(selected.value);
    }, [selected]);

    return () => {
      const index = selected.value;
      const navigation = !segmented && props.items.every((item) => item.href !== undefined);
      const icons = !segmented && props.items.some((item) => item.icon !== undefined);
      const Link = (props.link ?? "a") as "a";
      return (
        <div
          ref={barRef}
          role={segmented ? "radiogroup" : navigation ? "navigation" : "tablist"}
          data-icons={icons ? "" : undefined}
          class={mergeClass(attrs, segmented ? "lg-segmented" : "lg-tab-bar")}
          style={mergeStyle(attrs, { "--lg-index": Math.max(index, 0), "--lg-tabs": props.items.length })}
          {...restAttrs(attrs)}
        >
          <span ref={glassRef} class="lg-glass lg-tab-bar-glass" aria-hidden="true" />
          {segmented && <span ref={thumbRef} class="lg-segmented-thumb" aria-hidden="true" />}
          <span ref={labelsRef} class="lg-tab-labels" role="none">
            {props.items.map((item, i) =>
              item.href !== undefined ? (
                <Link
                  key={item.value}
                  href={item.href}
                  class="lg-tab"
                  data-selected={i === index ? "" : undefined}
                  aria-current={i === index ? "page" : undefined}
                  draggable="false"
                >
                  <span class="lg-tab-face">{content(item)}</span>
                </Link>
              ) : (
                <button
                  key={item.value}
                  type="button"
                  role={segmented ? "radio" : "tab"}
                  class="lg-tab"
                  data-selected={i === index ? "" : undefined}
                  aria-selected={segmented ? undefined : i === index}
                  aria-checked={segmented ? i === index : undefined}
                  tabindex={i === index || (index < 0 && i === 0) ? 0 : -1}
                >
                  <span class="lg-tab-face">{content(item)}</span>
                </button>
              ),
            )}
          </span>
          <span ref={lensedRef} class="lg-tab-labels lg-tab-lensed" aria-hidden="true">
            {props.items.map((item, i) => (
              <span key={item.value} class="lg-tab-copy" data-selected={i === index ? "" : undefined}>
                {content(item)}
              </span>
            ))}
          </span>
          <span ref={tintRef} class="lg-tab-tint" aria-hidden="true">
            <span ref={rowRef} class="lg-tab-row">
              {props.items.map((item) => (
                <span key={item.value} class="lg-tab-copy">
                  {content(item)}
                </span>
              ))}
            </span>
          </span>
          <span ref={lensRef} class="lg-glass lg-tab-lens" aria-hidden="true">
            <span class="lg-tab-rim" />
          </span>
        </div>
      );
    };
  },
});
