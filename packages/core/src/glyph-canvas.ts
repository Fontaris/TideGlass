import type { GlyphField } from "./glyph-field";
import { scalar } from "./material";
import { parseColour } from "./optics";
import { refractWater, sampler } from "./water-sampling";
import { waterEnvironment } from "./water-environment";

export function imageLettering(
  element: HTMLElement,
  image: HTMLImageElement,
  rasterize: (width: number, height: number) => GlyphField | null,
) {
  const layer = document.createElement("i");
  layer.className = "lg-drawn";
  layer.setAttribute("aria-hidden", "true");
  const canvas = layer.appendChild(document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  if (!ctx?.putImageData) return;
  const sample = sampler();
  let map: GlyphField | null = null;
  let job = 0;
  function clear() {
    element.removeAttribute("data-drawn");
    layer.remove();
  }
  function draw() {
    job = 0;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height || !image.complete || !image.naturalWidth) return clear();
    if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) return;
    const scale = Math.min(2, Math.sqrt(165000 / (box.width * box.height)));
    const width = Math.round(box.width * scale),
      height = Math.round(box.height * scale);
    if (width < 2 || height < 2) return clear();
    if (!map || map.width !== width || map.height !== height) {
      canvas.width = width;
      canvas.height = height;
      map = rasterize(width, height);
    }
    if (!map) return clear();
    const style = getComputedStyle(element);
    const bend = scalar(style, "--tg-bend", 0.28);
    const scatter = scalar(style, "--tg-diffusion", 0.18);
    const blur = scalar(style, "--tg-blur", 5, 32) * scale * (0.16 + 0.48 * scatter);
    const patch = sample(canvas, image, box, blur);
    if (!patch) return clear();
    if (!layer.parentElement) element.prepend(layer);
    const [r, g, b, a] = parseColour(getComputedStyle(layer).color);
    const frame = ctx!.createImageData(width, height);
    const { radius, pixels } = map;
    const field = (u: number, v: number) => {
      const x = Math.floor(u),
        y = Math.floor(v);
      if (x < 0 || x >= width || y < 0 || y >= height) return 1;
      return ((pixels[4 * (y * width + x) + 2]! - 128) * radius) / 118;
    };
    refractWater(
      frame,
      field,
      patch,
      radius,
      bend,
      [r * 255, g * 255, b * 255, a],
      undefined,
      waterEnvironment(image, box, width, height, performance.now()),
    );
    ctx!.putImageData(frame, 0, 0);
    element.dataset.drawn = "canvas";
  }
  function refit() {
    job ||= requestAnimationFrame(draw);
  }
  image.addEventListener("load", refit);
  image.addEventListener("error", clear);
  refit();
  return {
    refit,
    destroy() {
      cancelAnimationFrame(job);
      image.removeEventListener("load", refit);
      image.removeEventListener("error", clear);
      clear();
    },
  };
}
