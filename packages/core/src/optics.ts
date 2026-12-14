import { surfaceWaves } from "./surface-waves";
import { lensContact } from "./optical-profile";
import { mask, outline, shapeOf, whenIdle, type Lens, type LensOptions, type Shape } from "./lens";
import { placed } from "./optic-media";
import {
  begin,
  frames,
  natural,
  parseColour,
  present,
  refresh,
  release,
  retain,
  stage,
  startDrawing,
  stopDrawing,
  type Drawn,
  type Media,
  type Stage,
} from "./optic-stage";
import { readOpticMaterial, type Optic } from "./optic-material";

export { drawsGlass, drawsWhole, parseColour } from "./optic-stage";
export { createLiquidPainter, finishOf, placed } from "./optic-media";
export type { Optic } from "./optic-material";

const hole = (shape: Shape) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${shape.width} ${shape.height}' preserveAspectRatio='none'>${
      shape.exponent
        ? `<path d='${outline(shape)}'/>`
        : `<rect width='${shape.width}' height='${shape.height}' rx='${shape.radius}'/>`
    }</svg>`,
  )}")`;

export function createOpticLens(
  glass: HTMLElement,
  media: Media | null,
  options: LensOptions,
  optic: Optic = {},
): Lens {
  const { layers, replaces, tune, instead, glyph } = optic;
  const useFilm = !!glyph || (!!tune && !glass.hasAttribute("data-tg-optic-thumb"));
  let film: CSSStyleDeclaration | undefined;
  let lettering: { texture: WebGLTexture; stage: Stage; key: string; depth: number } | undefined;
  function freeLettering() {
    if (lettering) lettering.stage.gl.deleteTexture(lettering.texture);
    lettering = undefined;
  }
  function fitLettering(on: Stage, shape: Shape) {
    if (!glyph) return;
    const density = Math.min(
      2,
      Math.sqrt(520000 / (shape.width * shape.height)),
      on.largest / Math.max(shape.width, shape.height),
    );
    const w = Math.max(1, Math.round(shape.width * density));
    const h = Math.max(1, Math.round(shape.height * density));
    const key = w + "x" + h;
    if (lettering?.stage === on && lettering.key === key) return;
    freeLettering();
    const map = glyph(w, h);
    if (!map) return;
    const { gl } = on;
    const texture = gl.createTexture();
    if (!texture) return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.pixels);
    gl.activeTexture(gl.TEXTURE0);
    lettering = { texture, stage: on, key, depth: map.radius / density };
  }
  let other: Lens | null = null;
  const layer = document.createElement("i");
  layer.className = "lg-drawn";
  layer.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  const to = canvas.getContext("2d");
  layer.append(canvas);

  const from = media ? retain(media) : null;
  const ready = whenIdle(() => {
    if (gone || matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)").matches) return;
    const on = stage();
    if (on && from && !from.texture && media instanceof HTMLImageElement) refresh(on, from, frames);
  });
  const boxes = new Float32Array(16);
  const rounds = new Float32Array(4);
  const curves = new Float32Array(4);
  const paints = new Float32Array(16);

  let active = false;
  let gone = false;
  let shape: Shape | null = null;
  const { contact, destroy: stopContact } = lensContact(glass);
  let profile: ReturnType<typeof readOpticMaterial> | undefined;
  let last = "";
  let cut = "";
  let masked = "";
  let style: CSSStyleDeclaration | null = null;
  let fit: CSSStyleDeclaration | null = null;

  const read = () => {
    style = getComputedStyle(glass);
    fit = media ? getComputedStyle(media) : null;
    shape = shapeOf(glass, style);
    if (!shape) return;
    const previous = profile?.signature;
    profile = readOpticMaterial(glass, style, shape, options, tune);
    if (profile.signature === previous) return;
    cut = replaces ? hole(shape) : "";
    last = "";
    masked = "";
  };

  const show = (on: boolean) => {
    if (on) {
      if (layer.parentNode !== glass) glass.prepend(layer);
    } else {
      layer.remove();
      glass.removeAttribute("data-drawn");
    }
  };

  const retry = () => {
    if (gone || !other) return;
    other.setActive(false);
    other.destroy();
    other = null;
    if (!active) return;
    active = false;
    lens.setActive(true);
  };

  const drawn: Drawn = {
    bar(lost) {
      if (layers && !lost) return;
      show(false);
      if (replaces) mask(replaces);
      masked = "";
      from?.lenses.delete(drawn);
      stopDrawing(drawn);
      if (other || !instead) return;
      other = instead();
      if (!lost) from?.again.add(retry);
      if (active) other.setActive(true);
    },
    draw(on, frame) {
      if (!to || !shape || !style) return;
      if (glass.offsetWidth !== shape.width || glass.offsetHeight !== shape.height) {
        read();
        if (!shape) return;
      }
      if (!profile) return;
      const {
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
      } = profile;
      const at = glass.getBoundingClientRect();
      if (!at.width || !at.height || at.bottom < 0 || at.right < 0 || at.top > innerHeight || at.left > innerWidth)
        return;
      if (layer.checkVisibility?.() === false) return;
      const density = Math.min(glyph ? 2 : devicePixelRatio || 1, 2, Math.sqrt(720000 / (at.width * at.height)));
      let box = at;
      const backing = from && !(from.barred && layers) ? from : null;
      if (backing && media && fit) {
        if (!refresh(on, backing, frame)) return;
        const own = natural(media);
        if (!own) return;
        box = placed(media, own, fit);
        if (!box.width || !box.height) return;
      }
      if (layer.parentNode !== glass) show(true);

      if (replaces && !backing) {
        const behind = replaces.getBoundingClientRect();
        const unit = replaces.offsetWidth ? behind.width / replaces.offsetWidth : 1;
        const position = `${((at.x - behind.x) / unit).toFixed(2)}px ${((at.y - behind.y) / unit).toFixed(2)}px, 0 0`;
        const size = `${(at.width / unit).toFixed(2)}px ${(at.height / unit).toFixed(2)}px, 100% 100%`;
        if (position + size !== masked) {
          masked = position + size;
          mask(replaces, { image: `${cut}, linear-gradient(#000, #000)`, position, size });
        }
      }

      let count = 0;
      for (const each of layers?.() ?? []) {
        if (count === 4) break;
        const its = each.getBoundingClientRect();
        if (!its.width || !its.height) continue;
        const look = getComputedStyle(each);
        const [r, g, b, a] = parseColour(look.backgroundColor);
        const alpha = a * (parseFloat(look.opacity) || 0);
        if (alpha <= 0) continue;
        const grown = each.offsetWidth ? its.width / each.offsetWidth : 1;
        boxes.set(
          [
            (its.x + its.width / 2 - at.x) * density,
            (its.y + its.height / 2 - at.y) * density,
            (its.width / 2) * density,
            (its.height / 2) * density,
          ],
          count * 4,
        );
        const cornered = shapeOf(each, look);
        rounds[count] = (cornered?.radius ?? 0) * grown * density;
        curves[count] = cornered?.exponent ?? 2;
        paints.set([r, g, b, alpha], count * 4);
        count++;
      }
      if (glyph) {
        fitLettering(on, shape);
        if (!lettering) return show(false);
      }
      const waves = waveStrength ? surfaceWaves(glass, performance.now(), waveStrength) : undefined;
      const tint = useFilm ? (film ??= getComputedStyle(layer)).color : style.backgroundColor;
      const key = [
        (at.x - box.x).toFixed(2),
        (at.y - box.y).toFixed(2),
        at.width.toFixed(2),
        at.height.toFixed(2),
        box.width.toFixed(2),
        box.height.toFixed(2),
        density,
        profile.signature,
        contact.pressure,
        contact.pressure ? contact.x : 0,
        contact.pressure ? contact.y : 0,
        tint,
        backing?.version,
        waves,
        count,
        count
          ? boxes.subarray(0, count * 4).join() +
            rounds.subarray(0, count).join() +
            curves.subarray(0, count).join() +
            paints.subarray(0, count * 4).join()
          : "",
      ].join("|");
      if (key === last) return;
      last = key;

      const width = Math.round(at.width * density);
      const height = Math.round(at.height * density);
      const { gl, at: set } = on;
      const scale = (Math.min(at.width, at.height) / Math.min(shape.width, shape.height)) * density;
      const round = Math.min(Math.max(shape.radius, depth), Math.min(shape.width, shape.height) / 2);
      begin(on, width, height, backing);
      if (lettering) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, lettering.texture);
        gl.uniform1i(set.glyph, 1);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1i(set.primitive, lettering ? -1 : 0);
      gl.uniform1f(set.curvature, curvature);
      gl.uniform1f(set.diffusion, diffusion);
      gl.uniform1f(set.transmission, backing ? transmission : 1);
      gl.uniform3f(set.contact, contact.x, contact.y, contact.pressure);
      if (waves) {
        gl.uniform1i(set.waveCount, waves.length / 4);
        gl.uniform4fv(set.waves, waves);
      }
      gl.uniform1i(set.count, count);
      if (count) {
        gl.uniform4fv(set.boxes, boxes);
        gl.uniform1fv(set.rounds, rounds);
        gl.uniform1fv(set.curves, curves);
        gl.uniform4fv(set.paints, paints);
      }
      gl.uniform2f(set.size, width, height);
      gl.uniform1f(set.radius, shape.radius * scale);
      gl.uniform1f(set.curve, shape.exponent ?? 2);
      gl.uniform1f(set.turn, round * scale);
      const depthScale = lettering ? lettering.depth / Math.max(depth, 0.001) : 1;
      gl.uniform1f(set.depth, depth * scale * depthScale);
      gl.uniform1f(set.bend, bend * scale * depthScale);
      gl.uniform1f(set.split, 0.2 * dispersion);
      gl.uniform1f(set.zoom, zoom);
      gl.uniform2f(set.origin, (at.x - box.x) * density, (at.y - box.y) * density);
      gl.uniform2f(set.span, box.width * density, box.height * density);
      const texels = from ? Math.max(from.width / (box.width * density), from.height / (box.height * density)) : 1;
      gl.uniform1f(set.finest, Math.log2(Math.max(texels, 1e-3)));
      gl.uniform1f(set.soft, Math.log2(Math.max(1, 2.5 * blur * scale)));
      gl.uniform1f(set.saturation, saturation);
      gl.uniform1f(set.gain, gain);
      gl.uniform3f(set.light, 1.5 * density, highlight, adaptive);
      gl.uniform4f(set.tint, ...parseColour(tint));
      present(on, to, width, height);
      if (lettering) gl.uniform1i(set.glyph, 0);
      if (!glass.hasAttribute("data-drawn")) glass.setAttribute("data-drawn", "whole");
    },
  };

  const lens: Lens = {
    setActive(next) {
      if (next === active) return;
      active = next;
      if (instead && !other && (layers ? !stage() : from?.barred)) {
        other = instead();
        if (stage()) from?.again.add(retry);
      }
      if (other) return other.setActive(next);
      if (active) {
        if ((from?.barred && !layers) || !stage()) return;
        read();
        show(true);
        from?.lenses.add(drawn);
        startDrawing(drawn);
      } else {
        show(false);
        if (replaces) mask(replaces);
        masked = "";
        from?.lenses.delete(drawn);
        stopDrawing(drawn);
      }
    },
    update(amount) {
      other?.update(amount);
    },
    refit() {
      if (other) other.refit();
      else if (active) read();
    },
    destroy() {
      if (gone) return;
      gone = true;
      stopContact();
      freeLettering();
      ready();
      lens.setActive(false);
      other?.destroy();
      from?.again.delete(retry);
      if (from) release(from);
    },
  };
  return lens;
}
