import { defineComponent, ref, type PropType } from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { usePress } from "../internal/press";
import { useRefraction } from "../internal/refraction";

export const Glass = defineComponent({
  name: "Glass",
  inheritAttrs: false,
  props: {
    variant: String as PropType<"regular" | "clear">,
    interactive: Boolean,
    role: String,
    tint: String,
  },
  setup(props, { attrs, slots }) {
    const el = ref<HTMLDivElement | null>(null);
    usePress(el, () => props.interactive);
    useRefraction(el);
    return () => (
      <div
        ref={el}
        role={props.role}
        {...restAttrs(attrs)}
        class={mergeClass(attrs, "lg-glass")}
        data-variant={props.variant}
        data-interactive={props.interactive ? "" : undefined}
        data-tint={props.tint ? "" : undefined}
        style={mergeStyle(attrs, props.tint ? { "--lg-tint": props.tint } : undefined)}
      >
        {slots.default?.()}
      </div>
    );
  },
});
