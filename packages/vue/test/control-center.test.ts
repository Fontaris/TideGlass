import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import { ControlPanel, GlassText } from "../src";

test("the controlled center emits changes and leaves the supplied value intact", async () => {
  const value = { brightness: 35, volume: 82, wifi: true, focus: false, flashlight: true };
  const v = mount(ControlPanel, { props: { value, layout: "ios18" } });
  const wifi = v.get('[aria-label="无线网络"]');
  await wifi.trigger("click");
  expect(wifi.attributes("aria-pressed")).toBe("true");
  const next = { ...value, wifi: false };
  expect(v.emitted("update:value")).toEqual([[next]]);
  expect(v.emitted("valueChange")).toEqual([[next]]);
  await v.setProps({ value: next });
  expect(wifi.attributes("aria-pressed")).toBe("false");
  await v.get('[aria-label="相机"]').trigger("click");
  expect(v.emitted("action")).toEqual([["camera"]]);
  expect(v.emitted("update:value")).toHaveLength(1);
});

test("editions share the application state while layout changes remain separate", async () => {
  const v = mount(ControlPanel);
  const click = (name: string) => v.get('[aria-label="' + name + '"]').trigger("click");
  await click("专注模式");
  await click("工作");
  expect(v.get('[data-control="focus"]').text()).toContain("工作");
  await click("编辑控制中心");
  await click("缩小音量");
  await click("移除手电筒");
  await v.setProps({ layout: "ios18" });
  expect(v.find('[aria-label="缩小音量"]').exists()).toBe(true);
  expect(v.find('[aria-label="移除手电筒"]').exists()).toBe(true);
  await v.setProps({ layout: "ios26" });
  expect(v.find('[aria-label="放大音量"]').exists()).toBe(true);
  await click("添加控制");
  await click("添加手电筒");
  await click("完成编辑");
  expect(v.find('[aria-label="展开音量"]').exists()).toBe(true);
  await v.setProps({ layout: "compact" });
  expect(v.find(".tg-cc").exists()).toBe(false);
});

test("keyboard navigation visits every control group and opens camera options", async () => {
  const v = mount(ControlPanel);
  for (const page of ["media", "home", "connections", "favorites"]) {
    await v.get("[aria-current=true]").trigger("keydown", { key: "ArrowDown" });
    expect(v.attributes("data-page")).toBe(page);
  }
  await v.get('[aria-label="相机"]').trigger("keydown", { key: "Enter", altKey: true });
  expect(v.get('[role="dialog"]').attributes("aria-label")).toBe("相机");
  await v.get('[aria-label="人像"]').trigger("click");
  expect(v.emitted("action")).toEqual([["portrait"]]);
  expect(v.find("[role=dialog]").exists()).toBe(false);
});

test("glass text swaps the clock for normal type without losing its label", async () => {
  const v = mount(GlassText, {
    props: { text: "16:00", face: "clock" },
    attrs: { "aria-label": "示例时刻" },
  });
  expect(v.attributes("data-clock")).toBe("");
  expect(v.attributes("aria-label")).toBe("示例时刻");
  await v.setProps({ text: "山间日落", face: "text" });
  expect(v.attributes("data-clock")).toBeUndefined();
  expect(v.text()).toBe("山间日落");
});

test("closing a control releases the inactive page and restores its trigger", async () => {
  const v = mount(ControlPanel, { attachTo: document.body });
  const trigger = v.get<HTMLButtonElement>('[aria-label="专注模式"]');
  trigger.element.focus();
  await trigger.trigger("click");
  expect(v.get(".tg-cc-page").element.hasAttribute("inert")).toBe(true);
  const close = v.get('[aria-label="返回控制中心"]');
  expect(document.activeElement).toBe(close.element);
  await close.trigger("keydown", { key: "Escape" });
  await v.vm.$nextTick();
  expect(document.activeElement).toBe(trigger.element);
  expect(v.get(".tg-cc-page").element.hasAttribute("inert")).toBe(false);
  expect(v.find(".tg-cc-detail").exists()).toBe(false);
});
