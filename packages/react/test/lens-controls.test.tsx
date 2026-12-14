import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Slider, Switch, TabBar } from "../src";
import { createLens } from "@tideglass/core/lens";
import { browse, SAFARI, CHROME, filterOf } from "./glass-browser";

beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {} }) as never,
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(80);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (!/thumb/.test(this.className)) return new DOMRect(0, 0, 80, 40);
    const x = Number(/translate\((-?[\d.]+)px/.exec(this.style.transform)?.[1] ?? 10);
    return new DOMRect(x, 4, 50, 32);
  });
  const context = {
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const pointer = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX: 10, clientY: 12 };

test("a held switch thumb shows the track inset and refracted, in place of the track under it", () => {
  browse(CHROME);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const track = toggle.querySelector<HTMLElement>(".lg-switch-bed:not(.lg-switch-inset)")!;
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  expect(inset.style.filter).toBe("");

  fireEvent.pointerDown(toggle, pointer);
  const filter = filterOf(inset);
  expect(filter?.getAttribute("filterUnits")).toBe("userSpaceOnUse");
  expect(filter?.querySelectorAll("feDisplacementMap")).toHaveLength(6);
  expect(inset.style.visibility).toBe("visible");
  expect(track.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);
  expect(track.style.getPropertyValue("mask-composite")).toBe("exclude");

  fireEvent.pointerCancel(toggle, pointer);
  expect(inset.style.filter).toBe("");
  expect(inset.style.visibility).toBe("");
  expect(track.style.getPropertyValue("mask-image")).toBe("");
});

test("in Safari, the lens is sized to the track's box and moves under a new filter id", () => {
  browse(SAFARI);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const bed = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;

  fireEvent.pointerDown(toggle, pointer);
  const first = filterOf(bed)!;
  expect(first.getAttribute("filterUnits")).toBe("objectBoundingBox");
  const id = first.id;
  fireEvent.pointerMove(toggle, { ...pointer, clientX: 25 });
  expect(filterOf(bed)?.id).not.toBe(id);
  fireEvent.pointerCancel(toggle, pointer);
});

test("a held slider thumb shows the track magnified, in place of the track under it", () => {
  browse(CHROME);
  const { container } = render(<Slider aria-label="Volume" defaultValue={40} />);
  const input = screen.getByRole("slider");
  const track = container.querySelector<HTMLElement>(".lg-slider-bed:not(.lg-slider-magnified)")!;
  const magnified = container.querySelector<HTMLElement>(".lg-slider-magnified")!;

  fireEvent.pointerDown(input, pointer);
  const filter = filterOf(magnified);
  expect(filter?.querySelector('feImage[result="shape"]')).not.toBeNull();
  expect(magnified.style.visibility).toBe("visible");
  expect(track.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);

  fireEvent.pointerUp(input, pointer);
  expect(magnified.style.filter).toBe("");
  expect(magnified.style.visibility).toBe("");
  expect(track.style.getPropertyValue("mask-image")).toBe("");
});

