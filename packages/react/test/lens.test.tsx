import { expect, test } from "vitest";
import { distance, edgeOf, lensField, lensMap, outline, shapeOf } from "@tideglass/core/lens";

const light = { angle: 45, glow: 0.4, spread: 0.5, glowPower: 1.5, edge: 0.5, edgeWidth: 2, edgePower: 1.5 };
const options = { strength: 0.44, dispersion: 1, depth: 2, dome: 6, splay: 0.4 };

test("bends only the rim of the lens, pulling content in from the middle", () => {
  const map = lensMap({ width: 60, height: 30, radius: 15 }, options, light, 1);
  const { columns, rows } = map;
  const at = (data: Uint8ClampedArray, x: number, y: number) => [
    ...data.slice((y * columns + x) * 4, (y * columns + x) * 4 + 4),
  ];
  const middle = Math.floor(rows / 2);

  for (const data of [map.across, map.down, map.light]) {
    for (let i = 0; i < data.length; i += 4) expect(data[i] === data[i + 1] && data[i] === data[i + 2]).toBe(true);
  }

  expect(at(map.light, columns / 2, middle)[3]).toBe(0);
  expect(at(map.light, 0, 0)[3]).toBe(0);
  expect(at(map.across, 0, 0)[0]).toBe(128);

  expect(at(map.light, columns - 3, middle)[3]).toBe(255);
  expect(at(map.across, columns - 3, middle)[0]).toBeLessThan(128);
  expect(at(map.across, 2, middle)[0]).toBeGreaterThan(128);
  expect(at(map.down, columns / 2, 2)[0]).toBeGreaterThan(128);
  expect(at(map.down, columns / 2, rows - 3)[0]).toBeLessThan(128);

  for (let x = 0; x < columns; x++) {
    for (let y = 0; y < rows; y++)
      expect(at(map.down, x, y)[0]! + at(map.down, x, rows - 1 - y)[0]!).toBeCloseTo(255, -0.5);
  }

  const caught = map.light.filter((_, i) => i % 4 === 0);
  expect(Math.max(...caught)).toBeGreaterThan(160);
  expect(at(map.light, columns / 2, middle)[0]).toBe(128);

  expect(at(map.shape, columns / 2, middle)[0]).toBe(0);
  expect(at(map.shape, columns - 2, middle)[0]).toBeGreaterThan(128);
  expect(at(map.shape, columns / 2, middle)[3]).toBe(255);
});

test("glass's band and dome scale with its size", () => {
  const glass = {
    strength: 0.45,
    dispersion: 0.4,
    depth: 0.25,
    dome: 0.5,
    splay: 1,
    relative: true,
    paintsLight: true,
  };
  const bends = (size: number) => {
    const map = lensMap({ width: size, height: size, radius: size / 4 }, glass, light, 1);
    const row = map.across.slice((size / 2) * size * 4, ((size / 2) * size + size) * 4);
    return [...row.filter((_, i) => i % 4 === 0)].findIndex((grey) => Math.abs(grey - 128) <= 1) / size;
  };
  expect(bends(40)).toBeCloseTo(bends(160), 1);
});

