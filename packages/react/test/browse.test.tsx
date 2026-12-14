import { act, fireEvent, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import { Carousel, PageControl, FilterChips, TokenField, UndoNotice } from "../src";
import { tokenize } from "@tideglass/core/filters";
import { slides } from "@tideglass/core/carousel";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const items = [
  { label: "山林", value: "a" },
  { label: "海岸", value: "b", count: 0 },
  { label: "夜景", value: "c" },
  { label: "不可用", value: "x", disabled: true },
];

test("filters toggle, preserve zero counts, and keep disabled options out", () => {
  const changed = vi.fn();
  const v = render(<FilterChips items={items} limit={2} onValueChange={changed} />);
  const [a, b, c, x] = v.getAllByRole("button") as HTMLButtonElement[];
  expect(b!.textContent).toContain("0");
  fireEvent.click(a!);
  fireEvent.click(b!);
  expect(c!.disabled).toBe(true);
  fireEvent.click(c!);
  fireEvent.click(x!);
  expect(changed.mock.calls).toEqual([[["a"]], [["a", "b"]]]);
  fireEvent.click(a!);
  expect(c!.disabled).toBe(false);
  expect(a!.getAttribute("aria-pressed")).toBe("false");
  expect(x!.disabled).toBe(true);
});
test("one filter replaces the selection without writing controlled state", () => {
  const change = vi.fn();
  const v = render(<FilterChips items={items} value={["a"]} limit={1} onValueChange={change} />);
  fireEvent.click(v.getByRole("button", { name: "夜景" }));
  expect(change).toHaveBeenCalledWith(["c"]);
  expect(v.getByRole("button", { name: "山林" }).getAttribute("aria-pressed")).toBe("true");
});
test("tokenization normalizes duplicate spelling and retains overflow", () => {
  expect(tokenize(["Café"], "ＣＡＦÉ,沿岸、海 风;沿岸\r\n山林", 3)).toEqual({
    values: ["Café", "沿岸", "海 风"],
    overflow: "山林",
    duplicate: true,
  });
});
test("native composition is not submitted by Enter, and token form values are explicit", () => {
  const change = vi.fn();
  const v = render(
    <form>
      <TokenField name="tags" defaultValue={["海边"]} onValueChange={change} />
    </form>,
  );
  const input = v.getByRole("textbox") as HTMLInputElement;
  fireEvent.compositionStart(input);
  fireEvent.input(input, { target: { value: "日出" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(change).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(change).toHaveBeenCalledWith(["海边", "日出"]);
  expect(input.value).toBe("");
  expect(new FormData(v.container.querySelector("form")!).getAll("tags")).toEqual(["海边", "日出"]);
  fireEvent.keyDown(input, { key: "Backspace" });
  const last = v.getByRole("button", { name: "移除 日出" });
  expect(document.activeElement).toBe(last);
  fireEvent.keyDown(last, { key: "Delete" });
  expect(document.activeElement).toBe(input);
  expect(change).toHaveBeenLastCalledWith(["海边"]);
});
test("paste replaces only the selection and preserves excess for editing", () => {
  const v = render(<TokenField limit={2} />);
  const field = v.getByRole("textbox") as HTMLInputElement;
  fireEvent.input(field, { target: { value: "aOLDz" } });
  field.setSelectionRange(1, 4);
  fireEvent.paste(field, { clipboardData: { getData: () => "b\nAB,blue,over" } });
  expect(v.getByRole("button", { name: "移除 ab" })).toBeTruthy();
  expect(v.getByRole("button", { name: "移除 blue" })).toBeTruthy();
  expect(field.value).toBe("overz");
  expect(v.getByRole("status").textContent).toContain("最多输入 2");
  fireEvent.click(v.getByRole("button", { name: "移除 ab" }));
  fireEvent.keyDown(field, { key: "Enter" });
  expect(v.getByRole("button", { name: "移除 overz" })).toBeTruthy();
});
test("commas from a mobile input and disabled updates respect the same value contract", () => {
  const change = vi.fn();
  const v = render(<TokenField value={["Lake"]} onValueChange={change} />);
  const input = v.getByRole("textbox");
  fireEvent.input(input, { target: { value: "Coast，" } });
  expect(change).toHaveBeenCalledWith(["Lake", "Coast"]);
  expect(v.getAllByRole("button")).toHaveLength(1);
  v.rerender(<TokenField disabled value={["Lake"]} onValueChange={change} />);
  fireEvent.click(v.getByRole("button"));
  fireEvent.keyDown(input, { key: "Enter" });
  expect(change).toHaveBeenCalledTimes(1);
});
test("undo persists until action, dismiss and undo are mutually exclusive", () => {
  vi.useFakeTimers();
  const undo = vi.fn(),
    dismiss = vi.fn();
  const v = render(<UndoNotice message="Removed" onUndo={undo} onDismiss={dismiss} />);
  act(() => {
    vi.advanceTimersByTime(360000);
  });
  fireEvent.click(v.getByRole("button", { name: "撤销" }));
  expect(undo).toHaveBeenCalledTimes(1);
  expect(dismiss).not.toHaveBeenCalled();
  expect(v.queryByRole("status")).toBeNull();
  v.rerender(<UndoNotice message="Another" onUndo={undo} onDismiss={dismiss} />);
  fireEvent.keyDown(v.getByRole("button", { name: "撤销" }), { key: "Escape" });
  expect(dismiss).toHaveBeenCalledWith("close");
});
test("timed undo stops on hover and focus and cleans up on unmount", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const v = render(<UndoNotice duration={1200} message="Removed" onUndo={() => {}} onDismiss={dismiss} />);
  const root = v.container.firstElementChild!;
  const undo = v.getByRole("button", { name: "撤销" });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  fireEvent.mouseEnter(root);
  fireEvent.focusIn(undo);
  fireEvent.mouseLeave(root);
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.focusOut(undo);
  act(() => {
    vi.advanceTimersByTime(705);
  });
  expect(dismiss.mock.calls).toEqual([["timeout"]]);
  v.rerender(<UndoNotice duration={300} message="other" onUndo={() => {}} onDismiss={dismiss} />);
  v.unmount();
  act(() => {
    vi.advanceTimersByTime(400);
  });
  expect(dismiss).toHaveBeenCalledTimes(1);
});

function pointer(el: Element, phase: string, x: number, y = 20) {
  const event = new MouseEvent("pointer" + phase, {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, "pointerId", { value: 1 });
  fireEvent(el, event);
}
function pages() {
  const changed = vi.fn();
  const v = render(
    <Carousel count={30} defaultValue={8} onValueChange={changed}>
      {(n) => <button>{n}</button>}
    </Carousel>,
  );
  const view = v.container.querySelector<HTMLElement>(".tg-carousel-view")!;
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 320, 165));
  return { v, view, changed };
}
test("pages are bounded, only active content can receive focus, and empty lists call no renderer", () => {
  const { v, view, changed } = pages();
  expect(slides(NaN, 5).pages).toEqual([]);
  expect(view.children).toHaveLength(3);
  expect((view.children[0] as HTMLElement).inert).toBe(true);
  expect((view.children[1] as HTMLElement).inert).toBe(false);
  fireEvent.keyDown(view, { key: "End" });
  expect(changed).toHaveBeenCalledWith(30);
  expect(view.children).toHaveLength(2);
  const renderPage = vi.fn();
  v.rerender(<Carousel count={0}>{renderPage}</Carousel>);
  expect(renderPage).not.toHaveBeenCalled();
  expect(v.queryAllByRole("button")).toHaveLength(0);
});
test("swipe commits once, cancellation and nested controls leave the page unchanged", () => {
  const { view, changed } = pages();
  pointer(view, "down", 260);
  pointer(view, "move", 90);
  expect(view.style.getPropertyValue("--tg-drag")).toBe("-170px");
  pointer(view, "cancel", 90);
  expect(view.style.getPropertyValue("--tg-drag")).toBe("");
  pointer(view.querySelector("button")!, "down", 260);
  pointer(view, "move", 100);
  pointer(view, "up", 100);
  pointer(view, "down", 260);
  pointer(view, "move", 230, 160);
  pointer(view, "up", 60, 160);
  expect(changed).not.toHaveBeenCalled();
  pointer(view, "down", 260);
  pointer(view, "move", 100);
  pointer(view, "up", 100);
  expect(changed.mock.calls).toEqual([[9]]);
});
test("RTL arrows, captured edge resistance and keyboard focus inside a child", () => {
  const { view, changed } = pages();
  view.style.direction = "rtl";
  fireEvent.keyDown(view.querySelector("button")!, { key: "ArrowRight" });
  fireEvent.keyDown(view, { key: "ArrowLeft" });
  expect(changed.mock.calls).toEqual([[9]]);
  fireEvent.keyDown(view, { key: "Home" });
  pointer(view, "down", 160);
  pointer(view, "move", 40);
  const distance = parseFloat(view.style.getPropertyValue("--tg-drag"));
  expect(distance).toBeLessThan(0);
  expect(Math.abs(distance)).toBeLessThan(64);
  pointer(view, "up", 40);
  expect(changed.mock.calls).toEqual([[9], [1]]);
});
test("page indicator scrub skips unchanged steps and ignores release clicks", () => {
  const changed = vi.fn();
  const v = render(<PageControl count={6} onValueChange={changed} />);
  const dots = v.getByRole("group");
  const first = v.getAllByRole("button")[0]!;
  pointer(first, "down", 20);
  pointer(dots, "move", 100);
  pointer(dots, "move", 102);
  pointer(dots, "up", 102);
  fireEvent.click(first, { detail: 1 });
  expect(changed.mock.calls).toEqual([[4]]);
  expect(v.container.querySelector("[aria-current]")?.getAttribute("data-page")).toBe("4");
});
