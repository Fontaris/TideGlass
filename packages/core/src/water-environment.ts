import { placed } from "./optics";

type Backdrop = HTMLImageElement | HTMLCanvasElement;
interface Cache {
  context: CanvasRenderingContext2D;
  pixels?: ImageData;
  revision?: number;
}
const environments = new WeakMap<Backdrop, Cache>();
const size = 80;
function invalidate(event: Event) {
  environments.delete(event.currentTarget as HTMLImageElement);
}
function miniature(source: Backdrop, now: number) {
  let item = environments.get(source);
  if (!item) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const context = tile.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    item = { context };
    environments.set(source, item);
    if (source instanceof HTMLImageElement) source.addEventListener("load", invalidate, { once: true });
  }
  const revision = source instanceof HTMLImageElement ? 0 : now;
  if (item.revision !== revision) {
    const ctx = item.context;
    try {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(source, 0, 0, size, size);
      item.pixels = ctx.getImageData(0, 0, size, size);
      item.revision = revision;
    } catch {
      environments.delete(source);
      return;
    }
  }
  return item.pixels;
}

export interface WaterEnvironment {
  pixels: ImageData;
  left: number;
  top: number;
  dx: number;
  dy: number;
  reachX: number;
  reachY: number;
}

export function waterEnvironment(
  source: HTMLElement | null,
  rect: DOMRect,
  width: number,
  height: number,
  now: number,
): WaterEnvironment | undefined {
  if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) return;
  const img = source instanceof HTMLImageElement;
  const box = placed(
    source,
    img ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height],
    getComputedStyle(source),
  );
  if (!box.width || !box.height) return;
  const pixels = miniature(source, now);
  if (!pixels) return;
  const sx = pixels.width / box.width,
    sy = pixels.height / box.height;
  const reach = 0.29 * Math.min(box.width, box.height);
  return {
    pixels,
    left: (rect.left - box.left) * sx - 0.5,
    top: (rect.top - box.top) * sy - 0.5,
    dx: (rect.width * sx) / width,
    dy: (rect.height * sy) / height,
    reachX: reach * sx,
    reachY: reach * sy,
  };
}
