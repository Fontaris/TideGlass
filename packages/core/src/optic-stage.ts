import { FRAGMENT, UNIFORMS } from "./glass-shader";

const MEDIA = /^(IMG|VIDEO|CANVAS)$/;

export type Media = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

const VERTEX = `#version 300 es
out vec2 st;
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  st = vec2(corner.x + 1.0, 1.0 - corner.y) * 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

export interface Stage {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  largest: number;
  pen: CanvasRenderingContext2D;
}

let shared: Stage | null | undefined;
let losses = 0;
let made = 0;

export function stage(): Stage | null {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof document === "undefined") return null;
  try {
    shared = build();
  } catch {}
  return shared;
}

function build(): Stage | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext?.("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
  });
  const pen = document.createElement("canvas").getContext?.("2d", { willReadFrequently: true });
  if (!gl || !pen) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, "under"), 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.SCISSOR_TEST);
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      if (document.visibilityState !== "hidden") losses = performance.now() - made > 10_000 ? 1 : losses + 1;
      shared = losses > 3 ? null : undefined;
      for (const source of sources.values()) source.texture = null;
    },
    { once: true },
  );
  made = performance.now();
  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.viewport(0, 0, 1, 1);
  gl.scissor(0, 0, 1, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  pen.drawImage(canvas, 0, 0);
  gl.deleteTexture(blank);
  const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Stage["at"];
  return { canvas, gl, at, largest: Math.min(Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096, 8192), pen };
}

interface Source {
  media: Media;
  texture: WebGLTexture | null;
  width: number;
  height: number;
  shows: unknown;
  frame: number;
  version: number;
  barred: boolean;
  shot?: number;
  lenses: Set<Drawn>;
  held: number;
  again: Set<() => void>;
  unwatch?: () => void;
  spare?: ReturnType<typeof setTimeout>;
}

const KEPT = 30_000;

const sources = new Map<Media, Source>();

export function retain(media: Media): Source {
  let source = sources.get(media);
  if (!source) {
    source = {
      media,
      texture: null,
      width: 0,
      height: 0,
      shows: undefined,
      frame: -1,
      version: 0,
      barred: false,
      lenses: new Set(),
      held: 0,
      again: new Set(),
    };
    sources.set(media, source);
  }
  if (!source.held++) {
    clearTimeout(source.spare);
    source.unwatch?.();
    watch(source);
  }
  return source;
}

export function release(from: Source): void {
  const { media } = from;
  if (--from.held > 0) return;
  from.spare = setTimeout(() => {
    if (from.held) return;
    from.unwatch?.();
    if (from.texture && shared) shared.gl.deleteTexture(from.texture);
    from.texture = null;
    if (sources.get(media) === from) sources.delete(media);
  }, KEPT);
}

export function natural(media: Media): [number, number] | null {
  const [width, height] =
    media instanceof HTMLImageElement
      ? [media.naturalWidth, media.naturalHeight]
      : media instanceof HTMLVideoElement
        ? [media.videoWidth, media.videoHeight]
        : [media.width, media.height];
  if (!width || !height) return null;
  if (media instanceof HTMLImageElement && !media.complete) return null;
  if (media instanceof HTMLVideoElement && media.readyState < 2) return null;
  return [width, height];
}

const showing = ({ media, shot }: Source, frame: number): unknown =>
  media instanceof HTMLImageElement
    ? decodedAs(media)
    : media instanceof HTMLVideoElement
      ? (shot ?? media.currentTime)
      : frame;

const decodes = new WeakMap<HTMLImageElement, { of: string; done: boolean }>();

function decodedAs(picture: HTMLImageElement): string {
  const of = picture.currentSrc || picture.src;
  if (typeof picture.decode !== "function") return of;
  let decode = decodes.get(picture);
  if (decode?.of !== of) {
    const made = { of, done: false };
    decodes.set(picture, (decode = made));
    const settle = () => void (made.done = true);
    picture.decode().then(settle, settle);
  }
  return decode.done ? of : `${of} `;
}

function watch(source: Source): void {
  const video = source.media;
  if (video instanceof HTMLCanvasElement) return;
  const loaded = () => {
    if (!source.barred) return;
    source.barred = false;
    const again = [...source.again];
    source.again.clear();
    for (const draw of again) draw();
  };
  const event = video instanceof HTMLVideoElement ? "loadeddata" : "load";
  video.addEventListener(event, loaded);
  source.unwatch = () => video.removeEventListener(event, loaded);
  if (!(video instanceof HTMLVideoElement) || !video.requestVideoFrameCallback) return;
  source.shot = 0;
  const next = () => {
    if (!source.held) return;
    source.shot!++;
    video.requestVideoFrameCallback(next);
  };
  video.requestVideoFrameCallback(next);
}

export function refresh(on: Stage, source: Source, frame: number): boolean {
  if (source.barred) return false;
  const now = document.timeline?.currentTime;
  if (typeof now === "number") frame = now;
  if (source.frame === frame) return !!source.texture;
  source.frame = frame;
  const { media } = source;
  if (!media.isConnected) return !!source.texture;
  if (media instanceof HTMLCanvasElement) painted = true;
  const own = natural(media);
  if (!own) return !!source.texture;
  const shows = showing(source, frame);
  if (source.texture && shows === source.shows) return true;
  const { gl } = on;
  if (!source.texture) {
    source.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, source.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  } else gl.bindTexture(gl.TEXTURE_2D, source.texture);
  try {
    const fits = Math.min(1, on.largest / own[0], on.largest / own[1]);
    if (fits < 1) {
      const paper = on.pen.canvas;
      paper.width = Math.floor(own[0] * fits);
      paper.height = Math.floor(own[1] * fits);
      on.pen.drawImage(media, 0, 0, paper.width, paper.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
      [source.width, source.height] = [paper.width, paper.height];
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media);
      [source.width, source.height] = own;
    }
  } catch {
    source.barred = true;
    gl.deleteTexture(source.texture);
    source.texture = null;
    for (const lens of source.lenses) lens.bar();
    return false;
  }
  gl.generateMipmap(gl.TEXTURE_2D);
  source.shows = shows;
  source.version++;
  return true;
}

export interface Drawn {
  draw(on: Stage, frame: number): void;
  bar(lost?: boolean): void;
}

const lenses = new Set<Drawn>();
let ticking = 0;
export let frames = 0;
let painted = false;
const LATER = -1;
let after: MessageChannel | undefined;
function later(): void {
  if (!after) {
    after = new MessageChannel();
    after.port1.onmessage = () => {
      if (ticking === LATER) ticking = lenses.size ? requestAnimationFrame(tick) : 0;
    };
  }
  ticking = LATER;
  after.port2.postMessage(0);
}

function tick(): void {
  frames++;
  painted = false;
  const on = stage();
  if (on) {
    for (const lens of lenses) lens.draw(on, frames);
  } else {
    for (const lens of [...lenses]) lens.bar(true);
    lenses.clear();
  }
  if (!lenses.size) ticking = 0;
  else if (painted && typeof MessageChannel !== "undefined") later();
  else ticking = requestAnimationFrame(tick);
}

const colours = new Map<string, [number, number, number, number]>();
let swatch: CanvasRenderingContext2D | null | undefined;

export function parseColour(colour: string): [number, number, number, number] {
  let parsed = colours.get(colour);
  if (parsed) return parsed;
  if (swatch === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    swatch = canvas.getContext("2d", { willReadFrequently: true });
  }
  const pen = swatch;
  if (!pen) return [0, 0, 0, 0];
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = "#0000";
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = pen.getImageData(0, 0, 1, 1).data;
  parsed = [r / 255, g / 255, b / 255, a / 255];
  if (colours.size > 64) colours.clear();
  colours.set(colour, parsed);
  return parsed;
}

export function begin(on: Stage, width: number, height: number, backing: Source | null) {
  const { gl, at: set } = on;
  const roomy = (side: number) => Math.ceil((side * 1.25) / 64) * 64;
  if (on.canvas.width < width) on.canvas.width = roomy(width);
  if (on.canvas.height < height) on.canvas.height = roomy(height);
  gl.viewport(0, 0, width, height);
  gl.scissor(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, backing?.texture ?? null);
  gl.uniform1f(set.backed, backing ? 1 : 0);
  gl.uniform1i(set.waveCount, 0);
}

export function present(on: Stage, to: CanvasRenderingContext2D, width: number, height: number) {
  const { gl } = on;
  const canvas = to.canvas;
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  } else to.clearRect(0, 0, width, height);
  to.drawImage(on.canvas, 0, on.canvas.height - height, width, height, 0, 0, width, height);
}

export const drawsWhole = (source: HTMLElement): source is Media => MEDIA.test(source.tagName) && !!stage();

export const drawsGlass = (): boolean => !!stage();

export function startDrawing(lens: Drawn): void {
  const on = stage();
  if (!on) return;
  lenses.add(lens);
  lens.draw(on, frames);
  ticking ||= requestAnimationFrame(tick);
}

export function stopDrawing(lens: Drawn): void {
  lenses.delete(lens);
}
