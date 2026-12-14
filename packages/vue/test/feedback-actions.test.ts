import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { vi, test, expect, afterEach } from "vitest";
import * as kit from "../src";
import { signals, type SignalName, signalLabel } from "@tideglass/motion/signals";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

for (const name of Object.keys(signals) as SignalName[])
  test(name + " exposes the real state and replays only its artwork", async () => {
    vi.useFakeTimers();
    const view = mount(kit[name], { props: { state: "pending" } });
    const status = view.get('[role="status"]').element;
    const art = view.get(".tg-signal-art").element;
    vi.advanceTimersByTime(3500);
    await nextTick();
    expect(status.textContent).toBe(signalLabel(name, "pending"));
    await view.setProps({ paused: true, replayKey: 1 });
    expect(status.hasAttribute("data-paused")).toBe(true);
    expect(status.querySelector(".tg-signal-art")).not.toBe(art);
    for (const state of ["idle", "success", "error", "cancelled"] as const) {
      await view.setProps({ state, layout: "inline", paused: false });
      expect(view.get('[role="status"]').element).toBe(status);
      expect(status.textContent).toBe(signalLabel(name, state));
      expect(view.find(".tg-signal-disc").exists()).toBe(false);
    }
    await view.setProps({ layout: "icon", label: "下载已取消" });
    expect(view.get(".tg-sr").text()).toBe("下载已取消");
  });

test("hold requires continuous input and only confirms once", async () => {
  vi.useFakeTimers();
  const v = mount(kit.HoldToConfirm, { attachTo: document.body, props: { duration: 450 } });
  const b = v.get("button");
  await b.trigger("keydown", { key: " " });
  expect(b.attributes("data-phase")).toBe("holding");
  vi.advanceTimersByTime(400);
  await b.trigger("keyup", { key: " " });
  vi.advanceTimersByTime(400);
  expect(v.emitted("confirm")).toBeUndefined();
  await b.trigger("keydown", { key: "Enter" });
  vi.advanceTimersByTime(465);
  await b.trigger("keyup", { key: "Enter" });
  expect(v.emitted("confirm")).toHaveLength(1);
  expect(b.attributes("data-phase")).toBe("confirmed");
  vi.advanceTimersByTime(1600);
  await nextTick();
  expect(b.attributes("data-phase")).toBe("idle");
});

test("disabled, unmounted and blurred holds do not fire", async () => {
  vi.useFakeTimers();
  const onConfirm = vi.fn();
  const v = mount(kit.HoldToConfirm, { attachTo: document.body, props: { onConfirm, duration: 400 } });
  const b = v.get("button");
  await b.trigger("keydown", { key: " " });
  await v.setProps({ disabled: true });
  vi.advanceTimersByTime(500);
  expect(b.attributes("data-phase")).toBe("idle");
  await v.setProps({ disabled: false });
  await b.trigger("keydown", { key: "Enter" });
  await b.trigger("blur");
  vi.advanceTimersByTime(500);
  await b.trigger("keydown", { key: " " });
  v.unmount();
  vi.advanceTimersByTime(500);
  expect(onConfirm).not.toHaveBeenCalled();
});

test("assisted activation allows cancellation and a second deliberate action", async () => {
  const v = mount(kit.HoldToConfirm, { attachTo: document.body });
  const b = v.get("button");
  await b.trigger("click", { detail: 0 });
  expect(b.attributes("data-phase")).toBe("armed");
  await b.trigger("keydown", { key: "Escape" });
  await b.trigger("click", { detail: 0 });
  expect(v.emitted("confirm")).toBeUndefined();
  await b.trigger("click", { detail: 0 });
  expect(v.emitted("confirm")).toHaveLength(1);
});

test("reaction updates the model without losing the target or firing on mount", async () => {
  const v = mount(kit.ReactionButton, { props: { defaultValue: true, count: 128 } });
  const b = v.get("button");
  expect(b.attributes("aria-pressed")).toBe("true");
  expect(v.find(".tg-burst").exists()).toBe(false);
  await b.trigger("click");
  await b.trigger("click");
  expect(v.emitted("update:value")).toEqual([[false], [true]]);
  expect(v.get("button").element).toBe(b.element);
  expect(v.find(".tg-burst canvas").exists()).toBe(true);
  await b.trigger("click");
  expect(v.find(".tg-burst").exists()).toBe(false);
});

test("replaying a burst preserves the slotted action", async () => {
  const v = mount(kit.DropletBurst, { props: { trigger: 1 }, slots: { default: () => h("button", "Like") } });
  const action = v.get("button").element;
  const canvas = v.get("canvas").element;
  await v.setProps({ trigger: 2 });
  expect(v.get("button").element).toBe(action);
  expect(v.get("canvas").element).not.toBe(canvas);
});

test("typing pause and audio levels remain readable without canvas", async () => {
  const t = mount(kit.TypingIndicator, { props: { paused: true, label: "输入中" } });
  expect(t.get('[role="status"]').text()).toBe("输入中");
  expect(t.get(".tg-typing-field").element.hasAttribute("data-paused")).toBe(true);
  await t.setProps({ paused: false });
  expect(t.get(".tg-typing-field").element.hasAttribute("data-paused")).toBe(false);
  const v = mount(kit.VoiceActivity, { props: { levels: [0.1, 0.01, 0.8] } });
  const meter = v.get('[role="meter"]');
  expect(meter.attributes("aria-valuenow")).toBe("80");
  await v.setProps({ levels: [] });
  expect(meter.attributes("aria-valuenow")).toBe("0");
});

test("download only emits available actions for the state", async () => {
  const v = mount(kit.DownloadButton, { props: { state: "idle", label: "A" } });
  const b = v.get("button");
  expect(b.attributes("aria-label")).toBe("下载 A");
  await b.trigger("click");
  for (const state of ["downloading", "paused", "error", "cancelled", "verifying", "success"] as const) {
    await v.setProps({ state, value: state === "paused" ? 49 : undefined });
    if (state === "downloading") expect(b.attributes("aria-label")).not.toContain("%");
    if (state === "paused") expect(b.attributes("aria-label")).toContain("49%");
    if (state === "verifying") expect(b.element.disabled).toBe(true);
    await b.trigger("click");
  }
  expect(v.emitted("action")?.flat()).toEqual(["start", "pause", "resume", "retry", "retry", "open"]);
});
