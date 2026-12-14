import { StrictMode } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import { flightPose } from "@tideglass/core/flight";
import { numberView } from "@tideglass/core/rolling-number";
import { MotionCue, RollingNumber, FlyToTarget, ActionButton } from "../src";

const original = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
function animations() {
  const items: { cancel: ReturnType<typeof vi.fn>; oncancel?: () => void; onfinish?: () => void }[] = [];
  const animate = vi.fn(() => {
    const item = { cancel: vi.fn() };
    items.push(item);
    return item;
  });
  Object.defineProperty(Element.prototype, "animate", { configurable: true, writable: true, value: animate });
  return { animate, items };
}
afterEach(() => {
  if (original) Object.defineProperty(Element.prototype, "animate", original);
  else Reflect.deleteProperty(Element.prototype, "animate");
  vi.restoreAllMocks();
  vi.useRealTimers();
});
function request() {
  let finish!: () => void, fail!: (e: unknown) => void;
  const promise = new Promise<void>((ok, no) => {
    finish = ok;
    fail = no;
  });
  return { finish, fail, promise };
}
test("action buttons keep a single in-flight task, then report success once", async () => {
  vi.useFakeTimers();
  const job = request(),
    action = vi.fn(() => job.promise),
    onStateChange = vi.fn();
  const v = render(
    <StrictMode>
      <ActionButton label="提交" action={action} onStateChange={onStateChange} successDuration={280} />
    </StrictMode>,
  );
  const b = v.getByRole("button");
  b.focus();
  fireEvent.click(b);
  fireEvent.click(b);
  expect(action).toHaveBeenCalledTimes(1);
  expect(b.getAttribute("aria-disabled")).toBe("true");
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(b.dataset.state).toBe("pending");
  await act(async () => job.finish());
  expect(b.dataset.state).toBe("success");
  fireEvent.click(b);
  expect(action).toHaveBeenCalledTimes(1);
  act(() => {
    vi.advanceTimersByTime(280);
  });
  expect(b.dataset.state).toBe("idle");
  expect(onStateChange.mock.calls.flat()).toEqual(["pending", "success", "idle"]);
  expect(document.activeElement).toBe(b);
});
test("aborting an action makes a stale late resolution inert, then a rejection is retryable", async () => {
  const stale = request(),
    fresh = request();
  const action = vi
    .fn((_signal: AbortSignal) => Promise.resolve())
    .mockReturnValueOnce(stale.promise)
    .mockReturnValueOnce(fresh.promise);
  const error = vi.fn();
  const v = render(<ActionButton label="发送" cancelable action={action} onActionError={error} />);
  const b = v.getByRole("button");
  fireEvent.click(b);
  fireEvent.click(b);
  expect(b.dataset.state).toBe("cancelled");
  expect(action.mock.calls[0]![0].aborted).toBe(true);
  fireEvent.click(b);
  await act(async () => stale.finish());
  expect(b.dataset.state).toBe("pending");
  const reason = new Error("offline");
  await act(async () => fresh.fail(reason));
  expect(error).toHaveBeenCalledWith(reason);
  expect(b.dataset.state).toBe("error");
  await act(async () => {
    fireEvent.click(b);
  });
  expect(b.dataset.state).toBe("success");
});
test("disabled and unmounted buttons do not dispatch new work or late events", async () => {
  const job = request();
  const run = vi.fn((_signal: AbortSignal) => job.promise),
    notify = vi.fn();
  const v = render(<ActionButton disabled label="保存" action={run} />);
  const b = v.getByRole("button");
  fireEvent.click(b);
  expect(run).not.toHaveBeenCalled();
  v.rerender(<ActionButton label="保存" action={run} onStateChange={notify} />);
  fireEvent.click(b);
  v.unmount();
  expect(run.mock.calls[0]![0].aborted).toBe(true);
  await act(async () => job.finish());
  expect(notify.mock.calls.flat()).toEqual(["pending"]);
});

test("number formatting keeps keyed integer and fraction slots with safe fallbacks", () => {
  expect(numberView({ value: 1234.567, locale: "en-US", decimals: 2 }).text).toBe("1,234.57");
  expect(numberView({ value: -1234.5, locale: "de-DE", decimals: 2 }).text).toBe("-1.234,50");
  expect(numberView({ value: NaN }).text).toBe("—");
  expect(numberView({ value: Infinity }).text).toBe("—");
  expect(numberView({ value: 1234, locale: "not_valid", grouping: false }).text).toBe("1234");
  const keys = numberView({ value: 1000, decimals: 2 })
    .chars.filter((d) => d.digit)
    .map((d) => d.key);
  expect(keys).toEqual(["i3", "i2", "i1", "i0", "f0", "f1"]);
});
test("only a changed digit moves, reusing the element through a carry", () => {
  const { animate, items } = animations();
  const v = render(<RollingNumber value={998} announce />);
  const units = v.container.querySelector('[data-place="i0"]');
  expect(animate).not.toHaveBeenCalled();
  v.rerender(<RollingNumber value={999} announce />);
  expect(animate).toHaveBeenCalledTimes(1);
  expect(units?.getAttribute("data-from")).toBe("8");
  v.rerender(<RollingNumber value={1000} announce />);
  expect(items[0]!.cancel).toHaveBeenCalled();
  expect(animate).toHaveBeenCalledTimes(4);
  expect(v.container.querySelector('[data-place="i0"]')).toBe(units);
  expect(v.container.querySelector('[aria-live="polite"]')?.textContent).toBe("1,000");
  v.unmount();
  expect(items.every((a) => a.cancel.mock.calls.length)).toBe(true);
});

