import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import { ControlPanel, DatePicker, TimePicker, LongPress, PullToRefresh, Toast } from "../src";

test("picker changes use v-model and correct day and time values", async () => {
  const date = mount(DatePicker, { props: { value: "2028-02-29" } });
  await date.get('[aria-label="年"]').trigger("keydown", { key: "ArrowDown" });
  expect(date.emitted("update:value")).toEqual([["2029-02-28"]]);
  const time = mount(TimePicker, { props: { value: "11:30", minuteStep: 5 } });
  await time.get('[aria-label="分钟"]').trigger("keydown", { key: "End" });
  expect(time.emitted("update:value")).toEqual([["11:55"]]);
  date.unmount();
  time.unmount();
});
test("disclosure supports simple taps and escape", async () => {
  const v = mount(LongPress, { props: { label: "展开" }, slots: { default: "内容" } });
  await v.get("button").trigger("click");
  expect(v.get("button").attributes("aria-expanded")).toBe("true");
  await v.get("button").trigger("keydown", { key: "Escape" });
  expect(v.emitted("openChange")).toEqual([[true], [false]]);
  v.unmount();
});
test("toast and refresh are controlled by the application", async () => {
  const v = mount(Toast, { props: { messages: ["A", "A", "B"], duration: 0 } });
  expect(v.text()).toContain("+1");
  await v.get("button").trigger("click");
  expect(v.emitted("dismiss")).toEqual([["A"]]);
  await v.setProps({ messages: [] });
  expect(v.text()).toBe("");
  v.unmount();
  const area = mount(PullToRefresh);
  const view = area.get('[role="region"]');
  expect(view.attributes("tabindex")).toBe("0");
  expect(view.attributes("aria-label")).toBe("刷新列表");
  await area.get("button").trigger("click");
  await area.setProps({ refreshing: true });
  expect(area.attributes("aria-busy")).toBe("true");
  expect(area.get("button").attributes("disabled")).toBeDefined();
  await area.get("button").trigger("click");
  expect(area.emitted("refresh")).toHaveLength(1);
  area.unmount();
});
test("panel emits a full settings object", async () => {
  const v = mount(ControlPanel);
  await v.get('[aria-label="静音"]').trigger("click");
  expect(v.emitted("update:value")).toEqual([[{ volume: 0, brightness: 68, wifi: true, focus: false }]]);
  v.unmount();
});
