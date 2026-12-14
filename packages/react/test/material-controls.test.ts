import { test, expect } from "vitest";
import { materialOf } from "@tideglass/core/material";
import { tuning } from "@tideglass/core/lens";
import { GLASS } from "@tideglass/core/refraction";

const shape = { width: 180, height: 60, radius: 30 };

test("a zero bend leaves highlights and dispersion independently adjustable", () => {
  const style = document.createElement("div").style;
  style.setProperty("--tg-bend", "0");
  style.setProperty("--tg-glint", "0.9");
  style.setProperty("--tg-dispersion", "0.7");
  const first = tuning(style, shape, GLASS);
  expect(first.reach).toBe(0);
  expect(first.dispersion).toBeGreaterThan(0);
  expect(materialOf(style).shine).toBeCloseTo(0.9);
  style.setProperty("--tg-glint", "0");
  expect(tuning(style, shape, GLASS)).toEqual(first);
  expect(materialOf(style).shine).toBe(0);
});

test("material limits hold for a strong preset and negative input", () => {
  const style = document.createElement("div").style;
  style.setProperty("--tg-blur", "100px");
  style.setProperty("--tg-bend", "1.2");
  style.setProperty("--tg-glint", "-1");
  style.setProperty("--tg-dispersion", "-1");
  expect(materialOf(style)).toEqual({ bend: 1, shine: 0, split: 0, frost: 32 });
  const strong = tuning(style, shape, GLASS);
  style.setProperty("--tg-bend", ".28");
  expect(tuning(style, shape, GLASS).reach).toBeCloseTo(strong.reach * 0.28);
  expect(strong.dispersion).toBe(0);
});

test("an unset material preserves the component's own optics", () => {
  const style = document.createElement("div").style;
  style.setProperty("--lg-glass-bend", "1.4");
  style.setProperty("--lg-glass-dispersion", "0.8");
  const native = tuning(style, shape, GLASS);
  expect(native.dispersion).toBe(0.8);
  style.setProperty("--tg-bend", ".28");
  expect(tuning(style, shape, GLASS).reach).toBeCloseTo(native.reach);
});
