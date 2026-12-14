import type { LensMap } from "./lens-geometry";
import { svg } from "./svg";

export type Ink = "light" | "dark";

export interface Encoded {
  across: string;
  down: string;
  light: string;
  shape: string;
}

const encoded = new Map<string, Encoded>();

export function encode(key: string, draw: () => LensMap): Encoded | null {
  const cached = encoded.get(key);
  if (cached) return cached;
  const map = draw();
  const canvas = document.createElement("canvas");
  canvas.width = map.columns;
  canvas.height = map.rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const image = context.createImageData(map.columns, map.rows);
  const png = (data: Uint8ClampedArray) => {
    image.data.set(data);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
  };
  const result = {
    across: png(map.across),
    down: png(map.down),
    light: png(map.light),
    shape: png(map.shape),
  };
  encoded.set(key, result);
  return result;
}

export const boxUnits = (): boolean =>
  /AppleWebKit\//.test(navigator.userAgent) && !/Chrom(?:e|ium)\//.test(navigator.userAgent);

const CHANNELS = [
  "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0",
  "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0",
  "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0",
];

interface Part {
  boxed: SVGElement[];
  rays: [SVGElement, SVGElement][];
  soften?: SVGElement;
  light?: (share: number) => void;
}

const matrix = (input: string, values: string, result: string) =>
  svg("feColorMatrix", { in: input, type: "matrix", values, result });
const sum = (a: string, b: string, k2: number, k3: number, result: string) =>
  svg("feComposite", { in: a, in2: b, operator: "arithmetic", k2, k3, result });

function spread(k: number): SVGElement[] {
  return [
    ...CHANNELS.map((channel, i) => matrix(`ray-${k}-${i}`, `${channel}  0 0 0 0.3333 0`, `light-${k}-${i}`)),
    sum(`light-${k}-0`, `light-${k}-1`, 1, 1, `light-${k}-01`),
    sum(`light-${k}-01`, `light-${k}-2`, 1, 1, `spread-${k}`),
    matrix(`spread-${k}`, "3 0 0 0 0  0 3 0 0 0  0 0 3 0 0  0 0 0 1 0", `bent-${k}`),
  ];
}

function inked(k: number, page: Ink): SVGElement[] {
  const white = page === "light" ? 1 : 0;
  const steps: SVGElement[] = [];
  const own = (i: number) =>
    [0, 1, 2]
      .map((r) =>
        r === i ? `${[0, 1, 2].map((c) => (c === i ? (white ? -1 : 1) : 0)).join(" ")} 0 ${white}` : "0 0 0 0 0",
      )
      .join("  ") + "  0 0 0 1 0";
  CHANNELS.forEach((_, i) => {
    const ray = `ray-${k}-${i}`;
    steps.push(
      matrix(ray, "0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 0 1", `cover-${k}-${i}`),
      matrix(ray, "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", `covers-${k}-${i}`),
      matrix(ray, own(i), `inks-${k}-${i}`),
    );
  });
  steps.push(
    svg("feBlend", { in: `cover-${k}-0`, in2: `cover-${k}-1`, mode: "lighten", result: `most-${k}-01` }),
    svg("feBlend", { in: `most-${k}-01`, in2: `cover-${k}-2`, mode: "lighten", result: `most-${k}` }),
    matrix(`most-${k}`, `0 0 0 0 ${white}  0 0 0 0 ${white}  0 0 0 0 ${white}  1 0 0 0 0`, `inked-${k}`),
  );
  let at = `inked-${k}`;
  CHANNELS.forEach((_, i) => {
    const [gain, loss] = white ? [`covers-${k}-${i}`, `inks-${k}-${i}`] : [`inks-${k}-${i}`, `covers-${k}-${i}`];
    steps.push(
      sum(at, gain, i === 0 ? 0.5 : 1, 0.5, `inked-${k}-${i}a`),
      sum(`inked-${k}-${i}a`, loss, 1, -0.5, `inked-${k}-${i}b`),
    );
    at = `inked-${k}-${i}b`;
  });
  const double = svg("feComponentTransfer", { in: at, result: `bent-${k}` });
  double.append(svg("feFuncA", { type: "linear", slope: 2, intercept: 0 }));
  steps.push(double);
  return steps;
}

export interface Graph {
  filter: SVGElement;
  parts: Part[];
}

interface Bend {
  maps: Encoded;
  shine: number;
  ink?: Ink;
  blur?: number;
}

