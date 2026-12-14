const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface Piece {
  element: Element;
  alpha: number;
  paint(pen: CanvasRenderingContext2D, box: DOMRect): void;
  live?: () => unknown;
  media?: CanvasImageSource;
  barred?: boolean;
}

const percent = (value: string | undefined, fallback: number) =>
  value?.endsWith("%")
    ? parseFloat(value) / 100
    : value === "left" || value === "top"
      ? 0
      : value === "right" || value === "bottom"
        ? 1
        : fallback;

function rounded(pen: CanvasRenderingContext2D, box: DOMRect, radius: number): void {
  pen.beginPath();
  if (radius > 0 && pen.roundRect)
    pen.roundRect(box.x, box.y, box.width, box.height, Math.min(radius, box.width / 2, box.height / 2));
  else pen.rect(box.x, box.y, box.width, box.height);
}

function place(
  pen: CanvasRenderingContext2D,
  media: CanvasImageSource,
  across: number,
  down: number,
  box: DOMRect,
  fit: string,
  position: string,
  radius: number,
): void {
  if (!across || !down || !box.width || !box.height) return;
  let width = box.width;
  let height = box.height;
  const cover = Math.max(box.width / across, box.height / down);
  const contain = Math.min(box.width / across, box.height / down);
  const scale =
    fit === "cover"
      ? cover
      : fit === "contain"
        ? contain
        : fit === "scale-down"
          ? Math.min(1, contain)
          : fit === "none"
            ? 1
            : 0;
  if (scale) {
    width = across * scale;
    height = down * scale;
  }
  const [x, y] = position.split(" ");
  pen.save();
  rounded(pen, box, radius);
  pen.clip();
  pen.drawImage(
    media,
    box.x + (box.width - width) * percent(x, 0.5),
    box.y + (box.height - height) * percent(y, 0.5),
    width,
    height,
  );
  pen.restore();
}

