import { onMounted, onScopeDispose, watch, type WatchSource } from "vue";

export function useLayout(effect: () => void | (() => void), deps: WatchSource<unknown>[]): void {
  let cleanup: (() => void) | undefined;
  const run = () => {
    cleanup?.();
    const next = effect();
    cleanup = typeof next === "function" ? next : undefined;
  };
  onMounted(run);
  const stop = watch(deps, run, { flush: "post" });
  onScopeDispose(() => {
    stop();
    cleanup?.();
  });
}
