import { defineComponent, ref, watchPostEffect, type PropType } from "vue";
import { attachGlassText, clockWidth } from "@tideglass/core/glass-text";

export const GlassText = defineComponent({
  name: "GlassText",
  props: {
    text: { type: String, required: true },
    face: String as PropType<"text" | "clock">,
  },
  setup(props) {
    const root = ref<HTMLSpanElement | null>(null);
    watchPostEffect((cleanup) => {
      if (root.value && props.text) cleanup(attachGlassText(root.value));
    });
    return () => {
      const width = clockWidth(props.text, props.face);
      return (
        <span ref={root} class="tg-glass-text" data-clock={width ? "" : undefined} style={{ width }}>
          <span class="tg-glass-ink">{props.text}</span>
        </span>
      );
    };
  },
});
