import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";
import { Button, Glass } from "../src";
import { browse, SAFARI, CHROME, filterOf } from "./glass-browser";
import { layout, marked, nextFrame } from "./glass-layout";

test("renders a glass surface and forwards its ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<Glass ref={ref} className="card" data-testid="glass" />);
  expect(ref.current?.className).toBe("lg-glass card");
});

test.each([
  ["Safari", SAFARI, "objectBoundingBox"],
  ["Chromium", CHROME, "userSpaceOnUse"],
])("in %s, bends the marked content behind the glass with the switch's lens", (_, userAgent, units) => {
  browse(userAgent);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass">On top</Glass>
      <Button>Continue</Button>
    </div>,
  );
  const filter = filterOf(marked());
  expect(filter?.getAttribute("filterUnits")).toBe(units);
  expect(filter?.querySelectorAll("feImage")).toHaveLength(6);
  expect(filter?.querySelectorAll("feDisplacementMap")).toHaveLength(12);
  for (const glass of [screen.getByTestId("glass"), screen.getByRole("button", { name: "Continue" })]) {
    expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  }
  expect(document.querySelectorAll("[data-tideglass-backdrop]")).toHaveLength(1);
  expect(screen.getByText("On top")).toBeTruthy();
});

test("bends each glass by its own size, reaching in twice the width of its bezel", () => {
  browse(CHROME);
  layout.boxes = { wide: new DOMRect(20, 20, 200, 100), small: new DOMRect(250, 200, 80, 40) };
  render(
    <div>
      <div data-tideglass-backdrop />
      <Glass data-testid="wide" />
      <Glass data-testid="small" />
    </div>,
  );
  const filter = filterOf(marked())!;
  const scale = (lens: number) =>
    Number(filter.querySelector(`feDisplacementMap[in2="across-pull-${lens}"]`)!.getAttribute("scale"));
  expect(scale(0)).toBeCloseTo(2 * 30 * 1.12);
  expect(scale(1)).toBeCloseTo(2 * 12 * 1.12);
  const image = filter.querySelector('feImage[result="across-1"]')!;
  expect([image.getAttribute("x"), image.getAttribute("y"), image.getAttribute("width")]).toEqual(["250", "200", "80"]);
});

test("follows the glass as it moves, under a new filter id each time", () => {
  browse(SAFARI);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  render(
    <div>
      <div data-tideglass-backdrop />
      <Glass data-testid="glass" />
    </div>,
  );
  const first = filterOf(marked())!.id;
  nextFrame();
  expect(filterOf(marked())!.id).toBe(first);

  layout.boxes.glass = new DOMRect(100, 40, 200, 100);
  nextFrame();
  const filter = filterOf(marked())!;
  expect(filter.id).not.toBe(first);
  expect(filter.querySelector('feImage[result="across-0"]')!.getAttribute("x")).toBe(String(100 / 400));
});

test("stops bending the content when the glass goes", () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const { unmount } = render(
    <div>
      <div data-tideglass-backdrop style={{ visibility: "visible" }} />
      <Glass data-testid="glass" />
    </div>,
  );
  const filter = filterOf(marked())!;
  unmount();
  expect(marked()?.style.filter ?? "").toBe("");
  expect(filter.isConnected).toBe(false);
});

test("bends the content a page puts in place of what was behind it", async () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const page = (name: string) => (
    <div>
      <div key={name} data-testid={name} data-tideglass-backdrop />
      <Glass />
    </div>
  );
  const { rerender } = render(page("first"));
  const first = screen.getByTestId("first");
  const filter = filterOf(first)!;
  expect(filter).not.toBeNull();

  rerender(page("second"));
  await Promise.resolve();
  nextFrame();
  expect(filter.isConnected).toBe(false);
  expect(first.style.filter).toBe("");
  expect(filterOf(screen.getByTestId("second"))).not.toBeNull();
});

test("ignores marked content that isn't behind the glass", () => {
  browse(SAFARI);
  layout.backdrop = new DOMRect(500, 500, 100, 100);
  render(
    <div>
      <p data-tideglass-backdrop>Elsewhere</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});

test("ignores marked content the glass reaches past", () => {
  browse(SAFARI);
  layout.backdrop = new DOMRect(50, 0, 400, 300);
  render(
    <div>
      <p data-tideglass-backdrop>Beside</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});

test("lets go of marked content that scrolls out from under it", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  layout.backdrop = new DOMRect(0, 20, 400, 300);
  fireEvent.scroll(window);
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");
});

test("lets go of marked content that shrinks from under it, with nothing scrolled", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  layout.backdrop = new DOMRect(0, 0, 60, 300);
  for (const { target, told } of [...layout.watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");

  layout.backdrop = new DOMRect(0, 0, 400, 300);
  for (const { target, told } of [...layout.watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content it's moved past by the page's layout alone, and takes it again when moved back", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  layout.boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");

  layout.boxes = {};
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content when a scroller closes in around it, though neither has moved", () => {
  browse(SAFARI);
  layout.boxes = { scroller: new DOMRect(0, 0, 400, 300) };
  render(
    <div>
      <div data-testid="scroller" style={{ overflow: "hidden" }}>
        <p data-tideglass-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  nextFrame();
  layout.boxes = { scroller: new DOMRect(0, 0, 50, 300) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  layout.boxes = { scroller: new DOMRect(0, 0, 400, 300) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});
