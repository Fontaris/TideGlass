import { act, fireEvent, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import { signals, signalLabel, type SignalName } from "@tideglass/motion/signals";
import { burstField, voiceLevels, voiceField, typingField } from "@tideglass/motion/particles";
import * as kit from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const clock = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const all = Object.keys(signals) as SignalName[];
for (const name of all)
  test(name + " updates the graphic in place and never announces a result on a timer", () => {
    vi.useFakeTimers();
    const C = kit[name];
    const v = render(<C state="pending" />);
    const status = v.getByRole("status");
    expect(status.textContent).toBe(signalLabel(name, "pending"));
    const mark = status.querySelector("svg");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    clock(3000);
    expect(status.dataset.state).toBe("pending");
    v.rerender(<C state="pending" paused replayKey={42} />);
    expect(status.hasAttribute("data-paused")).toBe(true);
    expect(status.querySelector("svg")).not.toBe(mark);
    for (const phase of ["idle", "success", "error", "cancelled"] as const) {
      v.rerender(<C state={phase} layout="inline" />);
      expect(v.getByRole("status")).toBe(status);
      expect(status.textContent).toBe(signalLabel(name, phase));
      expect(status.querySelector(".tg-signal-disc")).toBeNull();
    }
    v.rerender(<C state="error" layout="icon" label="请重新连接" />);
    expect(status.querySelector(".tg-sr")?.textContent).toBe("请重新连接");
  });
test("each feedback graphic is composed of different parts", () => {
  const unique = new Set(all.map((name) => Object.values(signals[name].parts).join(" ")));
  expect(unique.size).toBe(all.length);
});
function pointer(el: Element, type: string, x = 30, y = 22) {
  const e = new MouseEvent("pointer" + type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
  Object.defineProperties(e, { pointerId: { value: 8 }, pointerType: { value: "touch" } });
  fireEvent(el, e);
}
function hold() {
  vi.useFakeTimers();
  const confirmed = vi.fn();
  const view = render(<kit.HoldToConfirm duration={800} onConfirm={confirmed} />);
  const button = view.getByRole("button", { name: "按住确认" });
  vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 170, 60));
  return { view, button, confirmed };
}
test("a held press fires once even if pointerup and a compatibility click follow", () => {
  const { button, confirmed } = hold();
  pointer(button, "down");
  expect(button.dataset.phase).toBe("holding");
  clock(790);
  expect(confirmed).not.toHaveBeenCalled();
  clock(10);
  expect(confirmed).toHaveBeenCalledTimes(1);
  expect(button.dataset.phase).toBe("confirmed");
  pointer(button, "up");
  fireEvent.click(button, { detail: 1 });
  clock(1400);
  expect(button.dataset.phase).toBe("idle");
  expect(confirmed).toHaveBeenCalledTimes(1);
});
test("release, leaving the bounds, pointer cancellation, blur and escape all cancel", () => {
  const { button, confirmed } = hold();
  for (const interrupt of [
    () => pointer(button, "up"),
    () => pointer(button, "move", 220),
    () => pointer(button, "cancel"),
    () => fireEvent.blur(button),
    () => fireEvent.keyDown(button, { key: "Escape" }),
    () => fireEvent(window, new Event("blur")),
  ]) {
    pointer(button, "down");
    clock(120);
    interrupt();
    clock(850);
    expect(button.dataset.phase).toBe("idle");
  }
  expect(confirmed).not.toHaveBeenCalled();
});
test("keyboard hold, early release, auto-repeat and assistive two-step activation", () => {
  const { button, confirmed } = hold();
  fireEvent.keyDown(button, { key: " " });
  clock(160);
  fireEvent.keyUp(button, { key: " " });
  clock(900);
  expect(confirmed).not.toHaveBeenCalled();
  fireEvent.keyDown(button, { key: "Enter" });
  clock(750);
  fireEvent.keyDown(button, { key: "Enter", repeat: true });
  clock(60);
  expect(confirmed).toHaveBeenCalledTimes(1);
  fireEvent.keyUp(button, { key: "Enter" });
  clock(1500);
  fireEvent.click(button, { detail: 0 });
  clock(5000);
  expect(button.dataset.phase).toBe("armed");
  expect(confirmed).toHaveBeenCalledTimes(1);
  fireEvent.click(button, { detail: 0 });
  expect(confirmed).toHaveBeenCalledTimes(2);
});
test("disabling and unmounting cancel pending confirmation timers", () => {
  const { button, confirmed, view } = hold();
  pointer(button, "down");
  view.rerender(<kit.HoldToConfirm disabled onConfirm={confirmed} />);
  clock(1100);
  expect(button.dataset.phase).toBe("idle");
  view.rerender(<kit.HoldToConfirm onConfirm={confirmed} />);
  pointer(button, "down");
  view.unmount();
  clock(1000);
  expect(confirmed).not.toHaveBeenCalled();
});
test("download actions follow the external state and never open before verification", () => {
  const onAction = vi.fn();
  const view = render(<kit.DownloadButton state="idle" label="A" onAction={onAction} />);
  const button = view.getByRole("button", { name: "下载 A" });
  fireEvent.click(button);
  for (const state of ["downloading", "paused", "error", "cancelled", "verifying", "success"] as const) {
    view.rerender(<kit.DownloadButton state={state} value={state === "paused" ? 49 : undefined} onAction={onAction} />);
    if (state === "downloading") expect(button.getAttribute("aria-label")).not.toContain("%");
    if (state === "paused") expect(button.getAttribute("aria-label")).toContain("49%");
    if (state === "verifying") expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
  }
  expect(onAction.mock.calls.flat()).toEqual(["start", "pause", "resume", "retry", "retry", "open"]);
});
test("reaction burst only appears on selection and preserves focus", () => {
  const v = render(<kit.ReactionButton defaultValue count={128} />);
  const b = v.getByRole("button");
  expect(b.getAttribute("aria-pressed")).toBe("true");
  expect(v.container.querySelector(".tg-burst")).toBeNull();
  b.focus();
  fireEvent.click(b);
  expect(b.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(b);
  expect(document.activeElement).toBe(b);
  expect(v.container.querySelector(".tg-burst canvas")).toBeTruthy();
  fireEvent.click(b);
  expect(v.container.querySelector(".tg-burst")).toBeNull();
});
test("replay keeps the wrapped button and resets only the particle field", () => {
  const v = render(
    <kit.DropletBurst trigger={1}>
      <button>Go</button>
    </kit.DropletBurst>,
  );
  const button = v.getByRole("button");
  const first = v.container.querySelector("canvas");
  v.rerender(
    <kit.DropletBurst trigger={2}>
      <button>Go</button>
    </kit.DropletBurst>,
  );
  expect(v.getByRole("button")).toBe(button);
  expect(v.container.querySelector("canvas")).not.toBe(first);
});
test("voice bins preserve peaks, handle silence, and stay bounded", () => {
  const source = Array<number>(1000).fill(0);
  source[999] = 0.85;
  const bars = voiceLevels(source);
  expect(bars.length).toBe(24);
  expect(bars.at(-1)).toBe(0.85);
  expect(voiceLevels([-1, NaN, 9, 0.3])).toEqual([0, 0, 1, 0.3]);
  expect(Math.max(...voiceLevels([]))).toBe(0);
  const v = render(<kit.VoiceActivity levels={source} />);
  expect(v.getByRole("meter").getAttribute("aria-valuenow")).toBe("85");
  v.rerender(<kit.VoiceActivity levels={[]} />);
  expect(v.getByRole("meter").getAttribute("aria-valuenow")).toBe("0");
  const field = voiceField(120, 50, [0, 1]);
  expect(field(30, 7)).toBeGreaterThan(0);
  expect(field(90, 7)).toBeLessThan(0);
});
test("beads move, burst settles, the typing animation can pause", () => {
  expect(typingField(90, 40, 0)(15, 24)).not.toBe(typingField(90, 40, 0.3)(15, 24));
  expect(burstField(90, 90, 0)(45, 45)).toBeLessThan(0);
  expect(burstField(90, 90, 0.76)(45, 45)).toBeGreaterThan(0);
  const v = render(<kit.TypingIndicator paused label="正在回复" />);
  expect(v.getByRole("status").textContent).toBe("正在回复");
  expect(v.container.querySelector(".tg-typing-field")?.hasAttribute("data-paused")).toBe(true);
});
