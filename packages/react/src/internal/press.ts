import { useEffect, type RefObject } from "react";
import { attachPress } from "@tideglass/core/press";

export function usePress(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;

    return attachPress(el);
  }, [ref, active]);
}
