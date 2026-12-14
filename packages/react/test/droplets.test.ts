import { expect, test, vi } from "vitest";
import { waterEnvironment } from "@tideglass/core/water-environment";
import { refractWater } from "@tideglass/core/water-sampling";
import { liquidField } from "@tideglass/motion/droplets";

test("a known progress amount has an empty region beyond the bead", () => {
  const bar = (level: number) => liquidField("progress", 240, 24, level, 0, 0, false);
  expect(bar(0)(4, 12)).toBeGreaterThan(0);
  expect(bar(0.5)(110, 12)).toBeLessThan(0);
  expect(bar(0.5)(125, 12)).toBeGreaterThan(0);
  expect(bar(1)(225, 12)).toBeLessThan(0);
});

test("surface motion affects the waterline while leaving the base still", () => {
  const tank = (lag: number) => liquidField("brightness", 80, 210, 0.6, lag, 0, false);
  expect(tank(0.2)(55, 88)).not.toBe(tank(0)(55, 88));
  expect(tank(0.2)(40, 180)).toBe(tank(0)(40, 180));
  expect(tank(0)(40, 10)).toBeGreaterThan(0);
});

test("the three liquid drops rotate and change the field", () => {
  const drops = (time: number) => liquidField("loader", 100, 100, 0, 0, time, false);
  expect(drops(0)(50, 20)).toBeLessThan(0);
  expect(drops(0)(50, 20)).not.toBe(drops(0.4)(50, 20));
  expect(drops(0.4)(0, 0)).toBeGreaterThan(0);
});

const clear = [0, 0, 0, 0];
function canvas(width: number, height: number) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) } as ImageData;
}

test("water displaces the pattern without separating the colour channels", () => {
  const frame = canvas(120, 24);
  const field = liquidField("progress", 120, 24, 1, 0, 0, false);
  const stripes = frame.data.map((_, i) => (i % 4 === 3 ? 255 : Math.floor(i / 480) % 6 < 3 ? 42 : 192));
  refractWater(frame, field, stripes, 7, 0, clear);
  const flat = frame.data.slice();
  refractWater(frame, field, stripes, 7, 0.65, clear);
  expect(frame.data.some((v, i) => v !== flat[i])).toBe(true);
  expect(frame.data.every((v, i) => i % 4 === 3 || v === frame.data[i - (i % 4)])).toBe(true);
});

for (const kind of ["progress", "brightness", "loader"] as const) {
  test(kind + " preserves every background colour up to the edge", () => {
    const frame = canvas(90, 90);
    const field = liquidField(kind, 90, 90, 0.7, 0, 0.25, false);
    const colour = [24, 113, 222, 255];
    const patch = frame.data.map((_, i) => colour[i % 4]!);
    refractWater(frame, field, patch, 18, 0.88, clear);
    const pixels = frame.data;
    expect(pixels.some((v, i) => i % 4 === 3 && v > 0 && v < 255)).toBe(true);
    expect(pixels.every((v, i) => i % 4 === 3 || !pixels[i - (i % 4) + 3] || v === colour[i % 4])).toBe(true);
    refractWater(frame, field, patch.fill(0), 18, 0.88, clear);
    expect(pixels.every((v) => v === 0)).toBe(true);
  });
}

