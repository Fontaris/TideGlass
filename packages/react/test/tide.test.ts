import { test, expect, vi } from "vitest";
import { response, tether } from "@tideglass/motion/tide";

test("press presets keep natural release underdamped and distinguish touch from mouse", () => {
  const [stiffness, damping] = response("natural").release;
  expect(damping).toBeLessThan(2 * Math.sqrt(stiffness));
  expect(damping).toBeGreaterThan(response("elastic").release[1]);
  expect(response("elastic").release[1]).toBeLessThan(response("calm").release[1]);
  expect(response("natural", true).grow).toBeGreaterThan(response("natural").grow);
});

test("lens constrains motion, handles cancellation, keyboard and disconnection", () => {
  const stage = document.createElement("div");
  const el = stage.appendChild(document.createElement("div"));
  Object.defineProperties(stage, { clientWidth: { value: 420 }, clientHeight: { value: 250 } });
  Object.defineProperties(el, { offsetWidth: { value: 120 }, offsetHeight: { value: 120 } });
  const pointer = (name: string, clientX: number, clientY: number) => {
    el.dispatchEvent(Object.assign(new MouseEvent(name, { clientX, clientY }), { pointerId: 1, isPrimary: true }));
  };
  const restore = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const dispose = tether(el);
  try {
    pointer("pointerdown", 100, 100);
    pointer("pointermove", 510, -30);
    expect(el.style.translate).toBe("140px -55px");
    pointer("pointercancel", 510, -30);
    expect(el.style.translate).toBe("0px 0px");
    const event = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    el.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(el.style.translate).toBe("0px 0px");
  } finally {
    dispose();
    restore.mockRestore();
  }
  pointer("pointerdown", 100, 100);
  expect(el.hasAttribute("data-held")).toBe(false);
  expect(el.style.translate).toBe("");
});
