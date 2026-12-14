import { ref, watch } from "vue";
import type { LiquidKind } from "@tideglass/motion/droplets";
import { attachWater, attachBurst } from "@tideglass/core/water";

export function useWater(kind: LiquidKind) {
  const canvas = ref<HTMLCanvasElement | null>(null);
  watch(
    canvas,
    (node, _, cleanup) => {
      if (!node) return;
      const stop = kind === "burst" ? attachBurst(node) : attachWater(node, kind);
      if (stop) cleanup(stop);
    },
    { flush: "sync" },
  );
  return canvas;
}
