import { refractsBackdrop } from "./backdrop";
import { clamp, edgeOf, shapeOf, type Edge, type Shape } from "./lens";

const RIM_WIDTH = 1.22;
const EDGE_WIDTH = 0.5;

type Colour = readonly [number, number, number, number];

export function rimMap(
  { width, height, radius, exponent = 2 }: Shape,
  shine: number,
  density: number,
  edge: Colour = [0, 0, 0, 0],
): { columns: number; rows: number; data: Uint8ClampedArray } {
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Uint8ClampedArray(columns * rows * 4);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = clamp(radius, 0, Math.min(halfWidth, halfHeight));
  const half = 0.5 / density;
  const at: Edge = { distance: 0, x: 0, y: 0 };
  const band = 2 * RIM_WIDTH + 2 / density;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    const down = halfHeight - Math.abs(y);
    const inner = down > band ? halfWidth - Math.max(band, down < corner ? corner : 0) : 0;
    const from = inner > 0 ? Math.ceil(((halfWidth - inner) / width) * columns) : columns;
    const to = columns - from;
    for (let column = 0; column < columns; column++) {
      if (column === from && to > from) column = to;
      const x = ((column + 0.5) / columns) * width - halfWidth;
      edgeOf(x, y, halfWidth, halfHeight, corner, exponent, at);
      const depth = -at.distance;
      if (depth < -half || depth > 2 * RIM_WIDTH) continue;
      const nx = Math.sign(x) * at.x;
      const ny = Math.sign(y) * at.y;
      const facing = Math.abs(nx + ny);
      const along = Math.max(0, depth) / (RIM_WIDTH * Math.sqrt(Math.max(1, facing)));
      const cover = clamp((depth + half) * density, 0, 1);
      const lined = clamp((Math.min(EDGE_WIDTH, depth + half) - Math.max(0, depth - half)) * density, 0, 1);
      const light = along < 1 ? shine * Math.min(1, facing) ** 1.5 * (1 - along ** 1.5) * cover : 0;
      const line = edge[3] * lined * (1 - light);
      const alpha = light + line;
      if (alpha <= 0) continue;
      const i = (row * columns + column) * 4;
      for (let channel = 0; channel < 3; channel++)
        data[i + channel] = Math.round((255 * light + edge[channel]! * line) / alpha);
      data[i + 3] = Math.round(255 * alpha);
    }
  }
  return { columns, rows, data };
}

function parseColour(context: CanvasRenderingContext2D, colour: string): Colour {
  context.fillStyle = "#0000";
  context.fillStyle = colour;
  const value = String(context.fillStyle);
  if (value.startsWith("#")) {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
    return [r!, g!, b!, 1];
  }
  const [r = 0, g = 0, b = 0, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b, a];
}

const GLOW = 0.31;
const GLOW_FALL = 2.1;
const GLOW_REACH = 7;

export function alongRimMap(
  { width, height, radius, exponent = 2 }: Shape,
  shine: number,
  density: number,
): { columns: number; rows: number; data: Uint8ClampedArray } {
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Uint8ClampedArray(columns * rows * 4);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = clamp(radius, 0, Math.min(halfWidth, halfHeight));
  const half = 0.5 / density;
  const at: Edge = { distance: 0, x: 0, y: 0 };
  const band = GLOW_REACH + 2 / density;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    if (halfHeight - Math.abs(y) > band) continue;
    for (let column = 0; column < columns; column++) {
      const x = ((column + 0.5) / columns) * width - halfWidth;
      edgeOf(x, y, halfWidth, halfHeight, corner, exponent, at);
      const depth = -at.distance;
      if (depth < -half || depth > GLOW_REACH) continue;
      const facing = at.y;
      if (facing <= 0) continue;
      const inside = Math.max(0, depth);
      const along = inside / RIM_WIDTH;
      const line = along < 1 ? 1 - along ** 1.5 : 0;
      const glow = GLOW * Math.exp(-inside / GLOW_FALL) * (1 - inside / GLOW_REACH);
      const alpha = shine * facing ** 3 * Math.max(line, glow) * clamp((depth + half) * density, 0, 1);
      if (alpha <= 0) continue;
      const i = (row * columns + column) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * alpha);
    }
  }
  return { columns, rows, data };
}

const rims = new Map<string, string>();
let palette: CanvasRenderingContext2D | null | undefined;

