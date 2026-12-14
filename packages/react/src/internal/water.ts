import { useRef, useEffect } from "react";
import type { LiquidKind } from "@tideglass/motion/droplets";
import { attachWater, attachBurst } from "@tideglass/core/water";

export function useWater(
  kind: LiquidKind,
  trigger?: string | number,
): import("react").RefObject<HTMLCanvasElement | null> {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    if (node) return kind === "burst" ? attachBurst(node) : attachWater(node, kind);
  }, [kind, trigger]);
  return canvas;
}
