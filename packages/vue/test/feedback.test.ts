import { mount } from "@vue/test-utils";
import { expect, test, vi } from "vitest";
import { ResultFeedback, RetryState, Brightness, FaceFeedback, LazyReveal, LiquidLoader, LiquidProgress } from "../src";

test("progress identifies known, complete and waiting states", async () => {
  const v = mount(LiquidProgress, { props: { value: 56 } });
  expect(v.attributes("aria-valuenow")).toBe("56");
  await v.setProps({ value: 180 });
  expect(v.attributes("data-mode")).toBe("complete");
  await v.setProps({ value: undefined });
  expect(v.attributes("aria-valuenow")).toBeUndefined();
  expect(v.attributes("data-mode")).toBe("busy");
});

test("face feedback reacts to results supplied by the application", async () => {
  const v = mount(FaceFeedback, { props: { state: "scanning" } });
  expect(v.find(".tg-scan").exists()).toBe(true);
  await v.setProps({ state: "success" });
  expect(v.find(".tg-scan").exists()).toBe(false);
  expect(v.text()).toContain("验证成功");
  await v.setProps({ state: "error" });
  expect(v.text()).toContain("验证失败");
});

test("brightness emits Vue binding and change events with the same number", async () => {
  const v = mount(Brightness, { props: { defaultValue: 25 } });
  await v.get("input").setValue("90");
  expect(v.emitted("update:value")?.[0]).toEqual([90]);
  expect(v.emitted("valueChange")?.[0]).toEqual([90]);
  await v.setProps({ value: -50, disabled: true });
  expect(v.get("input").element.value).toBe("0");
  expect(v.get("input").element.disabled).toBe(true);
});

test("lazy slots stay unmounted until ready and retry is optional", async () => {
  const retry = vi.fn();
  const v = mount(LazyReveal, {
    props: { ready: false, onRetry: retry },
    slots: { default: "Loaded", fallback: "Wait" },
  });
  expect(v.text()).toBe("Wait");
  expect(v.emitted("enter")).toHaveLength(1);
  await v.setProps({ error: true });
  await v.get("button").trigger("click");
  expect(retry).toHaveBeenCalledTimes(1);
  await v.setProps({ error: false, ready: true });
  expect(v.text()).toBe("Loaded");
});

test("loader pauses without losing the accessible message", async () => {
  const v = mount(LiquidLoader, { props: { label: "加载", paused: true } });
  expect(v.attributes("data-paused")).toBe("true");
  await v.setProps({ paused: false });
  expect(v.text()).toBe("加载");
  expect(v.attributes("data-paused")).toBeUndefined();
});

test("retry keeps the error visible and suppresses clicks while busy", async () => {
  const v = mount(RetryState, { props: { message: "保存失败" } });
  await v.get("button").trigger("click");
  await v.setProps({ pending: true });
  await v.get("button").trigger("click");
  expect(v.emitted("retry")).toHaveLength(1);
  expect(v.get('[role="status"]').text()).toBe("保存失败");
});

test("outcome labels and cancellation marks are distinct", async () => {
  const v = mount(ResultFeedback, { props: { state: "error" } });
  const path = v.get("path").attributes("d");
  await v.setProps({ state: "cancelled" });
  expect(v.text()).toBe("已取消");
  expect(v.get("path").attributes("d")).not.toBe(path);
});

test("lazy slots replace only the contents of the glass on success, error and retry", async () => {
  const v = mount(LazyReveal, {
    props: { lazy: false, ready: false },
    slots: { default: "内容", fallback: "等待" },
  });
  const shell = v.get(".tg-lazy > .lg-glass").element;
  expect(shell.textContent).toBe("等待");
  await v.setProps({ ready: true });
  expect(v.get(".tg-lazy-surface").element).toBe(shell);
  expect(shell.getAttribute("data-state")).toBe("success");
  expect(shell.textContent).toBe("内容");
  await v.setProps({ error: true });
  expect(v.get(".tg-lazy-surface").element).toBe(shell);
  expect(shell.getAttribute("data-state")).toBe("error");
  expect(v.get('[role="alert"]').text()).toBe("加载失败");
  expect(v.find(".tg-result-mark.lg-glass:not([data-within])").exists()).toBe(true);
  expect(v.find("button").exists()).toBe(false);
  await v.setProps({ error: false, ready: false });
  expect(v.get(".tg-lazy-surface").element).toBe(shell);
  expect(v.attributes("aria-busy")).toBe("true");
});
