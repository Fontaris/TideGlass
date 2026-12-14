import { traceMerge } from "./merge-fallback";
import { burstDuration, burstRadius, typingRadius, voiceRadius } from "@tideglass/motion/particles";
import { liquidField, flightMargin, type FlightShape, type LiquidKind } from "@tideglass/motion/droplets";
import { createSpring } from "@tideglass/motion/spring";
import { materialOf } from "./material";
import { findBackdrop, onBackdropChange, onMoved } from "./backdrop";
import { onThemeChange } from "./material-observer";
import { createLiquidPainter, drawsWhole, parseColour } from "./optics";
import { LiquidGeometry } from "@tideglass/motion/liquid-geometry";
import { flat } from "./lens";
import { waterEnvironment } from "./water-environment";
import { sampler, refractWater } from "./water-sampling";

function waterDepth(kind: LiquidKind, w: number, h: number, value: number, bars: number, elapsed: number) {
  const size = Math.min(w, h);
  switch (kind) {
    case "flight":
      return size / (2 * flightMargin);
    case "burst":
      return Math.max(1, burstRadius(size, elapsed / burstDuration));
    case "typing":
      return typingRadius(w / 3, h);
    case "voice":
      return voiceRadius(w / Math.max(1, bars), h);
    case "loader":
      return size * 0.18;
    case "brightness":
      return Math.max(1, Math.min(size * 0.44, ((h - 0.11 * w) * value) / 2));
    default:
      return size * 0.29;
  }
}