test("a bezel pulls straight in from the rim, most at the edge, and not at all past its width", () => {
  const glass = {
    strength: 2,
    dispersion: 0.6,
    depth: 0.3,
    maxDepth: 36,
    dome: 0,
    splay: 1,
    relative: true,
    bezel: true,
  };
  const shape = { width: 200, height: 100, radius: 20 };
  const map = lensMap(shape, glass, light, 1);
  const grey = (data: Uint8ClampedArray, x: number, y: number) => data[(y * map.columns + x) * 4]!;
  expect(grey(map.across, 100, 1)).toBe(128);
  expect(grey(map.down, 100, 1)).toBeGreaterThan(200);
  expect(grey(map.down, 100, 10)).toBeLessThan(grey(map.down, 100, 1));
  expect(grey(map.down, 100, 10)).toBeGreaterThan(128);
  expect(grey(map.down, 100, 31)).toBe(128);
  expect(grey(map.down, 1, 50)).toBe(128);
  expect(grey(map.across, 1, 50)).toBeGreaterThan(200);
  for (let i = 3; i < 28; i++) {
    expect(Math.abs(grey(map.across, i + 1, i) - grey(map.across, i, i + 1))).toBeLessThan(40);
  }

  const large = lensMap({ width: 400, height: 300, radius: 40 }, glass, light, 1);
  expect(large.down[(20 * 400 + 200) * 4]).toBeGreaterThan(128);
  expect(large.down[(37 * 400 + 200) * 4]).toBe(128);

  const field = lensField(shape, glass, 1);
  const at = (x: number, y: number) => [
    ...field.data.slice((y * field.columns + x) * 4, (y * field.columns + x) * 4 + 4),
  ];
  const [across, down, bends, inside] = at(100, 1);
  expect(across).toBe(0);
  expect(down).toBeCloseTo((128 - grey(map.down, 100, 1)) / 127.5, 1);
  expect(bends).toBe(1);
  expect(inside).toBe(1);
  expect(at(100, 50)).toEqual([0, 0, 0, 1]);
});

const corner = (u: number, v: number): [number, number] => [60 + u, 60 + v];

test("measures a squarer corner by its own curve", () => {
  const at = (u: number, v: number, exponent?: number) => distance(...corner(u, v), 100, 100, 40, exponent);
  const on = 40 / 2 ** 0.25;
  expect(at(on, on, 4)).toBeCloseTo(0, 9);
  expect(at(on, on)).toBeCloseTo(Math.hypot(on, on) - 40, 9);
  expect(at(on, on)).toBeGreaterThan(7.5);
  expect(at(40, 0.001, 4)).toBeCloseTo(0, 2);
  expect(at(-20, 30, 4)).toBe(at(-20, 30));
  expect(at(30, -20, 4)).toBe(-10);

  const nearest = (u: number, v: number) => {
    let least = Infinity;
    for (let i = 0; i <= 4000; i++) {
      const a = (i / 4000) * on;
      const b = (40 ** 4 - a ** 4) ** 0.25;
      least = Math.min(least, Math.hypot(a - u, b - v), Math.hypot(b - u, a - v));
    }
    return u ** 4 + v ** 4 < 40 ** 4 ? -least : least;
  };
  for (const [u, v] of [
    [10, 35],
    [30, 30],
    [38, 12],
    [39.5, 39.5],
    [5, 5],
    [36, 36],
    [1, 39.9],
    [20, 20],
    [33.2, 34.1],
    [39, 20],
    [25, 38.5],
  ] as const) {
    const truly = nearest(u, v);
    expect(Math.abs(at(u, v, 4) - truly)).toBeLessThan(Math.abs(truly) < 2.5 ? 0.05 : 1.2);
    expect(Math.sign(at(u, v, 4))).toBe(Math.sign(truly));
  }
  expect(distance(...corner(40 / 2 ** (1 / 8), 40 / 2 ** (1 / 8)), 100, 100, 40, 8)).toBeCloseTo(0, 9);

  const edge = { distance: 0, x: 0, y: 0 };
  edgeOf(...corner(on - 1, on - 1), 100, 100, 40, 4, edge);
  expect(edge.x).toBeCloseTo(Math.SQRT1_2, 9);
  expect(edge.y).toBeCloseTo(Math.SQRT1_2, 9);
  expect(edge.distance).toBeCloseTo(-Math.SQRT2, 1);
  edgeOf(...corner(39, 2), 100, 100, 40, 4, edge);
  expect(edge.x).toBeGreaterThan(0.999);
  const [x, y] = [40 * Math.cos(Math.PI / 6) ** 0.5, 40 * Math.sin(Math.PI / 6) ** 0.5];
  edgeOf(...corner(x, y), 100, 100, 40, 4, edge);
  expect(edge.y / edge.x).toBeCloseTo((y / x) ** 3, 9);
  expect(at(0.001, 0.001, 4)).toBeCloseTo(-40, 1);
});

