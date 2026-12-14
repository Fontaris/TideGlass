import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ControlPanel, type ControlPanelLayout } from "../src";
import {
  controls,
  initialCenter,
  initialControls,
  overflows,
  reduceCenter,
  toggle,
} from "@tideglass/core/control-model";

afterEach(() => vi.useRealTimers());

function pointer(node: Element, phase: string, clientY: number) {
  fireEvent(
    node,
    Object.assign(new MouseEvent("pointer" + phase, { bubbles: true, cancelable: true, clientY, button: 0 }), {
      pointerId: 7,
      isPrimary: true,
    }),
  );
}

test("two editions start with six rows and keep grid edits isolated", () => {
  const first = initialCenter();
  const next = reduceCenter(first, { type: "resize", item: "flashlight", edition: "ios18" });
  expect(overflows(first.favorites.ios18)).toBe(false);
  expect(overflows(first.favorites.ios26)).toBe(false);
  expect(overflows(next.favorites.ios18)).toBe(true);
  expect(next.favorites.ios26).toBe(first.favorites.ios26);
  const moved = reduceCenter(next, { type: "swap", item: "connections", other: "media", edition: "ios18" });
  expect(moved.favorites.ios18.items.slice(0, 2)).toEqual(["media", "connections"]);
  expect(first.favorites.ios18.items[0]).toBe("connections");
  expect(reduceCenter(moved, { type: "reset", edition: "ios18" }).favorites).toEqual(first.favorites);
});

test("every control can leave the grid and be added back once", () => {
  let state = initialCenter();
  for (const item of controls) state = reduceCenter(state, { type: "remove", edition: "ios26", item });
  expect(state.favorites.ios26).toEqual({ items: [], enlarged: [] });
  for (const item of controls) {
    state = reduceCenter(state, { type: "add", edition: "ios26", item });
    expect(reduceCenter(state, { type: "add", edition: "ios26", item })).toBe(state);
  }
  expect(state.favorites.ios26.items).toEqual(controls);
  expect(state.favorites.ios26.enlarged).toEqual(
    expect.arrayContaining(["connections", "media", "brightness", "volume", "focus", "home"]),
  );
});

test("connectivity keeps airplane, cellular and hotspot consistent", () => {
  expect(toggle(initialControls, "airplane")).toEqual({ airplane: true, cellular: false, hotspot: false });
  expect(toggle({ ...initialControls, airplane: true, cellular: false }, "hotspot")).toEqual({
    airplane: false,
    cellular: true,
    hotspot: true,
  });
  expect(toggle({ ...initialControls, hotspot: true }, "cellular")).toEqual({
    cellular: false,
    hotspot: false,
  });
});

test("long pressing a native range expands without changing brightness or falling through", () => {
  vi.useFakeTimers();
  const change = vi.fn();
  const view = render(<ControlPanel onValueChange={change} />);
  const input = view.getByLabelText("亮度");
  vi.spyOn(input, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 50, 100));
  pointer(input, "down", 15);
  const touch = new Event("touchstart", { bubbles: true, cancelable: true });
  input.dispatchEvent(touch);
  expect(touch.defaultPrevented).toBe(true);
  act(() => vi.advanceTimersByTime(430));
  pointer(input, "up", 15);
  expect(change).not.toHaveBeenCalled();
  expect(view.getByRole("dialog", { name: "亮度" })).toBeTruthy();
  fireEvent.keyDown(view.getByLabelText("返回控制中心"), { key: "Escape" });
  expect(view.queryByRole("dialog")).toBeNull();
  view.unmount();
});

test("dragging and tapping the fader update a value without paging or firing a pending hold", () => {
  vi.useFakeTimers();
  const change = vi.fn();
  const view = render(<ControlPanel onValueChange={change} />);
  const input = view.getByLabelText("音量");
  vi.spyOn(input, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 50, 100));
  pointer(input, "down", 60);
  pointer(input, "move", 10);
  act(() => vi.advanceTimersByTime(900));
  pointer(input, "up", 10);
  expect(change.mock.calls.map(([value]) => value.volume)).toEqual([90]);
  expect(view.container.firstElementChild?.getAttribute("data-page")).toBe("favorites");
  pointer(input, "down", 78);
  pointer(input, "up", 78);
  expect(change.mock.calls[1]?.[0]).toEqual({ ...initialControls, volume: 22 });
  pointer(input, "down", 5);
  pointer(input, "cancel", 5);
  act(() => vi.advanceTimersByTime(500));
  expect(view.queryByRole("dialog")).toBeNull();
  expect(change).toHaveBeenCalledTimes(2);
  view.unmount();
});

