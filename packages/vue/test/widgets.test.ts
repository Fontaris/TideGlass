import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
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

test("volume emits the controlled update event and restores the last volume", async () => {
  const v = mount(Volume, { props: { defaultValue: 47 } });
  await v.get("button").trigger("click");
  await v.get("button").trigger("click");
  expect(v.emitted("update:value")).toEqual([[0], [47]]);
  expect(v.emitted("valueChange")).toEqual([[0], [47]]);
});
test("page control supports keyboard and changing page count", async () => {
  const v = mount(PageControl, { props: { count: 12 } });
  await v.get("button").trigger("keydown", { key: "End" });
  expect(v.emitted("update:value")).toEqual([[12]]);
  await v.setProps({ count: 2 });
  expect(v.get("[aria-current]").attributes("aria-label")).toContain("第 2 页");
});
test("disclosure and count badge states", async () => {
  const v = mount(Accordion, { props: { title: "A" }, slots: { default: "Body" } });
  await v.get("button").trigger("click");
  expect(v.emitted("openChange")).toEqual([[true]]);
  expect(v.emitted("update:open")).toEqual([[true]]);
  expect(v.get("button").attributes("aria-expanded")).toBe("true");
  const badge = mount(Badge, { props: { value: 100 } });
  expect(badge.text()).toBe("99+");
  await badge.setProps({ value: 0 });
  expect(badge.text()).toBe("");
});
test("progress switches between unknown and known and skeleton respects line count", async () => {
  const v = mount(ProgressRing);
  expect(v.attributes("aria-valuenow")).toBeUndefined();
  await v.setProps({ value: 123 });
  expect(v.attributes("aria-valuenow")).toBe("100");
  expect(mount(Skeleton, { props: { lines: 4 } }).findAll("i")).toHaveLength(4);
});
test("buffering prevents media controls until ready", async () => {
  const v = mount(NowPlaying, { props: { title: "A", buffering: true } });
  expect(v.findAll("button").every((b) => b.attributes("disabled") != null)).toBe(true);
  await v.setProps({ buffering: false });
  const glyph = v.get(".tg-transport-icon").element;
  expect(glyph.getAttribute("data-symbol")).toBe("play");
  await v.setProps({ playing: true });
  expect(v.get('[aria-label="暂停"] .tg-transport-icon').element).toBe(glyph);
  expect(glyph.getAttribute("data-symbol")).toBe("pause");
  await v.get('[aria-label="下一首"]').trigger("click");
  expect(v.emitted("next")).toHaveLength(1);
});
test("card, status messages and actions", async () => {
  expect(mount(Card, { props: { title: "A" }, slots: { default: "Body" } }).text()).toContain("Body");
  const b = mount(Banner, { props: { message: "Offline", dismissible: true } });
  await b.get("button").trigger("click");
  expect(b.emitted("dismiss")).toHaveLength(1);
  const c = mount(Connectivity, { props: { state: "offline", retryable: true } });
  await c.get("button").trigger("click");
  expect(c.emitted("retry")).toHaveLength(1);
  await c.setProps({ state: "connecting" });
  expect(c.find("button").exists()).toBe(false);
  const e = mount(EmptyState, { props: { kind: "error", actionLabel: "Retry" } });
  await e.get("button").trigger("click");
  expect(e.emitted("action")).toHaveLength(1);
  expect(mount(Battery, { props: { value: 4, charging: true } }).text()).toContain("充电中");
});
