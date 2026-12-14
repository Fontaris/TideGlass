import { onMounted, onScopeDispose, toValue, watch, type MaybeRefOrGetter, type Ref } from "vue";
import { attachPress } from "@tideglass/core/press";

export function usePress(target: Ref<HTMLElement | null>, active: MaybeRefOrGetter<boolean> = true): void {
  let cleanup: (() => void) | undefined;
  const run = () => {
    cleanup?.();
    cleanup = undefined;
    const el = target.value;
    if (!el || !toValue(active)) return;

    cleanup = attachPress(el);
  };
  onMounted(run);
  watch(target, run);
  watch(() => toValue(active), run);
  onScopeDispose(() => cleanup?.());
}
