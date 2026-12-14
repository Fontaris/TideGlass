import { REFRACTION } from "./lens";

export const RESIZE_SETTLE_MS = 120;

export const refractsBackdrop = (): boolean => /Chrom(?:e|ium)\//.test(navigator.userAgent);

const MARK = "data-tideglass-backdrop";

let boxes: Map<HTMLElement, DOMRect> | null = null;

function parts(text: string, at: RegExp): string[] {
  const found: string[] = [];
  let depth = 0;
  let from = 0;
  for (let to = 0; to <= text.length; to++) {
    const next = text[to] ?? "";
    if (next === "(") depth++;
    else if (next === ")") depth--;
    else if (to < text.length && (depth || !at.test(next))) continue;
    else {
      if (to > from) found.push(text.slice(from, to));
      from = to + 1;
    }
  }
  return found;
}

function measured(length = "", whole: number): number {
  const terms = parts(length, /\s/);
  if (terms.length > 1) {
    let sum = 0;
    let sign = 1;
    for (const term of terms) {
      if (term === "+" || term === "-") sign = term === "-" ? -1 : 1;
      else sum += sign * measured(term, whole);
    }
    return sum;
  }
  const [, pick, among] = /^(calc|min|max|clamp|)\((.*)\)$/.exec(length) ?? [];
  if (among === undefined) {
    const [, value, unit] = /^(-?[\d.]+(?:e[+-]?\d+)?)(px|%)$/.exec(length) ?? [];
    return unit ? +value! * (unit === "%" ? whole / 100 : 1) : NaN;
  }
  if (!pick || pick === "calc") return measured(among, whole);
  const [first = NaN, ...rest] = parts(among, /,/).map((each) => measured(each.trim(), whole));
  return pick === "clamp"
    ? Math.max(first, Math.min(rest[0] ?? NaN, rest[1] ?? NaN))
    : Math[pick as "min" | "max"](first, ...rest);
}

const lengths = (shape: string) => parts(shape, /[\s,]/);

function insets(path: string, wide: number, tall: number): number[] {
  const [, shape, within = ""] = /^(inset|circle|ellipse|polygon)\((.*)\)/.exec(path) ?? [];
  let cut: number[] = [];
  if (shape === "inset") {
    const [top = "0px", right = top, bottom = top, left = right] = lengths(within.split(/\s+round\s/)[0]!);
    cut = [measured(top, tall), measured(right, wide), measured(bottom, tall), measured(left, wide)];
  } else if (shape === "polygon") {
    const points = lengths(within.replace(/^(?:nonzero|evenodd),/, ""));
    const xs = points.filter((_, index) => index % 2 === 0).map((x) => measured(x, wide));
    const ys = points.filter((_, index) => index % 2).map((y) => measured(y, tall));
    cut = [Math.min(...ys), wide - Math.max(...xs), tall - Math.max(...ys), Math.min(...xs)];
  } else if (shape) {
    const [radii = "", at = "50% 50%"] = within.split(/\s*\bat\s+/);
    const [x = NaN, y = NaN] = lengths(at).map((length, index) => measured(length, index ? tall : wide));
    const [rx = NaN, ry = rx] =
      shape === "circle"
        ? [measured(lengths(radii)[0], Math.hypot(wide, tall) / Math.SQRT2)]
        : lengths(radii).map((length, index) => measured(length, index ? tall : wide));
    cut = [y - ry, wide - x - rx, tall - y - ry, x - rx];
  }
  return [0, 1, 2, 3].map((side) => Math.max(0, cut[side]!) || 0);
}

function upright(node: HTMLElement | null): boolean {
  let [a, b, c, d] = [1, 0, 0, 1];
  for (; node; node = node.parentElement) {
    const { transform = "", rotate = "", scale = "" } = getComputedStyle(node);
    const matrix = transform
      .slice(transform.indexOf("(") + 1)
      .split(",")
      .map(parseFloat);
    let [p = 1, q = 0, r = 0, s = 1] = transform.startsWith("matrix3d")
      ? [matrix[0], matrix[1], matrix[4], matrix[5]]
      : transform.startsWith("matrix")
        ? matrix
        : [];
    const [wide = 1, tall = wide] = scale.split(" ").map(parseFloat).filter(isFinite);
    [p, q, r, s] = [p * wide, q * tall, r * wide, s * tall];
    const [, by, unit] = /^(?:z |0 0 1 )?(-?[\d.]+(?:e[+-]?\d+)?)(deg|grad|rad|turn)$/.exec(rotate) ?? [];
    if (!unit && /\d*[1-9]/.test(rotate)) return false;
    const angle = (+(by ?? 0) * Math.PI) / { deg: 180, grad: 200, rad: Math.PI, turn: 0.5 }[unit ?? "deg"]!;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    [p, q, r, s] = [cos * p - sin * q, sin * p + cos * q, cos * r - sin * s, sin * r + cos * s];
    [a, b, c, d] = [p * a + r * b, q * a + s * b, p * c + r * d, q * c + s * d];
  }
  return a > Math.abs(b) && d > Math.abs(c);
}

const REPLACED = /^(img|video|canvas|svg)$/i;

