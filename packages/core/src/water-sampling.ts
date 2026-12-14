import { type Field } from "@tideglass/motion/droplets";
import { placed } from "./optics";
import { waterRay } from "./optical-profile";
import { type WaterEnvironment } from "./water-environment";

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function sampler() {
  const tile = document.createElement("canvas");
  const ctx = tile.getContext("2d", { willReadFrequently: true });
  let blocked: Element | null = null;
  let cached: ImageData | null = null;
  let key = "";
  let previous: Element | null = null;
  return (canvas: HTMLCanvasElement, source: HTMLElement | null, rect: DOMRect, blur: number) => {
    if (!ctx || !source || !rect.width || !rect.height || source === blocked) return null;
    if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) return null;
    const image = source instanceof HTMLImageElement;
    const sw = image ? source.naturalWidth : source.width;
    const sh = image ? source.naturalHeight : source.height;
    if (!sw || !sh) return null;
    const box = placed(source, [sw, sh], getComputedStyle(source));
    if (!box.width || !box.height) return null;
    const { width, height } = canvas;
    const x = ((rect.left - box.left) * sw) / box.width;
    const y = ((rect.top - box.top) * sh) / box.height;
    const dw = (rect.width * sw) / box.width,
      dh = (rect.height * sh) / box.height;
    const next = [width, height, x, y, dw, dh, blur].join(":");
    if (image && next === key && cached && source === previous) return cached.data;
    try {
      const pad = Math.ceil(blur * 3);
      const tw = width + 2 * pad,
        th = height + 2 * pad;
      if (tile.width !== tw) tile.width = tw;
      if (tile.height !== th) tile.height = th;
      ctx.filter = blur > 0 ? "blur(" + blur + "px)" : "none";
      ctx.clearRect(0, 0, tw, th);
      ctx.drawImage(
        source,
        x - (pad * dw) / width,
        y - (pad * dh) / height,
        (dw * tw) / width,
        (dh * th) / height,
        0,
        0,
        tw,
        th,
      );
      cached = ctx.getImageData(pad, pad, width, height);
      key = image ? next : "";
      previous = source;
      return cached.data;
    } catch {
      blocked = source;
      tile.width = 0;
      return null;
    }
  };
}

function sampleWater(
  data: Uint8ClampedArray,
  dest: number,
  sample: Uint8ClampedArray,
  width: number,
  height: number,
  u: number,
  v: number,
  coverage: number,
  tint: number[],
  pigment: number,
  reflected = 0,
) {
  const left = Math.floor(u),
    top = Math.floor(v);
  const tx = u - left,
    ty = v - top;
  const a = 4 * (top * width + left);
  const b = left + 1 < width ? a + 4 : a;
  const c = top + 1 < height ? a + width * 4 : a;
  const d = c + (b - a);
  const wa = (1 - tx) * (1 - ty) * sample[a + 3]!;
  const wb = tx * (1 - ty) * sample[b + 3]!;
  const wc = (1 - tx) * ty * sample[c + 3]!;
  const wd = tx * ty * sample[d + 3]!;
  const alpha = wa + wb + wc + wd;
  if (!alpha) return;
  const gain = (1 - pigment) / alpha;
  const mix = (reflected * alpha) / 255;
  for (let channel = 0; channel < 3; channel++) {
    const value =
      wa * sample[a + channel]! + wb * sample[b + channel]! + wc * sample[c + channel]! + wd * sample[d + channel]!;
    const result = value * gain + tint[channel]! * pigment;
    data[dest + channel] = reflected ? result * mix + data[dest + channel]! * (1 - mix) : result;
  }
  if (!reflected) data[dest + 3] = alpha * coverage;
}

export function refractWater(
  frame: ImageData,
  field: Field,
  sample: Uint8ClampedArray,
  depth: number,
  bend: number,
  tint: number[],
  distances: Float32Array = new Float32Array((frame.width + 2) * (frame.height + 2)),
  environment?: WaterEnvironment,
) {
  const { width, height, data } = frame;
  const pigment = clamp(tint[3]!);
  const strength = environment ? Math.min(0.42, Math.max(0, bend) * 1.16) : 0;
  const stride = width + 2;
  let pos = 0;
  for (let y = -1; y <= height; y++) {
    for (let x = -1; x <= width; x++) distances[pos++] = field(x + 0.5, y + 0.5);
  }
  data.fill(0);
  for (let y = 0; y < height; y++) {
    let i = (y + 1) * stride + 1;
    for (let x = 0; x < width; x++, i++) {
      const distance = distances[i]!;
      if (distance >= 0.5) continue;
      const edge = clamp(1 + distance / depth);
      const pull = 0.5 * depth * bend * waterRay(edge) * 2.5;
      const nx = distances[i + 1]! - distances[i - 1]!;
      const ny = distances[i + stride]! - distances[i - stride]!;
      const u = Math.max(0, Math.min(width - 1, x - nx * pull));
      const v = Math.max(0, Math.min(height - 1, y - ny * pull));
      const dest = 4 * (y * width + x);
      sampleWater(data, dest, sample, width, height, u, v, clamp(0.5 - distance), tint, pigment);
      if (environment && strength && edge > 0 && edge < 1 && data[dest + 3]) {
        const { pixels, left, top, dx, dy, reachX, reachY } = environment;
        const slope = edge * Math.sqrt(1 - edge * edge);
        const sx = left + (x + 0.5) * dx - nx * slope * reachX;
        const sy = top + (y + 0.5) * dy - ny * slope * reachY;
        if (sx >= 0 && sx <= pixels.width - 1 && sy >= 0 && sy <= pixels.height - 1)
          sampleWater(
            data,
            dest,
            pixels.data,
            pixels.width,
            pixels.height,
            sx,
            sy,
            1,
            tint,
            pigment,
            strength * 6.75 * edge * edge * (1 - edge),
          );
      }
    }
  }
}
