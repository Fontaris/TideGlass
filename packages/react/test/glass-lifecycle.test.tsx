import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Glass } from "../src";
import { browse, SAFARI, CHROME, filterOf } from "./glass-browser";
import { layout, marked, nextFrame } from "./glass-layout";

let later = 1e9;
function neverIdle(): (() => void)[] {
  const now = (later += 1e6);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const sized: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        sized.push(this.callback);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("requestIdleCallback", () => 1);
  return sized;
}

test("glass on screen bends as it's first laid out, before it's painted, not when the page is next idle", () => {
  browse(CHROME);
  const sized = neverIdle();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  sized.forEach((callback) => callback());
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
});

test("glass changing size keeps its rim from a small tile's corners, and is fitted whole only once its size is still", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  const drawn = () => vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  tell();
  const filter = glass.style.getPropertyValue("--lg-filter");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);

  const before = drawn();
  layout.boxes = { glass: new DOMRect(0, 0, 180, 100) };
  tell();
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/svg\+xml,.*width%3D'180'/);
  vi.advanceTimersByTime(60);
  layout.boxes = { glass: new DOMRect(0, 0, 160, 100) };
  tell();
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/svg\+xml,.*width%3D'160'/);
  expect(drawn()).toBe(before + 1);
  expect(glass.style.getPropertyValue("--lg-filter")).toBe(filter);

  vi.advanceTimersByTime(119);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/svg/);
  vi.advanceTimersByTime(1);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  expect(glass.style.getPropertyValue("--lg-filter")).not.toBe(filter);
  vi.useRealTimers();
});

test("glass grown past the size its bend was drawn for only frosts until it's still, then bends again", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 40) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  tell();
  const filter = glass.style.getPropertyValue("--lg-filter");
  expect(filter).toMatch(/^url\("#/);

  layout.boxes = { glass: new DOMRect(0, 0, 200, 120) };
  tell();
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/svg/);

  vi.advanceTimersByTime(120);
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
  expect(glass.style.getPropertyValue("--lg-filter")).not.toBe(filter);
  vi.useRealTimers();
});

test("glass that comes in with something opening and changes size as it does is fitted once, when it's still", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 12) };
  render(
    <div className="lg-combobox-card">
      <Glass data-testid="glass" />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  const drawn = () => vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  const before = drawn();
  tell();
  for (const height of [40, 120, 260]) {
    vi.advanceTimersByTime(16);
    layout.boxes = { glass: new DOMRect(0, 0, 200, height) };
    tell();
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  }
  expect(drawn()).toBe(before);
  vi.advanceTimersByTime(120);
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
  vi.useRealTimers();
});

test("glass below the window isn't fitted until the page is idle", () => {
  browse(CHROME);
  const sized = neverIdle();
  layout.boxes = { glass: new DOMRect(0, innerHeight + 200, 200, 100) };
  render(<Glass data-testid="glass" />);
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("glass that comes in with a dialog isn't fitted until the page is idle, so as not to hold up its opening", () => {
  browse(CHROME);
  const sized = neverIdle();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(
    <dialog open>
      <Glass data-testid="glass" />
    </dialog>,
  );
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("nor is glass that comes in with a menu opening", () => {
  browse(CHROME);
  const sized = neverIdle();
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(
    <div className="lg-menu-card">
      <Glass data-testid="glass" />
    </div>,
  );
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("drawn glass that comes in with a menu opening keeps its turn as the menu grows, and isn't put off until it has opened", () => {
  browse(SAFARI);
  const idle = new Map<number, () => void>();
  let handle = 0;
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (idle.set(++handle, callback), handle));
  vi.stubGlobal("cancelIdleCallback", (handle: number) => idle.delete(handle));
  render(
    <div>
      <p data-tideglass-backdrop>Behind</p>
      <div className="lg-menu-card">
        <Glass data-testid="glass" />
      </div>
    </div>,
  );
  expect(marked().style.filter).toBe("");
  const waiting = [...idle.keys()];
  expect(waiting).not.toEqual([]);
  for (const { target, told } of [...layout.watched]) if (target === screen.getByTestId("glass")) told();
  expect([...idle.keys()]).toEqual(waiting);
  idle.forEach((callback) => callback());
  expect(marked().style.filter).not.toBe("");
});

test("glass with no shape when it's drawn, in a dialog yet to open, takes its rim as it's first laid out, not when the page is next idle", () => {
  browse(SAFARI);
  const sized: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        sized.push(this.callback);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("requestIdleCallback", () => 1);
  layout.boxes = { glass: new DOMRect(0, 0, 0, 0) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  expect(glass.hasAttribute("data-rim")).toBe(false);
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  sized.forEach((callback) => callback());
  expect(glass.hasAttribute("data-rim")).toBe(true);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("under data-tideglass-refraction off glass keeps its rim and bends nothing, and bends again once that's on", async () => {
  browse(CHROME);
  layout.boxes = { glass: new DOMRect(0, 0, 200, 100) };
  const { container } = render(
    <div data-tideglass-refraction="off">
      <Glass data-testid="glass" />
    </div>,
  );
  const around = container.firstElementChild!;
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");

  around.setAttribute("data-tideglass-refraction", "on");
  await Promise.resolve();
  nextFrame();
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);

  around.setAttribute("data-tideglass-refraction", "off");
  await Promise.resolve();
  nextFrame();
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test.each([
  ["Safari", SAFARI],
  ["Chromium", CHROME],
])(
  "in %s, flat glass leaves marked content behind it alone, and the nearest setting above it is the one that says",
  async (_, userAgent) => {
    browse(userAgent);
    layout.boxes = { flat: new DOMRect(40, 40, 200, 100), bent: new DOMRect(40, 160, 200, 100) };
    render(
      <div data-tideglass-refraction="off">
        <p data-tideglass-backdrop>Behind</p>
        <Glass data-testid="flat" />
        <div data-tideglass-refraction="on">
          <Glass data-testid="bent" />
        </div>
      </div>,
    );
    expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);

    document.querySelector("[data-tideglass-refraction='on']")!.setAttribute("data-tideglass-refraction", "off");
    await Promise.resolve();
    nextFrame();
    expect(filterOf(marked())).toBeNull();
    for (const name of ["flat", "bent"])
      expect(screen.getByTestId(name).style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);

    document.querySelector("[data-tideglass-refraction]")!.removeAttribute("data-tideglass-refraction");
    await Promise.resolve();
    nextFrame();
    expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);
  },
);
