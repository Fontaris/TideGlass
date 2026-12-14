import { materialOf } from "./material";
import { container } from "./svg";
import { clamp, depthOf, lensMap, type LensOptions, type Light, type Shape } from "./lens-geometry";
import { boxUnits, encode, graph, place, type Encoded, type Graph, type Ink, type Placed } from "./lens-filter";

export * from "./lens-geometry";
export { boxUnits } from "./lens-filter";
export * from "./lens-scheduling";

const DARK: Light = { angle: 45, glow: 0.4, spread: 0.5, glowPower: 1.5, edge: 0.5, edgeWidth: 2, edgePower: 1.5 };
const LIGHT: Light = { angle: 30, glow: 0.4, spread: 0.5, glowPower: 2, edge: 0.5, edgeWidth: 1.5, edgePower: 1 };

interface Fit {
  maps: Encoded;
  key: string;
  shine: number;
  ink?: Ink;
  blur: number;
  reach: number;
  dispersion: number;
  width: number;
  height: number;
}

const SHAPES = new Map([
  ["round", 1],
  ["squircle", 2],
  ["square", Infinity],
  ["bevel", 0],
  ["scoop", -1],
  ["notch", -Infinity],
]);

function squareness(style: CSSStyleDeclaration): number {
  const shape = style.getPropertyValue("corner-top-left-shape").trim();
  const named = SHAPES.get(shape);
  if (named !== undefined) return named;
  const k = /^superellipse\(\s*(.+?)\s*\)$/.exec(shape)?.[1];
  if (!k) return 1;
  if (k.endsWith("infinity")) return k.startsWith("-") ? -Infinity : Infinity;
  const value = parseFloat(k);
  return Number.isFinite(value) ? value : 1;
}

const SQUARE = 10;

export function shapeOf(glass: HTMLElement, style: CSSStyleDeclaration = getComputedStyle(glass)): Shape | null {
  const width = glass.offsetWidth;
  const height = glass.offsetHeight;
  if (!width || !height) return null;
  const corner = style.borderTopLeftRadius;
  const k = squareness(style);
  const radius =
    k >= SQUARE
      ? 0
      : Math.min(
          width / 2,
          height / 2,
          corner.endsWith("%") ? (Math.min(width, height) * parseFloat(corner)) / 100 : parseFloat(corner) || 0,
        );
  return k > 1 && radius > 0 ? { width, height, radius, exponent: 2 ** k } : { width, height, radius };
}

export const REFRACTION = "data-tideglass-refraction";

export const flat = (glass: Element): boolean => glass.closest(`[${REFRACTION}]`)?.getAttribute(REFRACTION) === "off";

export function tuning(
  style: CSSStyleDeclaration,
  shape: Shape,
  options: LensOptions,
): { reach: number; dispersion: number; page: number } {
  const page = parseFloat(style.getPropertyValue("--lg-lens-shine")) || 0;
  const tuned = options.strengthProperty ? parseFloat(style.getPropertyValue(options.strengthProperty)) : NaN;
  const own = page > 0 ? (options.darkStrength ?? options.strength) : options.strength;
  const material = materialOf(style);
  const full = options.bezel ? 5 : options.ink ? 0.74 : Math.min(2.1, own * 3.2);
  const strength = Number.isFinite(material.bend) ? material.bend * full : Number.isFinite(tuned) ? tuned : own;
  const split = options.dispersionProperty ? parseFloat(style.getPropertyValue(options.dispersionProperty)) : NaN;
  const dispersion = Number.isFinite(material.split)
    ? material.split * (options.ink ? 2.4 : 4)
    : Number.isFinite(split)
      ? Math.max(0, split)
      : options.dispersion;
  const reach = strength * (options.bezel ? depthOf(shape, options) : Math.min(shape.width, shape.height));
  return { reach, dispersion, page };
}

