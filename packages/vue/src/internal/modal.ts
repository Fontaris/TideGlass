import {
  computed,
  onMounted,
  onScopeDispose,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";

import { quiet, unseen } from "@tideglass/core/lens";
import { rehearsing } from "./refraction";

export function useAhead(
  dialog: Ref<HTMLDialogElement | null>,
  shown: MaybeRefOrGetter<boolean>,
  name: string,
): [ComputedRef<boolean>, () => void] {
  const ahead = ref(false);
  const done: { current: ((drew?: boolean) => void) | null } = { current: null };

  let stopRehearsing: (() => void) | undefined;
  onMounted(() => {
    stopRehearsing = rehearsing(
      (finish) => {
        const parent = dialog.value?.parentElement;
        if (quiet() || toValue(shown) || !parent || unseen(parent)) return finish();
        done.current = finish;
        ahead.value = true;
      },
      () => {
        done.current = null;
        ahead.value = false;
      },
      () =>
        `${name}|${dialog.value?.className ?? ""}|${dialog.value?.closest<HTMLElement>("[data-theme]")?.dataset.theme ?? ""}`,
      dialog.value?.parentElement,
    );
  });
  onScopeDispose(() => stopRehearsing?.());

  watch(
    () => toValue(shown),
    (open) => {
      if (!open || !done.current) return;
      done.current();
      done.current = null;
      ahead.value = false;
    },
  );

  const drawn = () => {
    ahead.value = false;
    done.current?.(true);
    done.current = null;
  };

  return [computed(() => ahead.value && !toValue(shown)), drawn];
}
