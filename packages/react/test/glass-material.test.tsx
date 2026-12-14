import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Glass, SegmentedControl } from "../src";
import { alongRimMap, rimMap } from "../src/internal/refraction";
import { browse, SAFARI, CHROME, filterOf } from "./glass-browser";
import { layout, marked } from "./glass-layout";

test("with nothing marked, Chromium bends the live backdrop with the same lens", () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const id = /^url\("#([^"]+)"\) var\(--lg-finish, saturate\(1\.5\)\)$/.exec(
    glass.style.getPropertyValue("--lg-filter"),
  )?.[1];
  const filter = document.getElementById(id!)!;
  expect(filter.querySelectorAll("feDisplacementMap")).toHaveLength(6);
  expect(filter.querySelector("feDisplacementMap")!.getAttribute("scale")).toBe(String(2 * 30 * 1.12));
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("lights its rim as iOS does: a line at the very edge, lit from the top left and bottom right", () => {
  const { columns, data } = rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3);
  const alpha = (x: number, y: number) => data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  for (const [x, y] of [
    [80, 0],
    [80, 55.9],
    [0, 28],
    [159.9, 28],
  ] as const)
    expect(alpha(x, y)).toBeGreaterThan(0.55);
  expect(alpha(80, 0.5)).toBeLessThan(alpha(80, 0));
  expect(alpha(80, 0.5)).toBeGreaterThan(0.3);
  expect(alpha(80, 1.1)).toBeLessThan(0.1);
  expect(alpha(80, 1.4)).toBe(0);
  expect(alpha(80, 28)).toBe(0);
  const corner = (x: number, y: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(x + 27.7 * Math.cos(angle), y + 27.7 * Math.sin(angle));
  };
  expect(corner(28, 28, -135)).toBeGreaterThan(0.45);
  expect(corner(132, 28, 45)).toBeGreaterThan(0.45);
  expect(corner(132, 28, -45)).toBeLessThan(0.03);
  expect(corner(28, 28, 135)).toBeLessThan(0.03);
  const dark = rimMap({ width: 160, height: 56, radius: 28 }, 0.3, 3).data;
  expect(dark[Math.floor(80 * 3) * 4 + 3]! / 255).toBeCloseTo((alpha(80, 0) * 0.3) / 0.65, 2);

  const pixel = ({ columns, data }: ReturnType<typeof rimMap>, x: number, y: number) => {
    const i = (Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4;
    return [...data.slice(i, i + 4)];
  };
  const unlit = rimMap({ width: 160, height: 56, radius: 28 }, 0, 3, [0, 0, 0, 0.08]);
  expect(pixel(unlit, 80, 0)).toEqual([0, 0, 0, Math.round(255 * 0.08)]);
  expect(pixel(unlit, 80, 0.4)).toEqual([0, 0, 0, Math.round(255 * 0.04)]);
  expect(pixel(unlit, 80, 0.7)).toEqual([0, 0, 0, 0]);
  const lit = pixel(rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3, [0, 0, 0, 0.08]), 80, 0);
  expect(lit[3]! / 255).toBeCloseTo(alpha(80, 0) + 0.08 * (1 - alpha(80, 0)), 2);
  expect(lit[0]).toBeGreaterThan(220);
});

test("lights a squircle's rim along its own curve, not a circle's", () => {
  const round = rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3);
  const squircle = rimMap({ width: 160, height: 56, radius: 28, exponent: 4 }, 0.65, 3, [0, 0, 0, 0.08]);
  const alpha = ({ columns, data }: typeof round, x: number, y: number) =>
    data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  const out = (map: typeof round, x: number, y: number, degrees: number, far: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(map, x + far * Math.cos(angle), y + far * Math.sin(angle));
  };
  expect(out(round, 28, 28, -135, 27.7)).toBeGreaterThan(0.45);
  expect(out(round, 28, 28, -135, 33)).toBe(0);
  expect(out(squircle, 28, 28, -135, 33)).toBeGreaterThan(0.45);
  expect(out(squircle, 28, 28, -135, 27.7)).toBe(0);
  expect(out(squircle, 28, 28, -135, 34.5)).toBe(0);
  expect(out(squircle, 132, 28, 45, 33)).toBeGreaterThan(0.45);
  expect(out(squircle, 132, 28, -45, 33.1)).toBeGreaterThan(0.02);
  expect(out(squircle, 132, 28, -45, 33.1)).toBeLessThan(0.1);
  expect(out(squircle, 132, 28, -45, 27.7)).toBe(0);
  for (const x of [40, 80, 120])
    expect(alpha(squircle, x, 0.5)).toBeCloseTo(
      alpha(rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3, [0, 0, 0, 0.08]), x, 0.5),
      9,
    );

  const field = alongRimMap({ width: 160, height: 56, radius: 28, exponent: 4 }, 0.5, 3);
  const plain = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.5, 3);
  expect(alpha(field, 148, 1)).toBeGreaterThan(0.2);
  expect(alpha(plain, 148, 1)).toBe(0);
});

