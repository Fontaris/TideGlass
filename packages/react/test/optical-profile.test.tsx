import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { addWave, stopWaves, lifetime, surfaceWaves } from "@tideglass/core/surface-waves";
import { floatingMaterial } from "@tideglass/core/floating-material";
import { waterRay } from "@tideglass/core/optical-profile";
import { glyphField } from "@tideglass/core/glyph-field";
import { clockWidth } from "@tideglass/core/glass-text";
import { onThemeChange } from "@tideglass/core/refraction";
import { LiquidGeometry } from "@tideglass/motion/liquid-geometry";
import { liquidField, type LiquidKind } from "@tideglass/motion/droplets";
import { GlassText } from "../src";

test("rays leave the flat face in place and approach grazing incidence without a jump", () => {
  expect(waterRay(0)).toBe(0);
  let previous = 0;
  for (let i = 1; i <= 256; i++) {
    const pull = waterRay(i / 256);
    expect(pull).toBeGreaterThan(previous);
    expect(pull - previous).toBeLessThan(0.15);
    previous = pull;
  }
  expect(previous).toBeCloseTo(1, 7);
});

test("the glyph field keeps holes transparent and flips its normals at the inner rim", () => {
  const width = 29,
    height = 29,
    data = new Uint8ClampedArray(width * height * 4);
  const mask = { width, height, data } as ImageData;
  expect(glyphField(mask)).toBeNull();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const r = Math.hypot(x - 14, y - 14);
      if (r > 5 && r < 12) data[4 * (y * width + x) + 3] = 255;
    }
  const field = glyphField(mask)!;
  const pixel = (x: number, c: number) => field.pixels[4 * (14 * width + x) + c]!;
  expect(pixel(14, 2)).toBeGreaterThan(128);
  expect(pixel(0, 2)).toBeGreaterThan(128);
  expect(pixel(6, 2)).toBeLessThan(128);
  expect(pixel(3, 0)).toBeLessThan(128);
  expect(pixel(8, 0)).toBeGreaterThan(128);
  expect(field.radius).toBeGreaterThan(2);
});

test("clock digits have a fixed advance, with ordinary selectable text on an unmarked page", () => {
  expect(clockWidth("11:11", "clock")).toBe(clockWidth("08:08", "clock"));
  expect(clockWidth("六月", "clock")).toBeUndefined();
  const view = render(<GlassText face="clock" text="16:00" className="stamp" />);
  const host = view.container.querySelector(".stamp")!;
  expect(host.hasAttribute("data-clock")).toBe(true);
  expect(host.hasAttribute("data-drawn")).toBe(false);
  expect(host.textContent).toEqual("16:00");
  view.rerender(<GlassText text="潮汐" />);
  expect(host.hasAttribute("data-clock")).toBe(false);
  expect(host.textContent).toEqual("潮汐");
});

test("inline knob changes refit the material, ignoring unrelated child spring frames", async () => {
  const scope = document.createElement("div");
  const child = scope.appendChild(document.createElement("div"));
  scope.dataset.tideglassMaterial = "custom";
  document.body.append(scope);
  const update = vi.fn();
  const stop = onThemeChange(update);
  try {
    child.style.setProperty("--lg-lift", "0.3");
    scope.style.margin = "0px";
    await Promise.resolve();
    expect(update).not.toHaveBeenCalled();
    scope.style.setProperty("--tg-blur", "12px");
    scope.style.setProperty("--tg-bend", "0.6");
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(1);
    scope.dataset.tideglassMaterial = "ios18";
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(2);
    stop();
    scope.style.setProperty("--tg-blur", "16px");
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(2);
  } finally {
    stop();
    scope.remove();
  }
});