function fit(glass: HTMLElement, options: LensOptions, sized: HTMLElement = glass): Fit | null {
  const style = getComputedStyle(glass);
  const shape = sized === glass ? shapeOf(glass, style) : shapeOf(sized);
  if (!shape) return null;
  const { width, height, radius } = shape;
  const { reach: bent, dispersion, page } = tuning(style, shape, options);
  const bends = !flat(glass);
  const reach = bends ? bent : 0;
  const material = materialOf(style);
  const shine = options.paintsLight
    ? 0
    : Number.isFinite(material.shine)
      ? material.shine * 0.65
      : options.shine === undefined
        ? page
        : Math.sign(page) * options.shine;
  const density = Math.min(devicePixelRatio || 1, 2);
  const theme = page < 0 && !options.paintsLight ? LIGHT : DARK;
  const light = options.edgeWidth === undefined ? theme : { ...theme, edgeWidth: options.edgeWidth };
  const key = [
    width,
    height,
    radius,
    shape.exponent ?? 2,
    density,
    JSON.stringify(light),
    JSON.stringify(options),
  ].join("|");
  const maps = encode(key, () => lensMap(shape, options, light, density));
  const blur = bends
    ? options.ink && Number.isFinite(material.frost)
      ? Math.min(3, material.frost * 0.18)
      : (options.blur ?? 0)
    : 0;
  const ink: Ink | undefined = options.ink ? (page < 0 ? "light" : "dark") : undefined;
  return maps ? { maps, key: `${key}|${shine}|${ink}`, shine, ink, blur, reach, dispersion, width, height } : null;
}

export interface Lens {
  setActive(active: boolean): void;
  update(amount?: number): void;
  refit(): void;
  destroy(): void;
}

interface Member {
  glass: HTMLElement;
  options: LensOptions;
  replaces?: HTMLElement;
  amount: number;
  fit?: Fit;
  placed?: Placed;
}

interface Surface {
  content: HTMLElement;
  lenses: number;
  members: Member[];
  name: string;
  standIn: boolean;
  graph?: Graph;
  built: string;
  placed: string;
  version: number;
}

const surfaces = new Map<HTMLElement, Surface>();
let made = 0;

function render(surface: Surface): void {
  const { content } = surface;
  const from = content.getBoundingClientRect();
  const across = content.offsetWidth ?? (content.clientWidth || from.width);
  const down = content.offsetHeight ?? (content.clientHeight || from.height);
  const shown: Member[] = [];
  if (across && down) {
    const unit = from.width / across || 1;
    for (const member of surface.members) {
      const at = member.glass.getBoundingClientRect();
      if (!member.fit || !at.width || !at.height) continue;
      const width = at.width / unit;
      const height = at.height / unit;
      const reach =
        member.fit.reach * (Math.min(width, height) / Math.min(member.fit.width, member.fit.height)) * member.amount;
      const { dispersion } = member.fit;
      const blur = member.fit.blur * member.amount;
      const light = member.options.lightLifts ? member.amount : 1;
      member.placed = {
        x: (at.left - from.left) / unit,
        y: (at.top - from.top) / unit,
        width,
        height,
        reach,
        dispersion,
        blur,
        light,
      };
      shown.push(member);
    }
  }
  if (!shown.length) {
    surface.placed = "";
    content.style.removeProperty("filter");
    if (surface.standIn) content.style.removeProperty("visibility");
    surface.standIn = false;
    return;
  }

  const box = boxUnits();
  const standIn = shown.some((member) => member.replaces);
  surface.standIn = standIn;
  const structure = shown.map((member) => member.fit!.key).join("\n") + (standIn ? "\nstand-in" : "");
  if (structure !== surface.built || !surface.graph) {
    surface.graph?.filter.remove();
    surface.graph = graph(
      shown.map((member) => member.fit!),
      box,
      standIn,
    );
    container().append(surface.graph.filter);
    surface.built = structure;
    surface.placed = "";
  }
  const placed = shown.map((member) => member.placed!);
  const next = [
    across,
    down,
    ...placed.flatMap(({ x, y, width, height, reach, dispersion, blur, light = 1 }) => [
      x,
      y,
      width,
      height,
      reach,
      dispersion,
      blur,
      light,
    ]),
  ]
    .map((value) => value.toFixed(2))
    .join(" ");
  if (next === surface.placed) return;
  surface.placed = next;
  place(surface.graph, placed, across, down, box);
  surface.graph.filter.id = `${surface.name}-${++surface.version}`;
  content.style.filter = `url("#${surface.graph.filter.id}")`;

  for (const member of shown) {
    if (!member.replaces) continue;
    content.style.visibility = "visible";
    const { x, y, width, height } = member.placed!;
    const behind = member.replaces.getBoundingClientRect();
    const unit = from.width / across || 1;
    mask(member.replaces, {
      image: `url("${member.fit!.maps.shape}"), linear-gradient(#000, #000)`,
      position: `${x + (from.left - behind.left) / unit}px ${y + (from.top - behind.top) / unit}px, 0 0`,
      size: `${width}px ${height}px, 100% 100%`,
    });
  }
}

