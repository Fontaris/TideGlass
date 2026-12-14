import { fireEvent, render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import {
  Accordion,
  Badge,
  Banner,
  Battery,
  Card,
  Connectivity,
  EmptyState,
  NowPlaying,
  PageControl,
  ProgressRing,
  Skeleton,
  Volume,
} from "../src";
test("volume restores the last nonzero level and honors disabled", () => {
  const change = vi.fn();
  const v = render(<Volume defaultValue={74} onValueChange={change} />);
  fireEvent.click(v.getByLabelText("静音"));
  expect(change).toHaveBeenLastCalledWith(0);
  fireEvent.click(v.getByLabelText("恢复音量"));
  expect(change).toHaveBeenLastCalledWith(74);
  v.rerender(<Volume disabled onValueChange={change} />);
  fireEvent.click(v.getByLabelText("静音"));
  expect(change).toHaveBeenCalledTimes(2);
});
test("page control follows keyboard and clamps to a shorter sequence", async () => {
  const v = render(<PageControl count={15} />);
  fireEvent.keyDown(v.getAllByRole("button")[0]!, { key: "End" });
  await Promise.resolve();
  expect(document.activeElement?.getAttribute("aria-label")).toContain("第 15 页");
  v.rerender(<PageControl count={3} />);
  expect(v.getByLabelText("第 3 页，共 3 页").getAttribute("aria-current")).toBe("page");
});
test("fold keeps child state, badge handles overflow and zero", () => {
  const v = render(
    <Accordion title="A">
      <input defaultValue="book" />
    </Accordion>,
  );
  fireEvent.click(v.getByRole("button"));
  expect(v.getByRole("textbox")).toBeTruthy();
  fireEvent.click(v.getByRole("button"));
  expect(v.queryByRole("textbox")).toBeNull();
  v.rerender(<Badge value={450} />);
  expect(v.container.textContent).toBe("99+");
  v.rerender(<Badge value={0} />);
  expect(v.container.textContent).toBe("");
});
test("ring switches modes without inventing a percentage and skeleton is bounded", () => {
  const v = render(<ProgressRing />);
  const ring = v.getByRole("progressbar");
  expect(ring.hasAttribute("aria-valuenow")).toBe(false);
  v.rerender(<ProgressRing value={142} />);
  expect(ring.getAttribute("aria-valuenow")).toBe("100");
  v.rerender(<ProgressRing value={0} />);
  expect(ring.getAttribute("aria-valuenow")).toBe("0");
  v.rerender(<Skeleton lines={999} />);
  expect(v.container.querySelectorAll("i")).toHaveLength(10);
});
test("player blocks commands during buffering and handles paused state", () => {
  const toggle = vi.fn();
  const v = render(<NowPlaying title="Track" buffering onToggle={toggle} />);
  fireEvent.click(v.getByLabelText("缓冲中"));
  expect(toggle).not.toHaveBeenCalled();
  v.rerender(<NowPlaying title="Track" onToggle={toggle} />);
  const glyph = v.getByLabelText("播放").querySelector(".tg-transport-icon");
  expect(glyph?.getAttribute("data-symbol")).toBe("play");
  fireEvent.click(v.getByLabelText("播放"));
  expect(toggle).toHaveBeenCalledTimes(1);
  v.rerender(<NowPlaying title="Track" playing onToggle={toggle} />);
  expect(v.getByLabelText("暂停").querySelector(".tg-transport-icon")).toBe(glyph);
  expect(glyph?.getAttribute("data-symbol")).toBe("pause");
});
test("status actions only fire when requested", () => {
  const click = vi.fn();
  const v = render(
    <Card title="A">
      <Banner dismissible message="Offline" onDismiss={click} />
    </Card>,
  );
  fireEvent.click(v.getByLabelText("关闭提示"));
  v.rerender(<Connectivity state="offline" retryable onRetry={click} />);
  fireEvent.click(v.getByText("重试"));
  v.rerender(<Connectivity state="online" retryable onRetry={click} />);
  expect(v.queryByText("重试")).toBeNull();
  v.rerender(<EmptyState kind="search" actionLabel="清除" onAction={click} />);
  fireEvent.click(v.getByText("清除"));
  expect(click).toHaveBeenCalledTimes(3);
  v.rerender(<Battery />);
  expect(v.getByText("电量未知")).toBeTruthy();
  v.rerender(<Battery value={8} />);
  expect(v.getByText("低电量")).toBeTruthy();
});
