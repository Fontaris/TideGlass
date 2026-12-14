import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { TabBar } from "../src";
import { items } from "./tab-bar-fixture";

function touchTabs({ navigation = false, controlled = false } = {}) {
  const onValueChange = vi.fn();
  const entries = navigation ? items.map((item) => ({ ...item, href: `#${item.value}` })) : items;
  render(
    <TabBar
      aria-label="Range"
      items={entries}
      defaultValue="day"
      value={controlled ? "day" : undefined}
      onValueChange={onValueChange}
    />,
  );
  const bar = screen.getByRole(navigation ? "navigation" : "tablist", { name: "Range" });
  const day = screen.getByRole(navigation ? "link" : "tab", { name: "Day" });
  const lens = bar.querySelector<HTMLElement>(".lg-tab-lens")!;
  bar.style.padding = "4px";
  bar.style.setProperty("--lg-lens-grow-x", "27px");
  bar.style.setProperty("--lg-lens-grow-y", "20px");
  vi.spyOn(lens, "offsetHeight", "get").mockReturnValue(32);
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(260);
  vi.spyOn(bar, "getBoundingClientRect").mockReturnValue({
    x: 20,
    y: 100,
    left: 20,
    top: 100,
    right: 280,
    bottom: 140,
    width: 260,
    height: 40,
    toJSON() {},
  });
  const pointer = { pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, clientX: 66, clientY: 120 };
  return { bar, day, lens, pointer, onValueChange };
}

test("keeps dragging when touch capture transfers from the tab to the bar", () => {
  const { bar, day, pointer, onValueChange } = touchTabs();
  fireEvent.pointerDown(day, pointer);
  fireEvent.pointerMove(day, { ...pointer, clientX: 80 });
  fireEvent.lostPointerCapture(day, pointer);
  expect(bar.hasAttribute("data-lifted")).toBe(true);

  fireEvent.pointerMove(bar, { ...pointer, clientX: 234 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 234 });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(screen.getByRole("tab", { name: "Month" }).getAttribute("aria-selected")).toBe("true");
  expect(bar.hasAttribute("data-lifted")).toBe(false);
});

test("activates only the destination link after a touch capture handoff", () => {
  const { bar, day, pointer, onValueChange } = touchTabs({ navigation: true });
  fireEvent.pointerDown(day, pointer);
  const month = screen.getByRole("link", { name: "Month" });
  const clicked = vi.fn((event: Event) => event.preventDefault());
  month.addEventListener("click", clicked);
  fireEvent.pointerMove(day, { ...pointer, clientX: 80 });
  fireEvent.lostPointerCapture(day, pointer);
  fireEvent.pointerMove(bar, { ...pointer, clientX: 234 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 234 });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(clicked).toHaveBeenCalledOnce();
  expect(month.getAttribute("aria-current")).toBe("page");
});

test("selects where a drag leaves the lens, even released off the bar", () => {
  const { bar, day, pointer, onValueChange } = touchTabs();
  fireEvent.pointerDown(day, pointer);
  fireEvent.pointerMove(day, { ...pointer, clientX: 80 });
  fireEvent.pointerMove(bar, { ...pointer, clientX: 400, clientY: 320 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 400, clientY: 320 });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(screen.getByRole("tab", { name: "Month" }).getAttribute("aria-selected")).toBe("true");
});

test("a zoomed bar's lens keeps under the pointer", () => {
  const { bar, day, pointer, onValueChange } = touchTabs();
  vi.spyOn(bar, "offsetWidth", "get").mockReturnValue(130);
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(130);
  fireEvent.pointerDown(day, pointer);
  fireEvent.pointerMove(day, { ...pointer, clientX: 80 });
  fireEvent.pointerMove(bar, { ...pointer, clientX: 150 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 150 });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("week");
});

test("follows a mouse that leaves the bar before the drag starts", () => {
  const { bar, day, pointer, onValueChange } = touchTabs();
  const mouse = { ...pointer, pointerType: "mouse" };
  fireEvent.pointerDown(day, mouse);
  fireEvent.pointerMove(document.body, { ...mouse, clientX: 400, clientY: 320 });
  fireEvent.pointerUp(document.body, { ...mouse, clientX: 400, clientY: 320 });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(bar.hasAttribute("data-lifted")).toBe(false);
});

test("keeps a held touch from scrolling the page, but lets a quick swipe scroll", () => {
  const { bar, day, pointer } = touchTabs();
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  const swipe = () => {
    const event = new Event("touchmove", { bubbles: true, cancelable: true });
    day.dispatchEvent(event);
    return event.defaultPrevented;
  };

  fireEvent.pointerDown(day, pointer);
  now.mockReturnValue(1050);
  expect(swipe()).toBe(false);
  fireEvent.pointerCancel(bar, pointer);

  now.mockReturnValue(2000);
  fireEvent.pointerDown(day, pointer);
  now.mockReturnValue(2200);
  expect(swipe()).toBe(true);
  fireEvent.pointerUp(bar, pointer);
  expect(swipe()).toBe(false);
});

test("ignores a tap released off the bar", () => {
  const { bar, pointer, onValueChange } = touchTabs();
  const month = screen.getByRole("tab", { name: "Month" });
  fireEvent.pointerDown(month, { ...pointer, clientX: 234 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 234, clientY: 320 });
  expect(onValueChange).not.toHaveBeenCalled();
  expect(bar.hasAttribute("data-lifted")).toBe(false);
});