const MASKING = ["image", "position", "size", "repeat", "composite"] as const;

export function mask(element: HTMLElement, layers?: { image: string; position: string; size: string }): void {
  for (const part of MASKING) {
    element.style.removeProperty(`-webkit-mask-${part}`);
    element.style.removeProperty(`mask-${part}`);
  }
  if (!layers) return;
  const values = { ...layers, repeat: "no-repeat", composite: "exclude" };
  for (const part of MASKING) {
    element.style.setProperty(`-webkit-mask-${part}`, part === "composite" ? "xor" : values[part]);
    element.style.setProperty(`mask-${part}`, values[part]);
  }
}

export function createLens(
  glass: HTMLElement,
  content: HTMLElement,
  options: LensOptions,
  replaces?: HTMLElement,
): Lens {
  let surface = surfaces.get(content);
  if (!surface) {
    surface = {
      content,
      lenses: 0,
      members: [],
      name: `tideglass-lens-${made++}`,
      standIn: false,
      built: "",
      placed: "",
      version: 0,
    };
    surfaces.set(content, surface);
  }
  const shared = surface;
  shared.lenses++;
  const member: Member = { glass, options, replaces, amount: 1 };
  let active = false;

  const prepare = () => {
    member.fit = fit(glass, options) ?? undefined;
  };

  const lens: Lens = {
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        shared.members.push(member);
        prepare();
      } else {
        shared.members.splice(shared.members.indexOf(member), 1);
        if (replaces) mask(replaces);
      }
      render(shared);
    },
    update(amount) {
      if (amount !== undefined) member.amount = clamp(amount, 0, 1);
      if (active) render(shared);
    },
    refit() {
      if (!active) return;
      prepare();
      render(shared);
    },
    destroy() {
      lens.setActive(false);
      if (--shared.lenses > 0) return;
      shared.graph?.filter.remove();
      surfaces.delete(content);
    },
  };
  return lens;
}

interface BackdropLens {
  update(amount: number): void;
  refit(): void;
  destroy(): void;
}

export function createBackdropLens(glass: HTMLElement, options: LensOptions): BackdropLens {
  const name = `tideglass-bend-${made++}`;
  let fitted: Fit | null = null;
  let built: Graph | null = null;
  let key = "";
  let amount = 0;
  let version = 0;
  const draw = () => {
    if (!fitted || !built) return;
    const { width, height, dispersion, blur } = fitted;
    const reach = fitted.reach * amount;
    place(built, [{ x: 0, y: 0, width, height, reach, dispersion, blur: blur * amount }], width, height, false);
    built.filter.id = `${name}-${++version}`;
    glass.style.setProperty("--lg-filter", `url("#${built.filter.id}")`);
  };
  return {
    update(next) {
      next = Math.round(clamp(next, 0, 1) * 20) / 20;
      if (next === amount) return;
      amount = next;
      draw();
    },
    refit() {
      fitted = fit(glass, options);
      if (!fitted) return;
      if (fitted.key !== key) {
        built?.filter.remove();
        built = graph([{ maps: fitted.maps, shine: 0, blur: fitted.blur }], false, false);
        container().append(built.filter);
        key = fitted.key;
      }
      draw();
    },
    destroy() {
      built?.filter.remove();
      built = null;
      glass.style.removeProperty("--lg-filter");
    },
  };
}

const backdrops = new Map<string, string>();

export function fitBackdropLens(glass: HTMLElement, options: LensOptions, sized: HTMLElement = glass): void {
  const fitted = fit(glass, options, sized);
  if (!fitted) return;
  const { maps, key, shine, reach, dispersion, width, height } = fitted;
  const id = `${key}|${reach}|${dispersion}`;
  let name = backdrops.get(id);
  if (!name) {
    const built = graph([{ maps, shine }], false, false);
    place(built, [{ x: 0, y: 0, width, height, reach, dispersion, blur: 0 }], width, height, false);
    name = `tideglass-backdrop-${backdrops.size}`;
    built.filter.id = name;
    container().append(built.filter);
    backdrops.set(id, name);
  }
  glass.style.setProperty("--lg-filter", `url("#${name}") var(--lg-finish, saturate(1.5))`);
}
