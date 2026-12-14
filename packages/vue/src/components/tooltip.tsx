import { defineComponent, ref, useId, watch } from "vue";
import { attachTooltip } from "@tideglass/core/tooltip";
import { Glass } from "./glass";

export const Tooltip = defineComponent({
  name: "Tooltip",
  props: { text: { type: String, required: true }, delay: { type: Number, default: 420 } },
  setup(p, { slots }) {
    const host = ref<HTMLDivElement>(),
      panel = ref<HTMLDivElement>(),
      id = useId();
    watch(
      [host, panel, () => p.delay],
      ([outer, tip, delay], _, clean) => {
        if (outer && tip) clean(attachTooltip(outer, tip, delay));
      },
      { flush: "sync" },
    );
    return () => (
      <div ref={host} class="tg-tip-host">
        {slots.default?.()}
        <div ref={panel} id={id} role="tooltip" class="tg-floating tg-tip" hidden>
          <Glass class="tg-plaque tg-tip-text">{p.text}</Glass>
        </div>
      </div>
    );
  },
});
