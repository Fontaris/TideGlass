import { onMounted, onScopeDispose, onUpdated, toValue, watch, type MaybeRefOrGetter, type Ref } from "vue";
import { attachRefraction } from "@tideglass/core/refraction";
export * from "@tideglass/core/refraction";

export function useRefraction(
  target: Ref<HTMLElement | null>,
  selection: MaybeRefOrGetter<boolean> = false,
  bendsBackdrop: MaybeRefOrGetter<boolean> = true,
): void {
  const refit: { current: (() => void) | null } = { current: null };
  let cleanup: (() => void) | undefined;

  const run = () => {
    cleanup?.();
    cleanup = undefined;
    refit.current = null;
    const element = target.value;
    if (!element) return;
    cleanup = attachRefraction(element, toValue(selection), toValue(bendsBackdrop), refit);
  };

  const refitNow = () => refit.current?.();
  onMounted(() => {
    run();
    refitNow();
  });
  watch(target, () => {
    run();
    refitNow();
  });
  watch(
    () => [toValue(selection), toValue(bendsBackdrop)] as const,
    () => {
      run();
      refitNow();
    },
  );
  onUpdated(refitNow);
  onScopeDispose(() => {
    cleanup?.();
    refit.current = null;
  });
}
