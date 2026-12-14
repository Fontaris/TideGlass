import { mount, flushPromises } from "@vue/test-utils";
import { h } from "vue";
import { vi, afterEach, test, expect } from "vitest";
import { ActionButton, FlyToTarget, MotionCue, RollingNumber } from "../src";

const original = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
function fakeAnimation() {
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));
  Object.defineProperty(Element.prototype, "animate", { configurable: true, writable: true, value: animate });
  return { cancel, animate };
}
afterEach(() => {
  if (original) Object.defineProperty(Element.prototype, "animate", original);
  else Reflect.deleteProperty(Element.prototype, "animate");
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("action respects an unresolved promise and allows retry after a failure", async () => {
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const error = new Error("offline");
  const action = vi
    .fn(async () => {})
    .mockRejectedValueOnce(error)
    .mockReturnValueOnce(pending);
  const v = mount(ActionButton, { props: { action, label: "发送" } });
  const b = v.get("button");
  await b.trigger("click");
  await flushPromises();
  expect(v.emitted("actionError")).toEqual([[error]]);
  expect(b.attributes("data-state")).toBe("error");
  await b.trigger("click");
  await b.trigger("click");
  expect(action).toHaveBeenCalledTimes(2);
  expect(b.attributes("aria-disabled")).toBe("true");
  finish();
  await flushPromises();
  expect(b.attributes("data-state")).toBe("success");
  expect(v.emitted("stateChange")).toEqual([["pending"], ["error"], ["pending"], ["success"]]);
});
test("a cancelled or disposed action cannot report a late result", async () => {
  let done!: () => void;
  const old = new Promise<void>((resolve) => {
    done = resolve;
  });
  const task = vi.fn((_s: AbortSignal) => new Promise<void>(() => {})).mockReturnValueOnce(old);
  const change = vi.fn();
  const v = mount(ActionButton, {
    props: { action: task, cancelable: true, label: "保存", onStateChange: change },
  });
  const b = v.get("button");
  await b.trigger("click");
  await b.trigger("click");
  expect(task.mock.calls[0]![0].aborted).toBe(true);
  expect(b.attributes("data-state")).toBe("cancelled");
  await b.trigger("click");
  done();
  await flushPromises();
  expect(b.attributes("data-state")).toBe("pending");
  v.unmount();
  expect(task.mock.calls[1]![0].aborted).toBe(true);
  expect(change.mock.calls.flat()).toEqual(["pending", "cancelled", "pending"]);
});
test("rolling number reuses its unit column when crossing a separator", async () => {
  const { animate, cancel } = fakeAnimation();
  const v = mount(RollingNumber, { props: { value: 1000, announce: true, locale: "en-US" } });
  const slot = v.get('[data-place="i0"]').element;
  expect(v.get(".tg-sr").text()).toBe("1,000");
  expect(animate).not.toHaveBeenCalled();
  await v.setProps({ value: 999 });
  expect(v.get(".tg-sr").text()).toBe("999");
  expect(v.get('[data-place="i0"]').element).toBe(slot);
  expect(animate).toHaveBeenCalledTimes(3);
  v.unmount();
  expect(cancel).toHaveBeenCalledTimes(3);
});
test("cue replays only on a changed trigger and leaves the inner control mounted", async () => {
  const { animate, cancel } = fakeAnimation();
  const v = mount(MotionCue, {
    attachTo: document.body,
    props: { trigger: 0 },
    slots: { default: () => h("input") },
  });
  const input = v.get("input").element;
  input.focus();
  await v.setProps({ effect: "lift" });
  expect(animate).not.toHaveBeenCalled();
  await v.setProps({ trigger: 1 });
  expect(animate).toHaveBeenCalledOnce();
  await v.setProps({ trigger: 2 });
  expect(cancel).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(input);
  v.unmount();
  expect(cancel).toHaveBeenCalledTimes(2);
});
test("fly-to ignores an absent target and never leaves a layer after unmount", async () => {
  const v = mount(FlyToTarget, {
    attachTo: document.body,
    props: { trigger: 0, targetId: "destination" },
    slots: { default: () => h("button", "添加") },
  });
  vi.spyOn(v.element, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 220, 95, 50));
  await v.setProps({ trigger: 1 });
  expect(document.querySelector(".tg-flight")).toBeNull();
  const end = document.createElement("span");
  end.id = "destination";
  end.getBoundingClientRect = () => new DOMRect(220, 60, 40, 40);
  document.body.append(end);
  try {
    await v.setProps({ trigger: 2 });
    expect(document.querySelectorAll(".tg-flight")).toHaveLength(1);
    v.unmount();
    expect(document.querySelector(".tg-flight")).toBeNull();
  } finally {
    end.remove();
  }
});

test("a zero duration keeps the visual and accessible value current without rolling", async () => {
  const { animate, cancel } = fakeAnimation();
  const v = mount(RollingNumber, { props: { value: 3, duration: 135, announce: true } });
  await v.setProps({ value: 4 });
  expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ duration: 135 }));
  await v.setProps({ value: 5, duration: 0 });
  expect(cancel).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledOnce();
  expect(v.get(".tg-sr").text()).toBe("5");
  expect(v.get("bdi").text()).toBe("5");
  expect(v.find("[data-from]").exists()).toBe(false);
  v.unmount();
});
