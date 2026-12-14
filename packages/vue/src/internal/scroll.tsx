import { defineComponent, onMounted, onScopeDispose, watch, type PropType, type Ref } from "vue";
import { attachScrollEdges } from "@tideglass/core/scroll-edges";
import { Glass } from "../components/glass";

export const ScrollEdges = defineComponent({
  name: "ScrollEdges",
  props: {
    view: { type: Object as PropType<Ref<HTMLElement | null>>, required: true },
    bar: Boolean,
    foot: Boolean,
  },
  setup(props) {
    let stop: (() => void) | undefined;
    const start = () => {
      stop?.();
      stop = attachScrollEdges(props.view.value, props.foot);
    };
    onMounted(start);
    watch(() => [props.bar, props.foot] as const, start, { flush: "post" });
    onScopeDispose(() => stop?.());

    return () => (
      <>
        <div class="lg-scroll-edge" data-bar={props.bar ? "" : undefined} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        {props.foot ? (
          <div class="lg-scroll-edge" data-foot="" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        ) : null}
        <div class="lg-scroller" aria-hidden="true" tabindex={-1}>
          <i />
          <div class="tg-scroll-lane">
            <Glass class="tg-scroll-nub" />
          </div>
        </div>
      </>
    );
  },
});
