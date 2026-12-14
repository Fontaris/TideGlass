import type { FlightOptions } from "./contracts";
import { flightMargin, type FlightShape } from "@tideglass/motion/droplets";
import { attachWater } from "./water";
import { floatingMaterial } from "./floating-material";
import { REFRACTION } from "./lens";

function center(node: Element) {
  const b = node.getBoundingClientRect();
  const x = b.left + b.width / 2,
    y = b.top + b.height / 2;
  if (!b.width || !b.height || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
  return { x, y };
}
type Point = { x: number; y: number };
export function flightPose(from: Point, to: Point, t: number) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const p = t * t * (3 - 2 * t);
  const lift = 4 * t * (1 - t);
  const arc = Math.min(105, Math.hypot(dx, dy) * 0.36, Math.max(0, Math.min(from.y, to.y) - 24));
  const curve = Math.abs(dy) > Math.abs(dx) ? Math.min(60, arc) * Math.sign(dx || 1) : 0;
  return {
    x: from.x + dx * p + lift * curve,
    y: from.y + dy * p - lift * arc,
    scale: Math.min(1, t * 6, (1 - t) * 4),
    rotation: Math.atan2(dy * 6 * t * (1 - t) - 4 * (1 - 2 * t) * arc, dx * 6 * t * (1 - t) + 4 * (1 - 2 * t) * curve),
    stretch: 0.26 * lift,
  };
}

export function launchDrop(node: HTMLElement, options: FlightOptions) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || document.hidden || !node.isConnected || !options.targetId) return;
  const root = node.getRootNode();
  const target = (root instanceof ShadowRoot ? root : node.ownerDocument).getElementById(options.targetId);
  if (!target || target === node || !center(target)) return;
  const origin = center(node);
  if (!origin) return;
  const { size = 34, duration = 640 } = options;
  const span = Number.isFinite(duration) ? Math.max(180, Math.min(2400, duration)) : 640;
  const width = flightMargin * (Number.isFinite(size) ? Math.max(12, Math.min(86, size)) : 34);
  const shape: FlightShape = { scale: 0, stretch: 0, rotation: 0 };
  const layer = document.createElement("span");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "tg-flight";
  layer.style.width = width + "px";
  const water = document.createElement("canvas");
  water.className = "tg-water";
  layer.append(water);
  if (!node.closest("[data-tideglass-material]")) {
    const style = getComputedStyle(node);
    for (const name of ["--tg-blur", "--tg-bend", "--tg-wash"]) {
      const value = style.getPropertyValue(name);
      if (value) layer.style.setProperty(name, value);
    }
  }
  const preference = node.closest("[" + REFRACTION + "]")?.getAttribute(REFRACTION);
  if (preference != null) layer.setAttribute(REFRACTION, preference);
  const dialog = node.closest("dialog[open]");
  (dialog ?? document.body).append(layer);
  const unbindMaterial = floatingMaterial(node, layer);
  const start = performance.now();
  let frame = 0,
    disposed = false;
  let release: (() => void) | undefined;
  function stop() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    reduced.removeEventListener?.("change", stop);
    document.removeEventListener("visibilitychange", stop);
    window.removeEventListener("scroll", stop, true);
    window.removeEventListener("resize", stop);
    release?.();
    unbindMaterial();
    layer.remove();
  }
  function paint(now: number) {
    if (disposed) return;
    const dest = target?.isConnected ? center(target) : undefined;
    const t = Math.max(0, (now - start) / span);
    if (!dest || !node.isConnected || !origin || t >= 1) return stop();
    const { x, y, rotation, stretch, scale } = flightPose(origin, dest, t);
    Object.assign(shape, { rotation, stretch, scale });
    layer.style.transform = "translate3d(" + (x - width / 2) + "px," + (y - width / 2) + "px,0)";
    if (!layer.hasAttribute("data-water")) {
      layer.style.setProperty(
        "--tg-flight-shape",
        "rotate(" +
          rotation +
          "rad) scale(" +
          (scale * (1 + stretch)) / flightMargin +
          "," +
          scale / (1 + stretch) / flightMargin +
          ")",
      );
    }
    frame = requestAnimationFrame(paint);
  }
  reduced.addEventListener?.("change", stop);
  document.addEventListener("visibilitychange", stop);
  window.addEventListener("scroll", stop, true);
  window.addEventListener("resize", stop);
  paint(start);
  if (!disposed) release = attachWater(water, "flight", shape);
  return stop;
}
