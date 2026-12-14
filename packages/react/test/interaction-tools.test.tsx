import { StrictMode } from "react";
import { render, fireEvent, act } from "@testing-library/react";
import { vi, test, expect, afterEach } from "vitest";
import { coverPixel } from "@tideglass/core/picture-tools";
import {
  FloatingMenu,
  LiquidBadge,
  SwipeConfirm,
  IndexBar,
  ScrollIndicator,
  ImageCompare,
  Magnifier,
  ColorPicker,
} from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const actions = [
  { id: "a", label: "Photo" },
  { id: "b", label: "Note", disabled: true },
  { id: "c", label: "Save" },
];
test("floating actions skip disabled entries and return focus to the originating drop", () => {
  const open = vi.fn(),
    selected = vi.fn();
  const { container } = render(
    <StrictMode>
      <FloatingMenu items={actions} onOpenChange={open} onSelect={selected} />
    </StrictMode>,
  );
  const trigger = container.querySelector<HTMLButtonElement>(".tg-fan-origin")!;
  const items = container.querySelectorAll<HTMLButtonElement>(".tg-fan-button");
  expect(items[0]!.disabled).toBe(true);
  fireEvent.click(trigger);
  fireEvent.keyDown(trigger, { key: "ArrowRight" });
  expect(document.activeElement).toBe(items[0]);
  fireEvent.keyDown(items[0]!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(items[2]);
  fireEvent.click(items[2]!);
  expect(document.activeElement).toBe(trigger);
  expect(selected.mock.calls).toEqual([["c"]]);
  expect(open.mock.calls).toEqual([[true], [false]]);
  fireEvent.click(trigger);
  fireEvent.keyDown(trigger, { key: "Escape" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(open).toHaveBeenLastCalledWith(false);
});

test("dragging a badge back within reach keeps it, a later count revives a dismissed badge", () => {
  const dismiss = vi.fn();
  const show = (count: number) => (
    <LiquidBadge count={count} onDismiss={dismiss}>
      Inbox
    </LiquidBadge>
  );
  const { container, rerender } = render(show(103));
  const badge = container.querySelector<HTMLElement>(".tg-bead")!;
  const pointer = { pointerId: 1, button: 0, isPrimary: true, clientX: 16, clientY: 22 };
  expect(badge.textContent).toContain("99+");
  fireEvent.pointerDown(badge, pointer);
  fireEvent.pointerMove(badge, { ...pointer, clientX: 48 });
  expect(container.querySelector(".tg-bead-link path")!.hasAttribute("d")).toBe(true);
  fireEvent.pointerUp(badge, { ...pointer, clientX: 23 });
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.click(badge, { detail: 0 });
  expect(dismiss).toHaveBeenCalledOnce();
  expect(badge.parentElement!.hidden).toBe(true);
  rerender(show(4));
  expect(badge.parentElement!.hidden).toBe(false);
  expect(badge.textContent).toContain("4");
});

test("swipe confirmation ignores plain taps, cancels a slide and blocks duplicate commits", () => {
  vi.useFakeTimers();
  const confirm = vi.fn();
  const { container } = render(<SwipeConfirm onConfirm={confirm} />);
  const button = container.querySelector<HTMLButtonElement>(".tg-swipe-knob")!;
  expect(button.hasAttribute("data-within")).toBe(false);
  fireEvent.click(button, { detail: 1 });
  const event = { pointerId: 5, button: 0, isPrimary: true, clientX: 10, clientY: 10 };
  fireEvent.pointerDown(button, event);
  fireEvent.pointerMove(button, { ...event, clientX: 98 });
  fireEvent.pointerCancel(button, event);
  fireEvent.pointerUp(button, { ...event, clientX: 120 });
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.click(button, { detail: 0 });
  fireEvent.click(button, { detail: 0 });
  expect(confirm).toHaveBeenCalledOnce();
  expect(button.disabled).toBe(true);
  act(() => vi.advanceTimersByTime(1700));
  expect(button.disabled).toBe(false);
});

test("cover coordinates use the visible centre crop, even at the last pixel", () => {
  expect(coverPixel(100, 100, 400, 200, 0, 50)).toEqual([100, 100]);
  expect(coverPixel(100, 100, 200, 400, 50, 0)).toEqual([100, 100]);
  expect(coverPixel(200, 100, 400, 200, 200, 100)).toEqual([399, 199]);
  expect(coverPixel(100, 100, 160, 160, -1, -1)).toEqual([0, 0]);
});

test("magnification is keyboard accessible and escape retracts the lens", () => {
  const { container } = render(<Magnifier text="A sample sentence" />);
  const field = container.querySelector(".tg-loupe-field")!;
  fireEvent.keyDown(field, { key: "ArrowRight" });
  expect(field.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(field, { key: "Escape" });
  expect(field.getAttribute("aria-pressed")).toBe("false");
});

test("an unreadable image never yields stale picker data, and a new source clears the error", () => {
  const error = vi.fn(),
    pick = vi.fn();
  const picker = (src: string) => <ColorPicker alt="Poster" src={src} onPick={pick} onError={error} />;
  const { container, rerender } = render(picker("a.jpg"));
  fireEvent.error(container.querySelector(".tg-loupe-source img")!);
  expect(error).toHaveBeenCalledWith("load");
  rerender(picker("b.jpg"));
  expect(container.textContent).not.toContain("无法加载");
  const field = container.querySelector(".tg-loupe-field")!;
  fireEvent.keyDown(field, { key: "Enter" });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(error).toHaveBeenLastCalledWith("sample");
  expect(pick).not.toHaveBeenCalled();
});

test("the comparison slider reports bounded percentages and keeps both labels in sync", () => {
  const change = vi.fn();
  const { getByRole } = render(<ImageCompare before="a" after="b" defaultValue={116} onValueChange={change} />);
  const slider = getByRole("slider") as HTMLInputElement;
  expect(slider.value).toBe("100");
  fireEvent.input(slider, { target: { value: "31" } });
  expect(change).toHaveBeenCalledWith(31);
  expect(slider.getAttribute("aria-valuetext")).toContain("69%");
});

test("the visual scrollbar is hidden before overflow, then follows scroll and keyboard progress", () => {
  const progress = vi.fn();
  const { container } = render(
    <ScrollIndicator onProgress={progress}>
      <div>Letters</div>
    </ScrollIndicator>,
  );
  const view = container.querySelector<HTMLElement>(".tg-scroll-view")!;
  const rail = container.querySelector<HTMLElement>(".tg-scroll-lane")!;
  expect(rail.hidden).toBe(true);
  Object.defineProperties(view, { clientHeight: { value: 120 }, scrollHeight: { value: 600 } });
  view.scrollTop = 240;
  fireEvent.scroll(view);
  expect(rail.hidden).toBe(false);
  expect(rail.getAttribute("aria-valuenow")).toBe("50");
  fireEvent.keyDown(rail, { key: "End" });
  expect(progress).toHaveBeenLastCalledWith(100);
  fireEvent.keyDown(rail, { key: "Home" });
  expect(view.scrollTop).toBe(0);
});

test("index activation ignores optical layers and supports type-ahead and navigation", () => {
  const change = vi.fn();
  const { getByRole, getAllByRole } = render(<IndexBar items={["A", "B", "C", "D"]} onValueChange={change} />);
  const list = getByRole("listbox");
  const optic = document.createElement("i");
  optic.className = "lg-drawn";
  list.prepend(optic);
  const options = getAllByRole("option");
  fireEvent.click(options[1]!, { detail: 0 });
  expect(change).toHaveBeenLastCalledWith("B");
  fireEvent.keyDown(list, { key: "d" });
  expect(list.getAttribute("aria-activedescendant")).toBe(options[3]!.id);
  fireEvent.keyDown(list, { key: "Home" });
  fireEvent.keyDown(list, { key: "ArrowUp" });
  expect(change.mock.calls).toEqual([["B"], ["D"], ["A"]]);
  optic.remove();
});