test("glass whose corners are a squircle's is fitted with a lens of its own", () => {
  browse(CHROME);
  layout.boxes = {
    round: new DOMRect(0, 0, 200, 100),
    squircle: new DOMRect(0, 0, 200, 100),
    named: new DOMRect(0, 0, 200, 100),
  };
  render(
    <div>
      <style>{`.cornered { border-top-left-radius: 24px } .squircle { corner-top-left-shape: superellipse(2) }`}</style>
      <Glass data-testid="round" className="cornered" />
      <Glass data-testid="squircle" className="cornered squircle" />
      <Glass data-testid="named" className="cornered squircle" />
    </div>,
  );
  const lens = (id: string) => screen.getByTestId(id).style.getPropertyValue("--lg-filter");
  expect(lens("round")).toMatch(/^url\("#/);
  expect(lens("squircle")).toMatch(/^url\("#/);
  expect(lens("squircle")).not.toBe(lens("round"));
  expect(lens("named")).toBe(lens("squircle"));
});

test("a segmented control's lifted lens is fitted for its corners' shape too", () => {
  browse(CHROME);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(
    <div>
      <style>{`.lg-tab-lens { border-top-left-radius: 14px } .squircle .lg-tab-lens { corner-top-left-shape: superellipse(2) }`}</style>
      <SegmentedControl aria-label="Round" items={items} defaultValue="day" />
      <div className="squircle">
        <SegmentedControl aria-label="Squircle" items={items} defaultValue="day" />
      </div>
    </div>,
  );
  const [round, squircle] = [...container.querySelectorAll<HTMLElement>(".lg-tab-lens")].map((lens) =>
    lens.style.getPropertyValue("--lg-filter"),
  );
  expect(round).toMatch(/^url\("#tideglass-selection-/);
  expect(squircle).toMatch(/^url\("#tideglass-selection-/);
  expect(squircle).not.toBe(round);
});

test("lights a field's rim as macOS does: a line along the top and bottom edges with a glow inside it, and none at the ends", () => {
  const { columns, data } = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.5, 3);
  const alpha = (x: number, y: number) => data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  for (const y of [0, 55.9]) expect(alpha(80, y)).toBeGreaterThan(0.45);
  expect([...data.slice(80 * 3 * 4, 80 * 3 * 4 + 3)]).toEqual([255, 255, 255]);
  expect(alpha(80, 0.5)).toBeLessThan(alpha(80, 0));
  expect(alpha(80, 0.5)).toBeGreaterThan(0.3);
  expect(alpha(80, 1.5) / 0.5).toBeCloseTo(0.12, 1);
  expect(alpha(80, 4)).toBeGreaterThan(0);
  expect(alpha(80, 4)).toBeLessThan(alpha(80, 1.5));
  expect(alpha(80, 7.2)).toBe(0);
  expect(alpha(80, 28)).toBe(0);
  for (const x of [0, 159.9]) expect(alpha(x, 28)).toBe(0);
  const corner = (x: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(x + 27.7 * Math.cos(angle), 28 + 27.7 * Math.sin(angle));
  };
  for (const [x, towards] of [
    [28, 180],
    [132, 0],
  ] as const) {
    for (const side of [-1, 1]) {
      expect(corner(x, towards + side * 80)).toBeGreaterThan(0.35);
      expect(corner(x, towards + side * 45)).toBeLessThan(0.5 * corner(x, towards + side * 80));
      expect(corner(x, towards + side * 10)).toBeLessThan(0.01);
    }
  }
  const dim = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.27, 3).data;
  expect(dim[Math.floor(80 * 3) * 4 + 3]! / 255).toBeCloseTo((alpha(80, 0) * 0.27) / 0.5, 2);
});

test("takes new settings on its next render, with no resize", () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const scene = (bend: number, dispersion: number, shine: number) => (
    <div>
      <div data-tideglass-backdrop />
      <Glass
        data-testid="glass"
        style={
          {
            "--lg-glass-bend": bend,
            "--lg-glass-dispersion": dispersion,
            "--lg-rim-shine": shine,
          } as React.CSSProperties
        }
      />
    </div>
  );
  const { rerender } = render(scene(0.45, 0.4, 0.3));
  const scales = () =>
    [...filterOf(marked())!.querySelectorAll('feDisplacementMap[in2="across-pull-0"]')].map((pass) =>
      Number(pass.getAttribute("scale")),
    );
  expect(scales()[0]).toBeCloseTo(0.45 * 30 * 1.08);
  expect(scales()[2]).toBeCloseTo(0.45 * 30);
  const painted = vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;

  rerender(scene(0.2, 1.5, 0.27));
  expect(scales()[0]).toBeCloseTo(0.2 * 30 * 1.3);
  expect(scales()[2]).toBeCloseTo(0.2 * 30);
  expect(vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length).toBe(painted + 1);

  rerender(scene(0.2, 0, 0.27));
  expect(scales()[0]).toBeCloseTo(scales()[2]!);
});

test("turning reflections off clears the old rim while the background still bends", () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const scene = (shine: number) => (
    <div>
      <div data-tideglass-backdrop />
      <Glass
        data-testid="glass"
        style={{ "--lg-rim-shine": shine, "--lg-edge": "transparent" } as React.CSSProperties}
      />
    </div>
  );
  const { rerender } = render(scene(0.7));
  const rim = () => screen.getByTestId("glass").style.getPropertyValue("--lg-rim");
  expect(rim()).toMatch(/^url/);
  rerender(scene(0));
  expect(rim()).toBe("none");
  const pull = filterOf(marked())!.querySelector('feDisplacementMap[in2="across-pull-0"]');
  expect(Number(pull?.getAttribute("scale"))).toBeGreaterThan(0);
  rerender(scene(0.7));
  expect(rim()).toMatch(/^url/);
});

test("paints its rim again when the page's theme changes", async () => {
  browse(SAFARI);
  layout.boxes = { glass: new DOMRect(0, 0, 123, 45) };
  render(
    <div data-testid="page">
      <Glass data-testid="glass" style={{ "--lg-rim-shine": "0.61" } as React.CSSProperties} />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  const painted = vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  glass.style.setProperty("--lg-rim-shine", "0.29");
  screen.getByTestId("page").setAttribute("data-theme", "dark");
  await Promise.resolve();
  expect(vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length).toBe(painted + 1);
});

test("outside Chromium keeps the rim it has until the new theme's can be painted", async () => {
  browse(SAFARI);
  layout.boxes = { glass: new DOMRect(0, 0, 123, 45) };
  let decoded = (): void => {};
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      complete = false;
      decode = () => new Promise<void>((done) => (decoded = done));
    },
  );
  render(
    <div data-testid="page">
      <Glass data-testid="glass" style={{ "--lg-rim-shine": "0.31" } as React.CSSProperties} />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  const had = glass.style.getPropertyValue("--lg-rim");
  expect(had).toMatch(/^url\("data:image\/png/);

  vi.mocked(HTMLCanvasElement.prototype.toDataURL).mockReturnValueOnce("data:image/png;base64,dark");
  glass.style.setProperty("--lg-rim-shine", "0.13");
  screen.getByTestId("page").setAttribute("data-theme", "dark");
  await Promise.resolve();
  expect(glass.style.getPropertyValue("--lg-rim")).toBe(had);

  decoded();
  await Promise.resolve();
  await Promise.resolve();
  expect(glass.style.getPropertyValue("--lg-rim")).toBe('url("data:image/png;base64,dark")');
});

test("with nothing marked, other browsers keep the frost and the lit rim", () => {
  browse(SAFARI);
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("takes Apple's two styles, a tint, and answers a press only when it's interactive", () => {
  const { rerender } = render(<Glass data-testid="card" />);
  const card = screen.getByTestId("card");
  expect(card.hasAttribute("data-variant")).toBe(false);
  expect(card.hasAttribute("data-interactive")).toBe(false);
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0 });
  expect(card.hasAttribute("data-pressed")).toBe(false);

  rerender(<Glass data-testid="card" variant="clear" tint="#08f" interactive style={{ padding: 8 }} />);
  expect(card.dataset.variant).toBe("clear");
  expect(card.hasAttribute("data-tint")).toBe(true);
  expect(card.style.getPropertyValue("--lg-tint")).toBe("#08f");
  expect(card.style.padding).toBe("8px");
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0, clientX: 25, clientY: 10 });
  expect(card.hasAttribute("data-pressed")).toBe(true);
  expect(card.style.getPropertyValue("--lg-x")).toBe("25%");
  fireEvent.pointerUp(window, { pointerId: 1 });
  expect(card.hasAttribute("data-pressed")).toBe(false);

  rerender(<Glass data-testid="card" variant="regular" />);
  expect(card.dataset.variant).toBe("regular");
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0 });
  expect(card.hasAttribute("data-pressed")).toBe(false);
});
