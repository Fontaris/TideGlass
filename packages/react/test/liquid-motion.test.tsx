import { expect, test, vi, afterEach } from "vitest";
import { bubbleFrame, bubbleMotion } from "@tideglass/core/bubble-motion";
import { traceMerge } from "@tideglass/core/merge-fallback";
import { liquidField } from "@tideglass/motion/droplets";
import { rangeTravel, sliderTravel } from "@tideglass/core/rail-motion";
import { drag } from "@tideglass/core/pointer";
import { fireEvent } from "@testing-library/react";

const box = { width: 232, height: 144, origin: 42, tip: 36, gap: 12, up: false };
const reduce = () =>
  vi
    .spyOn(window, "matchMedia")
    .mockImplementation((media) => ({ matches: media.includes("reduced-motion"), media }) as MediaQueryList);
afterEach(() => {
  vi.restoreAllMocks();
});

test("the popover starts at the trigger, drops vertically, then expands and settles", () => {
  const start = bubbleFrame(box, 0),
    pendant = bubbleFrame(box, 0.2),
    body = bubbleFrame(box, 0.7);
  expect(start.span).toBe(box.origin);
  expect(start.x + start.span / 2).toBeCloseTo(box.tip);
  expect(start.edge).toBeLessThan(-box.gap);
  expect(pendant.span).toBe(start.span);
  expect(pendant.rise).toBeGreaterThan(pendant.span);
  expect(pendant.neck).toBeGreaterThan(0);
  expect(pendant.content).toBe(0);
  expect(body.span).toBeGreaterThan(pendant.span);
  expect(body.content).toBeGreaterThan(0);
  expect(bubbleFrame(box, 1.07).rise).toBeGreaterThan(box.height);
  expect(bubbleFrame(box, 1)).toMatchObject({ sx: 1, sy: 1, neck: 0, content: 1 });
});

test("an upward popover mirrors the downward path even during recoil", () => {
  for (const t of [0, 0.1, 0.5, 0.83, 1, 1.06]) {
    const down = bubbleFrame(box, t),
      up = bubbleFrame({ ...box, up: true }, t);
    expect(up.y + up.rise + down.y).toBeCloseTo(box.height);
    expect(up.x).toBe(down.x);
    expect(up.neck).toBe(down.neck);
  }
});

test("reduced motion finishes a bubble immediately and releases all temporary geometry", () => {
  reduce();
  const button = document.createElement("button"),
    panel = document.createElement("div");
  button.innerHTML = '<span class="tg-summary"></span>';
  panel.innerHTML = '<div class="tg-surface-body"></div>';
  const closed = vi.fn();
  const move = bubbleMotion(button, panel, closed);
  move.measure(box);
  move.play(true);
  expect(closed).not.toHaveBeenCalled();
  move.play(false);
  expect(closed).toHaveBeenCalledOnce();
  expect(panel.hasAttribute("data-stretching")).toBe(false);
  expect(panel.style.getPropertyValue("--tg-neck")).toBe("");
  expect(panel.firstElementChild!.getAttribute("style") || "").toBe("");
  move.dispose();
});

test("merge and separation retain momentum without inverting the drop centres", () => {
  const field = (t: number) => liquidField("merge", 320, 132, t, 0, 0, false);
  expect(field(0)(160, 66)).toBeGreaterThan(0);
  expect(field(1)(160, 66)).toBeLessThan(0);
  expect(field(-0.1)(38, 66)).toBeLessThan(field(0)(38, 66));
  expect(field(1.1)(160, 13)).toBeLessThan(field(1)(160, 13));
  for (const t of [-0.14, 0, 0.32, 0.8, 1, 1.14]) {
    const d = field(t);
    expect(d(35, 39)).toBeCloseTo(d(285, 93));
    expect(d(0, 66)).toBeGreaterThan(0);
    expect(d(160, 0)).toBeGreaterThan(0);
  }
});

test("the fallback contour follows the same break point as the optical field", () => {
  for (const level of [-0.1, 0, 0.25, 0.55, 0.64, 0.8, 0.95, 1, 1.12]) {
    const shape = traceMerge(360, 140, level, 0.045);
    const d = liquidField("merge", 360, 140, level, 0.045, 0, false);
    expect(shape.match(/M/g)).toHaveLength(d(180, 70) <= 0 ? 1 : 2);
    expect(shape).not.toMatch(/NaN|Infinity/);
    for (const [, x, y] of shape.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) {
      if (Math.abs(Number(d(Number(x), Number(y)))) > 0.35) throw new Error("contour escaped the water surface");
    }
  }
});

test("rail bindings mirror the current model and stop observing after disposal", async () => {
  reduce();
  const rail = document.createElement("div");
  rail.innerHTML = '<span data-position="25"></span><span data-position="75"></span>';
  const handles = rail.querySelectorAll("span");
  const end = rangeTravel(rail, handles);
  expect(rail.style.getPropertyValue("--tg-span")).toBe("50%");
  handles[0]!.dataset.position = "80";
  await Promise.resolve();
  expect(rail.style.getPropertyValue("--tg-lo")).toBe("75%");
  expect(rail.style.getPropertyValue("--tg-hi")).toBe("80%");
  end();
  handles[1]!.dataset.position = "12";
  await Promise.resolve();
  expect(rail.style.getPropertyValue("--tg-lo")).toBe("75%");
  const paint = vi.fn();
  const stop = sliderTravel(rail, paint);
  rail.style.setProperty("--lg-progress", ".4");
  await Promise.resolve();
  expect(rail.style.getPropertyValue("--tg-travel")).toBe("0.4");
  expect(paint).toHaveBeenCalledTimes(2);
  stop();
});

test("cancelled gestures and secondary pointers never commit a drag", () => {
  const target = document.createElement("div");
  const handlers = { start: vi.fn(), move: vi.fn(), end: vi.fn(), cancel: vi.fn() };
  const binding = drag(target, handlers);
  fireEvent.pointerDown(target, { button: 0, pointerId: 2, isPrimary: false });
  fireEvent.pointerDown(target, { button: 0, pointerId: 3, isPrimary: true, clientX: 17 });
  fireEvent.pointerUp(target, { button: 0, pointerId: 9, clientX: 58 });
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.pointerUp(target, { button: 0, pointerId: 3, clientX: 58 });
  expect(handlers.start).toHaveBeenCalledOnce();
  expect(handlers.end).not.toHaveBeenCalled();
  expect(handlers.cancel).toHaveBeenCalledOnce();
  binding.dispose();
  fireEvent.pointerDown(target, { button: 0, pointerId: 2 });
  expect(handlers.start).toHaveBeenCalledOnce();
});