export function visibleBox(element: HTMLElement): DOMRect {
  const kept = boxes?.get(element);
  if (kept) return kept;
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let node: HTMLElement | null = element; node && node !== document.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node);
    const cut = style.clipPath && style.clipPath !== "none" ? style.clipPath : "";
    const kept =
      node === element
        ? ""
        : `${style.overflow} ${style.overflowX} ${style.overflowY} ${style.contain} ${style.contentVisibility}`;
    const undrawn = style.contentVisibility === "hidden" && (node !== element || REPLACED.test(node.tagName));
    if (!cut && !undrawn && !/hidden|clip|auto|scroll|paint|strict|content/.test(kept)) continue;
    if (undrawn) right = left;
    const clip = node.getBoundingClientRect();
    const wide = node.offsetWidth || clip.width;
    const tall = node.offsetHeight || clip.height;
    let sides = insets(cut, wide, tall);
    if (sides.some(Boolean) && !upright(node)) sides = [0, 0, 0, 0];
    const [above, after, below, before] = sides.map(
      (side, index) => side * ((index % 2 ? clip.width / wide : clip.height / tall) || 1),
    );
    left = Math.max(left, clip.left + before!);
    top = Math.max(top, clip.top + above!);
    right = Math.min(right, clip.right - after!);
    bottom = Math.min(bottom, clip.bottom - below!);
  }
  const box = new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
  boxes?.set(element, box);
  return box;
}

export function standsWithin(box: DOMRect, candidate: HTMLElement): boolean {
  const other = visibleBox(candidate);
  const overlaps = other.left < box.right && other.right > box.left && other.top < box.bottom && other.bottom > box.top;
  return (
    overlaps &&
    other.left <= box.left + 1 &&
    other.right >= box.right - 1 &&
    other.top <= box.top + 1 &&
    other.bottom >= box.bottom - 1
  );
}

export const extent = (element: HTMLElement): HTMLElement | null => {
  const held = element.parentElement;
  return held?.hasAttribute("data-lg-extent") ? held : null;
};

export function reach(element: HTMLElement, box = element.getBoundingClientRect()): DOMRect {
  const held = extent(element);
  if (!held) {
    if (element.classList.contains("lg-sheet-panel") && box.height && innerHeight > 0) {
      const top = Math.min(box.top, innerHeight - 1);
      return new DOMRect(box.left, top, box.width, Math.max(1, Math.min(innerHeight, box.bottom) - top));
    }
    return box;
  }
  const to = held.getBoundingClientRect();
  const left = Math.min(box.left, to.left);
  const top = Math.min(box.top, to.top);
  return new DOMRect(left, top, Math.max(box.right, to.right) - left, Math.max(box.bottom, to.bottom) - top);
}

export function findBackdrop(element: HTMLElement): HTMLElement | null {
  const box = reach(element);
  const behind = (candidate: HTMLElement) =>
    !candidate.contains(element) &&
    !element.contains(candidate) &&
    !(candidate instanceof SVGElement && candidate.ownerSVGElement) &&
    standsWithin(box, candidate);
  for (let node = element.parentElement; node && node !== document.documentElement; node = node.parentElement) {
    const found = [...node.querySelectorAll<HTMLElement>(`[${MARK}]`)].find(behind);
    if (found) return found;
  }
  return null;
}

const standing = new Set<() => void>();
let asking = 0;

function ask(): void {
  boxes = new Map();
  for (const still of [...standing]) still();
  boxes = null;
  cancelAnimationFrame(asking);
  asking = standing.size ? requestAnimationFrame(ask) : 0;
}

export function onMoved(still: () => void): () => void {
  standing.add(still);
  asking ||= requestAnimationFrame(ask);
  return () => {
    standing.delete(still);
    if (standing.size) return;
    cancelAnimationFrame(asking);
    asking = 0;
  };
}

const finders = new Set<() => void>();
let watcher: MutationObserver | undefined;
let sizes: ResizeObserver | undefined;
const sized = new Map<HTMLElement, string>();
let finding = 0;
let settling: ReturnType<typeof setTimeout> | undefined;

const marked = (nodes: NodeList): boolean =>
  [...nodes].some((node) => node instanceof Element && (node.hasAttribute(MARK) || !!node.querySelector(`[${MARK}]`)));

const sizeOf = (content: HTMLElement) => {
  if (content.offsetWidth !== undefined) return `${content.offsetWidth} ${content.offsetHeight}`;
  const { width, height } = content.getBoundingClientRect();
  return `${width} ${height}`;
};

const tell = () => {
  for (const find of [...finders]) find();
};

function watchSizes(): void {
  for (const content of [...sized.keys()]) {
    if (content.isConnected && content.hasAttribute(MARK)) continue;
    sizes!.unobserve(content);
    sized.delete(content);
  }
  for (const content of document.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
    if (sized.has(content) || (content instanceof SVGElement && content.ownerSVGElement)) continue;
    sized.set(content, sizeOf(content));
    sizes!.observe(content);
  }
}

export function onBackdropChange(found: () => void): () => void {
  if (!watcher) {
    watcher = new MutationObserver((records) => {
      if (
        finding ||
        !records.some(
          (record) => record.type === "attributes" || marked(record.addedNodes) || marked(record.removedNodes),
        )
      )
        return;
      finding = requestAnimationFrame(() => {
        finding = 0;
        watchSizes();
        tell();
      });
    });
    watcher.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [MARK, REFRACTION],
    });
    sizes = new ResizeObserver(() => {
      let changed = false;
      for (const [content, was] of sized) {
        const now = sizeOf(content);
        if (now === was) continue;
        sized.set(content, now);
        changed = true;
      }
      if (!changed) return;
      clearTimeout(settling);
      settling = setTimeout(tell, RESIZE_SETTLE_MS);
    });
    watchSizes();
  }
  finders.add(found);
  return () => {
    finders.delete(found);
    if (finders.size) return;
    watcher?.disconnect();
    watcher = undefined;
    sizes?.disconnect();
    sizes = undefined;
    sized.clear();
    cancelAnimationFrame(finding);
    clearTimeout(settling);
    finding = 0;
  };
}
