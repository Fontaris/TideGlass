import { primitives, type LiquidGeometry } from "@tideglass/motion/liquid-geometry";
import { materialOf, scalar } from "./material";
import { begin, natural, parseColour, present, refresh, release, retain, stage, type Media } from "./optic-stage";

function amountOf(filter: string, name: string): number {
  const [, amount, percent] = new RegExp(`${name}\\(\\s*([\\d.]+)(%?)\\s*\\)`).exec(filter) ?? [];
  return amount ? parseFloat(amount) / (percent ? 100 : 1) : 1;
}

export function finishOf(style: CSSStyleDeclaration): { gain: number; saturation: number } {
  const filter = style.getPropertyValue("--lg-filter");
  if (filter.trim()) return { gain: amountOf(filter, "brightness"), saturation: amountOf(filter, "saturate") };
  const gain = parseFloat(style.getPropertyValue("--lg-gain"));
  const saturation = parseFloat(style.getPropertyValue("--lg-saturate"));
  return { gain: Number.isFinite(gain) ? gain : 1, saturation: Number.isFinite(saturation) ? saturation : 1.5 };
}

export function placed(media: Media, own: [number, number], style: CSSStyleDeclaration): DOMRect {
  const box = media.getBoundingClientRect();
  const fit = style.objectFit;
  if (fit === "fill" || !fit) return box;
  const across = box.width / own[0];
  const down = box.height / own[1];
  let scale = fit === "cover" ? Math.max(across, down) : fit === "contain" ? Math.min(across, down) : 1;
  if (fit === "none" || fit === "scale-down") {
    const laid = media.offsetWidth ? box.width / media.offsetWidth : 1;
    scale = fit === "none" ? laid : Math.min(laid, across, down);
  }
  const width = own[0] * scale;
  const height = own[1] * scale;
  const [x = "50%", y = "50%"] = style.objectPosition.split(" ");
  const along = (value: string, free: number, laid: number) =>
    value.endsWith("%") ? (free * parseFloat(value)) / 100 : (parseFloat(value) || 0) * laid;
  return new DOMRect(
    box.x + along(x, box.width - width, media.offsetWidth ? box.width / media.offsetWidth : 1),
    box.y + along(y, box.height - height, media.offsetHeight ? box.height / media.offsetHeight : 1),
    width,
    height,
  );
}

export function createLiquidPainter(media: Media) {
  const source = retain(media);
  let disposed = false;
  return {
    destroy() {
      if (!disposed) release(source);
      disposed = true;
    },
    draw(
      to: CanvasRenderingContext2D,
      at: DOMRect,
      geometry: LiquidGeometry,
      depth: number,
      style: CSSStyleDeclaration,
      now: number,
    ): boolean {
      const on = stage();
      if (disposed || !on || source.barred || !refresh(on, source, now)) return false;
      const own = natural(media);
      if (!own) return false;
      const box = placed(media, own, getComputedStyle(media));
      if (!box.width || !box.height || !at.width || !at.height) return false;
      const { gl, at: set } = on;
      const { width, height } = to.canvas;
      const sx = width / at.width,
        sy = height / at.height;
      const control = materialOf(style);
      const bend = Number.isFinite(control.bend) ? control.bend : 0.28;
      const scale = Math.min(sx, sy);
      const opacity = scalar(style, "--tg-opacity", 0.22);
      const texels = Math.max(source.width / (box.width * sx), source.height / (box.height * sy));
      const blur = (control.frost || 0) * Math.min(depth / 28, scale) * (0.08 + opacity * 0.45);
      begin(on, width, height, source);
      gl.uniform1i(set.primitive, primitives[geometry.kind]);
      gl.uniform4fv(set.shapeData, geometry.values);
      gl.uniform1i(set.count, 0);
      gl.uniform2f(set.size, width, height);
      gl.uniform2f(set.span, box.width * sx, box.height * sy);
      gl.uniform2f(set.origin, (at.x - box.x) * sx, (at.y - box.y) * sy);
      gl.uniform1f(set.finest, Math.log2(Math.max(1e-3, texels)));
      gl.uniform1f(set.soft, Math.log2(Math.max(1, 2.5 * blur)));
      gl.uniform1f(set.depth, depth);
      gl.uniform1f(set.bend, bend * depth * 2.5);
      gl.uniform1f(set.split, 0.8 * (control.split || 0));
      gl.uniform1f(set.zoom, 1);
      gl.uniform1f(set.curvature, scalar(style, "--tg-curvature", 1));
      gl.uniform1f(set.diffusion, scalar(style, "--tg-diffusion", 0));
      gl.uniform1f(set.gain, 1);
      gl.uniform1f(set.saturation, 1);
      gl.uniform3f(set.contact, 0.5, 0.5, 0);
      gl.uniform3f(set.light, 1.5 * scale, control.shine || 0, scalar(style, "--tg-adaptive", 0));
      gl.uniform4f(set.tint, ...parseColour(style.color));
      present(on, to, width, height);
      return true;
    },
  };
}
