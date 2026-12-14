import {
  defineComponent,
  h,
  Fragment,
  ref,
  shallowRef,
  onMounted,
  onUpdated,
  onBeforeUnmount,
  useId,
  type DefineComponent,
  type VNode,
} from "vue";
import type { Bindings, Component, View } from "@tideglass/core/component";
import type { ModelProps } from "../components/models";
import { Glass } from "../components/glass";
import { PressSurface } from "../components/gestures";

const parts: Pick<View<unknown, unknown, VNode>, "h" | "glass" | "press"> = {
  h: (tag, attrs, ...children) => h(tag, attrs, children),
  glass: (attrs, ...children) => h(Glass, attrs, { default: () => children }),
  press: (attrs, ...children) => h(PressSurface, attrs, { default: () => children }),
};
export function component<P extends object, S extends object>(
  spec: Component<P, S>,
  fields: readonly (keyof P & string)[],
  events: readonly (keyof P & string)[],
): DefineComponent<ModelProps<P>> {
  const props = Object.fromEntries(
    fields.map((k) => [
      k,
      [
        "open",
        "disabled",
        "hidden",
        "checked",
        "defaultChecked",
        "alwaysVisible",
        "shortcut",
        "defaultExpanded",
        "defaultMinimized",
        "playing",
      ].includes(k)
        ? { type: Boolean, default: undefined }
        : null,
    ]),
  );
  const names = events.map((k) => k[2]!.toLowerCase() + k.slice(3));
  const model: Record<string, string> = {
    valueChange: "value",
    checkedChange: "checked",
    openChange: "open",
  };
  const emits = names.flatMap((k) => (model[k] ? [k, "update:" + model[k]] : [k]));
  return defineComponent({
    name: spec.name,
    props,
    emits,
    setup(input, { emit, slots }) {
      const actions = Object.fromEntries(
        events.map((k, i) => [
          k,
          (...args: unknown[]) => {
            const name = names[i]!;
            emit(name, ...args);
            if (model[name]) emit("update:" + model[name], ...args);
          },
        ]),
      );
      const readProps = () => ({ ...input, ...actions }) as P;
      const state = shallowRef<S>(spec.initial(readProps()));
      const set = (patch: Partial<S>) => {
        state.value = { ...state.value, ...patch };
      };
      const root = ref<HTMLElement>();
      const id = useId();
      const read = () => ({ p: readProps(), state: state.value });
      let client: Bindings | undefined;
      onMounted(() => {
        if (root.value) client = spec.mount?.(root.value, read, set);
        client?.sync?.();
      });
      onUpdated(() => client?.sync?.());
      onBeforeUnmount(() => client?.dispose());
      return () =>
        h("div", { ref: root, class: "tg-feature", "data-feature": spec.name }, [
          spec.render({ ...parts, ...read(), set, id, slot: h(Fragment, slots.default?.() ?? []) }),
        ]);
    },
  }) as unknown as DefineComponent<ModelProps<P>>;
}