test("a floating panel mirrors its origin and yields to inherited materials when reparented", async () => {
  const scope = document.createElement("section");
  scope.dataset.tideglassMaterial = "ios26";
  scope.dataset.theme = "dark";
  scope.style.setProperty("--tg-glint", "0.32");
  const trigger = scope.appendChild(document.createElement("button"));
  const layer = document.createElement("div");
  document.body.append(scope, layer);
  const release = floatingMaterial(trigger, layer);
  try {
    expect(layer.dataset.tideglassMaterial).toBe("ios26");
    expect(layer.dataset.theme).toBe("dark");
    expect(layer.style.getPropertyValue("--tg-glint")).toBe("0.32");
    scope.style.setProperty("--tg-glint", "0.6");
    await Promise.resolve();
    expect(layer.style.getPropertyValue("--tg-glint")).toBe("0.6");
    delete scope.dataset.theme;
    scope.dataset.tideglassMaterial = "ios27";
    await Promise.resolve();
    expect(layer.dataset.theme).toBeUndefined();
    expect(layer.dataset.tideglassMaterial).toBe("ios27");
    scope.append(layer);
    scope.dataset.tideglassMaterial = "ios18";
    await Promise.resolve();
    expect(layer.style.getPropertyValue("--tg-glint")).toBe("");
    expect(layer.dataset.tideglassMaterial).toBeUndefined();
    release();
    document.body.append(layer);
    scope.dataset.tideglassMaterial = "ios26";
    await Promise.resolve();
    expect(layer.dataset.tideglassMaterial).toBeUndefined();
  } finally {
    release();
    layer.remove();
    scope.remove();
  }
});

test("a portal releases its first theme when the source matches its new parent", async () => {
  const host = document.createElement("main");
  const trigger = host.appendChild(document.createElement("button"));
  const card = host.appendChild(document.createElement("div"));
  host.dataset.theme = "light";
  trigger.dataset.theme = card.dataset.theme = "dark";
  document.body.append(host);
  const release = floatingMaterial(trigger, card);
  try {
    expect(card.dataset.theme).toBe("dark");
    trigger.dataset.theme = "light";
    await Promise.resolve();
    expect(card.dataset.theme).toBeUndefined();
    expect(card.closest("[data-theme]")).toBe(host);
    host.dataset.theme = "dark";
    await Promise.resolve();
    expect(card.dataset.theme).toBe("light");
  } finally {
    release();
    host.remove();
  }
});

test("three wave fronts interfere only in their originating lens, then return to the static cache", () => {
  const a = document.createElement("button"),
    b = document.createElement("button");
  for (const start of [0, 10, 20, 30]) addWave(a, { x: start / 100, y: 0.2, start });
  expect(surfaceWaves(b, 100, 1)).toBeUndefined();
  const data = surfaceWaves(a, 100, 0.7)!;
  expect(data).toHaveLength(12);
  expect(data[0]).toBeCloseTo(0.1);
  expect(data[2]).toBeCloseTo(90 / lifetime);
  expect(data[3]).toBeCloseTo(0.7);
  expect(surfaceWaves(a, lifetime + 10, 0.7)).toHaveLength(8);
  expect(surfaceWaves(a, lifetime + 30, 0.7)).toBeUndefined();
  addWave(b, { x: 0.5, y: 0.5, start: 42 });
  stopWaves(b);
  expect(surfaceWaves(b, 72, 1)).toBeUndefined();
});

test("all moving geometries describe the same pose for the GPU and fallback paths", () => {
  const shapes: Record<LiquidKind, string> = {
    brightness: "pool",
    progress: "stream",
    loader: "beads",
    voice: "voice",
    typing: "beads",
    burst: "beads",
    flight: "flight",
    merge: "merge",
  };
  const data = new LiquidGeometry();
  const levels = Array.from({ length: 90 }, (_, i) => i / 90);
  const flight = { scale: 0.9, rotation: Math.PI / 3, stretch: 0.4 };
  for (const kind of Object.keys(shapes) as LiquidKind[]) {
    const cpu = liquidField(kind, 112, 76, 0.65, 0.03, 0.15, false, levels, flight);
    const gpu = liquidField(kind, 112, 76, 0.65, 0.03, 0.15, false, levels, flight, data);
    expect(data.kind).toEqual(shapes[kind]);
    expect(data.values.every(Number.isFinite)).toBe(true);
    for (const x of [3, 19, 41, 56, 95]) for (const y of [1, 18, 38, 62]) expect(gpu(x, y)).toBeCloseTo(cpu(x, y), 5);
  }
  liquidField("brightness", 44, 155, 0, 0, 0, false, [], undefined, data);
  expect(data.kind).toBe("empty");
});
