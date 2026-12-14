import type { GlyphField } from "./glyph-field";
import { materialOf, scalar } from "./material";
import { depthOf, flat, tuning, type Lens, type LensOptions, type Shape } from "./lens";
import { finishOf } from "./optic-media";

export function bevel(style: CSSStyleDeclaration, shape: Shape, options: LensOptions): number {
  const share = parseFloat(style.getPropertyValue("--lg-glass-depth"));
  return Number.isFinite(share)
    ? (Math.max(0, Math.min(1, share)) * Math.min(shape.width, shape.height)) / 2
    : depthOf(shape, options);
}

export interface Optic {
  glyph?: (width: number, height: number) => GlyphField | null;
  layers?: () => readonly HTMLElement[];
  replaces?: HTMLElement;
  tune?: {
    depth: number;
    bend: number;
    dispersion: number;
    blur: number;
    zoom?: number;
    saturate?: number;
    rim?: number;
  };
  instead?: () => Lens;
}

export function readOpticMaterial(
  glass: HTMLElement,
  style: CSSStyleDeclaration,
  shape: Shape,
  options: LensOptions,
  tune: Optic["tune"],
) {
  let depth: number, bend: number, dispersion: number, blur: number;
  let saturation: number, gain: number, zoom: number;
  const controls = materialOf(style);
  const curvature = scalar(style, "--tg-curvature", 1);
  const diffusion = scalar(style, "--tg-diffusion", 0);
  const transmission = scalar(style, "--tg-track-opacity", 1);
  const adaptive = scalar(style, "--tg-adaptive", 0);
  const waveStrength =
    glass.matches(".tg-ripple,[data-tg-waves]") && !flat(glass) ? scalar(style, "--tg-bend", 0.32) : 0;
  const highlight = Number.isFinite(controls.shine) ? controls.shine : (tune?.rim ?? 0);
  if (tune) {
    depth = (tune.depth * Math.min(shape.width, shape.height)) / 2;
    const bends = !flat(glass);
    bend = bends ? tune.bend * depth : 0;
    ({ dispersion, blur } = tune);
    saturation = tune.saturate ?? 1.5;
    gain = 1;
    zoom = bends ? (tune.zoom ?? 1) : 1;
    if (Number.isFinite(controls.bend)) {
      const strength = bends ? controls.bend : 0;
      const isSwitch = options.strengthProperty === "--lg-switch-bend";
      bend = strength * depth * (isSwitch ? 3.6 : 5);
      zoom = isSwitch ? 1 - 0.42 * (1 - Math.exp(-strength * 6)) : 1 + strength * 0.44;
    }
    if (Number.isFinite(controls.split)) dispersion = controls.split * 4;
    if (Number.isFinite(controls.frost)) blur = Math.min(4, controls.frost * 0.16);
  } else {
    depth = bevel(style, shape, options);
    const tuned = tuning(style, shape, options);
    bend = (tuned.reach / Math.max(depthOf(shape, options), 0.001)) * depth * 0.5;
    dispersion = tuned.dispersion;
    const frost = parseFloat(style.getPropertyValue("--lg-blur"));
    blur = Number.isFinite(frost) ? frost : 3;
    ({ gain, saturation } = finishOf(style));
    const grown = parseFloat(style.getPropertyValue("--lg-glass-zoom"));
    zoom = Number.isFinite(grown) ? Math.max(0.25, Math.min(8, grown)) : 1;
  }
  const profile = {
    depth,
    bend,
    dispersion,
    blur,
    saturation,
    gain,
    zoom,
    highlight,
    curvature,
    diffusion,
    transmission,
    adaptive,
    waveStrength,
  };
  const signature = [shape.width, shape.height, shape.radius, shape.exponent ?? 2, ...Object.values(profile)].join("|");
  return { ...profile, signature };
}
