import { defineComponent, onMounted, onScopeDispose, ref, watch } from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useControllable } from "../internal/controllable";
import { attachSwitch, type SwitchController } from "@tideglass/core/switch";

export const Switch = defineComponent({
  name: "Switch",
  inheritAttrs: false,
  props: {
    checked: { type: Boolean as () => boolean | undefined, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    disabled: Boolean,
  },
  emits: ["checkedChange", "update:checked"],
  setup(props, { attrs, emit }) {
    const root = ref<HTMLButtonElement | null>(null);
    const [checked, setChecked] = useControllable(
      () => props.checked,
      props.defaultChecked,
      (next: boolean) => {
        emit("update:checked", next);
        emit("checkedChange", next);
      },
    );
    let controller: SwitchController | undefined;

    onMounted(() => {
      controller = attachSwitch(root.value!, checked.value, setChecked);
    });
    onScopeDispose(() => controller?.dispose());
    watch(checked, (next) => controller?.update(next, setChecked));
    watch(
      () => props.disabled,
      (disabled) => {
        if (!disabled) controller?.retry();
      },
    );

    return () => (
      <button
        {...restAttrs(attrs)}
        ref={root}
        type="button"
        role="switch"
        aria-checked={checked.value}
        disabled={props.disabled || undefined}
        class={mergeClass(attrs, "lg-switch")}
        style={mergeStyle(attrs)}
      >
        <span class="lg-switch-bed" aria-hidden="true">
          <span class="lg-switch-track">
            <span class="lg-switch-fill" />
          </span>
        </span>
        <span class="lg-switch-bed lg-switch-inset" aria-hidden="true">
          <span class="lg-switch-track">
            <span class="lg-switch-fill" />
          </span>
        </span>
        <span class="lg-switch-thumb" aria-hidden="true">
          <span class="lg-thumb-face" />
        </span>
      </button>
    );
  },
});
