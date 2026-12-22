import { mount } from "@vue/test-utils";
import { test, expect } from "vitest";
import { nextTick } from "vue";
import {
  DateRangePicker,
  DockLayout,
  NavStack,
  Resizable,
  type DockLayoutItem,
} from "../src/components/workspace-layout";

const pages = [
  { id: "home", title: "Home", links: ["details"] },
  { id: "details", title: "Details" },
];
const items: DockLayoutItem[] = [
  { id: "one", label: "One", area: "left" },
  { id: "two", label: "Two", area: "center" },
  { id: "three", label: "Three", area: "center" },
];

test("Vue split uses keyboard, exposes controlled model", async () => {
  const w = mount(Resizable, { props: { value: 45, min: 20, max: 70 }, slots: { first: "A", second: "B" } });
  const handle = w.get('[role="separator"]');
  await handle.trigger("keydown", { key: "ArrowRight" });
  expect(w.emitted("update:value")?.at(-1)).toEqual([50]);
  expect(handle.attributes("aria-valuenow")).toBe("45");
  await w.setProps({ value: 50 });
  await handle.trigger("keydown", { key: "End" });
  expect(w.emitted("valueChange")?.at(-1)).toEqual([70]);
  w.unmount();
});
test("Vue nav preserves stack and focuses the destination", async () => {
  const w = mount(NavStack, { props: { pages }, attachTo: document.body });
  await w.get(".tg-nav-links button").trigger("click");
  await nextTick();
  expect(w.get("[data-nav-current] h3").text()).toBe("Details");
  expect(document.activeElement).toBe(w.get("[data-nav-current] h3").element);
  await w.get('[aria-label="返回上页"]').trigger("click");
  await nextTick();
  expect(w.get("[data-nav-current] h3").text()).toBe("Home");
  w.unmount();
});
test("Vue ranges match calendar model and respect limits", async () => {
  const w = mount(DateRangePicker, {
    props: { defaultValue: { start: "2026-03-09", end: "2026-03-10" }, min: "2026-03-06" },
  });
  expect(w.get('[data-day="2026-03-05"]').attributes("disabled")).toBeDefined();
  await w.get('[data-day="2026-03-14"]').trigger("click");
  await w.get('[data-day="2026-03-11"]').trigger("click");
  expect(w.emitted("update:value")?.at(-1)).toEqual([{ start: "2026-03-11", end: "2026-03-14" }]);
  expect(w.findAll("[data-in-range]")).toHaveLength(4);
  w.unmount();
});
test("Vue workspace selectable tabs relocate and update layout", async () => {
  const w = mount(DockLayout, { props: { items }, attachTo: document.body });
  await w.get('[data-dock-tab="two"]').trigger("keydown", { key: "ArrowRight" });
  expect(w.get('[data-dock-tab="three"]').attributes("aria-selected")).toBe("true");
  await w.get('[aria-label="移动 Three"]').setValue("right");
  await nextTick();
  expect(w.find('[data-dock-area="right"] [data-dock-tab="three"]').exists()).toBe(true);
  expect(document.activeElement).toBe(w.get('[data-dock-tab="three"]').element);
  expect(w.get('[data-dock-tab="two"]').attributes("aria-selected")).toBe("true");
  w.unmount();
});
test("Vue pointer split drag cancels and stops updating", async () => {
  const w = mount(Resizable, { props: { defaultValue: 40 } });
  const handle = w.get<HTMLDivElement>('[role="separator"]');
  handle.element.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 516, 200);
  handle.element.getBoundingClientRect = () => new DOMRect(200, 0, 16, 200);
  const event = { pointerId: 4, button: 0, isPrimary: true, clientX: 200, clientY: 30 };
  await handle.trigger("pointerdown", event);
  await handle.trigger("pointermove", { ...event, clientX: 250 });
  expect(handle.attributes("aria-valuenow")).toBe("50");
  await handle.trigger("pointercancel", event);
  await handle.trigger("pointermove", { ...event, clientX: 300 });
  expect(handle.attributes("aria-valuenow")).toBe("50");
  w.unmount();
});
test("Vue native drag of tab docks to another region", async () => {
  const w = mount(DockLayout, { props: { items } });
  const tab = w.get('[data-dock-tab="two"]'),
    destination = w.get('[data-dock-area="right"]');
  const data = new Map<string, string>();
  const transfer = {
    types: ["application/x-tideglass-dock-tab"],
    setData: (k: string, v: string) => data.set(k, v),
    getData: (k: string) => data.get(k),
    effectAllowed: "",
    dropEffect: "",
  };
  await tab.trigger("dragstart", { dataTransfer: transfer });
  await destination.trigger("dragover", { dataTransfer: transfer });
  expect(destination.attributes("data-drop-over")).toBe("true");
  await destination.trigger("drop", { dataTransfer: transfer });
  expect(destination.find('[data-dock-tab="two"]').exists()).toBe(true);
  expect(destination.attributes("data-drop-over")).toBeUndefined();
  w.unmount();
});
