import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Glass, SegmentedControl } from "../src";
import { CHROME, installComputedStyle } from "./material-fixture";

describe("refraction and corner shape", () => {
  let boxes: Record<string, DOMRect> = {};
  let frames: FrameRequestCallback[] = [];
  let previousObserver: typeof ResizeObserver;
  let previousFrame = globalThis.requestAnimationFrame;
  let previousCancelFrame = globalThis.cancelAnimationFrame;
  const hosts: HTMLElement[] = [];
  const styles: HTMLStyleElement[] = [];

  const mountInDocument = (component: Parameters<typeof mount>[0]) => {
    const host = document.createElement("div");
    document.body.append(host);
    hosts.push(host);
    return mount(component, { attachTo: host });
  };
  const addStyle = (css: string) => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    styles.push(style);
  };

  const boxOf = (element: HTMLElement) =>
    element.hasAttribute("data-tideglass-backdrop")
      ? new DOMRect(0, 0, 400, 300)
      : (boxes[element.dataset.testid ?? ""] ?? new DOMRect(0, 0, 200, 100));

  beforeEach(() => {
    boxes = {};
    frames = [];
    installComputedStyle();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(CHROME);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return boxOf(this);
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return boxOf(this).width;
    });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
      return boxOf(this).height;
    });
    previousObserver = window.ResizeObserver;
    window.ResizeObserver = class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    const idle = ((callback: IdleRequestCallback) => {
      callback({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    }) as typeof window.requestIdleCallback;
    const cancelIdle = (() => {}) as typeof window.cancelIdleCallback;
    globalThis.requestIdleCallback = idle;
    globalThis.cancelIdleCallback = cancelIdle;
    window.requestIdleCallback = idle;
    window.cancelIdleCallback = cancelIdle;
    const raf = ((callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    }) as typeof window.requestAnimationFrame;
    const cancelFrame = (() => {}) as typeof window.cancelAnimationFrame;
    globalThis.requestAnimationFrame = raf;
    globalThis.cancelAnimationFrame = cancelFrame;
    window.requestAnimationFrame = raf;
    window.cancelAnimationFrame = cancelFrame;
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
  });

  afterEach(() => {
    frames.splice(0).forEach((callback) => callback(performance.now()));
    window.ResizeObserver = previousObserver;
    globalThis.requestAnimationFrame = previousFrame;
    globalThis.cancelAnimationFrame = previousCancelFrame;
    window.requestAnimationFrame = previousFrame;
    window.cancelAnimationFrame = previousCancelFrame;
    globalThis.requestIdleCallback = ((callback: IdleRequestCallback) => {
      callback({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    }) as typeof globalThis.requestIdleCallback;
    globalThis.cancelIdleCallback = (() => {}) as typeof globalThis.cancelIdleCallback;
    vi.restoreAllMocks();
    hosts.splice(0).forEach((host) => host.remove());
    styles.splice(0).forEach((style) => style.remove());
  });

  const nextFrame = async () => {
    for (let pass = 0; pass < 4; pass++) {
      await Promise.resolve();
      const queued = frames.splice(0);
      if (!queued.length) continue;
      queued.forEach((callback) => callback(performance.now()));
    }
  };

  test("glass whose corners are a squircle's is fitted with a lens of its own", () => {
    boxes = {
      round: new DOMRect(0, 0, 200, 100),
      squircle: new DOMRect(0, 0, 200, 100),
      named: new DOMRect(0, 0, 200, 100),
    };
    addStyle(".cornered { border-top-left-radius: 24px } .squircle { corner-top-left-shape: superellipse(2) }");
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h(Glass, { class: "cornered", "data-testid": "round" }),
            h(Glass, { class: "cornered squircle", "data-testid": "squircle" }),
            h(Glass, { class: "cornered squircle", "data-testid": "named" }),
          ]);
      },
    });
    const wrapper = mountInDocument(Host);
    const lens = (id: string) =>
      (wrapper.get(`[data-testid="${id}"]`).element as HTMLElement).style.getPropertyValue("--lg-filter");
    expect(lens("round")).toMatch(/^url\("#/);
    expect(lens("squircle")).toMatch(/^url\("#/);
    expect(lens("squircle")).not.toBe(lens("round"));
    expect(lens("named")).toBe(lens("squircle"));
  });

  test("a segmented control's lifted lens is fitted for its corners' shape too", () => {
    const items = [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
    ];
    addStyle(
      ".lg-tab-lens { border-top-left-radius: 14px } .squircle .lg-tab-lens { corner-top-left-shape: superellipse(2) }",
    );
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h(SegmentedControl, { "aria-label": "Round", items, defaultValue: "day" }),
            h("div", { class: "squircle" }, [
              h(SegmentedControl, { "aria-label": "Squircle", items, defaultValue: "day" }),
            ]),
          ]);
      },
    });
    const wrapper = mountInDocument(Host);
    const [round, squircle] = [...(wrapper.element as HTMLElement).querySelectorAll(".lg-tab-lens")].map((lens) =>
      (lens as HTMLElement).style.getPropertyValue("--lg-filter"),
    );
    expect(round).toMatch(/^url\("#tideglass-selection-/);
    expect(squircle).toMatch(/^url\("#tideglass-selection-/);
    expect(squircle).not.toBe(round);
  });

  test("under data-tideglass-refraction off glass keeps its rim and bends nothing, and bends again once that's on", async () => {
    boxes = { glass: new DOMRect(0, 0, 200, 100) };
    const Host = defineComponent({
      setup() {
        return () => h("div", { "data-tideglass-refraction": "off" }, [h(Glass, { "data-testid": "glass" })]);
      },
    });
    const wrapper = mountInDocument(Host);
    const around = wrapper.element as HTMLElement;
    const glass = wrapper.get("[data-testid=glass]").element as HTMLElement;
    expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");

    around.setAttribute("data-tideglass-refraction", "on");
    await nextFrame();
    expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);

    around.setAttribute("data-tideglass-refraction", "off");
    await nextFrame();
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
    expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  });

  test("flat glass leaves marked content behind it alone, and the nearest setting above it is the one that says", async () => {
    boxes = { flat: new DOMRect(40, 40, 200, 100), bent: new DOMRect(40, 160, 200, 100) };
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", { "data-tideglass-refraction": "off" }, [
            h("p", { "data-tideglass-backdrop": "" }, "Behind"),
            h(Glass, { "data-testid": "flat" }),
            h("div", { "data-tideglass-refraction": "on" }, [h(Glass, { "data-testid": "bent" })]),
          ]);
      },
    });
    const wrapper = mountInDocument(Host);
    const marked = () => wrapper.get("[data-tideglass-backdrop]").element as HTMLElement;
    const filterOf = (element: HTMLElement) => {
      const id = /url\("#([^"]+)"\)/.exec(element.style.filter)?.[1];
      return id ? document.getElementById(id) : null;
    };
    expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);

    wrapper.get("[data-tideglass-refraction='on']").element.setAttribute("data-tideglass-refraction", "off");
    await nextFrame();
    expect(filterOf(marked())).toBeNull();
    for (const name of ["flat", "bent"]) {
      expect((wrapper.get(`[data-testid=${name}]`).element as HTMLElement).style.getPropertyValue("--lg-rim")).toMatch(
        /^url\("data:image\/png/,
      );
    }

    wrapper.element.removeAttribute("data-tideglass-refraction");
    await nextFrame();
    expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);
  });
});
