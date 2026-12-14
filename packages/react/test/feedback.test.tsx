import { render, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ResultFeedback, RetryState, Brightness, FaceFeedback, LazyReveal, LiquidLoader, LiquidProgress } from "../src";
import { enterOnce } from "@tideglass/motion/feedback";

test("liquid progress clamps percentages and supports indeterminate state", () => {
  const view = render(<LiquidProgress value={102} />);
  const bar = view.getByRole("progressbar");
  expect(bar.getAttribute("aria-valuenow")).toBe("100");
  expect(bar.dataset.mode).toBe("complete");
  view.rerender(<LiquidProgress value={-22} />);
  expect(bar.getAttribute("aria-valuenow")).toBe("0");
  view.rerender(<LiquidProgress />);
  expect(bar.hasAttribute("aria-valuenow")).toBe(false);
  expect(bar.dataset.mode).toBe("busy");
});

test("external verification status replaces the scanning mark", () => {
  const view = render(<FaceFeedback state="scanning" />);
  expect(view.container.querySelector(".tg-scan")).toBeTruthy();
  for (const state of ["success", "error", "idle"] as const) {
    view.rerender(<FaceFeedback state={state} />);
    expect(view.getByRole("status").dataset.state).toBe(state);
    expect(view.container.querySelector(".tg-scan")).toBeNull();
  }
});

test("brightness supports native change, controlled and disabled states", () => {
  const update = vi.fn();
  const v = render(<Brightness defaultValue={42} onValueChange={update} />);
  const node = v.getByRole("slider") as HTMLInputElement;
  fireEvent.change(node, { target: { value: "81" } });
  expect(update).toHaveBeenLastCalledWith(81);
  expect(node.value).toBe("81");
  v.rerender(<Brightness disabled value={110} />);
  expect(node.disabled).toBe(true);
  expect(node.value).toBe("100");
});

test("skeleton, failure, retry and reveal keep content unmounted until ready", () => {
  const retry = vi.fn(),
    enter = vi.fn();
  const v = render(
    <LazyReveal ready={false} onEnter={enter}>
      Loaded
    </LazyReveal>,
  );
  expect(v.queryByText("Loaded")).toBeNull();
  expect(enter).toHaveBeenCalledTimes(1);
  v.rerender(
    <LazyReveal error onRetry={retry}>
      Loaded
    </LazyReveal>,
  );
  fireEvent.click(v.getByRole("button"));
  expect(retry).toHaveBeenCalledTimes(1);
  v.rerender(<LazyReveal>Loaded</LazyReveal>);
  expect(v.getByText("Loaded")).toBeTruthy();
});

test("entry observer waits for intersection, disconnects and cancels stale callbacks", () => {
  let send: (inside: boolean) => void = () => {};
  const disconnect = vi.fn(),
    entered = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (values: { isIntersecting: boolean }[]) => void) {
        send = (inside) => cb([{ isIntersecting: inside }]);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  try {
    const node = document.createElement("div");
    enterOnce(node, "0px", entered);
    send(false);
    expect(entered).not.toHaveBeenCalled();
    send(true);
    send(true);
    expect(entered).toHaveBeenCalledTimes(1);
    const stop = enterOnce(node, "0px", entered);
    stop();
    send(true);
    expect(entered).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("loader exposes its label and pause state", () => {
  const v = render(<LiquidLoader paused label="Waiting" />);
  expect(v.getByRole("status").textContent).toBe("Waiting");
  expect(v.getByRole("status").hasAttribute("data-paused")).toBe(true);
  v.rerender(<LiquidLoader />);
  expect(v.getByRole("status").hasAttribute("data-paused")).toBe(false);
});

test("retry suppresses extra presses while pending and keeps its explanation", () => {
  const retry = vi.fn();
  const view = render(<RetryState message="保存失败" onRetry={retry} />);
  fireEvent.click(view.getByRole("button"));
  view.rerender(<RetryState message="保存失败" pending onRetry={retry} />);
  fireEvent.click(view.getByRole("button"));
  expect(retry).toHaveBeenCalledTimes(1);
  expect(view.getByRole("status").textContent).toBe("保存失败");
});

test("a new outcome replaces both the mark and status", () => {
  const view = render(<ResultFeedback state="success" />);
  const check = view.container.querySelector("path")?.getAttribute("d");
  view.rerender(<ResultFeedback state="cancelled" />);
  expect(view.getByRole("status").textContent).toBe("已取消");
  expect(view.container.querySelector("path")?.getAttribute("d")).not.toBe(check);
});

test("lazy success, failure and retries keep one refracting surface", () => {
  const retry = vi.fn();
  const view = (ready: boolean, error = false) => (
    <LazyReveal lazy={false} ready={ready} error={error} onRetry={retry}>
      <b>内容</b>
    </LazyReveal>
  );
  const v = render(view(false));
  const surface = () => v.container.querySelector<HTMLElement>(".tg-lazy > .lg-glass");
  const shell = surface()!;
  expect(shell.dataset.state).toBe("loading");
  expect(shell.querySelector(".tg-bone-avatar")).toBeTruthy();
  v.rerender(view(true));
  expect(surface()).toBe(shell);
  expect(shell.dataset.state).toBe("success");
  expect(shell.textContent).toBe("内容");
  v.rerender(view(true, true));
  expect(surface()).toBe(shell);
  expect(shell.dataset.state).toBe("error");
  expect(shell.querySelector(".tg-result-mark.lg-glass:not([data-within])")).toBeTruthy();
  expect(shell.querySelector("button.lg-glass[data-within]")).toBeTruthy();
  expect(v.getByRole("alert").textContent).toBe("加载失败");
  expect(v.queryByText("内容")).toBeNull();
  fireEvent.click(v.getByRole("button", { name: "重试" }));
  expect(retry).toHaveBeenCalledTimes(1);
  v.rerender(view(false));
  expect(surface()).toBe(shell);
  expect(shell.parentElement?.getAttribute("aria-busy")).toBe("true");
});