test("--lg-slider-bend sets how far a slider's rim bends", () => {
  browse(CHROME);
  const { container } = render(<Slider aria-label="Volume" defaultValue={40} />);
  const input = screen.getByRole("slider");
  const root = container.querySelector<HTMLElement>(".lg-slider")!;
  const thumb = container.querySelector<HTMLElement>(".lg-slider-thumb")!;
  const magnified = container.querySelector<HTMLElement>(".lg-slider-magnified")!;
  const reach = () => Number(filterOf(magnified)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(input, pointer);
  const own = reach();
  fireEvent.pointerUp(input, pointer);

  root.style.setProperty("--lg-switch-bend", "2");
  thumb.style.setProperty("--lg-switch-bend", "2");
  fireEvent.pointerDown(input, pointer);
  expect(reach()).toBeCloseTo(own);
  fireEvent.pointerUp(input, pointer);

  thumb.style.setProperty("--lg-slider-bend", "2");
  fireEvent.pointerDown(input, pointer);
  expect(reach()).toBeCloseTo(2 * 32 * 1.13);
  fireEvent.pointerUp(input, pointer);
});

test("--lg-switch-bend sets how far a switch's rim bends, and the slider's knob doesn't", () => {
  browse(CHROME);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const thumb = toggle.querySelector<HTMLElement>(".lg-switch-thumb")!;
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  const reach = () => Number(filterOf(inset)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(toggle, pointer);
  const own = reach();
  fireEvent.pointerCancel(toggle, pointer);

  thumb.style.setProperty("--lg-slider-bend", "2");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeCloseTo(own);
  fireEvent.pointerCancel(toggle, pointer);

  thumb.style.setProperty("--lg-switch-bend", "2");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeCloseTo(2 * 32 * 1.2);
  fireEvent.pointerCancel(toggle, pointer);
});

test("under data-tideglass-refraction off a switch's lifted thumb bends nothing, and bends as before once that's gone", () => {
  browse(CHROME);
  const { container } = render(
    <div data-tideglass-refraction="off">
      <Switch aria-label="Wi-Fi" />
    </div>,
  );
  const toggle = screen.getByRole("switch");
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  const reach = () => Number(filterOf(inset)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBe(0);
  fireEvent.pointerCancel(toggle, pointer);

  container.firstElementChild!.removeAttribute("data-tideglass-refraction");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeGreaterThan(0);
  fireEvent.pointerCancel(toggle, pointer);
});

test("a lifted tab bar lens shows the labels in full colour, refracted, in place of the labels under it", () => {
  browse(CHROME);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  const bar = container.querySelector<HTMLElement>(".lg-tab-bar")!;
  const labels = bar.querySelector<HTMLElement>(".lg-tab-labels:not(.lg-tab-lensed)")!;
  const lensed = bar.querySelector<HTMLElement>(".lg-tab-lensed")!;
  bar.style.padding = "4px";
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(176);

  fireEvent.pointerDown(screen.getByRole("tab", { name: "Week" }), pointer);
  expect(bar.hasAttribute("data-lensing")).toBe(true);
  expect(filterOf(lensed)?.querySelector('feImage[result="shape"]')).not.toBeNull();
  expect(lensed.style.visibility).toBe("visible");
  expect(labels.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);

  fireEvent.pointerUp(window, pointer);
  expect(bar.hasAttribute("data-lensing")).toBe(false);
  expect(lensed.style.filter).toBe("");
  expect(labels.style.getPropertyValue("mask-image")).toBe("");
});

test("a lifted tab bar lens splits its labels into colours as ink, drawn with no blend mode", () => {
  browse(CHROME);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  const bar = container.querySelector<HTMLElement>(".lg-tab-bar")!;
  const lens = bar.querySelector<HTMLElement>(".lg-tab-lens")!;
  const lensed = bar.querySelectorAll<HTMLElement>(".lg-tab-lensed");
  expect(lensed).toHaveLength(1);
  bar.style.padding = "4px";
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(176);

  for (const [shine, name, page] of [
    ["-1.5", "Week", "1"],
    ["1", "Day", "0"],
  ] as const) {
    lens.style.setProperty("--lg-lens-shine", shine);
    fireEvent.pointerDown(screen.getByRole("tab", { name }), pointer);
    const filter = filterOf(lensed[0]!)!;
    expect(filter.querySelectorAll('feBlend[mode="lighten"]')).toHaveLength(2);
    const base = [...filter.querySelectorAll("feColorMatrix")].find((m) =>
      m.getAttribute("result")?.match(/^inked-\d+$/),
    );
    expect(base?.getAttribute("values")?.split(/\s+/)[4]).toBe(page);
    expect(lensed[0]!.style.getPropertyValue("mix-blend-mode")).toBe("");
    expect(filter.querySelector("feGaussianBlur")).not.toBeNull();
    const scales = [...filter.querySelectorAll("feDisplacementMap")].map((map) => Number(map.getAttribute("scale")));
    expect(scales[0]! / scales[4]!).toBeCloseTo(1.8);
    fireEvent.pointerUp(window, pointer);
    expect(lensed[0]!.style.filter).toBe("");
  }
});

test("a lens bends as far as it has lifted", () => {
  browse(CHROME);
  const glass = document.createElement("div");
  const content = document.createElement("div");
  document.body.append(glass, content);
  const lens = createLens(glass, content, { strength: 0.3, dispersion: 0, depth: 2, dome: 0, splay: 1 });
  lens.setActive(true);
  const reach = () => Number(filterOf(content)!.querySelector("feDisplacementMap")!.getAttribute("scale"));
  const full = reach();
  expect(full).toBeGreaterThan(0);
  lens.update(0.5);
  expect(reach()).toBeCloseTo(full / 2);
  lens.update(0);
  expect(reach()).toBe(0);
  lens.destroy();
  glass.remove();
  content.remove();
});

test("the light on a lens's rim lifts with it where it's asked to, and stands at full strength where it isn't", () => {
  browse(CHROME);
  for (const lightLifts of [true, false]) {
    const glass = document.createElement("div");
    const content = document.createElement("div");
    glass.style.setProperty("--lg-lens-shine", "1");
    document.body.append(glass, content);
    const lens = createLens(glass, content, {
      strength: 0.3,
      dispersion: 0,
      depth: 2,
      dome: 0,
      splay: 1,
      shine: 0.5,
      lightLifts,
    });
    lens.setActive(true);
    const light = () =>
      Number(filterOf(content)!.querySelector('feComposite[k3="1"][in^="glint"]')!.getAttribute("k2"));
    expect(light()).toBeCloseTo(0.5);
    lens.update(0.5);
    expect(light()).toBeCloseTo(lightLifts ? 0.25 : 0.5);
    lens.update(0);
    expect(light()).toBeCloseTo(lightLifts ? 0 : 0.5);
    lens.destroy();
    glass.remove();
    content.remove();
  }
});
