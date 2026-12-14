import { createSpring } from "./spring";

export const dialogOpen = [520, 26] as const;
export const menuOpen = [600, 33] as const;
export const thumbLift = [1250, 36] as const;
export const tabRest = [900, 41, 625, 30] as const;
export const tabDrag = [2500, 94, 576, 44.2] as const;

export interface Response {
  grow: number;
  press: readonly [number, number];
  release: readonly [number, number];
}

const mouse: Response = { grow: 6, press: [417.6, 29.2], release: [245, 18] };
const touch: Response = { grow: 15, press: [515, 27.3], release: [250, 11.8] };

export function response(mode: string, finger = false): Response {
  const base = finger ? touch : mouse;
  if (mode === "calm") return { grow: base.grow * 0.65, press: [335, 36], release: [205, 29] };
  if (mode === "elastic") return { grow: base.grow * 1.6, press: [480, 24], release: [270, 12] };
  return base;
}

export function feelOf(el: HTMLElement, finger = false): Response {
  return response(getComputedStyle(el).getPropertyValue("--tg-motion").trim(), finger);
}

export function tether(el: HTMLElement): () => void {
  const origin = el.parentElement!;
  const pos = [0, 0];
  let grab: { id: number; x: number; y: number } | undefined;
  function limit(axis: number, value: number) {
    const gap = axis ? origin.clientHeight - el.offsetHeight : origin.clientWidth - el.offsetWidth;
    const edge = Math.max(0, gap / 2 - 10);
    return Math.min(edge, Math.max(-edge, value));
  }
  const axes = pos.map((_, i) =>
    createSpring(0, ...mouse.release, (value) => {
      pos[i] = limit(i, value);
      el.style.translate = pos[0] + "px " + pos[1] + "px";
    }),
  );
  function release() {
    const feel = feelOf(el);
    axes.forEach((s) => {
      s.tune(...feel.release);
      s.set(0);
    });
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || grab) return;
    el.setPointerCapture(e.pointerId);
    grab = { id: e.pointerId, x: e.clientX - pos[0]!, y: e.clientY - pos[1]! };
    axes.forEach((s) => s.stop());
    el.dataset.held = "";
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== grab?.id) return;
    axes[0]!.set(limit(0, e.clientX - grab.x), true);
    axes[1]!.set(limit(1, e.clientY - grab.y), true);
  }
  function up(e?: PointerEvent) {
    if (!grab || (e && e.pointerId !== grab.id)) return;
    grab = undefined;
    delete el.dataset.held;
    release();
  }
  function blur() {
    up();
  }
  function key(e: KeyboardEvent) {
    if (grab || e.repeat || !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    axes[1]!.set(limit(1, -24), true);
    release();
  }
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("lostpointercapture", up);
  el.addEventListener("keydown", key);
  window.addEventListener("blur", blur);
  return () => {
    axes.forEach((s) => s.stop());
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("lostpointercapture", up);
    el.removeEventListener("keydown", key);
    window.removeEventListener("blur", blur);
    delete el.dataset.held;
    el.style.removeProperty("translate");
  };
}
