import { act, render, fireEvent } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Dock, RangeSlider, LiquidMerge, TimerDial, SharedSurface, Popover } from "../src";
import { liquidField } from "@tideglass/motion/droplets";
import { refractWater } from "@tideglass/core/water-sampling";
import { bounds } from "@tideglass/core/instruments";
import { placeBubble } from "@tideglass/core/surfaces";
afterEach(() => vi.useRealTimers());
test("range clamps both thumbs, snaps from min and retains a single position", () => {
  const v = render(<RangeSlider min={2} max={20} step={3} defaultValue={[11, 5]} />);
  const a = v.getByLabelText("下限"),
    b = v.getByLabelText("上限");
  fireEvent.keyDown(a, { key: "End" });
  expect(a.getAttribute("aria-valuenow")).toBe("11");
  fireEvent.keyDown(b, { key: "Home" });
  expect(b.getAttribute("aria-valuenow")).toBe("11");
  fireEvent.keyDown(b, { key: "ArrowRight" });
  expect(a.getAttribute("aria-valuemax")).toBe("14");
  expect(v.container.querySelectorAll(".tg-range-bead [data-grip]")).toHaveLength(2);
  expect(bounds(0.1, 0.9, 0.1).normalize([0.33, 0.88])).toEqual([0.3, 0.9]);
  expect(bounds(5, 5).percent(5)).toBe(0);
});
test("disabled range ignores input", () => {
  const change = vi.fn();
  const v = render(<RangeSlider disabled onValueChange={change} />);
  fireEvent.keyDown(v.getByLabelText("下限"), { key: "ArrowRight" });
  expect(change).not.toHaveBeenCalled();
});
test("dock wraps focus and selects only on activation", () => {
  const pick = vi.fn();
  const v = render(
    <Dock
      items={[
        { label: "A", value: "a" },
        { label: "B", value: "b" },
      ]}
      onSelect={pick}
    />,
  );
  const a = v.getByLabelText("A"),
    b = v.getByLabelText("B");
  fireEvent.keyDown(a, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(b);
  expect(pick).not.toHaveBeenCalled();
  fireEvent.click(b);
  expect(pick).toHaveBeenCalledWith("b");
});
test("merge develops a neck between two separate drops, without adding colour", () => {
  const field = (percent: number) => liquidField("merge", 100, 40, percent, 0, 0, false);
  expect(field(0)(50, 20)).toBeGreaterThan(0);
  expect(field(0.58)(50, 20)).toBeLessThan(0);
  expect(field(1)(50, 20)).toBeLessThan(-14);
  const sample = new Uint8ClampedArray(100 * 40 * 4);
  for (let i = 0; i < sample.length; i += 4) sample.set([18, 89, 105, 255], i);
  const frame = { width: 100, height: 40, data: new Uint8ClampedArray(sample.length) } as ImageData;
  refractWater(frame, field(0.58), sample, 12, 0.85, [0, 0, 0, 0]);
  let mismatch = 0;
  for (let i = 0; i < sample.length; i += 4)
    if (frame.data[i + 3] && [0, 1, 2].some((c) => frame.data[i + c] !== sample[i + c])) mismatch++;
  expect(mismatch).toBe(0);
  expect(frame.data[4 * (20 * 100 + 50) + 3]).toBeGreaterThan(0);
});
test("merge keyboard clamps and reports levels", () => {
  const v = render(<LiquidMerge defaultValue={99} />);
  const h = v.getByRole("slider");
  fireEvent.keyDown(h, { key: "ArrowRight" });
  expect(h.getAttribute("aria-valuenow")).toBe("100");
  fireEvent.keyDown(h, { key: "Home" });
  expect(h.querySelector("canvas")?.dataset.level).toBe("0");
});
test("pause keeps sub-second precision and completion fires once", () => {
  vi.useFakeTimers();
  const done = vi.fn();
  const v = render(<TimerDial duration={2} onFinish={done} />);
  fireEvent.click(v.getByText("开始"));
  act(() => vi.advanceTimersByTime(800));
  fireEvent.click(v.getByText("暂停"));
  act(() => vi.advanceTimersByTime(3400));
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(v.getByText("继续"));
  act(() => vi.advanceTimersByTime(1199));
  expect(done).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(8000));
  expect(done).toHaveBeenCalledOnce();
  fireEvent.click(v.getByText("重置"));
  expect(v.getByText("00:02")).toBeTruthy();
});
test("clock catches up on visibility and is silent after unmount", () => {
  vi.useFakeTimers();
  const done = vi.fn();
  const v = render(<TimerDial duration={4} onFinish={done} />);
  fireEvent.click(v.getByText("开始"));
  vi.setSystemTime(Date.now() + 7000);
  fireEvent(document, new Event("visibilitychange"));
  expect(done).toHaveBeenCalledOnce();
  fireEvent.click(v.getByText("再来一次"));
  v.unmount();
  vi.advanceTimersByTime(8000);
  expect(done).toHaveBeenCalledOnce();
});
test("popover flips near the bottom, dismisses on outside press", () => {
  const pos = placeBubble({ left: 290, top: 440, width: 30, bottom: 470 } as DOMRect, 210, 155, 320, 480);
  expect(pos.up).toBe(true);
  expect(pos.left).toBe(100);
  const change = vi.fn();
  const v = render(
    <Popover label="more" onOpenChange={change}>
      info
    </Popover>,
  );
  fireEvent.click(v.getByRole("button", { name: "more" }));
  fireEvent.pointerDown(document.body);
  expect(change.mock.calls).toEqual([[true], [false]]);
});
test("shared surface restores focus after escape", () => {
  const v = render(
    <SharedSurface label="photo" title="detail">
      text
    </SharedSurface>,
  );
  const button = v.getByRole("button", { name: "photo" });
  fireEvent.click(button);
  expect(v.getByRole("dialog", { name: "detail" })).toBeTruthy();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-expanded")).toBe("false");
});
