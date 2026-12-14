import { mount } from "@vue/test-utils";
import { nextTick, h } from "vue";
import { test, expect, vi, afterEach } from "vitest";
import { Carousel, PageControl, FilterChips, TokenField, UndoNotice } from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("filter chips support multiple selections and external updates", async () => {
  const items = ["海岸", "山谷", "码头"].map((label) => ({ value: label, label }));
  const v = mount(FilterChips, { props: { items, limit: 2 } });
  const b = v.findAll("button");
  await b[0]!.trigger("click");
  await b[1]!.trigger("click");
  expect(b[2]!.attributes("disabled")).toBeDefined();
  expect(v.emitted("update:value")).toEqual([[["海岸"]], [["海岸", "山谷"]]]);
  expect(v.emitted("valueChange")).toEqual(v.emitted("update:value"));
  await v.setProps({ value: ["码头"], limit: 1 });
  await b[1]!.trigger("click");
  expect(v.emitted("valueChange")?.at(-1)).toEqual([["山谷"]]);
  expect(b[2]!.attributes("aria-pressed")).toBe("true");
});
test("tokens keep native input intact across composition and controlled updates", async () => {
  const v = mount(TokenField, { attachTo: document.body, props: { name: "trip", value: ["日出"] } });
  const input = v.get("input[type=text]");
  await input.trigger("compositionstart");
  await input.setValue("山林");
  await input.trigger("keydown", { key: "Enter" });
  expect(v.emitted("valueChange")).toBeUndefined();
  await input.trigger("compositionend");
  await input.trigger("keydown", { key: "Enter" });
  expect(v.emitted("update:value")).toEqual([[["日出", "山林"]]]);
  expect(v.findAll("button")).toHaveLength(1);
  await v.setProps({ value: ["日出", "山林"] });
  expect(v.findAll("input[type=hidden]")).toHaveLength(2);
  await input.trigger("keydown", { key: "Backspace" });
  expect(document.activeElement).toBe(v.findAll("button")[1]!.element);
  await v.findAll("button")[1]!.trigger("keydown", { key: "ArrowLeft" });
  expect(document.activeElement).toBe(v.findAll("button")[0]!.element);
  await v.findAll("button")[0]!.trigger("keydown", { key: "Delete" });
  expect(document.activeElement).toBe(input.element);
  expect(v.emitted("update:value")?.at(-1)).toEqual([["山林"]]);
});
test("paste batches tokens and delete buttons work on first mount", async () => {
  const v = mount(TokenField, { props: { limit: 2 } });
  const input = v.get("input[type=text]");
  await input.trigger("paste", { clipboardData: { getData: () => "A,a,b,c" } });
  expect((input.element as HTMLInputElement).value).toBe("c");
  expect(v.emitted("valueChange")).toEqual([[["A", "b"]]]);
  await v.get("button").trigger("click");
  expect(v.emitted("valueChange")?.at(-1)).toEqual([["b"]]);
});
test("undo timeout pauses on focus, can be cancelled and a new message resets it", async () => {
  vi.useFakeTimers();
  const onDismiss = vi.fn();
  const v = mount(UndoNotice, { props: { message: "A", duration: 500, onDismiss }, attachTo: document.body });
  await v.get("button").trigger("focusin");
  vi.advanceTimersByTime(1500);
  expect(v.emitted("dismiss")).toBeUndefined();
  await v.get("button").trigger("click");
  expect(v.emitted("undo")).toHaveLength(1);
  await v.setProps({ message: "B" });
  vi.advanceTimersByTime(510);
  await nextTick();
  expect(v.emitted("dismiss")).toEqual([["timeout"]]);
  expect(v.find("button").exists()).toBe(false);
  await v.setProps({ message: "C" });
  await v.get("button").trigger("keydown", { key: "Escape" });
  expect(v.emitted("dismiss")).toEqual([["timeout"], ["close"]]);
  await v.setProps({ message: "D" });
  v.unmount();
  vi.advanceTimersByTime(1000);
  expect(onDismiss.mock.calls).toEqual([["timeout"], ["close"]]);
});
test("one-based carousel lazily renders adjacent slots, clamps and ignores nested shortcuts", async () => {
  const v = mount(Carousel, {
    props: { count: 12, defaultValue: 3 },
    slots: { default: ({ page }: { page: number }) => h("button", String(page)) },
  });
  const viewport = v.get(".tg-carousel-view");
  expect(viewport.findAll(".tg-carousel-page")).toHaveLength(3);
  await viewport.get("button").trigger("keydown", { key: "End" });
  expect(v.emitted("update:value")).toBeUndefined();
  await viewport.trigger("keydown", { key: "ArrowRight" });
  expect(v.emitted("valueChange")).toEqual([[4]]);
  await v.setProps({ count: 2 });
  expect(v.get("[aria-current]").attributes("data-page")).toBe("2");
  await v.setProps({ count: 0 });
  expect(v.find("button").exists()).toBe(false);
});
test("carousel swipe cancels cleanly and scrubbers work at first mount", async () => {
  const v = mount(Carousel, {
    props: { count: 5 },
    slots: { default: ({ page }: { page: number }) => "Page " + page },
  });
  const view = v.get(".tg-carousel-view");
  vi.spyOn(view.element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 200));
  const pointer = (el: Element, phase: string, x: number) => {
    const e = new MouseEvent("pointer" + phase, { clientX: x, bubbles: true, cancelable: true });
    Object.defineProperty(e, "pointerId", { value: 2 });
    el.dispatchEvent(e);
  };
  for (const phase of ["cancel", "up"]) {
    pointer(view.element, "down", 250);
    pointer(view.element, "move", 90);
    pointer(view.element, phase, 90);
    await nextTick();
  }
  expect(v.emitted("update:value")).toEqual([[2]]);
  const group = v.getComponent(PageControl);
  pointer(group.get("[aria-current]").element, "down", 50);
  pointer(group.element, "move", 110);
  pointer(group.element, "up", 110);
  await nextTick();
  expect(v.emitted("update:value")).toEqual([[2], [4]]);
  expect(group.get("[aria-current]").attributes("data-page")).toBe("4");
});
