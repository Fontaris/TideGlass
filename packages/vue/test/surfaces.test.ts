import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { test, expect, vi, afterEach } from "vitest";
import { RangeSlider, TimerDial, Dock, Popover, SharedSurface, LiquidMerge } from "../src";
afterEach(() => vi.useRealTimers());
test("range emits one sorted pair without crossing", async () => {
  const v = mount(RangeSlider, { props: { value: [20, 60] as [number, number] } });
  await v.get('[aria-label="下限"]').trigger("keydown", { key: "End" });
  expect(v.emitted("update:value")).toEqual([[[60, 60]]]);
  v.unmount();
});
test("dial allows a new duration and completes once", async () => {
  vi.useFakeTimers();
  const v = mount(TimerDial, { props: { duration: 3 } });
  await nextTick();
  await v.get('[role="slider"]').trigger("keydown", { key: "ArrowLeft" });
  expect(v.text()).toContain("00:02");
  await v.findAll("button")[1]!.trigger("click");
  vi.advanceTimersByTime(2000);
  await nextTick();
  expect(v.emitted("finish")).toHaveLength(1);
  await v.setProps({ duration: 8 });
  await nextTick();
  expect(v.text()).toContain("00:08");
  v.unmount();
});
test("dock reports the selected value", async () => {
  const v = mount(Dock, { props: { items: [{ label: "home", value: "a" }] } });
  await v.get("button").trigger("click");
  expect(v.emitted("select")).toEqual([["a"]]);
  v.unmount();
});
test("merge sends model updates", async () => {
  const v = mount(LiquidMerge, { props: { value: 33 } });
  await v.trigger("keydown", { key: "End" });
  expect(v.emitted("update:value")).toEqual([[100]]);
  v.unmount();
});
for (const C of [Popover, SharedSurface])
  test(C.name + " toggles with a close action", async () => {
    const v = mount(C, { props: { label: "open" }, attachTo: document.body });
    await v.get(".tg-launch").trigger("click");
    expect(v.get(".tg-launch").attributes("aria-expanded")).toBe("true");
    await v.get("[data-dismiss]").trigger("click");
    expect(v.emitted("openChange")).toEqual([[true], [false]]);
    v.unmount();
  });