test.each(["pointerCancel", "lostPointerCapture"] as const)("cancels a drag on %s from the bar", (event) => {
  const { bar, day, pointer, onValueChange } = touchTabs();
  fireEvent.pointerDown(day, pointer);
  fireEvent.pointerMove(day, { ...pointer, clientX: 234 });
  fireEvent[event](bar, { ...pointer, clientX: 234 });
  fireEvent.pointerUp(bar, { ...pointer, clientX: 234 });
  expect(onValueChange).not.toHaveBeenCalled();
  expect(day.getAttribute("aria-selected")).toBe("true");
  expect(bar.hasAttribute("data-lifted")).toBe(false);
});

test.each([false, true])("a tap never sends the indicator back toward the old tab (navigation: %s)", (navigation) => {
  const { lens, pointer, onValueChange } = touchTabs({ navigation });
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const month = screen.getByRole(navigation ? "link" : "tab", { name: "Month" });
  month.addEventListener("click", (event) => event.preventDefault());
  const writes = vi.spyOn(lens.style, "transform", "set");
  fireEvent.pointerDown(month, { ...pointer, clientX: 234 });
  writes.mockClear();
  fireEvent.pointerUp(month, { ...pointer, clientX: 234 });

  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(writes.mock.calls.length).toBeGreaterThan(0);
  for (const [transform] of writes.mock.calls) {
    expect(transform).toMatch(/^translateX\(168px\)/);
  }
  expect(month.getAttribute(navigation ? "aria-current" : "aria-selected")).toBe(navigation ? "page" : "true");
});

test("settles back when a controlled value declines a tap", async () => {
  const { bar, lens, pointer, onValueChange } = touchTabs({ controlled: true });
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const month = bar.querySelectorAll<HTMLElement>(".lg-tab")[2]!;
  fireEvent.pointerDown(month, { ...pointer, clientX: 234 });
  fireEvent.pointerUp(month, { ...pointer, clientX: 234 });
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });

  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  expect(month.getAttribute("aria-selected")).toBe("false");
  expect(lens.style.transform).toMatch(/^translateX\(0px\)/);
});

test("a tap on the selected tab releases its lift", async () => {
  const { bar, day, lens, pointer, onValueChange } = touchTabs();
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  fireEvent.pointerDown(day, pointer);
  fireEvent.pointerUp(day, pointer);
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("day");
  expect(bar.hasAttribute("data-lifted")).toBe(false);
  expect(lens.style.transform).toBe("translateX(0px) scale(1, 1)");
});

test("the held lens's shadow follows its lift, against its stretch", async () => {
  const { day, lens, pointer } = touchTabs();
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  fireEvent.pointerDown(day, pointer);
  expect(lens.style.getPropertyValue("--lg-lift")).toBe("1");
  expect(lens.style.getPropertyValue("--lg-lift-y")).toBe("1.625");
  fireEvent.pointerUp(day, pointer);
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
  expect(lens.style.getPropertyValue("--lg-lift")).toBe("0");
  expect(lens.style.getPropertyValue("--lg-lift-y")).toBe("1");
});

test("over the selected tab, lifted or not, the selection draws its label alone", async () => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
  const { bar, day, lens, pointer } = touchTabs();
  const frame = () =>
    act(async () => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    });
  const frames = async (count: number) => {
    for (let i = 0; i < count; i++) await frame();
  };
  const arrive = async () => {
    for (let i = 0; i < 120 && bar.hasAttribute("data-away"); i++) await frame();
  };
  expect(bar.hasAttribute("data-away")).toBe(false);
  expect(day.querySelector(":scope > .lg-tab-face")).not.toBeNull();

  fireEvent.pointerDown(day, pointer);
  await frames(10);
  expect(bar.hasAttribute("data-lifted")).toBe(true);
  expect(bar.hasAttribute("data-away")).toBe(false);
  fireEvent.pointerMove(day, { ...pointer, clientX: 66 + 40 });
  await frames(10);
  expect(bar.hasAttribute("data-away")).toBe(true);
  fireEvent.pointerCancel(bar, pointer);
  await arrive();
  expect(bar.hasAttribute("data-away")).toBe(false);

  fireEvent.click(screen.getByRole("tab", { name: "Month" }));
  expect(bar.hasAttribute("data-away")).toBe(true);
  await arrive();
  expect(bar.hasAttribute("data-away")).toBe(false);
  await frames(60);
  expect(lens.style.transform).toBe("translateX(168px) scale(1, 1)");
});

test("marks a held lens on a light page, read afresh on each hold", () => {
  const { bar, day, pointer } = touchTabs();
  fireEvent.pointerDown(day, pointer);
  expect(bar.hasAttribute("data-light")).toBe(true);
  fireEvent.pointerCancel(bar, pointer);

  bar.closest("div")!.parentElement!.setAttribute("data-theme", "dark");
  fireEvent.pointerDown(day, pointer);
  expect(bar.hasAttribute("data-light")).toBe(false);
  fireEvent.pointerCancel(bar, pointer);
});

test("leaves modified link taps to the browser", () => {
  const { bar, pointer, onValueChange } = touchTabs({ navigation: true });
  const month = screen.getByRole("link", { name: "Month" });
  const clicked = vi.fn((event: Event) => event.preventDefault());
  month.addEventListener("click", clicked);
  fireEvent.pointerDown(month, { ...pointer, clientX: 234, metaKey: true });
  fireEvent.pointerUp(month, { ...pointer, clientX: 234, metaKey: true });
  expect(clicked).not.toHaveBeenCalled();
  expect(bar.hasAttribute("data-lifted")).toBe(false);
  fireEvent.click(month, { metaKey: true });
  expect(clicked).toHaveBeenCalledOnce();
  expect(onValueChange).not.toHaveBeenCalled();
});
