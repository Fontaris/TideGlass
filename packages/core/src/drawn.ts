import { boxUnits, lensField, shapeOf, tuning, type Lens, type LensOptions, type Shape } from "./lens";
import { finishOf } from "./optic-media";
import { dropTexture, stage, texture, type Stage, type Step } from "./drawn-stage";
import { scene, measure, paintInto, paintWhole, type Drawn } from "./drawn-scene";

export const drawsLens = (): boolean => boxUnits() && !!stage();

const lenses = new Set<Drawn>();
let ticking = 0;
let frames = 0;

function tick(): void {
  frames++;
  for (const lens of lenses) lens.draw(frames);
  ticking = lenses.size ? requestAnimationFrame(tick) : 0;
}

const fields = new Map<string, ReturnType<typeof lensField>>();

function parse(pen: CanvasRenderingContext2D, colour: string): [number, number, number, number] {
  pen.fillStyle = "#0000";
  pen.fillStyle = colour;
  const value = String(pen.fillStyle);
  if (value.startsWith("#")) {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16) / 255);
    return [r!, g!, b!, 1];
  }
  const [r = 0, g = 0, b = 0, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
  return [r / 255, g / 255, b / 255, a];
}

export function createDrawnLens(glass: HTMLElement, content: HTMLElement, options: LensOptions): Lens {
  const made = scene(content);
  const layer = document.createElement("i");
  layer.className = "lg-drawn";
  layer.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  const to = canvas.getContext("2d");
  layer.append(canvas);

  let active = false;
  let shape: Shape | null = null;
  let reach = 0;
  let dispersion = 0;
  let blur = 0;
  let fieldKey = "";
  let field: WebGLTexture | null = null;
  let fieldOf: Stage | null = null;
  let last = "";
  let was = "";

  const read = () => {
    const style = getComputedStyle(glass);
    shape = shapeOf(glass, style);
    if (!shape) return;
    ({ reach, dispersion } = tuning(style, shape, options));
    const frost = parseFloat(style.getPropertyValue("--lg-blur"));
    blur = Number.isFinite(frost) ? frost : 3;
    const density = Math.min(devicePixelRatio || 1, 2);
    const key = [shape.width, shape.height, shape.radius, shape.exponent ?? 2, density, JSON.stringify(options)].join(
      "|",
    );
    if (key !== fieldKey) field = null;
    fieldKey = key;
    const now = [key, reach, dispersion, blur].join("|");
    if (now === was) return;
    was = now;
    last = "";
  };

  const pull = (on: Stage): WebGLTexture => {
    if (field && fieldOf === on) return field;
    let drawn = fields.get(fieldKey);
    if (!drawn) {
      if (fields.size > 32) fields.clear();
      const density = Math.min(devicePixelRatio || 1, 2);
      fields.set(fieldKey, (drawn = lensField(shape!, options, density)));
    }
    const { gl } = on;
    gl.activeTexture(gl.TEXTURE1);
    field = texture(gl);
    fieldOf = on;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, drawn.columns, drawn.rows, 0, gl.RGBA, gl.FLOAT, drawn.data);
    return field;
  };

  const drawn: Drawn = {
    draw(frame) {
      const on = stage();
      if (!on || !to || !shape) return;
      if (layer.parentNode !== glass) glass.prepend(layer);
      const at = glass.getBoundingClientRect();
      if (!at.width || !at.height || at.bottom < 0 || at.right < 0 || at.top > innerHeight || at.left > innerWidth)
        return;
      measure(made, frame, on.pen);

      const density = Math.min(devicePixelRatio || 1, 3);
      const scale = Math.min(at.width, at.height) / Math.min(shape.width, shape.height);
      const pulled = (reach * scale) / 2;
      const frost = blur * scale;
      const margin = Math.ceil(pulled * (1 + 0.2 * dispersion)) + 1;
      const finished = getComputedStyle(glass);
      const tint = finished.backgroundColor;
      const { gain, saturation } = finishOf(finished);
      const from = made.from;
      const key = [
        (at.x - from.x).toFixed(2),
        (at.y - from.y).toFixed(2),
        at.width.toFixed(2),
        at.height.toFixed(2),
        density,
        pulled,
        dispersion,
        frost,
        tint,
        gain,
        saturation,
        fieldKey,
        made.key,
      ].join("|");
      if (key === last) return;
      last = key;

      const { gl, pen } = on;
      let under: WebGLTexture;
      let span: [number, number];
      let origin: [number, number];
      let finer = 1;
      const whole = paintWhole(on, made, density);
      if (whole) {
        under = whole.texture;
        span = [whole.across, whole.down];
        origin = [(at.x - from.x) * whole.density, (at.y - from.y) * whole.density];
        finer = whole.density / density;
      } else {
        const across = Math.ceil((at.width + 2 * margin) * density);
        const down = Math.ceil((at.height + 2 * margin) * density);
        const near = new DOMRect(at.x - margin, at.y - margin, at.width + 2 * margin, at.height + 2 * margin);
        if (!paintInto(on, made, on.under, near.x, near.y, density, across, down, near)) return;
        under = on.under;
        span = [across, down];
        origin = [margin * density, margin * density];
      }

      const width = Math.round(at.width * density);
      const height = Math.round(at.height * density);
      if (on.canvas.width < width || on.canvas.height < height) {
        on.canvas.width = Math.max(on.canvas.width, width);
        on.canvas.height = Math.max(on.canvas.height, height);
      }
      const sized = `${width}|${height}`;
      let steps = on.drawn.get(sized);
      if (!steps) {
        if (on.drawn.size >= 16) {
          for (const set of on.drawn.values()) for (const each of set) gl.deleteTexture(each);
          on.drawn.clear();
        }
        steps = [texture(gl), texture(gl), texture(gl)];
        for (const each of steps) {
          gl.bindTexture(gl.TEXTURE_2D, each);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        on.drawn.set(sized, steps);
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pull(on));
      gl.activeTexture(gl.TEXTURE0);
      gl.viewport(0, 0, width, height);
      gl.scissor(0, 0, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, on.frame);
      let seen = under;
      const into = (step: Step, target: WebGLTexture) => {
        gl.useProgram(step.program);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
        gl.bindTexture(gl.TEXTURE_2D, seen);
        seen = target;
        return step.at;
      };
      const bent = into(on.bend, steps[0]);
      gl.uniform2f(bent.size!, width, height);
      gl.uniform2f(bent.window!, ...span);
      gl.uniform2f(bent.origin!, ...origin);
      gl.uniform1f(bent.scale!, finer);
      gl.uniform1f(bent.reach!, pulled * density);
      gl.uniform1f(bent.split!, dispersion);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const deviation = frost * density;
      if (deviation >= 0.2) {
        gl.uniform2f(into(on.soften, steps[1]).stride!, deviation / width, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.uniform2f(into(on.soften, steps[2]).stride!, 0, deviation / height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(on.finish.program);
      gl.bindTexture(gl.TEXTURE_2D, seen);
      gl.uniform1f(on.finish.at.saturation!, saturation);
      gl.uniform1f(on.finish.at.gain!, gain);
      gl.uniform4f(on.finish.at.tint!, ...parse(pen, tint));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      } else to.clearRect(0, 0, width, height);
      to.drawImage(on.canvas, 0, on.canvas.height - height, width, height, 0, 0, width, height);
    },
  };

  const lens: Lens = {
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        read();
        glass.prepend(layer);
        glass.setAttribute("data-drawn", "");
        made.lenses.add(drawn);
        lenses.add(drawn);
        drawn.draw(frames);
        ticking ||= requestAnimationFrame(tick);
      } else {
        layer.remove();
        glass.removeAttribute("data-drawn");
        made.lenses.delete(drawn);
        lenses.delete(drawn);
      }
    },
    update() {},
    refit() {
      if (active) read();
    },
    destroy() {
      lens.setActive(false);
      if (field && fieldOf) dropTexture(fieldOf, field);
      field = null;
      if (made.lenses.size) return;
      made.stop();
    },
  };
  return lens;
}
