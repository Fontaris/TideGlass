import { attachCombobox, positionOption, type ComboboxMotion, type Phase } from "@tideglass/core/combobox";
import { computed, onMounted, onScopeDispose, ref, watch, type Ref } from "vue";
import { useLayout } from "./layout";
import { quiet, unseen } from "@tideglass/core/lens";
import { kindOf, rehearsing, useRefraction } from "./refraction";

export function useComboboxPopup(
  phase: Ref<Phase>,
  activeId: Ref<string | undefined>,
  listed: Ref<readonly unknown[]>,
  itemCount: () => number,
) {
  const rootRef = ref<HTMLDivElement | null>(null);
  const cardRef = ref<HTMLDivElement | null>(null);
  const surfaceRef = ref<HTMLSpanElement | null>(null);
  const listRef = ref<HTMLDivElement | null>(null);
  const plateRef = ref<HTMLSpanElement | null>(null);
  useRefraction(surfaceRef);
  const mounted = computed(() => phase.value !== "closed");
  const ahead = computed(() => phase.value === "ahead");
  let lit = false;
  let motion: ComboboxMotion | undefined;
  let drawn: ((drew?: boolean) => void) | null = null;
  let stopRehearsal: (() => void) | undefined;

  watch(
    phase,
    (now) => {
      if (now === "ahead") return;
      const done = drawn;
      drawn = null;
      done?.(true);
    },
    { flush: "sync" },
  );

  watch(
    [mounted, ahead],
    ([isMounted, isAhead]) => {
      motion?.dispose();
      motion = undefined;
      if (!isMounted) return;
      const root = rootRef.value;
      const card = cardRef.value;
      const surface = surfaceRef.value;
      const list = listRef.value;
      if (!root || !card || !surface || !list) return;
      motion = attachCombobox(root, card, surface, list, isAhead, (expected) => {
        if (phase.value === expected) phase.value = "closed";
      });
    },
    { flush: "post" },
  );

  watch(phase, (next) => motion?.sync(next), { flush: "post" });
  watch(
    () => listed.value.length,
    () => motion?.place(),
    { flush: "post" },
  );

  useLayout(() => {
    lit = positionOption(plateRef.value, activeId.value, lit);
  }, [activeId, listed, mounted]);

  watch(
    activeId,
    (current) => {
      if (current) document.getElementById(current)?.scrollIntoView?.({ block: "nearest" });
    },
    { flush: "post" },
  );

  onMounted(() => {
    const root = rootRef.value;
    stopRehearsal = rehearsing(
      (done) => {
        const host = rootRef.value;
        if (quiet() || phase.value !== "closed" || !host || unseen(host)) return done();
        drawn = done;
        phase.value = "ahead";
      },
      () => {
        if (phase.value === "ahead") phase.value = "closed";
      },
      () => {
        const host = rootRef.value!;
        return `combobox|${itemCount()}|${host.offsetWidth}|${kindOf(host)}`;
      },
      root,
    );
  });
  onScopeDispose(() => {
    motion?.dispose();
    stopRehearsal?.();
  });

  return { rootRef, cardRef, surfaceRef, listRef, plateRef, mounted, ahead };
}