function split(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === "(") depth++;
    else if (list[i] === ")") depth--;
    else if (list[i] === "," && !depth) {
      parts.push(list.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(list.slice(from).trim());
  return parts;
}

const SIDES: Record<string, number> = { top: 0, right: 90, bottom: 180, left: 270 };

function gradient(pen: CanvasRenderingContext2D, value: string, box: DOMRect): CanvasGradient | null {
  const inner = /^linear-gradient\((.*)\)$/s.exec(value)?.[1];
  if (!inner) return null;
  const stops = split(inner);
  let angle = 180;
  const first = stops[0]!;
  if (/^-?[\d.]+deg$/.test(first)) {
    angle = parseFloat(first);
    stops.shift();
  } else if (first.startsWith("to ")) {
    const [a, b] = first.slice(3).split(" ");
    if (b === undefined) angle = SIDES[a!] ?? 180;
    else {
      const across = a === "left" || b === "left" ? -1 : 1;
      const up = a === "top" || b === "top" ? 1 : -1;
      angle = (Math.atan2(across * box.height, up * box.width) * 180) / Math.PI;
    }
    stops.shift();
  }
  const radians = (angle * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const half = (Math.abs(box.width * dx) + Math.abs(box.height * dy)) / 2;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const made = pen.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
  const placed = stops.map((stop) => {
    const at = /^(.*?)\s+(-?[\d.]+)(%|px)$/.exec(stop);
    return at
      ? { colour: at[1]!, at: at[3] === "%" ? parseFloat(at[2]!) / 100 : parseFloat(at[2]!) / (2 * half) }
      : { colour: stop, at: NaN };
  });
  if (placed.length < 2) return null;
  if (Number.isNaN(placed[0]!.at)) placed[0]!.at = 0;
  if (Number.isNaN(placed.at(-1)!.at)) placed.at(-1)!.at = 1;
  for (let i = 1; i < placed.length; i++) {
    if (!Number.isNaN(placed[i]!.at)) continue;
    let next = i;
    while (Number.isNaN(placed[next]!.at)) next++;
    for (let k = i; k < next; k++)
      placed[k]!.at = placed[i - 1]!.at + ((placed[next]!.at - placed[i - 1]!.at) * (k - i + 1)) / (next - i + 1);
  }
  try {
    let last = 0;
    for (const stop of placed) made.addColorStop((last = clamp(Math.max(stop.at, last), 0, 1)), stop.colour);
  } catch {
    return null;
  }
  return made;
}

const images = new Map<string, HTMLImageElement>();

function image(url: string, loaded: () => void): HTMLImageElement {
  let made = images.get(url);
  if (!made) {
    made = new Image();
    made.crossOrigin = "anonymous";
    made.src = url;
    images.set(url, made);
  }
  if (!made.complete) made.addEventListener("load", loaded, { once: true });
  return made;
}

const INKED = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
];

function drawing(element: SVGSVGElement, style: CSSStyleDeclaration): string {
  const copy = element.cloneNode(true) as SVGSVGElement;
  const originals = [element, ...element.querySelectorAll<SVGElement>("*")];
  const copies = [copy, ...copy.querySelectorAll<SVGElement>("*")];
  originals.forEach((original, i) => {
    const look = original === element ? style : getComputedStyle(original);
    for (const name of INKED) copies[i]!.style.setProperty(name, look.getPropertyValue(name));
  });
  const box = element.getBoundingClientRect();
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(box.width || 1));
  copy.setAttribute("height", String(box.height || 1));
  for (const name of ["width", "height", "transform", "translate", "rotate", "scale"]) copy.style.removeProperty(name);
  copy.style.color = style.color;
  return `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}

const transparent = (colour: string) => colour === "transparent" || /,\s*0\)$|\/\s*0\)$/.test(colour);

export function boxes(
  element: Element,
  style: CSSStyleDeclaration,
  alpha: number,
  changed: () => void,
  pieces: Piece[],
): void {
  const radius = parseFloat(style.borderTopLeftRadius) || 0;
  const colour = style.backgroundColor;
  const layer = split(style.backgroundImage).at(-1)!;
  const url = /^url\(["']?(.*?)["']?\)$/.exec(layer)?.[1];
  const picture = url ? image(url, changed) : null;
  const filled = !transparent(colour);
  if (filled || layer !== "none") {
    const size = style.backgroundSize.split(",").at(-1)!.trim();
    const position = style.backgroundPosition.split(",").at(-1)!.trim();
    pieces.push({
      element,
      alpha,
      media: picture ?? undefined,
      paint(pen, box) {
        if (filled) {
          pen.fillStyle = colour;
          rounded(pen, box, radius);
          pen.fill();
        }
        if (picture) {
          if (!this.barred && picture.complete && picture.naturalWidth) {
            const fit = size === "cover" || size === "contain" ? size : size === "auto" ? "none" : "fill";
            place(pen, picture, picture.naturalWidth, picture.naturalHeight, box, fit, position, radius);
          }
          return;
        }
        const fill = gradient(pen, layer, box);
        if (!fill) return;
        pen.fillStyle = fill;
        rounded(pen, box, radius);
        pen.fill();
      },
    });
  }

  const fit = style.objectFit;
  const position = style.objectPosition;
  if (element instanceof HTMLImageElement) {
    if (!element.complete) element.addEventListener("load", changed, { once: true });
    pieces.push({
      element,
      alpha,
      media: element,
      paint(pen, box) {
        if (!this.barred && element.complete && element.naturalWidth) {
          place(pen, element, element.naturalWidth, element.naturalHeight, box, fit, position, radius);
        }
      },
    });
  } else if (element instanceof HTMLVideoElement) {
    pieces.push({
      element,
      alpha,
      media: element,
      live: () => `${element.currentTime}|${element.readyState}`,
      paint(pen, box) {
        if (!this.barred && element.readyState >= 2) {
          place(pen, element, element.videoWidth, element.videoHeight, box, fit, position, radius);
        }
      },
    });
  } else if (element instanceof SVGSVGElement) {
    const picture = image(drawing(element, style), changed);
    pieces.push({
      element,
      alpha,
      paint(pen, box) {
        if (picture.complete && picture.naturalWidth) pen.drawImage(picture, box.x, box.y, box.width, box.height);
      },
    });
  } else if (element instanceof HTMLCanvasElement) {
    let frame = 0;
    pieces.push({
      element,
      alpha,
      media: element,
      live: () => frame++,
      paint(pen, box) {
        if (!this.barred && element.width && element.height) {
          place(pen, element, element.width, element.height, box, "fill", position, radius);
        }
      },
    });
  }
}

interface Word {
  text: string;
  x: number;
  y: number;
}

function words(node: Text, style: CSSStyleDeclaration, pen: CanvasRenderingContext2D, origin: DOMRect): Word[] {
  const found: Word[] = [];
  const range = document.createRange();
  const metrics = pen.measureText("x");
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
  const upper = style.textTransform === "uppercase";
  const lower = style.textTransform === "lowercase";
  let word: Word | null = null;
  let right = 0;
  let top = 0;
  let at = 0;
  for (const letter of node.data) {
    range.setStart(node, at);
    range.setEnd(node, (at += letter.length));
    const box = range.getClientRects()[0];
    if (!box || !box.width || !letter.trim()) {
      word = null;
      continue;
    }
    if (word && (Math.abs(box.top - top) > box.height / 2 || box.left < right - 1)) word = null;
    if (!word) {
      const baseline = box.top + (box.height - ascent - descent) / 2 + ascent;
      found.push((word = { text: "", x: box.left - origin.left, y: baseline - origin.top }));
      top = box.top;
    }
    word.text += upper ? letter.toUpperCase() : lower ? letter.toLowerCase() : letter;
    right = box.right;
  }
  return found;
}

export function text(
  node: Text,
  parent: Element,
  style: CSSStyleDeclaration,
  alpha: number,
  pen: CanvasRenderingContext2D,
  pieces: Piece[],
): void {
  if (!node.data.trim()) return;
  const box = parent.getBoundingClientRect();
  const grown = parent instanceof HTMLElement && parent.offsetHeight ? box.height / parent.offsetHeight : 1;
  const font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * grown}px ${style.fontFamily}`;
  const spacing = style.letterSpacing === "normal" ? "0px" : `${parseFloat(style.letterSpacing) * grown}px`;
  const colour = style.webkitTextFillColor || style.color;
  pen.font = font;
  const found = words(node, style, pen, box);
  if (!found.length || transparent(colour)) return;
  pieces.push({
    element: parent,
    alpha,
    paint(to, box) {
      to.font = font;
      to.fillStyle = colour;
      to.textBaseline = "alphabetic";
      if ("letterSpacing" in to) to.letterSpacing = spacing;
      for (const word of found) to.fillText(word.text, box.x + word.x, box.y + word.y);
      if ("letterSpacing" in to) to.letterSpacing = "0px";
    },
  });
}
