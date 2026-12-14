import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Button, Menu, Switch } from "../src";
import { CHROME, pointer, installComputedStyle } from "./material-fixture";

describe("press stretch", () => {
  beforeEach(() => {
    installComputedStyle();
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("reduce"),
          media: query,
          addEventListener() {},
          removeEventListener() {},
        }) as unknown as MediaQueryList,
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 40));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("a drag stretches pressed glass, and --lg-press-stretch: none keeps its shape, set on it or above it", () => {
    const none = { "--lg-press-stretch": "none" };
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h(Button, () => "Usual"),
            h(Button, { style: { "--lg-press-stretch": "normal" } }, () => "Normal"),
            h(Button, { style: none }, () => "Still"),
            h("div", { style: none }, [h(Button, () => "Still too")]),
          ]);
      },
    });
    const wrapper = mount(Host);
    const dragged = (name: string) => {
      const button = wrapper.findAll("button").find((node) => node.text() === name)!.element as HTMLButtonElement;
      button.dispatchEvent(pointer("pointerdown", { clientX: 50, clientY: 20 }));
      const pressed = Number(button.style.scale.split(" ")[0]);
      window.dispatchEvent(pointer("pointermove", { clientX: 150, clientY: 20 }));
      const [across, down] = button.style.scale.split(" ").map(Number);
      const pulled = parseFloat(button.style.translate);
      window.dispatchEvent(pointer("pointerup", { clientX: 150, clientY: 20 }));
      expect(button.style.scale).toBe("1 1");
      return { pressed, across: across!, down: down!, pulled };
    };

    const usual = dragged("Usual");
    expect(usual.pressed).toBeCloseTo(1.06);
    expect(usual.across).toBeGreaterThan(1.06);
    expect(usual.down).toBeLessThan(1.06);
    expect(usual.across * usual.down).toBeCloseTo(1.06 ** 2);
    expect(usual.pulled).toBeGreaterThan(0);
    expect(dragged("Normal")).toEqual(usual);

    const still = { pressed: 1.06, across: 1.06, down: 1.06, pulled: 0 };
    expect(dragged("Still")).toEqual(still);
    expect(dragged("Still too")).toEqual(still);
  });

  test("a menu card is not pulled after the pointer when stretch is off", async () => {
    const fromPoint = document.elementFromPoint?.bind(document);
    document.elementFromPoint = () => null;
    const open = async (style?: Record<string, string>) => {
      const menu = mount(Menu, {
        attrs: style ? { style } : {},
        props: { "aria-label": "More", items: [{ label: "Rename" }, { label: "Delete" }] },
      });
      await menu.get("button").trigger("click");
      await nextTick();
      const card = menu.find(".lg-menu-card").element as HTMLElement;
      card.dispatchEvent(pointer("pointerdown", { clientX: 20, clientY: 20 }));
      card.dispatchEvent(pointer("pointermove", { clientX: 80, clientY: 50 }));
      const translate = card.style.translate;
      card.dispatchEvent(pointer("pointerup", { clientX: 80, clientY: 50 }));
      menu.unmount();
      return translate;
    };
    expect(await open()).not.toBe("0px 0px");
    expect(await open({ "--lg-press-stretch": "none" })).toBe("0px 0px");
    if (fromPoint) document.elementFromPoint = fromPoint;
    else Reflect.deleteProperty(document, "elementFromPoint");
  });
});

describe("a flat switch thumb", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(CHROME);
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("reduce"),
          media: query,
          addEventListener() {},
          removeEventListener() {},
        }) as unknown as MediaQueryList,
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (!/thumb/.test(this.className)) return new DOMRect(0, 0, 80, 40);
      return new DOMRect(10, 4, 50, 32);
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createImageData: (width: number, height: number) => ({
        data: new Uint8ClampedArray(width * height * 4),
        width,
        height,
      }),
      putImageData() {},
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("under data-tideglass-refraction off a switch's lifted thumb bends nothing, and bends as before once that's gone", () => {
    const Host = defineComponent({
      setup() {
        return () => h("div", { "data-tideglass-refraction": "off" }, [h(Switch, { "aria-label": "Wi-Fi" })]);
      },
    });
    const wrapper = mount(Host);
    const toggle = wrapper.get("button").element as HTMLButtonElement;
    const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
    const filterOf = (element: HTMLElement) => {
      const id = /url\("#([^"]+)"\)/.exec(element.style.filter)?.[1];
      return id ? document.getElementById(id) : null;
    };
    const reach = () => Number(filterOf(inset)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

    toggle.dispatchEvent(pointer("pointerdown", { clientX: 10, clientY: 12 }));
    expect(reach()).toBe(0);
    toggle.dispatchEvent(pointer("pointercancel"));

    wrapper.element.removeAttribute("data-tideglass-refraction");
    toggle.dispatchEvent(pointer("pointerdown", { clientX: 10, clientY: 12 }));
    expect(reach()).toBeGreaterThan(0);
    toggle.dispatchEvent(pointer("pointercancel"));
  });

  test("--lg-off is the switch track colour when the switch is off", () => {
    const wrapper = mount(Switch, { attrs: { "aria-label": "Wi-Fi", style: "--lg-off: #8e8e93" } });
    expect(getComputedStyle(wrapper.get("button").element).getPropertyValue("--lg-off").trim()).toBe("#8e8e93");
  });
});