export function graph(lenses: Bend[], box: boolean, standIn: boolean): Graph {
  const unit = box ? "objectBoundingBox" : "userSpaceOnUse";
  const filter = svg("filter", { filterUnits: unit, primitiveUnits: unit, "color-interpolation-filters": "sRGB" });
  if (box) {
    for (const [key, value] of Object.entries({ x: 0, y: 0, width: 1, height: 1 }))
      filter.setAttribute(key, String(value));
  }

  const single = lenses.length === 1;
  const parts = lenses.map(({ maps, shine, blur, ink }, k): Part => {
    const merged = (name: string) => (single ? name : `${name}-${k}`);
    const image = (href: string, result: string) => svg("feImage", { href, preserveAspectRatio: "none", result });
    const boxed = [
      image(maps.across, `across-${k}`),
      image(maps.down, `down-${k}`),
      image(maps.light, merged("raw")),
      svg("feFlood", { "flood-color": "rgb(128, 128, 128)", result: `neutral-${k}` }),
    ];
    if (standIn) boxed.push(image(maps.shape, merged("shape")));
    filter.append(...boxed);

    for (const pull of ["across", "down"]) {
      const half = svg("feComponentTransfer", { in: `${pull}-grey-${k}`, result: `${pull}-pull-${k}` });
      half.append(svg("feFuncA", { type: "linear", slope: 0, intercept: 0.5 }));
      filter.append(
        svg("feComposite", { in: `${pull}-${k}`, in2: `neutral-${k}`, operator: "over", result: `${pull}-grey-${k}` }),
        half,
      );
    }
    const rays = CHANNELS.map((_, i): [SVGElement, SVGElement] => {
      const across = svg("feDisplacementMap", {
        in: "SourceGraphic",
        in2: `across-pull-${k}`,
        xChannelSelector: "R",
        yChannelSelector: "A",
        result: `across-${k}-${i}`,
      });
      const down = svg("feDisplacementMap", {
        in: `across-${k}-${i}`,
        in2: `down-pull-${k}`,
        xChannelSelector: "A",
        yChannelSelector: "R",
        result: `ray-${k}-${i}`,
      });
      boxed.push(across);
      filter.append(across, down);
      return [across, down];
    });
    filter.append(...(ink ? inked(k, ink) : spread(k)));
    let soften: SVGElement | undefined;
    if (blur) {
      soften = svg("feGaussianBlur", { in: `bent-${k}`, result: `soft-${k}` });
      const weight = image(maps.shape, `weight-${k}`);
      boxed.push(weight);
      filter.append(
        weight,
        svg("feColorMatrix", {
          in: `weight-${k}`,
          type: "matrix",
          values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0",
          result: `bends-${k}`,
        }),
        soften,
        svg("feComposite", { in: `soft-${k}`, in2: `bends-${k}`, operator: "in", result: `soft-in-${k}` }),
        svg("feComposite", { in: `bent-${k}`, in2: `bends-${k}`, operator: "out", result: `sharp-${k}` }),
        svg("feComposite", {
          in: `soft-in-${k}`,
          in2: `sharp-${k}`,
          operator: "arithmetic",
          k2: 1,
          k3: 1,
          result: `softened-${k}`,
        }),
      );
    }
    const bent = blur ? `softened-${k}` : `bent-${k}`;
    let lit = bent;
    let light: Part["light"];
    if (shine > 0) {
      const white = `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 ${-128 / 255}`;
      const add = svg("feComposite", {
        in: `glint-${k}`,
        in2: bent,
        operator: "arithmetic",
        k2: shine,
        k3: 1,
        result: `lit-${k}`,
      });
      filter.append(
        svg("feColorMatrix", { in: merged("raw"), type: "matrix", values: white, result: `glint-${k}` }),
        add,
      );
      light = (share) => add.setAttribute("k2", String(shine * share));
      lit = `lit-${k}`;
    } else if (shine < 0) {
      const values = (by: number) => {
        const row = `0 0 ${by} 0 ${1 - (128 * by) / 255}`;
        return `${row}  ${row}  ${row}  0 0 0 0 1`;
      };
      const shade = svg("feColorMatrix", {
        in: merged("raw"),
        type: "matrix",
        values: values(shine),
        result: `shade-${k}`,
      });
      filter.append(
        shade,
        svg("feComposite", { in: `shade-${k}`, in2: bent, operator: "arithmetic", k1: 1, result: `lit-${k}` }),
      );
      light = (share) => shade.setAttribute("values", values(shine * share));
      lit = `lit-${k}`;
    }
    filter.append(svg("feComposite", { in: lit, in2: merged("raw"), operator: "in", result: merged("inside") }));
    return { boxed, rays, soften, light };
  });
  if (!single) {
    for (const name of ["raw", "inside", ...(standIn ? ["shape"] : [])]) {
      const merge = svg("feMerge", { result: name });
      lenses.forEach((_, k) => merge.append(svg("feMergeNode", { in: `${name}-${k}` })));
      filter.append(merge);
    }
  }
  filter.append(
    svg("feComposite", { in: "SourceGraphic", in2: "raw", operator: "out", result: "outside" }),
    svg("feComposite", { in: "inside", in2: "outside", operator: "arithmetic", k2: 1, k3: 1, result: "seen" }),
  );
  if (standIn) filter.append(svg("feComposite", { in: "seen", in2: "shape", operator: "in" }));
  return { filter, parts };
}

export interface Placed {
  x: number;
  y: number;
  width: number;
  height: number;
  reach: number;
  dispersion: number;
  blur: number;
  light?: number;
}

export function place(graph: Graph, placed: Placed[], across: number, down: number, box: boolean): void {
  if (!box) {
    for (const [key, value] of Object.entries({ x: 0, y: 0, width: across, height: down })) {
      graph.filter.setAttribute(key, String(value));
    }
  }
  placed.forEach((lens, k) => {
    const part = graph.parts[k]!;
    const spectrum = [1 + 0.2 * lens.dispersion, 1 + 0.1 * lens.dispersion, 1];
    part.rays.forEach(([pullAcross, pullDown], i) => {
      pullAcross.setAttribute("scale", String((box ? lens.reach / across : lens.reach) * spectrum[i]!));
      pullDown.setAttribute("scale", String((box ? lens.reach / down : lens.reach) * spectrum[i]!));
    });
    const blur = Math.max(lens.blur, 0.01);
    part.soften?.setAttribute("stdDeviation", box ? `${blur / across} ${blur / down}` : String(blur));
    part.light?.(lens.light ?? 1);
    const rect = box
      ? { x: lens.x / across, y: lens.y / down, width: lens.width / across, height: lens.height / down }
      : { x: lens.x, y: lens.y, width: lens.width, height: lens.height };
    for (const element of part.boxed) {
      for (const [key, value] of Object.entries(rect)) element.setAttribute(key, String(value));
    }
  });
}
