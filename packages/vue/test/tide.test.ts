import { h } from "vue";
import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import { TideLens } from "../src";

test("TideLens exposes a labelled control, keeps the slot, and releases drag listeners", () => {
  const mounted = mount(TideLens, { props: { label: "Lens" }, slots: { default: () => h("span", "Grip") } });
  const node = mounted.get('[role="button"]').element;
  expect(node.getAttribute("aria-label")).toBe("Lens");
  expect(node.textContent).toContain("Grip");
  const down = () =>
    node.dispatchEvent(Object.assign(new MouseEvent("pointerdown"), { pointerId: 1, isPrimary: true }));
  down();
  expect(node.hasAttribute("data-held")).toBe(true);
  mounted.unmount();
  down();
  expect(node.hasAttribute("data-held")).toBe(false);
});
