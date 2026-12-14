import { mount } from "@vue/test-utils";
import { nextTick, h } from "vue";
import { test, expect, vi, afterEach } from "vitest";
import { Tabs, Tooltip, PressSurface, EdgeStretch, LongPressMenu } from "../src";
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const items = [
  { label: "Lake", value: "a" },
  { label: "Past", value: "b", disabled: true },
  { label: "Ocean", value: "c" },
];
test("tabs mount on demand and keep the first edit", async () => {
  const v = mount(Tabs, {
    attachTo: document.body,
    props: { items },
    slots: { default: ({ value }: { value: string }) => h("input", { "aria-label": value }) },
  });
  expect(v.findAll("input")).toHaveLength(1);
  const first = v.get("input");
  await first.setValue("hello");
  const buttons = v.findAll("button");
  await buttons[0]!.trigger("keydown", { key: "ArrowRight" });
  expect(v.emitted("update:value")).toEqual([["c"]]);
  expect(v.findAll("input")).toHaveLength(2);
  await buttons[2]!.trigger("keydown", { key: "Home" });
  expect(first.element.value).toBe("hello");
  expect(v.emitted("valueChange")).toEqual([["c"], ["a"]]);
});
test("manual tabs require activation and accept controlled changes", async () => {
  const v = mount(Tabs, {
    attachTo: document.body,
    props: { items, value: "a", activation: "manual" },
    slots: { default: ({ value }: { value: string }) => value },
  });
  await v.get("button").trigger("keydown", { key: "End" });
  expect(v.emitted("valueChange")).toBeUndefined();
  expect(document.activeElement?.textContent).toBe("Ocean");
  await v.findAll("button")[2]!.trigger("click");
  expect(v.emitted("update:value")).toEqual([["c"]]);
  expect(v.get("button").attributes("aria-selected")).toBe("true");
  await v.setProps({ value: "c" });
  expect(v.get('[aria-selected="true"]').text()).toBe("Ocean");
});
test("tooltip belongs to its child and respects escape", async () => {
  const v = mount(Tooltip, {
    attachTo: document.body,
    props: { text: "extra" },
    slots: { default: () => h("button", "Info") },
  });
  const b = v.get("button"),
    tip = v.get('[role="tooltip"]');
  expect(b.attributes("aria-describedby")).toBe(tip.attributes("id"));
  b.element.focus();
  await nextTick();
  expect(tip.attributes("hidden")).toBeUndefined();
  await b.trigger("keydown", { key: "Escape" });
  expect(tip.attributes("hidden")).toBeDefined();
});
test("hold menu uses the latest item and restores focus", async () => {
  const old = vi.fn(),
    pick = vi.fn();
  const v = mount(LongPressMenu, {
    attachTo: document.body,
    props: { label: "Menu", items: [{ label: "pick", onSelect: old }] },
  });
  await v.get("button").trigger("click");
  await nextTick();
  expect(v.get("button").attributes("aria-expanded")).toBe("true");
  await v.setProps({ items: [{ label: "new", onSelect: pick }] });
  await v.get('[role="menuitem"]').trigger("click");
  expect(old).not.toHaveBeenCalled();
  expect(pick).toHaveBeenCalledOnce();
  expect(v.emitted("openChange")).toEqual([[true], [false]]);
  expect(document.activeElement).toBe(v.get("button").element);
});
test("press surface is natively disabled", async () => {
  const v = mount(PressSurface, { slots: { default: "Go" } });
  await v.trigger("click");
  await v.setProps({ disabled: true });
  await v.trigger("click");
  expect(v.emitted("click")).toHaveLength(1);
});
test("touch stretch never cancels horizontal scroll or multi-touch", async () => {
  const v = mount(EdgeStretch, { slots: { default: "content" } });
  const el = v.get('[role="region"]').element as HTMLElement;
  function touch(type: string, x: number, y: number, n = 1) {
    const event = new Event(type, { cancelable: true, bubbles: true });
    Object.defineProperty(event, "touches", {
      value: Array(n).fill({ identifier: 42, clientX: x, clientY: y }),
    });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  }
  touch("touchstart", 1, 1);
  expect(touch("touchmove", 30, 10)).toBe(false);
  touch("touchstart", 1, 1);
  expect(touch("touchmove", 2, 80)).toBe(true);
  expect(el.hasAttribute("data-stretching")).toBe(true);
  expect(touch("touchmove", 5, 80, 2)).toBe(false);
  expect(el.hasAttribute("data-stretching")).toBe(false);
  await v.setProps({ disabled: true });
  touch("touchstart", 1, 1);
  expect(touch("touchmove", 2, 80)).toBe(false);
});
