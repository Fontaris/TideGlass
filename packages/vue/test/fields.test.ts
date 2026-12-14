import { mount, flushPromises } from "@vue/test-utils";
import { test, expect, vi } from "vitest";
import { LiquidKeyboard, PasscodeInput, Calendar, TextArea, Pagination, ReorderList, Ripple, LoadMore } from "../src";
test("keyboard resets case after a key", async () => {
  const v = mount(LiquidKeyboard);
  for (const name of ["Shift", "A", "a", "Backspace"]) await v.get('[data-key="' + name + '"]').trigger("click");
  expect(v.emitted("key")).toEqual([["A"], ["a"], ["Backspace"]]);
  v.unmount();
});
test("masked input accepts digits and reports completion once", async () => {
  const v = mount(PasscodeInput, { props: { length: 4, keypad: true } });
  await v.get("input").setValue("x01");
  for (const n of ["5", "7", "8"]) await v.get('[data-key="' + n + '"]').trigger("click");
  expect(v.emitted("complete")).toEqual([["0157"]]);
  expect(v.findAll("[data-filled]")).toHaveLength(4);
  await v.get('[data-key="Clear"]').trigger("click");
  expect(v.get("input").element.value).toBe("");
  v.unmount();
});
test("calendar browses first, commits only when selected", async () => {
  const v = mount(Calendar, { props: { defaultValue: "2028-01-30", max: "2028-02-29" } });
  await v.get('[aria-label="下个月"]').trigger("click");
  expect(v.emitted("update:value")).toBeUndefined();
  await v.get('[data-day="2028-02-29"]').trigger("click");
  expect(v.emitted("update:value")).toEqual([["2028-02-29"]]);
  v.unmount();
});
test("multiline memo shows native length and read-only state", async () => {
  const v = mount(TextArea, { props: { maxLength: 20 } });
  await v.get("textarea").setValue("海\n/风");
  expect(v.emitted("update:value")).toEqual([["海\n/风"]]);
  expect(v.text()).toContain("4 / 20");
  await v.setProps({ readOnly: true });
  expect(v.get("textarea").element.readOnly).toBe(true);
  v.unmount();
});
test("controlled pagination waits for its model", async () => {
  const v = mount(Pagination, { props: { total: 8, value: 1 } });
  await v.get('[aria-label="下一页"]').trigger("click");
  expect(v.emitted("update:value")).toEqual([[2]]);
  expect(v.get('[aria-current="page"]').text()).toBe("1");
  v.unmount();
});
test("load more retries failures and stops after done", async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error("offline"));
  const v = mount(LoadMore, { props: { load } });
  await v.get("button").trigger("click");
  await flushPromises();
  expect(v.text()).toContain("重试");
  await v.get("button").trigger("click");
  await flushPromises();
  await v.setProps({ done: true });
  expect(v.get("button").element.disabled).toBe(true);
  expect(load).toHaveBeenCalledTimes(2);
  v.unmount();
});
test("reordering via End or the down arrow returns the same list", async () => {
  const value = ["A", "B"].map((id) => ({ label: id, id }));
  const v = mount(ReorderList, { props: { value } });
  await v.get("[data-reorder]").trigger("keydown", { key: "End" });
  await v.get('[aria-label="下移 A"]').trigger("click");
  const expected = [value[1], value[0]];
  expect(v.emitted("update:value")).toEqual([[expected], [expected]]);
  v.unmount();
});
test("ripple renders its slot and emits only once", async () => {
  const v = mount(Ripple, { props: { label: "tap" }, slots: { default: "Go" } });
  expect(v.text()).toBe("Go");
  await v.get("button").trigger("click");
  expect(v.emitted("click")).toHaveLength(1);
  v.unmount();
});
