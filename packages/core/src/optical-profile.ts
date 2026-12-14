import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";

export const waterIndex = 1.333;
const grazing = Math.sqrt(waterIndex ** 2 - 1);

export function waterRay(s: number): number {
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  const t = s / waterIndex;
  const v = Math.sqrt(1 - t * t);
  return ((s * v - c * t) * (1 + 0.56 * c)) / ((c * v + s * t) * grazing);
}

export const rayGLSL = `
float curvedRay(float s, float index) {
  float c = sqrt(max(0.0, 1.0 - s*s));
  float t = s / index;
  float v = sqrt(1.0 - t*t);
  return (s*v - c*t) * (1.0 + 0.56*c) / ((c*v + s*t) * sqrt(index*index - 1.0));
}

float reflectionReach(float s) {
  return 2.0 * s * sqrt(max(0.0, 1.0 - s*s));
}

float reflectionWeight(float s) {
  return 6.75 * s*s * (1.0-s);
}
`;

export function lensContact(glass: HTMLElement) {
  const host = glass.closest<HTMLElement>(".lg-switch,.lg-slider") ?? glass;
  const contact = { x: 0.5, y: 0.5, pressure: 0 };
  let pointer: number | undefined;
  const spring = createSpring(0, 350, 21, (v) => {
    contact.pressure = Math.round(v * 500) / 500;
  });
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    const box = glass.getBoundingClientRect();
    if (!box.width || !box.height) return;
    contact.x = Math.max(0, Math.min(1, (e.clientX - box.x) / box.width));
    contact.y = Math.max(0, Math.min(1, (e.clientY - box.y) / box.height));
  }
  function release(e?: PointerEvent) {
    if (pointer === undefined || (e && e.pointerId !== pointer)) return;
    pointer = undefined;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    window.removeEventListener("blur", cancel);
    spring.set(0);
  }
  function cancel() {
    release();
  }
  function press(e: PointerEvent) {
    if (
      e.button ||
      !e.isPrimary ||
      prefersReducedMotion() ||
      host.closest(":disabled,[aria-disabled=true],[data-disabled]")
    )
      return;
    pointer = e.pointerId;
    move(e);
    spring.set(1);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", cancel);
  }
  host.addEventListener("pointerdown", press, { passive: true });
  return {
    contact,
    destroy() {
      host.removeEventListener("pointerdown", press);
      release();
      spring.stop();
    },
  };
}
