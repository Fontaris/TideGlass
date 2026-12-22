import { fireEvent, render } from "@testing-library/react";
import { expect, test, vi, afterEach } from "vitest";
import { Chart, MessageScroller } from "../src/message-chart";
import { chartModel, messageScrollChange } from "@tideglass/core/message-chart";

afterEach(() => vi.restoreAllMocks());
function mockLayout(view: HTMLElement): void {
  Object.defineProperties(view, {
    clientHeight: { configurable: true, get: () => 60 },
    scrollHeight: { configurable: true, get: () => view.querySelectorAll("[data-tg-message-id]").length * 40 },
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const index = Array.from(view.querySelectorAll("[data-tg-message-id]")).indexOf(this);
    if (index >= 0) return new DOMRect(0, index * 40 - view.scrollTop, 200, 40);
    return new DOMRect(0, 0, 200, view.clientHeight);
  });
}
const messages = ["a", "b", "c", "d"].map((id) => ({ id, text: id }));
test("message prepend anchors the visible row, new arrivals increment unread and latest clears", () => {
  const history = vi.fn();
  const v = render(<MessageScroller messages={messages} hasMore onLoadPrevious={history} />);
  const view = v.getByRole("log");
  mockLayout(view);
  view.scrollTop = 45;
  fireEvent.scroll(view);
  fireEvent.click(v.getByRole("button", { name: "加载更早消息" }));
  expect(history).toHaveBeenCalledTimes(1);
  const withHistory = [{ id: "older", text: "older" }, ...messages];
  v.rerender(<MessageScroller messages={withHistory} />);
  expect(view.scrollTop).toBe(85);
  v.rerender(<MessageScroller messages={[...withHistory, { id: "e", text: "e" }]} />);
  expect(view.scrollTop).toBe(85);
  fireEvent.click(v.getByRole("button", { name: /1 条新消息/ }));
  expect(view.scrollTop).toBe(180);
  expect(v.queryByRole("button", { name: /返回最新/ })).toBeNull();
  expect(document.activeElement).toBe(view);
  v.rerender(<MessageScroller messages={[...withHistory, { id: "e", text: "e" }, { id: "f", text: "f" }]} />);
  expect(view.scrollTop).toBe(220);
});
test("chart keyboard, selection, type switching and empty content", () => {
  const data = [
    { label: "负值", value: -3 },
    { label: "忽略", value: NaN },
    { label: "增长", value: 7 },
  ];
  const select = vi.fn();
  const v = render(<Chart data={data} onPointSelect={select} />);
  const points = v.getAllByRole("button");
  expect(points).toHaveLength(2);
  expect(points[0]!.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(points[0]!, { key: "ArrowRight" });
  expect(select).toHaveBeenLastCalledWith({ label: "增长", value: 7 }, 2);
  expect(points[1]!.getAttribute("aria-pressed")).toBe("true");
  v.rerender(<Chart data={data} type="bar" />);
  expect(v.container.querySelectorAll(".tg-chart-bar")).toHaveLength(2);
  v.rerender(<Chart data={[]} />);
  expect(v.getByText("暂无可显示的数据")).toBeTruthy();
});
test("core geometry handles zero, extreme, mixed numbers and ignores invalid", () => {
  for (const values of [[0], [-3, -2, 0, 8], [Number.MAX_VALUE, -Number.MAX_VALUE], [NaN, Infinity]]) {
    const model = chartModel(values.map((value, index) => ({ value, label: String(index) })));
    expect(model.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    expect(model.ticks.every((p) => Number.isFinite(p.value) && Number.isFinite(p.y))).toBe(true);
    expect(model.line).not.toMatch(/Infinity|NaN/);
  }
  expect(messageScrollChange(["a", "b"], ["old", "a", "b", "new"])).toEqual({
    retained: true,
    prepended: true,
    appended: 1,
  });
});
