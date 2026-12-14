import type { CueEffect } from "./contracts";

function frames(effect: CueEffect, strength: number): Keyframe[] {
  const scale = (s: number) => ({ transform: "scale(" + (1 + s * strength) + ")" });
  const move = (axis: "X" | "Y", n: number) => ({
    transform: "translate" + axis + "(" + n * strength + "px)",
  });
  switch (effect) {
    case "shake":
      return [0, -6, 5, -4, 2, -1, 0].map((x) => move("X", x));
    case "lift":
      return [0, -8, 1.5, -0.5, 0].map((y) => move("Y", y));
    case "pulse":
      return [0, 0.075, 0, 0.045, 0].map(scale);
    case "wiggle":
      return [0, 8, -7, 4, -2, 0].map((a) => ({ transform: "rotate(" + a * strength + "deg)" }));
    case "squish":
      return [0, 0.095, -0.055, 0.025, 0].map((x) => ({
        transform: "scale(" + (1 + x * strength) + "," + (1 - x * strength) + ")",
      }));
    default:
      return [0, -0.075, 0.105, -0.035, 0.012, 0].map(scale);
  }
}

export function playCue(node: HTMLElement, effect: CueEffect = "bounce", intensity = 1) {
  const power = Number.isFinite(intensity) ? Math.max(0, Math.min(1.5, intensity)) : 1;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!power || reduce.matches || document.hidden || typeof node.animate !== "function") return;
  const animation = node.animate(frames(effect, power), {
    duration: effect === "shake" ? 345 : 465,
    easing: "ease-out",
  });
  function clear() {
    reduce.removeEventListener?.("change", stop);
    document.removeEventListener("visibilitychange", stop);
  }
  function stop() {
    clear();
    animation.cancel();
  }
  animation.onfinish = animation.oncancel = clear;
  reduce.addEventListener?.("change", stop);
  document.addEventListener("visibilitychange", stop);
  return stop;
}
