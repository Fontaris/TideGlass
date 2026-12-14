import { sampler } from "./water-sampling";
import { waveFallback, addWave, stopWaves, lifetime, type Wave } from "./surface-waves";
import { flat } from "./lens";
import { attachRefraction, findBackdrop, onBackdropChange, onThemeChange } from "./refraction";
import { materialOf } from "./material";
import { prefersReducedMotion } from "@tideglass/motion/spring";

export function rippleFrame(frame: ImageData, source: Uint8ClampedArray, waves: Wave[], now: number, strength: number) {
  const { width: w, height: h, data } = frame;
  const scale = Math.min(w, h),
    span = scale * 0.38;
  data.fill(0);
  if (!strength) return;
  for (const wave of waves) {
    const age = (now - wave.start) / lifetime;
    if (age < 0 || age >= 1) continue;
    const cx = wave.x * w,
      cy = wave.y * h;
    const radius = age * Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    const reach = radius + span;
    const amp = strength * scale * 0.27 * (1 - age) ** 1.5;
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(h, cy + reach); y++) {
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(w, cx + reach); x++) {
        const dx = x - cx,
          dy = y - cy,
          r = Math.sqrt(dx * dx + dy * dy);
        const band = (r - radius) / span;
        if (r < 0.01 || Math.abs(band) >= 1) continue;
        const envelope = (1 - band * band) ** 2;
        const edge = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / (scale * 0.1));
        if (!edge) continue;
        const delta = (amp * Math.sin(band * 9) * envelope * edge) / r;
        const u = Math.max(0, Math.min(w - 1, x + dx * delta));
        const v = Math.max(0, Math.min(h - 1, y + dy * delta));
        const left = Math.min(w - 2, Math.floor(u)),
          top = Math.min(h - 2, Math.floor(v));
        const dest = 4 * (y * w + x),
          src = 4 * (top * w + left);
        const fx = u - left,
          fy = v - top;
        for (let c = 0; c < 4; c++) {
          const a = src + c,
            b = a + 4 * w;
          const t = source[a]! * (1 - fx) + source[a + 4]! * fx;
          const s = source[b]! * (1 - fx) + source[b + 4]! * fx;
          data[dest + c] = t * (1 - fy) + s * fy;
        }
        data[dest + 3] = data[dest + 3]! * edge * Math.min(1, envelope * 4) * (1 - age);
      }
    }
  }
}
export function attachRipple(canvas: HTMLCanvasElement) {
  const host = canvas.parentElement!,
    events = new AbortController(),
    { signal } = events;
  let waves: Wave[] = [],
    raf = 0,
    sample: ReturnType<typeof sampler> | undefined;
  let ctx: CanvasRenderingContext2D | null = null,
    frame: ImageData | undefined;
  let source: HTMLElement | null;
  let release: (() => void) | undefined;
  function syncGlass() {
    const enabled = !!host.closest("[data-tideglass-material]");
    if (enabled === !!release) return;
    host.classList.toggle("lg-glass", enabled);
    if (enabled) release = attachRefraction(host, false, true, { current: null });
    else {
      release?.();
      release = undefined;
      stop();
    }
  }
  syncGlass();
  const stopTheme = onThemeChange(syncGlass);
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    waves = [];
    stopWaves(host);
    sample = undefined;
    source = null;
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }
  function draw(now: number) {
    raf = 0;
    waves = waves.filter((w) => now - w.start < lifetime);
    if (!waves.length || document.hidden || prefersReducedMotion()) return stop();
    const rect = canvas.getBoundingClientRect(),
      w = rect.width,
      h = rect.height;
    if (!w || !h) return stop();
    const ratio = Math.min(devicePixelRatio || 1, Math.sqrt(72000 / (w * h)));
    const width = Math.max(1, Math.round(w * ratio)),
      height = Math.max(1, Math.round(h * ratio));
    if (!frame || canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      frame = ctx!.createImageData(width, height);
    }
    const { bend, frost } = materialOf(getComputedStyle(canvas));
    const buffer = sample!(canvas, source, rect, Number.isFinite(frost) ? frost * ratio : 0);
    if (!buffer) {
      waveFallback(host, waves.at(-1)!);
      return stop();
    }
    rippleFrame(frame, buffer, waves, now, Number.isFinite(bend) ? bend : 0.32);
    ctx!.putImageData(frame, 0, 0);
    raf = requestAnimationFrame(draw);
  }
  host.addEventListener(
    "click",
    (e) => {
      if (prefersReducedMotion() || flat(host)) return;
      const b = host.getBoundingClientRect();
      const wave = {
        x: e.detail && b.width ? (e.clientX - b.left) / b.width : 0.5,
        y: e.detail && b.height ? (e.clientY - b.top) / b.height : 0.5,
        start: performance.now(),
      };
      if (host.dataset.drawn === "whole") return addWave(host, wave);
      source = findBackdrop(canvas);
      if (!source) return waveFallback(host, wave);
      ctx ??= canvas.getContext("2d");
      if (!ctx?.createImageData || !ctx.putImageData) return waveFallback(host, wave);
      sample ??= sampler();
      waves = [...waves.slice(-2), wave];
      if (!raf) raf = requestAnimationFrame(draw);
    },
    { signal },
  );
  const off = onBackdropChange(stop);
  document.addEventListener("visibilitychange", stop, { signal });
  return () => {
    events.abort();
    stopTheme();
    release?.();
    off();
    stop();
  };
}