function rimPicture(shape: Shape, shine: number, edge: Colour | null, density: number): string | undefined {
  const key = [shape.width, shape.height, shape.radius, shape.exponent ?? 2, shine, edge ?? "along", density].join("|");
  let url = rims.get(key);
  if (!url) {
    const { columns, rows, data } = edge ? rimMap(shape, shine, density, edge) : alongRimMap(shape, shine, density);
    const canvas = document.createElement("canvas");
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const image = context.createImageData(columns, rows);
    image.data.set(data);
    context.putImageData(image, 0, 0);
    url = canvas.toDataURL();
    rims.set(key, url);
  }
  return url;
}

const PAST = 3;
const BETWEEN = 2;

function slicedRim(shape: Shape, shine: number, edge: Colour | null, density: number): string | undefined {
  const corner = clamp(shape.radius, 0, Math.min(shape.width, shape.height) / 2);
  const past = edge ? PAST : GLOW_REACH;
  const most = 2 * (corner + past) + BETWEEN;
  const wide = shape.width > most;
  const tall = shape.height > most;
  if (!wide && !tall) return rimPicture(shape, shine, edge, density);
  const tile = {
    ...shape,
    width: wide ? Math.ceil(most) : shape.width,
    height: tall ? Math.ceil(most) : shape.height,
    radius: corner,
  };
  const picture = rimPicture(tile, shine, edge, density);
  if (!picture) return;
  const along = (
    size: number,
    tiled: number,
    stretched: boolean,
  ): [at: number, length: number, from: number, of: number][] => {
    const end = stretched ? (tiled - BETWEEN) / 2 : size / 2;
    const pieces: [number, number, number, number][] = [
      [0, end, 0, end],
      [size - end, end, tiled - end, end],
    ];
    if (stretched) pieces.push([end, size - 2 * end, end, BETWEEN]);
    return pieces;
  };
  let pieces = "";
  for (const [x, width, fromX, ofX] of along(shape.width, tile.width, wide)) {
    for (const [y, height, fromY, ofY] of along(shape.height, tile.height, tall)) {
      pieces += `<svg x='${x}' y='${y}' width='${width}' height='${height}' viewBox='${fromX} ${fromY} ${ofX} ${ofY}' preserveAspectRatio='none'><use href='#tile'/></svg>`;
    }
  }
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='${shape.width}' height='${shape.height}'>` +
        `<defs><image id='tile' width='${tile.width}' height='${tile.height}' preserveAspectRatio='none' href='${picture}'/></defs>${pieces}</svg>`,
    )
  );
}

const loaded = new Map<string, HTMLImageElement>();
const awaited = new WeakMap<HTMLElement, string>();
const KEPT = 96;

function swapRim(element: HTMLElement, url: string): void {
  const swap = () => {
    if (awaited.get(element) !== url) return;
    awaited.delete(element);
    if (element.hasAttribute("data-rim")) element.style.setProperty("--lg-rim", `url("${url}")`);
  };
  awaited.set(element, url);
  if (element.style.getPropertyValue("--lg-rim") === `url("${url}")`) return swap();
  let picture = loaded.get(url);
  loaded.delete(url);
  loaded.set(url, (picture ??= Object.assign(new Image(), { src: url })));
  if (loaded.size > KEPT) loaded.delete(loaded.keys().next().value!);
  if (picture.complete) return swap();
  (picture.decode?.() ?? Promise.reject()).then(swap, swap);
}

export function paintRim(element: HTMLElement, moving = false, kept = false): void {
  const style = getComputedStyle(element);
  const tuned = parseFloat(style.getPropertyValue("--lg-rim-shine"));
  const edgeColour = style.getPropertyValue("--lg-edge").trim() || "transparent";
  if ((tuned === 0 || element.dataset.drawn === "whole") && edgeColour === "transparent") {
    awaited.delete(element);
    if (element.style.getPropertyValue("--lg-rim") !== "none") element.style.setProperty("--lg-rim", "none");
    if (!element.hasAttribute("data-rim")) element.setAttribute("data-rim", "");
    return;
  }
  const shape = shapeOf(element, style);
  palette ??= document.createElement("canvas").getContext("2d");
  if (!shape || !palette) return;
  const shine = Number.isFinite(tuned) ? clamp(tuned, 0, 1) : 0.13;
  const edge = style.getPropertyValue("--lg-rim-lit").trim() === "along" ? null : parseColour(palette, edgeColour);
  const density = Math.min(devicePixelRatio || 1, 3);
  const url = (moving ? slicedRim : rimPicture)(shape, shine, edge, density);
  if (!url) return;
  if (kept && element.hasAttribute("data-rim") && !refractsBackdrop()) return swapRim(element, url);
  awaited.delete(element);
  element.style.setProperty("--lg-rim", `url("${url}")`);
  element.setAttribute("data-rim", "");
}

export function rimless(element: HTMLElement): void {
  if (!element.hasAttribute("data-rim")) paintRim(element);
}
