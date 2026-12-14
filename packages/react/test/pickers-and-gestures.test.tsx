import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ControlPanel, DatePicker, TimePicker, LongPress, PullToRefresh, Toast } from "../src";
import { calendar, clockColumns } from "@tideglass/core/picker";

afterEach(() => {
  vi.useRealTimers();
});
function pointer(node: Element, type: string, y: number) {
  fireEvent(
    node,
    Object.assign(new MouseEvent("pointer" + type, { bubbles: true, clientY: y, button: 0 }), {
      pointerId: 7,
      pointerType: "mouse",
    }),
  );
}
test("date wheels clamp leap days, short months and both ends of an interval", () => {
  const v = render(<DatePicker defaultValue="2028-02-29" min="2026-05-14" max="2030-07-18" />);
  fireEvent.keyDown(v.getByLabelText("年"), { key: "ArrowUp" });
  expect(v.getByLabelText("日").getAttribute("aria-valuenow")).toBe("28");
  fireEvent.keyDown(v.getByLabelText("年"), { key: "Home" });
  expect(v.getByLabelText("月").getAttribute("aria-valuenow")).toBe("5");
  expect(v.getByLabelText("日").getAttribute("aria-valuemin")).toBe("14");
  expect(calendar("2028-01-31")[1]!.change(2)).toBe("2028-02-29");
  expect(calendar("2028-12-31", undefined, "2028-08-17")[2]!.selected).toBe(17);
});
test("minute wheel reads actual minutes and applies step", () => {
  const change = vi.fn();
  const v = render(<TimePicker value="08:30" minuteStep={15} onValueChange={change} />);
  const minutes = v.getByLabelText("分钟");
  expect(minutes.getAttribute("aria-valuenow")).toBe("30");
  fireEvent.wheel(minutes, { deltaY: 100 });
  expect(change).toHaveBeenCalledWith("08:45");
  expect(clockColumns("09:15", 7)[1]!.max).toBe(59);
});
test("holding only opens once, escape restores focus and motion cancels", () => {
  vi.useFakeTimers();
  const toggle = vi.fn();
  const v = render(
    <LongPress label="More" onOpenChange={toggle}>
      <button>Child</button>
    </LongPress>,
  );
  const b = v.getByText("More");
  pointer(b, "down", 0);
  act(() => vi.advanceTimersByTime(500));
  pointer(b, "up", 0);
  fireEvent.click(b, { detail: 1 });
  expect(toggle.mock.calls).toEqual([[true]]);
  fireEvent.keyDown(v.getByText("Child"), { key: "Escape" });
  expect(document.activeElement).toBe(b);
  pointer(b, "down", 0);
  pointer(b, "move", 21);
  pointer(b, "up", 21);
  fireEvent.click(b, { detail: 1 });
  act(() => vi.advanceTimersByTime(500));
  expect(toggle.mock.calls).toEqual([[true], [false]]);
});
test("pull requires top, threshold, release and idle state", () => {
  const request = vi.fn();
  const v = render(<PullToRefresh onRefresh={request}>List</PullToRefresh>);
  const node = v.getByRole("region");
  expect(node.tabIndex).toBe(0);
  expect(node.getAttribute("aria-label")).toBe("刷新列表");
  const pull = (distance: number) => {
    pointer(node, "down", 0);
    pointer(node, "move", distance);
    pointer(node, "up", distance);
  };
  pull(60);
  node.scrollTop = 15;
  pull(130);
  node.scrollTop = 0;
  expect(request).not.toHaveBeenCalled();
  pull(130);
  v.rerender(
    <PullToRefresh refreshing onRefresh={request}>
      List
    </PullToRefresh>,
  );
  expect(v.getByRole("button").hasAttribute("disabled")).toBe(true);
  expect(node.parentElement?.getAttribute("aria-busy")).toBe("true");
  pull(130);
  expect(request).toHaveBeenCalledTimes(1);
});
test("toast deduplicates, pauses on hover and focus, and cleans up", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const v = render(<Toast messages={["A", "A", "B"]} duration={1000} onDismiss={dismiss} />);
  expect(v.getByText("+1")).toBeTruthy();
  const toast = v.getByText("A").parentElement!;
  act(() => vi.advanceTimersByTime(350));
  fireEvent.mouseEnter(toast);
  fireEvent.focusIn(toast);
  fireEvent.mouseLeave(toast);
  act(() => vi.advanceTimersByTime(1500));
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.focusOut(toast);
  act(() => vi.advanceTimersByTime(650));
  expect(dismiss).toHaveBeenCalledWith("A");
  v.rerender(<Toast messages={["B"]} duration={1000} onDismiss={dismiss} />);
  v.unmount();
  act(() => vi.advanceTimersByTime(2000));
  expect(dismiss).toHaveBeenCalledTimes(1);
});
test("control panel updates only the changed setting", () => {
  const change = vi.fn();
  const v = render(<ControlPanel onValueChange={change} />);
  fireEvent.click(v.getByLabelText("静音"));
  expect(change).toHaveBeenCalledWith({ volume: 0, brightness: 68, wifi: true, focus: false });
});