test("subpixel motion is continuous, with a single field evaluation per sample", () => {
  const frame = canvas(5, 3);
  const source = frame.data.map((_, i) => (i % 4 === 3 ? 255 : 40 * (Math.floor(i / 4) % 5)));
  let calls = 0;
  const field = (x: number) => {
    calls++;
    return x - 3.5;
  };
  const red = (bend: number) => {
    refractWater(frame, field, source, 2, bend, clear);
    return frame.data[(5 + 2) * 4]!;
  };
  const start = red(0);
  expect(calls).toBe(7 * 5);
  const small = red(0.1),
    large = red(0.2);
  expect(start).toBe(80);
  expect(small).toBeLessThan(start);
  expect(large).toBeLessThan(small);
  expect(large).toBeGreaterThan(40);
});
test("transparent texels do not bleed colour into the glass", () => {
  const frame = canvas(3, 1);
  const source = Uint8ClampedArray.of(220, 0, 0, 0, 12, 120, 181, 255, 245, 255, 0, 0);
  refractWater(frame, (x) => x - 2.5, source, 2, 0.23, clear);
  expect([...frame.data.slice(4, 7)]).toEqual([12, 120, 181]);
  expect(frame.data[7]).toBeGreaterThan(0);
  expect(frame.data[7]).toBeLessThan(255);
});
test("mirrored droplets have mirrored refraction, including on small canvases", () => {
  const frame = canvas(35, 19);
  const sample = frame.data.map((_, i) => (i % 4 === 3 ? 255 : 12 * Math.abs((Math.floor(i / 4) % 35) - 17)));
  refractWater(frame, (x, y) => Math.hypot(x - 17.5, y - 9.5) - 9, sample, 7, 0.62, clear);
  for (let y = 0; y < 19; y++)
    for (let x = 0; x < 17; x++) {
      expect(Math.abs(frame.data[(35 * y + x) * 4]! - frame.data[(35 * y + 34 - x) * 4]!)).toBeLessThanOrEqual(1);
    }
});

test("the distant scene adds detail inside a bead without a bright outline or introduced pigment", () => {
  const frame = canvas(33, 33);
  const liquid = (x: number, y: number) => Math.hypot(x - 16.5, y - 16.5) - 14;
  const patch = frame.data.map((_, i) => (i % 4 === 3 ? 255 : 38));
  const pixels = canvas(33, 33);
  pixels.data.fill(185);
  for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = 255;
  const environment = { pixels, left: -0.5, top: -0.5, dx: 1, dy: 1, reachX: 9, reachY: 9 };
  const run = (bend: number) => refractWater(frame, liquid, patch, 14, bend, clear, undefined, environment);
  run(0);
  const empty = frame.data.slice();
  run(0.4);
  const red = (x: number, y: number) => frame.data[4 * (y * 33 + x)];
  expect(red(16, 16)).toBe(38);
  expect(red(30, 16)).toBe(38);
  expect(red(23, 16)).toBeGreaterThan(38);
  for (let i = 0; i < frame.data.length; i += 4) {
    expect(frame.data[i + 3]).toBe(empty[i + 3]);
    if (!frame.data[i + 3]) continue;
    expect(frame.data[i]).toBe(frame.data[i + 2]);
    expect(frame.data[i]).toBe(frame.data[i + 1]);
    expect(frame.data[i]).toBeLessThanOrEqual(185);
  }
  pixels.data.fill(0);
  run(0.6);
  expect(frame.data).toEqual(empty);
  pixels.data.set(patch);
  run(1);
  expect(frame.data).toEqual(empty);
});

test("sharing an environment costs one readback per image, or one per frame for a canvas", () => {
  const mock = { clearRect() {}, drawImage() {}, getImageData: vi.fn(() => canvas(80, 80)) };
  const method = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mock as never);
  try {
    const image = document.createElement("img"),
      paper = document.createElement("canvas");
    const bounds = new DOMRect(0, 0, 320, 240);
    image.getBoundingClientRect = paper.getBoundingClientRect = () => bounds;
    const read = (source: HTMLElement, time: number) =>
      waterEnvironment(source, new DOMRect(8, 6, 120, 40), 120, 40, time);
    expect(read(image, 0)?.pixels).toBe(read(image, 36)?.pixels);
    expect(mock.getImageData).toHaveBeenCalledTimes(1);
    image.dispatchEvent(new Event("load"));
    read(image, 41);
    expect(mock.getImageData).toHaveBeenCalledTimes(2);
    expect(read(paper, 51)?.pixels).toBe(read(paper, 51)?.pixels);
    read(paper, 68);
    expect(mock.getImageData).toHaveBeenCalledTimes(4);
    expect(read(document.createElement("div"), 80)).toBeUndefined();
  } finally {
    method.mockRestore();
  }
});
