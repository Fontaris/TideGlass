import { render, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { DateRangePicker, DockLayout, NavStack, Resizable, type DockLayoutItem } from "../src/workspace-layout";
import {
  dockMove,
  normalizeDock,
  navPush,
  navStack,
  normalizeRange,
  selectRange,
  splitKey,
  splitLimits,
} from "@tideglass/core/workspace-layout";

const pages = [
  { id: "home", title: "Home", links: ["details"] },
  { id: "details", title: "Details" },
];
const items: DockLayoutItem[] = [
  { id: "one", label: "One", area: "left" },
  { id: "two", label: "Two", area: "center" },
  { id: "three", label: "Three", area: "center" },
];

test("layout math clamps split, valid route and reversed date ranges", () => {
  expect(splitKey(79, "ArrowRight", "horizontal", splitLimits(20, 80))).toBe(80);
  expect(splitKey(20, "Home", "vertical", splitLimits(20, 80))).toBe(20);
  expect(navPush(navStack(pages, ["home", "details"]), "home", pages)).toEqual(["home"]);
  expect(normalizeRange({ start: "2026-03-09", end: "2026-03-05" })).toEqual({
    start: "2026-03-05",
    end: "2026-03-09",
  });
  expect(selectRange("2026-03-09", "2026-03-08").value).toEqual({ start: "2026-03-08", end: "2026-03-09" });
  const moved = dockMove(normalizeDock(items), "two", "right");
  expect(moved.panes.center).toEqual(["three"]);
  expect(moved.active.right).toBe("two");
  expect(moved.active.center).toBe("three");
});

test("resize handles arrows bounds and controlled values", () => {
  const callback = vi.fn();
  const { getByRole, rerender } = render(
    <Resizable first="A" second="B" value={45} min={20} max={70} onValueChange={callback} />,
  );
  const handle = getByRole("separator");
  fireEvent.keyDown(handle, { key: "ArrowRight" });
  expect(callback).toHaveBeenLastCalledWith(50);
  expect(handle.getAttribute("aria-valuenow")).toBe("45");
  rerender(<Resizable first="A" second="B" value={50} min={20} max={70} onValueChange={callback} />);
  fireEvent.keyDown(getByRole("separator"), { key: "End" });
  expect(callback).toHaveBeenLastCalledWith(70);
});

test("navigation pushes, focuses title, and pops", () => {
  const { getByRole } = render(<NavStack pages={pages} />);
  fireEvent.click(getByRole("button", { name: "Details" }));
  expect(getByRole("heading", { name: "Details" })).toBe(document.activeElement);
  fireEvent.click(getByRole("button", { name: "返回上页" }));
  expect(getByRole("heading", { name: "Home" })).toBe(document.activeElement);
});

test("range selects inclusive reverse dates and boundaries", () => {
  const change = vi.fn();
  const { getByRole, container } = render(
    <DateRangePicker
      defaultValue={{ start: "2026-03-09", end: "2026-03-10" }}
      min="2026-03-06"
      onValueChange={change}
    />,
  );
  expect((getByRole("button", { name: "2026-03-05" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(getByRole("button", { name: "2026-03-14" }));
  fireEvent.click(getByRole("button", { name: "2026-03-11" }));
  expect(change).toHaveBeenLastCalledWith({ start: "2026-03-11", end: "2026-03-14" });
  expect(container.querySelectorAll("[data-in-range]")).toHaveLength(4);
});

test("workspace moves active tabs and changes selected panel by keyboard", () => {
  const { getByRole, container } = render(<DockLayout items={items} />);
  const selected = getByRole("tab", { name: "Two" });
  fireEvent.keyDown(selected, { key: "ArrowRight" });
  expect(getByRole("tab", { name: "Three" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.change(getByRole("combobox", { name: "移动 Three" }), { target: { value: "right" } });
  expect(container.querySelector('[data-dock-area="right"] [data-dock-tab="three"]')).toBeTruthy();
  expect(getByRole("tab", { name: "Three" })).toBe(document.activeElement);
  expect(getByRole("tab", { name: "Two" }).getAttribute("aria-selected")).toBe("true");
});

test("split pointer drag updates size and ignores movement after cancel", () => {
  const { getByRole } = render(<Resizable first="A" second="B" defaultValue={40} />);
  const handle = getByRole("separator") as HTMLDivElement;
  handle.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 516, 200);
  handle.getBoundingClientRect = () => new DOMRect(200, 0, 16, 200);
  const event = { pointerId: 4, button: 0, isPrimary: true, clientX: 200, clientY: 30 };
  fireEvent.pointerDown(handle, event);
  fireEvent.pointerMove(handle, { ...event, clientX: 250 });
  expect(handle.getAttribute("aria-valuenow")).toBe("50");
  fireEvent.pointerCancel(handle, event);
  fireEvent.pointerMove(handle, { ...event, clientX: 300 });
  expect(handle.getAttribute("aria-valuenow")).toBe("50");
});

test("native drag of tab docks to another region", () => {
  const { getByRole, container } = render(<DockLayout items={items} />);
  const tab = getByRole("tab", { name: "Two" });
  const destination = container.querySelector<HTMLElement>('[data-dock-area="right"]')!;
  const data = new Map<string, string>();
  const transfer = {
    types: ["application/x-tideglass-dock-tab"],
    setData: (k: string, v: string) => data.set(k, v),
    getData: (k: string) => data.get(k),
    effectAllowed: "",
    dropEffect: "",
  };
  fireEvent.dragStart(tab, { dataTransfer: transfer });
  fireEvent.dragOver(destination, { dataTransfer: transfer });
  expect(destination.getAttribute("data-drop-over")).toBe("true");
  fireEvent.drop(destination, { dataTransfer: transfer });
  expect(destination.querySelector('[data-dock-tab="two"]')).toBeTruthy();
  expect(destination.getAttribute("data-drop-over")).toBeNull();
});
