import { prefersReducedMotion } from "@tideglass/motion/spring";
export type Wave = { x: number; y: number; start: number };
export const lifetime = 1100;
const limit = 3;
const active = new WeakMap<HTMLElement, Wave[]>();

export function addWave(element: HTMLElement, touch: Wave) {
  const waves = active.get(element) ?? [];
  if (waves.length === limit) waves.shift();
  waves.push(touch);
  active.set(element, waves);
}

export function stopWaves(element: HTMLElement) {
  active.delete(element);
}

export function surfaceWaves(element: HTMLElement, now: number, strength: number) {
  const waves = active.get(element);
  if (!waves) return;
  while (waves.length && now - waves[0]!.start >= lifetime) waves.shift();
  if (!waves.length || !strength) {
    stopWaves(element);
    return;
  }
  const data = new Float32Array(waves.length * 4);
  waves.forEach(({ x, y, start }, i) => {
    data.set([x, y, Math.max(0, (now - start) / lifetime), strength], i * 4);
  });
  return data;
}

export function waveFallback(host: HTMLElement, wave: Wave) {
  const circle = document.createElement("span");
  circle.className = "tg-wave-fallback";
  circle.style.left = wave.x * 100 + "%";
  circle.style.top = wave.y * 100 + "%";
  host.querySelectorAll(".tg-wave-fallback").forEach((el, i, all) => {
    if (i <= all.length - 3) el.remove();
  });
  host.append(circle);
  const motion = circle.animate?.(
    [
      { transform: "scale(.05)", opacity: 0.9 },
      { transform: "scale(1)", opacity: 0 },
    ],
    { duration: lifetime, easing: "ease-out" },
  );
  if (motion) motion.onfinish = () => circle.remove();
  else circle.remove();
}

export function disturb(host: HTMLElement, x = 0.5, y = 0.5) {
  if (prefersReducedMotion() || matchMedia("(forced-colors: active), (prefers-reduced-transparency: reduce)").matches)
    return;
  const wave = { x, y, start: performance.now() };
  if (host.dataset.drawn === "whole") addWave(host, wave);
  else waveFallback(host, wave);
}