export function attachWater(canvas: HTMLCanvasElement, kind: LiquidKind, flight?: FlightShape) {
  const host = canvas.parentElement!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const opaque = matchMedia(
    "(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)",
  );
  let ctx: CanvasRenderingContext2D | null = null;
  let frame: ImageData | undefined;
  let distances: Float32Array | undefined;
  let source: HTMLElement | null | undefined;
  let sample: ReturnType<typeof sampler> | undefined;
  const geometry = new LiquidGeometry();
  let painter: ReturnType<typeof createLiquidPainter> | undefined;
  let picture: HTMLElement | null = null;
  let raf = 0,
    last = 0,
    time = 0;
  let visible = true,
    gone = false;
  let previousPosition = "";
  let value = Number(canvas.dataset.level || 0) / 100;
  let lag = 0;
  let levels = canvas.dataset.levels?.split(",").map(Number);
  const start = performance.now();
  const animate = () =>
    !reduced.matches &&
    !host.hasAttribute("data-paused") &&
    (kind === "flight" ||
      kind === "loader" ||
      kind === "burst" ||
      kind === "typing" ||
      host.dataset.mode === "busy" ||
      source instanceof HTMLCanvasElement ||
      source instanceof HTMLVideoElement);
  function request() {
    if (!raf && visible && !gone && !document.hidden) raf = requestAnimationFrame(draw);
  }
  const merge = kind === "merge";
  const level = createSpring(value, merge ? 148 : 390, merge ? 13.8 : 30, (n) => {
    value = n;
    request();
  });
  const surface = createSpring(0, 215, 13, (n) => {
    lag = n;
    request();
  });
  function update() {
    if (kind === "voice") levels = canvas.dataset.levels?.split(",").map(Number);
    const target = Number(canvas.dataset.level || 0) / 100;
    const drag = merge && host.hasAttribute("data-tracking");
    if (merge) {
      level.tune(drag ? 830 : 148, drag ? 44 : 13.8);
      if (target !== value) surface.set(0, false, Math.max(-4, Math.min(4, (target - value) * 6)));
      if (drag) surface.set(0, true);
    } else if (target !== value) {
      surface.set(Math.max(-0.25, Math.min(0.25, lag + target - value)), true);
      surface.set(0);
    }
    level.set(target, reduced.matches);
    if (reduced.matches) surface.set(0, true);
    request();
  }
  const placement = (box: DOMRect) => {
    const back = source?.getBoundingClientRect();
    return [box.x - (back?.x ?? 0), box.y - (back?.y ?? 0), box.width, box.height, back?.width, back?.height]
      .map((n) => n?.toFixed(2))
      .join("|");
  };
  const stopMoving = onMoved(() => {
    if (gone || raf || !visible || document.hidden || !source || kind === "burst") return;
    if (placement(canvas.getBoundingClientRect()) !== previousPosition) refresh();
  });
  function draw(now: number) {
    raf = 0;
    if (gone || !visible || document.hidden) return;
    if (merge && (!host.dataset.water || opaque.matches)) {
      const width = canvas.offsetWidth,
        height = canvas.offsetHeight;
      if (width && height) host.style.setProperty("--tg-contour", traceMerge(width, height, value, lag));
    }
    if (opaque.matches) {
      host.removeAttribute("data-water");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      painter?.destroy();
      painter = undefined;
      source = picture = null;
      return;
    }
    if (kind === "burst" && (now - start >= burstDuration || reduced.matches)) {
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ctx ??= canvas.getContext("2d");
    if (!ctx || !ctx.createImageData || !ctx.putImageData) return;
    if (source === undefined || source?.isConnected === false) source = flat(canvas) ? null : findBackdrop(canvas);
    if (picture !== source) {
      painter?.destroy();
      picture = source;
      painter = source && drawsWhole(source) ? createLiquidPainter(source) : undefined;
      sample = undefined;
    }
    const live = animate();
    if (!live) previousPosition = placement(rect);
    if (live && last && now - last < 15) return request();
    if (live && last) time += Math.min(0.05, (now - last) / 1000);
    last = live ? now : 0;
    const budget = painter ? 280000 : 48000;
    const ratio = Math.min(2, devicePixelRatio || 1, Math.sqrt(budget / (rect.width * rect.height)));
    const w = Math.max(1, Math.round(rect.width * ratio)),
      h = Math.max(1, Math.round(rect.height * ratio));
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
      frame = undefined;
      distances = undefined;
    }
    const css = getComputedStyle(canvas);
    const controls = materialOf(css);
    const field = liquidField(
      kind,
      w,
      h,
      value,
      lag,
      kind === "burst" ? (now - start) / 1000 : reduced.matches ? Math.PI / 6.6 : time,
      host.dataset.mode === "busy",
      levels,
      flight,
      geometry,
    );
    const depth = Math.max(1, waterDepth(kind, w, h, value, levels?.length ?? 1, now - start) * (flight?.scale ?? 1));
    if (painter?.draw(ctx, rect, geometry, depth, css, now)) {
      if (host.dataset.water !== "webgl") host.dataset.water = "webgl";
      if (live) request();
      return;
    }
    sample ??= sampler();
    const patch = sample(canvas, source, rect, (controls.frost || 0) * ratio * 0.075);
    if (!patch) {
      ctx.clearRect(0, 0, w, h);
      host.removeAttribute("data-water");
      if (live && painter) request();
      return;
    }
    if (!frame) {
      frame = ctx.createImageData(w, h);
      distances = new Float32Array((w + 2) * (h + 2));
    }
    const [r, g, b, a] = parseColour(css.color);
    const tint = [r * 255, g * 255, b * 255, a * (0.28 + 0.72 * a * a)];
    const bend = Number.isFinite(controls.bend) ? controls.bend : 0.28;
    const environment = bend > 0 ? waterEnvironment(source, rect, w, h, now) : undefined;
    refractWater(frame, field, patch, depth, bend, tint, distances, environment);
    ctx.putImageData(frame, 0, 0);
    if (host.dataset.water !== "canvas") host.dataset.water = "canvas";
    if (live) request();
  }
  const changes = new MutationObserver(update);
  changes.observe(host, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-level", "data-levels", "data-mode", "data-paused", ...(merge ? ["data-tracking"] : [])],
  });
  function refresh() {
    source = undefined;
    sample = undefined;
    request();
  }
  const stopBackdrop = onBackdropChange(refresh);
  const stopTheme = onThemeChange(refresh);
  const size = new ResizeObserver(refresh);
  size.observe(canvas);
  const visibility =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible) refresh();
        });
  visibility?.observe(canvas);
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", refresh, true);
  document.addEventListener("visibilitychange", refresh);
  document.addEventListener("load", refresh, true);
  reduced.addEventListener?.("change", update);
  opaque.addEventListener?.("change", refresh);
  request();
  return () => {
    gone = true;
    painter?.destroy();
    cancelAnimationFrame(raf);
    level.stop();
    surface.stop();
    changes.disconnect();
    stopMoving();
    stopBackdrop();
    stopTheme();
    size.disconnect();
    visibility?.disconnect();
    window.removeEventListener("resize", refresh);
    window.removeEventListener("scroll", refresh, true);
    document.removeEventListener("visibilitychange", refresh);
    document.removeEventListener("load", refresh, true);
    reduced.removeEventListener?.("change", update);
    opaque.removeEventListener?.("change", refresh);
  };
}

export function attachBurst(canvas: HTMLCanvasElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const off = attachWater(canvas, "burst");
  let stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    off();
  }
  const timer = window.setTimeout(stop, burstDuration + 80);
  return stop;
}
