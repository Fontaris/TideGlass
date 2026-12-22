import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { expect, test, vi, afterEach } from "vitest";
import { Chart, MessageScroller } from "../src/components/message-chart";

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
test("message history preserves position and new arrivals increment unread", async () => {
  const v = mount(MessageScroller, { props: { messages, hasMore: true }, attachTo: document.body });
  const log = v.get(".tg-message-viewport"),
    view = log.element as HTMLElement;
  mockLayout(view);
  view.scrollTop = 45;
  await log.trigger("scroll");
  await v.get(".tg-message-history").trigger("click");
  expect(v.emitted("loadPrevious")).toHaveLength(1);
  const withHistory = [{ id: "older", text: "older" }, ...messages];
  await v.setProps({ messages: withHistory, hasMore: false });
  await nextTick();
  expect(view.scrollTop).toBe(85);
  await v.setProps({ messages: [...withHistory, { id: "e", text: "e" }] });
  await nextTick();
  expect(view.scrollTop).toBe(85);
  expect(v.get(".tg-message-latest").text()).toContain("1 条新消息");
  await v.get(".tg-message-latest").trigger("click");
  expect(view.scrollTop).toBe(180);
  expect(v.find(".tg-message-latest").exists()).toBe(false);
  expect(document.activeElement).toBe(view);
  await v.setProps({ messages: [...withHistory, { id: "e", text: "e" }, { id: "f", text: "f" }] });
  expect(view.scrollTop).toBe(220);
});
test("chart keyboard and empty state mirror React", async () => {
  const data = [
    { label: "负值", value: -3 },
    { label: "忽略", value: NaN },
    { label: "增长", value: 7 },
  ];
  const v = mount(Chart, { props: { data } });
  const points = v.findAll("[data-chart-point]");
  expect(points).toHaveLength(2);
  expect(points[0]!.attributes("aria-pressed")).toBe("true");
  await points[0]!.trigger("keydown", { key: "ArrowRight" });
  expect(v.emitted("pointSelect")).toEqual([[{ label: "增长", value: 7 }, 2]]);
  expect(points[1]!.attributes("aria-pressed")).toBe("true");
  await v.setProps({ type: "bar" });
  expect(v.findAll(".tg-chart-bar")).toHaveLength(2);
  await v.setProps({ data: [] });
  expect(v.get(".tg-chart-empty").text()).toBe("暂无可显示的数据");
});
