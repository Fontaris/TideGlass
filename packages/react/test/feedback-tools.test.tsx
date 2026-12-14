import { StrictMode } from "react";
import { render, fireEvent, act } from "@testing-library/react";
import { vi, test, expect, afterEach } from "vitest";
import {
  VoiceRecorder,
  MessageBubble,
  MagneticDrop,
  LiquidSteps,
  CollectButton,
  MorphButton,
  RippleTransition,
  Dissolve,
} from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("a cancelled or disabled recording never completes later", () => {
  vi.useFakeTimers();
  const onStart = vi.fn(),
    onFinish = vi.fn(),
    onCancel = vi.fn();
  const session = (disabled = false) => (
    <StrictMode>
      <VoiceRecorder maxSeconds={3} {...{ disabled, onStart, onFinish, onCancel }} />
    </StrictMode>
  );
  const { getByRole, rerender, unmount } = render(session());
  const button = getByRole("button");
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onCancel).toHaveBeenLastCalledWith("escape");
  fireEvent.click(button);
  rerender(session(true));
  expect(onCancel).toHaveBeenLastCalledWith("disabled");
  rerender(session());
  fireEvent.click(button);
  unmount();
  expect(onCancel).toHaveBeenLastCalledWith("interrupted");
  act(() => vi.advanceTimersByTime(4500));
  expect(onStart).toHaveBeenCalledTimes(3);
  expect(onCancel).toHaveBeenCalledTimes(3);
  expect(onFinish).not.toHaveBeenCalled();
});
test("the voice interaction commits the measured duration or cancels when lifted upwards", () => {
  vi.useFakeTimers();
  const finish = vi.fn(),
    cancel = vi.fn();
  const { getByRole } = render(<VoiceRecorder maxSeconds={2} onFinish={finish} onCancel={cancel} />);
  const button = getByRole("button");
  const down = { pointerId: 2, button: 0, isPrimary: true, clientX: 10, clientY: 101 };
  fireEvent.pointerDown(button, down);
  fireEvent.pointerMove(button, { ...down, clientY: 18 });
  fireEvent.pointerUp(button, { ...down, clientY: 10 });
  expect(cancel).toHaveBeenCalledWith("slide");
  fireEvent.click(button);
  act(() => vi.advanceTimersByTime(2260));
  expect(finish.mock.calls).toEqual([[2000]]);
  fireEvent.click(button);
  act(() => vi.advanceTimersByTime(625));
  fireEvent.click(button);
  expect(finish).toHaveBeenLastCalledWith(625);
});

test("retry is available only while the message has failed", () => {
  const retry = vi.fn();
  const { getByRole, queryByRole, rerender } = render(<MessageBubble text="hello" status="failed" onRetry={retry} />);
  fireEvent.click(getByRole("button"));
  expect(retry).toHaveBeenCalledOnce();
  rerender(<MessageBubble text="hello" status="read" />);
  expect(queryByRole("button")).toBeNull();
});

test("magnetic drop supports keyboard activation without turning every tap into a drop", () => {
  const drop = vi.fn();
  const { getByRole, rerender } = render(<MagneticDrop onDrop={drop} />);
  const button = getByRole("button");
  fireEvent.click(button, { detail: 1 });
  expect(drop).not.toHaveBeenCalled();
  fireEvent.click(button, { detail: 0 });
  rerender(<MagneticDrop onDrop={drop} disabled />);
  fireEvent.click(button, { detail: 0 });
  expect(drop).toHaveBeenCalledOnce();
});

test("a completed sequence keeps all steps in the past and has no current item", () => {
  const items = ["First", "Second", "Third"];
  const change = vi.fn();
  const { container, rerender, getAllByRole } = render(<LiquidSteps value={1} items={items} onValueChange={change} />);
  const buttons = getAllByRole("button");
  expect(buttons[1]!.getAttribute("aria-current")).toBe("step");
  fireEvent.click(buttons[2]!);
  expect(change).toHaveBeenCalledWith(2);
  rerender(<LiquidSteps value={3} items={items} />);
  expect(container.querySelectorAll("[data-past]")).toHaveLength(3);
  expect(container.querySelector("[aria-current]")).toBeNull();
  rerender(<LiquidSteps value={0} items={[]} />);
  expect(container.textContent).toBe("");
});

test("controlled save and playback use the parent's state until it commits", () => {
  const saved = vi.fn(),
    symbol = vi.fn();
  const { getByRole, rerender } = render(<CollectButton checked={false} onCheckedChange={saved} />);
  const button = getByRole("button");
  fireEvent.click(button);
  expect(saved).toHaveBeenCalledWith(true);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  rerender(<CollectButton checked />);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  rerender(<MorphButton value="play" onValueChange={symbol} />);
  fireEvent.click(getByRole("button"));
  rerender(<MorphButton value="pause" onValueChange={symbol} />);
  fireEvent.click(getByRole("button"));
  expect(symbol.mock.calls).toEqual([["pause"], ["play"]]);
});

test("the ripple finishes once per changed trigger even when animations are unavailable", () => {
  const finish = vi.fn();
  const frame = (trigger: number) => (
    <RippleTransition trigger={trigger} duration={0} onFinish={finish}>
      <b>{trigger}</b>
    </RippleTransition>
  );
  const { rerender } = render(frame(0));
  rerender(frame(1));
  rerender(frame(1));
  rerender(frame(2));
  expect(finish).toHaveBeenCalledTimes(2);
});

test("dissolve keeps child state and removes focus targets until restored", () => {
  const finish = vi.fn();
  const frame = (hidden: boolean) => (
    <Dissolve hidden={hidden} onFinish={finish} duration={0}>
      <input defaultValue="old" />
    </Dissolve>
  );
  const { container, rerender } = render(frame(false));
  const input = container.querySelector("input")!;
  input.value = "edited";
  rerender(frame(true));
  expect(input.closest("[inert]")).not.toBeNull();
  rerender(frame(false));
  expect(input.closest("[inert]")).toBeNull();
  expect(container.querySelector("input")!.value).toBe("edited");
  expect(finish.mock.calls).toEqual([[true], [false]]);
});

test("a dissolve reverses all in-flight droplets and reports only the final direction", () => {
  const finish = vi.fn();
  const frame = (hidden: boolean) => (
    <Dissolve hidden={hidden} onFinish={finish}>
      Keep
    </Dissolve>
  );
  const { container, rerender, unmount } = render(frame(false));
  const reverse = vi.fn(),
    cancel = vi.fn();
  const motions: Array<{ reverse: typeof reverse; cancel: typeof cancel; onfinish?: () => void }> = [];
  for (const node of container.querySelectorAll(".tg-dissolve-content,.tg-spray i")) {
    Object.defineProperty(node, "animate", {
      value: () => {
        const motion = { reverse, cancel };
        motions.push(motion);
        return motion;
      },
    });
  }
  rerender(frame(true));
  rerender(frame(false));
  expect(motions.length).toBeGreaterThan(1);
  expect(reverse).toHaveBeenCalledTimes(motions.length);
  motions[0]!.onfinish?.();
  expect(finish.mock.calls).toEqual([[false]]);
  rerender(frame(true));
  unmount();
  expect(cancel).toHaveBeenCalledTimes(motions.length / 2);
});
