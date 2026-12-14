import { defineComponent, onMounted, onScopeDispose, ref } from "vue";
import { tether } from "@tideglass/motion/tide";
import { Glass } from "./glass";

export const TideLens = defineComponent({
  name: "TideLens",
  props: { label: { type: String, required: true } },
  setup(props, { slots }) {
    const node = ref<HTMLDivElement | null>(null);
    let dispose: (() => void) | undefined;
    onMounted(() => {
      dispose = tether(node.value!);
    });
    onScopeDispose(() => dispose?.());
    return () => (
      <div class="tg-tether" role="button" aria-label={props.label} tabindex={0} ref={node}>
        <Glass class="tg-lens" interactive variant="clear">
          {slots.default?.()}
        </Glass>
      </div>
    );
  },
});