test("direct page keys, swipe and keyboard equivalents for long press", () => {
  const action = vi.fn();
  const v = render(<ControlPanel onAction={action} />);
  const current = () => v.container.firstElementChild?.getAttribute("data-page");
  fireEvent.keyDown(v.getByLabelText("常用控制", { selector: "button" }), { key: "End" });
  expect(current()).toBe("connections");
  const panel = v.container.querySelector(".tg-cc-list")!;
  pointer(panel, "down", 34);
  pointer(panel, "up", 99);
  expect(current()).toBe("home");
  fireEvent.click(v.getByLabelText("全部开启"));
  expect(v.getByLabelText("全部关闭")).toBeTruthy();
  fireEvent.keyDown(v.getByLabelText("家庭", { selector: "button" }), { key: "Home" });
  fireEvent.keyDown(v.getByLabelText("相机"), { key: "F10", shiftKey: true });
  fireEvent.click(v.getByLabelText("自拍"));
  expect(action.mock.calls).toEqual([["selfie"]]);
  expect(v.queryByRole("dialog")).toBeNull();
});

test("controlled settings wait for a parent render, and transport advances from the supplied track", () => {
  const value = { ...initialControls, track: 2, playing: true, position: 8 };
  const change = vi.fn();
  const v = render(<ControlPanel value={value} onValueChange={change} />);
  fireEvent.click(v.getByLabelText("无线网络"));
  expect(change.mock.calls[0]?.[0]).toEqual({ ...value, wifi: false });
  expect(v.getByLabelText("无线网络").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(v.getByLabelText("下一首"));
  expect(change.mock.calls[1]?.[0]).toEqual({ ...value, track: 0, position: 0 });
  fireEvent.click(v.getByLabelText("展开正在播放"));
  expect(v.getByLabelText("播放进度").getAttribute("aria-valuetext")).toBe("8%");
});

test("a grid edit survives edition switches and compact remains available", () => {
  const panel = (layout: ControlPanelLayout) => <ControlPanel layout={layout} />;
  const v = render(panel("ios18"));
  fireEvent.click(v.getByLabelText("编辑控制中心"));
  fireEvent.click(v.getByLabelText("移除连接"));
  expect(v.queryByLabelText("移动连接")).toBeNull();
  v.rerender(panel("ios26"));
  expect(v.getByLabelText("移动连接")).toBeTruthy();
  v.rerender(panel("ios18"));
  fireEvent.click(v.getByLabelText("添加控制"));
  fireEvent.click(v.getByLabelText("添加连接"));
  expect(v.getByLabelText("移动连接")).toBeTruthy();
  v.rerender(panel("compact"));
  expect(v.container.querySelector(".tg-cc")).toBeNull();
  expect(v.getByLabelText("无线网络")).toBeTruthy();
});

test("a completed exit cannot dismiss a reopened or replacement control", () => {
  const shown = reduceCenter(initialCenter(), { type: "open", detail: "focus" });
  const closing = reduceCenter(shown, { type: "close" });
  expect(closing.detail).toBeUndefined();
  expect(closing.departing).toBe("focus");
  const done = { type: "departed", detail: "focus" } as const;
  expect(reduceCenter(closing, done).departing).toBeUndefined();
  const reopened = reduceCenter(closing, { type: "open", detail: "focus" });
  expect(reduceCenter(reopened, done)).toBe(reopened);
  const other = reduceCenter(closing, { type: "open", detail: "volume" });
  const leaving = reduceCenter(other, { type: "close" });
  expect(reduceCenter(leaving, done)).toBe(leaving);
  expect(leaving.departing).toBe("volume");
});

test("control details release the grid and focus on return", async () => {
  const view = render(<ControlPanel />);
  const trigger = view.getByLabelText("专注模式");
  trigger.focus();
  await act(async () => {
    fireEvent.click(trigger);
  });
  const page = view.container.querySelector(".tg-cc-page")!;
  expect(page.hasAttribute("inert")).toBe(true);
  expect(document.activeElement).toBe(view.getByLabelText("返回控制中心"));
  await act(async () => {
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  });
  expect(document.activeElement).toBe(trigger);
  expect(page.hasAttribute("inert")).toBe(false);
  expect(view.container.querySelector(".tg-cc-detail")).toBeNull();
});
