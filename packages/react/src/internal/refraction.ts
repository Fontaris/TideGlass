import { useEffect, useRef, type RefObject } from "react";

import { useLayout } from "./layout";
import { attachRefraction } from "@tideglass/core/refraction";
export * from "@tideglass/core/refraction";

export function useRefraction(ref: RefObject<HTMLElement | null>, selection = false, bendsBackdrop = true): void {
  const refit = useRef<(() => void) | null>(null);
  useLayout(() => {
    const element = ref.current;
    if (!element) return;
    return attachRefraction(element, selection, bendsBackdrop, refit);
  }, [ref, selection, bendsBackdrop]);
  useEffect(() => refit.current?.());
}
