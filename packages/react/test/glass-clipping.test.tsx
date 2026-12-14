import { cleanup, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Button, Glass } from "../src";
import { browse, SAFARI, CHROME, filterOf } from "./glass-browser";
import { layout, marked, nextFrame } from "./glass-layout";

test.each([
  ["a clip path", { clipPath: "inset(0px 80% 0px 0px)" }],
  ["a rounded clip path", { clipPath: "inset(0px 320px 0px 0px round 12px)" }],
  ["a clip path measured as a sum", { clipPath: "inset(0px calc(90% + 10px) 0px 0px)" }],
  ["a round clip path", { clipPath: "circle(40px at 50px 50px)" }],
  ["an oval clip path", { clipPath: "ellipse(10% 50% at 20% 50%)" }],
  ["a clip path with corners", { clipPath: "polygon(evenodd, 0px 0px, 25% 0px, calc(25% + 10px) 100%, 0px 100%)" }],
  ["a clip path measured as the greater of two", { clipPath: "inset(0px max(10%, calc(90% + 10px)) 0px 0px)" }],
  ["a clip path measured within bounds", { clipPath: "inset(0px clamp(10px, 80%, min(100%, 900px)) 0px 0px)" }],
  [
    "a clip path measured as a sum with the least of two in it",
    { clipPath: "inset(0px calc(100% - min(20%, 40px)) 0px 0px)" },
  ],
  [
    "a clip path measured as the greater of a length and such a sum",
    { clipPath: "inset(0px max(10px, calc(min(10%, 80px) + 280px)) 0px 0px)" },
  ],
  [
    "a clip path measured as the least of two, one a bare sum",
    { clipPath: "inset(0px min(100%, 100% - 150px) 0px 0px)" },
  ],
  [
    "a clip path measured within bounds given as bare sums",
    { clipPath: "inset(0px clamp(0px, 100% - 150px, 100%) 0px 0px)" },
  ],
  [
    "a clip path in a box turned a little",
    { clipPath: "inset(0px 80% 0px 0px)", transform: "matrix(0.99, 0.1, -0.1, 0.99, 0, 0)" },
  ],
  ["paint containment in a narrower box", { contain: "paint" }],
  ["being kept from drawing its content", { contentVisibility: "hidden" }],
])("lets go of marked content cut away from under it by %s around it", (_, style) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="around">
        <p data-tideglass-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  layout.boxes = { around: new DOMRect(0, 0, 400, 300), glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, style);
  if ("contain" in style) layout.boxes = { ...layout.boxes, around: new DOMRect(0, 0, 80, 300) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  screen.getByTestId("around").removeAttribute("style");
  layout.boxes = { ...layout.boxes, around: new DOMRect(0, 0, 400, 300) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test.each<[string, string, number, Partial<CSSStyleDeclaration>?]>([
  ["a sum that cuts little", "inset(calc(100% - 290px) 0px 0px 0px)", 1],
  ["pixels of a box scaled down", "inset(0px 200px 0px 0px)", 0.5],
  ["a shape that can't be read", "path('M 0 0 L 10 0 L 10 10 Z')", 1],
  ["a circle with no measured radius", "circle(closest-side at 0px 0px)", 1],
  ["the least of lengths in other terms", "inset(0px min(80%, 30em) 0px 0px)", 1],
  ["a box turned around", "inset(0px 0px 0px 80%)", 1, { transform: "matrix(-1, 0, 0, -1, 0, 0)" }],
  [
    "a box turned on its side",
    "inset(80% 0px 0px 0px)",
    1,
    { transform: "matrix3d(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)" },
  ],
  ["a box turned by itself", "inset(0px 0px 0px 80%)", 1, { rotate: "180deg" }],
  ["a box mirrored", "inset(0px 0px 0px 80%)", 1, { scale: "-1 1" }],
])("keeps marked content that a clip path around it leaves under it: %s", (_, clipPath, scale, turned) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="around">
        <p data-tideglass-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  layout.scales = { around: scale };
  layout.boxes = { around: new DOMRect(0, 0, 400 * scale, 300 * scale), glass: new DOMRect(20, 20, 60, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, { clipPath, ...turned });
  nextFrame();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test.each([
  ["lets go where the turns undo each other", "matrix(0, 1, -1, 0, 0, 0)", "matrix(0, -1, 1, 0, 0, 0)", false],
  [
    "keeps where two small turns make a large one",
    "matrix(0.866, 0.5, -0.5, 0.866, 0, 0)",
    "matrix(0.866, 0.5, -0.5, 0.866, 0, 0)",
    true,
  ],
])("a clip path in a turned box that is itself turned: %s", (_, outer, inner, keeps) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="outer" style={{ transform: outer }}>
        <div data-testid="around">
          <p data-tideglass-backdrop>Behind</p>
        </div>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  layout.boxes = { around: new DOMRect(0, 0, 400, 300), glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, { clipPath: "inset(0px 80% 0px 0px)", transform: inner });
  nextFrame();
  nextFrame();
  expect(marked().style.filter === "").toBe(!keeps);
});

test("lets go of a marked picture kept from being drawn, and keeps a marked box whose own background still is", () => {
  browse(SAFARI);
  render(
    <div>
      <img data-tideglass-backdrop alt="" />
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  marked().style.contentVisibility = "hidden";
  nextFrame();
  expect(marked().style.filter).toBe("");
  marked().style.contentVisibility = "";
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  cleanup();

  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  marked().style.contentVisibility = "hidden";
  nextFrame();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content whose own clip path cuts it away from under it", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  layout.boxes = { glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  marked().style.clipPath = "inset(0px 80% 0px 0px)";
  nextFrame();
  expect(marked().style.filter).toBe("");

  marked().style.clipPath = "";
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("takes no part of a drawing as marked content, only the whole of one", () => {
  browse(SAFARI);
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(() => layout.backdrop);
  render(
    <div>
      <svg>
        <g data-tideglass-backdrop />
      </svg>
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(layout.watched.some(({ target }) => target === marked())).toBe(false);
});

test("takes a marked drawing again once back over it, though a drawing has no offset size", () => {
  browse(SAFARI);
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(() => layout.backdrop);
  render(
    <div>
      <svg data-tideglass-backdrop />
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  nextFrame();
  layout.boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  layout.boxes = {};
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("stops asking after marked content it left that's no longer laid out", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  layout.boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(layout.frames.length).toBe(1);
  layout.backdrop = new DOMRect(0, 0, 0, 0);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
  nextFrame();
  nextFrame();
  expect(layout.frames.length).toBe(0);
});

test("takes marked content that grows under it, once that has stopped growing", () => {
  browse(SAFARI);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  layout.backdrop = new DOMRect(0, 0, 60, 300);
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
  layout.backdrop = new DOMRect(0, 0, 400, 300);
  for (const { target, told } of [...layout.watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).toBe("");
  vi.advanceTimersByTime(120);
  expect(marked().style.filter).not.toBe("");
  vi.useRealTimers();
});

test("glass on glass is a layer on the glass under it, and doesn't bend the page's content itself", () => {
  browse(CHROME);
  layout.boxes = {
    panel: new DOMRect(20, 20, 300, 200),
    inside: new DOMRect(40, 40, 80, 40),
    beside: new DOMRect(250, 240, 80, 40),
  };
  render(
    <div>
      <div data-tideglass-backdrop />
      <Glass data-testid="panel">
        <p>
          <Button data-testid="inside">Inside</Button>
        </p>
        <div popover="auto">
          <Glass data-testid="over" />
        </div>
      </Glass>
      <Button data-testid="beside">Beside</Button>
    </div>,
  );
  expect(screen.getByTestId("inside").hasAttribute("data-within")).toBe(true);
  for (const id of ["panel", "beside", "over"]) expect(screen.getByTestId(id).hasAttribute("data-within")).toBe(false);
  const lenses = [...filterOf(marked())!.querySelectorAll('feImage[result^="across-"]')].map((image) =>
    image.getAttribute("x"),
  );
  expect(lenses).toEqual(["0", "20", "250"]);
});

test("finds marked content from the body, as a card shown over the page does", () => {
  browse(SAFARI);
  const { container } = render(<p data-tideglass-backdrop>Behind</p>);
  const over = document.body.appendChild(document.createElement("div"));
  render(<Glass data-testid="glass" />, { container: over });
  expect(container.querySelector<HTMLElement>("[data-tideglass-backdrop]")!.style.filter).not.toBe("");
  over.remove();
});

test("ignores the part of marked content hidden by a scroller", () => {
  browse(SAFARI);
  layout.backdrop = new DOMRect(0, 0, 1000, 1000);
  layout.boxes = { scroller: new DOMRect(0, 0, 100, 100), glass: new DOMRect(0, 400, 100, 40) };
  render(
    <div>
      <div data-testid="scroller" style={{ overflow: "auto" }}>
        <p data-tideglass-backdrop>Wallpaper</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});
