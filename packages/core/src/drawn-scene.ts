import { dropTexture, texture, type Stage } from "./drawn-stage";
import { boxes, text, type Piece } from "./drawn-content";

interface Scene {
  source: HTMLElement;
  lenses: Set<Drawn>;
  pieces: Piece[];
  stale: boolean;
  version: number;
  measured: number;
  from: DOMRect;
  boxes: DOMRect[];
  key: string;
  whole: Whole | null;
  stop(): void;
}

interface Whole {
  texture: WebGLTexture;
  of: Stage;
  key: string;
  density: number;
  across: number;
  down: number;
}

const scenes = new Map<HTMLElement, Scene>();

export function scene(source: HTMLElement): Scene {
  const found = scenes.get(source);
  if (found) return found;
  const made: Scene = {
    source,
    lenses: new Set(),
    pieces: [],
    stale: true,
    version: 0,
    measured: -1,
    from: new DOMRect(),
    boxes: [],
    key: "",
    whole: null,
    stop() {},
  };
  const mark = () => {
    made.stale = true;
  };
  const observer = new MutationObserver((records) => {
    if (records.some((record) => !(record.target instanceof Element) || !record.target.closest(".lg-drawn"))) mark();
  });
  observer.observe(source, { subtree: true, childList: true, characterData: true, attributes: true });
  const resizes = new ResizeObserver(mark);
  resizes.observe(source);
  window.addEventListener("resize", mark);
  source.addEventListener("load", mark, true);
  document.fonts?.addEventListener?.("loadingdone", mark);
  const theme = new MutationObserver(mark);
  theme.observe(document.documentElement, { attributes: true });
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener?.("change", mark);
  made.stop = () => {
    theme.disconnect();
    scheme.removeEventListener?.("change", mark);
    observer.disconnect();
    resizes.disconnect();
    window.removeEventListener("resize", mark);
    source.removeEventListener("load", mark, true);
    document.fonts?.removeEventListener?.("loadingdone", mark);
    const { whole } = made;
    if (whole) dropTexture(whole.of, whole.texture);
    scenes.delete(source);
    made.whole = null;
  };
  scenes.set(source, made);
  return made;
}

function survey(made: Scene, pen: CanvasRenderingContext2D): void {
  made.stale = false;
  made.version++;
  const pieces: Piece[] = (made.pieces = []);
  const changed = () => {
    made.version++;
  };
  const visit = (element: Element, alpha: number) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || element.classList.contains("lg-drawn")) return;
    alpha *= parseFloat(style.opacity) || 0;
    if (alpha <= 0) return;
    const shown = style.visibility !== "hidden";
    if (shown) boxes(element, style, alpha, changed, pieces);
    if (element instanceof SVGSVGElement) return;
    for (const child of element.childNodes) {
      if (child instanceof Element) visit(child, alpha);
      else if (shown && child instanceof Text) text(child, element, style, alpha, pen, pieces);
    }
  };
  visit(made.source, 1);
}

export function measure(made: Scene, frame: number, pen: CanvasRenderingContext2D): void {
  if (made.measured === frame) return;
  made.measured = frame;
  if (made.stale) survey(made, pen);
  const from = (made.from = made.source.getBoundingClientRect());
  let key = `${made.version}`;
  made.boxes = made.pieces.map((piece) => {
    const box = piece.element.getBoundingClientRect();
    key += `|${(box.x - from.x).toFixed(2)},${(box.y - from.y).toFixed(2)},${box.width.toFixed(2)},${box.height.toFixed(2)}`;
    if (piece.live) key += `,${piece.live()}`;
    return box;
  });
  made.key = key;
}

function readable(media: CanvasImageSource): boolean {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const pen = probe.getContext("2d");
  try {
    pen!.drawImage(media, 0, 0, 1, 1);
    pen!.getImageData(0, 0, 1, 1);
    return true;
  } catch {
    return false;
  }
}

export function paintInto(
  on: Stage,
  made: Scene,
  target: WebGLTexture,
  left: number,
  top: number,
  density: number,
  across: number,
  down: number,
  near: DOMRect | null,
): boolean {
  const { gl, pen, paper } = on;
  const from = made.from;
  if (paper.width !== across || paper.height !== down) {
    paper.width = across;
    paper.height = down;
  }
  const paint = () => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, across, down);
    pen.setTransform(density, 0, 0, density, -left * density, -top * density);
    pen.save();
    pen.beginPath();
    pen.rect(from.x, from.y, from.width, from.height);
    pen.clip();
    made.pieces.forEach((piece, i) => {
      const box = made.boxes[i]!;
      if (near && (box.right < near.left || box.left > near.right || box.bottom < near.top || box.top > near.bottom))
        return;
      pen.globalAlpha = piece.alpha;
      piece.paint(pen, box);
    });
    pen.restore();
  };
  const upload = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, target);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
  };
  paint();
  try {
    upload();
    return true;
  } catch {
    for (const piece of made.pieces) if (piece.media && !piece.barred) piece.barred = !readable(piece.media);
    paper.width = across;
    paint();
    try {
      upload();
      return true;
    } catch {
      return false;
    }
  }
}

const WHOLE = 1 << 23;

export function paintWhole(on: Stage, made: Scene, density: number): Whole | null {
  const { width, height } = made.from;
  if (!width || !height || made.pieces.some((piece) => piece.live)) return null;
  const finest = Math.min(density, on.largest / Math.max(width, height), Math.sqrt(WHOLE / (width * height)));
  if (finest < Math.min(density, 2)) return null;
  const key = `${made.key}|${finest}`;
  let whole = made.whole;
  if (whole?.of === on && whole.key === key) return whole;
  if (whole?.of !== on)
    whole = made.whole = { texture: texture(on.gl), of: on, key: "", density: 0, across: 0, down: 0 };
  whole!.key = "";
  whole!.density = finest;
  whole!.across = Math.ceil(width * finest);
  whole!.down = Math.ceil(height * finest);
  if (!paintInto(on, made, whole!.texture, made.from.x, made.from.y, finest, whole!.across, whole!.down, null))
    return null;
  on.paper.width = on.paper.height = 0;
  whole!.key = key;
  return whole;
}

export interface Drawn {
  draw(frame: number): void;
}
