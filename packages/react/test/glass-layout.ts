import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

interface Layout {
  boxes: Record<string, DOMRect>;
  backdrop: DOMRect;
  scales: Record<string, number>;
  frames: FrameRequestCallback[];
  watched: { target: Element; told: () => void }[];
}

const initial = (): Layout => ({
  boxes: {},
  backdrop: new DOMRect(0, 0, 400, 300),
  scales: {},
  frames: [],
  watched: [],
});

export const layout: Layout = initial();

beforeEach(() => {
  Object.assign(layout, initial());
  const box = (element: HTMLElement) =>
    element.hasAttribute("data-tideglass-backdrop")
      ? layout.backdrop
      : (layout.boxes[element.dataset.testid ?? ""] ?? new DOMRect(0, 0, 100, 40));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return box(this);
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return box(this).width / (layout.scales[this.dataset.testid ?? ""] ?? 1);
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return box(this).height / (layout.scales[this.dataset.testid ?? ""] ?? 1);
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe(target: Element) {
        layout.watched.push({ target, told: this.callback });
        this.callback();
      }
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => layout.frames.push(callback));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  const context = {
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
});

afterEach(() => {
  cleanup();
  nextFrame();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

export const marked = (): HTMLElement => document.querySelector<HTMLElement>("[data-tideglass-backdrop]")!;
export const nextFrame = (): void => layout.frames.splice(0).forEach((callback) => callback(performance.now()));