test("a lens with squarer corners bends, and ends, along them", () => {
  const glass = {
    strength: 2,
    dispersion: 0.6,
    depth: 0.3,
    maxDepth: 36,
    dome: 0,
    splay: 1,
    relative: true,
    bezel: true,
  };
  const round = lensMap({ width: 200, height: 200, radius: 40 }, glass, light, 1);
  const squircle = lensMap({ width: 200, height: 200, radius: 40, exponent: 4 }, glass, light, 1);
  const inside = (map: typeof round, x: number, y: number) => map.shape[(y * map.columns + x) * 4 + 3]!;
  expect(inside(round, 200 - 40 + 31, 200 - 40 + 31)).toBe(0);
  expect(inside(squircle, 200 - 40 + 31, 200 - 40 + 31)).toBe(255);
  expect(inside(squircle, 200 - 40 + 36, 200 - 40 + 36)).toBe(0);
  expect(inside(squircle, 100, 0)).toBe(inside(round, 100, 0));
  const at = (200 - 40 + 31) * (200 + 1) * 4;
  expect(squircle.across[at]).toBeLessThan(128);
  expect(squircle.across[at]).toBe(squircle.down[at]);
  expect(round.across[at]).toBe(128);
  for (let x = 40; x < 160; x++) expect(squircle.down[(2 * 200 + x) * 4]).toBe(round.down[(2 * 200 + x) * 4]);
  const near = (map: typeof round) => map.down[((200 - 40 + 12) * 200 + 196) * 4]!;
  expect(128 - near(squircle)).toBeLessThan(128 - near(round));

  const said = lensMap({ width: 200, height: 200, radius: 40, exponent: 2 }, glass, light, 1);
  expect([...said.across]).toEqual([...round.across]);
  expect([...said.shape]).toEqual([...round.shape]);

  const path = outline({ width: 200, height: 200, radius: 40, exponent: 4 });
  expect(path.startsWith("M160.00 0.00")).toBe(true);
  expect(path.endsWith("Z")).toBe(true);
  const points = path
    .slice(1, -1)
    .split("L")
    .map((point) => point.split(" ").map(Number));
  const on = 160 + 40 / 2 ** 0.25;
  expect(points.some(([x, y]) => Math.abs(x! - on) < 0.01 && Math.abs(y! - on) < 0.01)).toBe(true);
  for (const [x, y] of points) expect(Math.abs(distance(x! - 100, y! - 100, 100, 100, 40, 4))).toBeLessThan(0.01);
});

test("reads how square the glass's corners are from its corner-shape", () => {
  const shaped = (shape: string) => {
    const glass = document.createElement("div");
    Object.defineProperty(glass, "offsetWidth", { value: 200 });
    Object.defineProperty(glass, "offsetHeight", { value: 100 });
    glass.style.borderTopLeftRadius = "20px";
    if (shape) glass.style.setProperty("corner-top-left-shape", shape);
    document.body.append(glass);
    const read = shapeOf(glass);
    glass.remove();
    return read;
  };
  expect(shaped("")).toEqual({ width: 200, height: 100, radius: 20 });
  expect(shaped("superellipse(1)")).toEqual({ width: 200, height: 100, radius: 20 });
  expect(shaped("superellipse(2)")).toEqual({ width: 200, height: 100, radius: 20, exponent: 4 });
  expect(shaped("squircle")).toEqual({ width: 200, height: 100, radius: 20, exponent: 4 });
  expect(shaped("superellipse(1.5)")!.exponent).toBeCloseTo(2 ** 1.5, 9);
  expect(shaped("superellipse(3)")!.exponent).toBe(8);
  expect(shaped("superellipse(infinity)")).toEqual({ width: 200, height: 100, radius: 0 });
  expect(shaped("square")).toEqual({ width: 200, height: 100, radius: 0 });
  expect(shaped("superellipse(12)")).toEqual({ width: 200, height: 100, radius: 0 });
  for (const less of [
    "superellipse(0)",
    "bevel",
    "superellipse(-1)",
    "scoop",
    "superellipse(-infinity)",
    "notch",
    "superellipse(0.5)",
  ]) {
    expect(shaped(less)).toEqual({ width: 200, height: 100, radius: 20 });
  }
});