test("a stale animation cannot clear a new rolling digit, and the final digit has no ghost", () => {
  const { items } = animations();
  const v = render(<RollingNumber value={6} />);
  const units = v.container.querySelector<HTMLElement>('[data-place="i0"]')!;
  v.rerender(<RollingNumber value={7} />);
  v.rerender(<RollingNumber value={8} />);
  items[0]!.oncancel!();
  expect(units.dataset.from).toBe("7");
  items[1]!.onfinish!();
  expect(units.hasAttribute("data-from")).toBe(false);
  expect(units.style.getPropertyValue("--tg-from")).toBe("");
  expect(units.textContent).toBe("8");
});

test("motion cues never remount active inputs or animate on first render", () => {
  const { animate, items } = animations();
  const show = (n: number) => (
    <MotionCue trigger={n} effect="shake">
      <input aria-label="Name" />
    </MotionCue>
  );
  const v = render(show(0));
  const input = v.getByRole("textbox");
  input.focus();
  fireEvent.change(input, { target: { value: "hello" } });
  expect(animate).not.toHaveBeenCalled();
  v.rerender(show(1));
  v.rerender(show(2));
  expect(animate).toHaveBeenCalledTimes(2);
  expect(items[0]!.cancel).toHaveBeenCalled();
  expect(v.getByRole("textbox")).toBe(input);
  expect(document.activeElement).toBe(input);
  expect((input as HTMLInputElement).value).toBe("hello");
  v.unmount();
  expect(items[1]!.cancel).toHaveBeenCalled();
});

test("the flight has a curved path and returns to an undeformed end", () => {
  const from = { x: 40, y: 300 },
    to = { x: 280, y: 120 };
  expect(flightPose(from, to, 0)).toMatchObject({ ...from, scale: 0 });
  expect(flightPose(from, to, 1)).toMatchObject({ ...to, stretch: 0, scale: 0 });
  const mid = flightPose(from, to, 0.5);
  expect(mid.y).toBeLessThan(210);
  expect(mid.scale).toBe(1);
});
function flight() {
  const tree = (n: number) => (
    <>
      <span id="to">目标</span>
      <FlyToTarget trigger={n} targetId="to">
        <button>加入</button>
      </FlyToTarget>
    </>
  );
  const v = render(tree(0));
  const initial = v.getByRole("button");
  const target = v.getByText("目标");
  vi.spyOn(initial.parentElement!, "getBoundingClientRect").mockReturnValue(new DOMRect(12, 300, 90, 48));
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue(new DOMRect(210, 80, 80, 40));
  const drop = () => document.querySelector(".tg-flight");
  return { drop, target, go: (n: number) => v.rerender(tree(n)), v, initial };
}
test("the floating drop respects the closest refraction setting of the trigger", () => {
  const { drop, go, v, initial } = flight();
  v.container.setAttribute("data-tideglass-refraction", "off");
  go(1);
  expect(drop()?.getAttribute("data-tideglass-refraction")).toBe("off");
  initial.parentElement!.setAttribute("data-tideglass-refraction", "on");
  go(2);
  expect(drop()?.getAttribute("data-tideglass-refraction")).toBe("on");
  v.unmount();
});
test("flight cleanup on replay, scrolling, arrival and unmount", () => {
  vi.useFakeTimers();
  const { drop, go, v, initial } = flight();
  expect(drop()).toBeNull();
  go(1);
  const a = drop();
  expect(a?.getAttribute("aria-hidden")).toBe("true");
  go(2);
  expect(drop()).not.toBe(a);
  expect(a?.isConnected).toBe(false);
  fireEvent.scroll(window);
  expect(drop()).toBeNull();
  go(3);
  act(() => {
    vi.advanceTimersByTime(850);
  });
  expect(drop()).toBeNull();
  go(4);
  expect(v.getByRole("button")).toBe(initial);
  v.unmount();
  expect(drop()).toBeNull();
});
test("reduced motion suppresses decorative work but still exposes current content", () => {
  const { animate } = animations();
  vi.spyOn(window, "matchMedia").mockImplementation(
    (q) =>
      ({
        matches: true,
        media: q,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
  const v = render(
    <MotionCue trigger={0}>
      <RollingNumber value={1} />
    </MotionCue>,
  );
  v.rerender(
    <MotionCue trigger={1}>
      <RollingNumber value={2} />
    </MotionCue>,
  );
  expect(animate).not.toHaveBeenCalled();
  expect(v.container.querySelector(".tg-sr")?.textContent).toBe("2");
  const { go, drop } = flight();
  go(1);
  expect(drop()).toBeNull();
});

test("rolling time can be shortened or switched off for fast updates", () => {
  const { animate, items } = animations();
  const v = render(<RollingNumber value={3} duration={135} />);
  v.rerender(<RollingNumber value={4} duration={135} />);
  expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ duration: 135 }));
  v.rerender(<RollingNumber value={5} duration={0} announce />);
  expect(items[0]!.cancel).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledTimes(1);
  expect(v.container.querySelector(".tg-sr")?.textContent).toBe("5");
  expect(v.container.querySelector("[data-from]")).toBeNull();
  expect(numberView({ value: 9, duration: Infinity }).duration).toBe(395);
  expect(numberView({ value: 9, duration: -100 }).duration).toBe(0);
  expect(numberView({ value: 9, duration: 5000 }).duration).toBe(2000);
});
