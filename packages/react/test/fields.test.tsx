import { render, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { LiquidKeyboard, PasscodeInput, Calendar, TextArea, Pagination, ReorderList, Ripple, LoadMore } from "../src";
import { rippleFrame } from "@tideglass/core/ripple";

test("keyboard sends one uppercase letter then resets", () => {
  const key = vi.fn(),
    v = render(<LiquidKeyboard onKey={key} />);
  for (const name of ["切换大小写", "Q", "q", "空格", "退格"]) fireEvent.click(v.getByLabelText(name));
  expect(key.mock.calls.flat()).toEqual(["Q", "q", " ", "Backspace"]);
});
test("passcode strips pasted letters, caps length and does not repeat completion", () => {
  const complete = vi.fn(),
    v = render(<PasscodeInput keypad length={4} onComplete={complete} />);
  const field = v.getByLabelText("数字密码") as HTMLInputElement;
  fireEvent.change(field, { target: { value: "a01945" } });
  fireEvent.click(v.getByLabelText("2"));
  expect(complete.mock.calls).toEqual([["0194"]]);
  expect(field.type).toBe("password");
  expect(v.container.textContent).not.toContain("0194");
  fireEvent.click(v.getByLabelText("退格"));
  expect(field.value).toBe("019");
  fireEvent.click(v.getByLabelText("清空"));
  expect(field.value).toBe("");
});
test("calendar browses leap day and respects partial-month boundaries", () => {
  const pick = vi.fn(),
    v = render(<Calendar min="2028-01-14" max="2028-03-02" defaultValue="2028-01-31" onValueChange={pick} />);
  expect(v.getByLabelText("上个月").hasAttribute("disabled")).toBe(true);
  fireEvent.keyDown(v.getByLabelText("2028-01-31"), { key: "PageDown" });
  expect(document.activeElement).toBe(v.getByLabelText("2028-02-29"));
  expect(pick).not.toHaveBeenCalled();
  fireEvent.click(v.getByLabelText("2028-02-29"));
  expect(pick).toHaveBeenCalledWith("2028-02-29");
  fireEvent.click(v.getByLabelText("下个月"));
  expect(v.getByLabelText("2028-03-03").hasAttribute("disabled")).toBe(true);
  expect(v.getByLabelText("下个月").hasAttribute("disabled")).toBe(true);
});
test("memo grows to a cap and shrinks again", () => {
  const v = render(<TextArea rows={2} maxRows={4} maxLength={20} />);
  const field = v.getByRole("textbox");
  Object.defineProperty(field, "scrollHeight", { configurable: true, value: 240 });
  fireEvent.change(field, { target: { value: "a\n/b" } });
  expect(v.getByText("4 / 20")).toBeTruthy();
  expect(field.style.height).toBe("96px");
  expect(field.style.overflowY).toBe("auto");
  Object.defineProperty(field, "scrollHeight", { value: 24 });
  fireEvent.change(field, { target: { value: "" } });
  expect(field.style.height).toBe("48px");
});
test("pagination keeps a valid active page after count changes", () => {
  const v = render(<Pagination total={12} defaultValue={9} />);
  fireEvent.click(v.getByLabelText("下一页"));
  expect(v.getByLabelText("第 10 页").getAttribute("aria-current")).toBe("page");
  v.rerender(<Pagination total={3} defaultValue={9} />);
  expect(v.getByLabelText("第 3 页").getAttribute("aria-current")).toBe("page");
  v.rerender(<Pagination total={0} />);
  expect(v.getByText("暂无页面")).toBeTruthy();
});
test("a load cannot overlap and is retryable after rejection", async () => {
  let fail!: () => void;
  const load = vi.fn().mockImplementationOnce(
    () =>
      new Promise<void>((_, reject) => {
        fail = reject;
      }),
  );
  const v = render(<LoadMore load={load} pull />);
  const button = v.getByRole("button");
  fireEvent.click(button);
  fireEvent.click(button);
  expect(load).toHaveBeenCalledTimes(1);
  await act(async () => fail());
  expect(button.textContent).toContain("重试");
  await act(async () => {
    fireEvent.click(button);
  });
  expect(load).toHaveBeenCalledTimes(2);
  v.rerender(<LoadMore load={load} done />);
  fireEvent.click(button);
  expect(load).toHaveBeenCalledTimes(2);
});
test("scroll loads only near the end", async () => {
  const load = vi.fn(),
    v = render(<LoadMore load={load} />);
  const el = v.getByRole("region");
  Object.defineProperties(el, { scrollHeight: { value: 500 }, clientHeight: { value: 200 } });
  el.scrollTop = 120;
  fireEvent.scroll(el);
  expect(load).not.toHaveBeenCalled();
  el.scrollTop = 290;
  await act(async () => {
    fireEvent.scroll(el);
    fireEvent.scroll(el);
  });
  expect(load).toHaveBeenCalledTimes(1);
});
const items = ["A", "B", "C"].map((id) => ({ id, label: id }));
test("drag cancellation restores rows and release commits a new array", () => {
  const change = vi.fn(),
    v = render(<ReorderList value={items} onValueChange={change} />);
  const grip = v.getByLabelText("A 排序");
  v.getAllByRole("listitem").forEach((row, i) => {
    Object.defineProperty(row, "offsetHeight", { value: 50 });
    vi.spyOn(row, "getBoundingClientRect").mockReturnValue({ height: 50, top: i * 50 } as DOMRect);
  });
  function pointer(name: string, y: number) {
    const e = new MouseEvent(name, { clientY: y, button: 0, bubbles: true });
    Object.defineProperty(e, "pointerId", { value: 2 });
    fireEvent(grip, e);
  }
  pointer("pointerdown", 20);
  pointer("pointermove", 120);
  expect(grip.closest("li")!.hasAttribute("data-moving")).toBe(true);
  fireEvent.keyDown(grip, { key: "Escape" });
  pointer("pointerup", 120);
  expect(change).not.toHaveBeenCalled();
  expect(grip.closest("li")!.style.transform).toBe("");
  pointer("pointerdown", 20);
  pointer("pointermove", 120);
  pointer("pointerup", 120);
  expect(change).toHaveBeenCalledWith([items[1], items[2], items[0]]);
  expect(items[0]!.id).toBe("A");
});
test("ripple borrows RGB only from the source and becomes transparent at rest", () => {
  const frame = { width: 32, height: 32, data: new Uint8ClampedArray(4096) } as ImageData;
  const src = new Uint8ClampedArray(4096);
  for (let i = 0; i < 4096; i += 4) src.set([39, 68, 101, 255], i);
  const waves = [{ x: 0.5, y: 0.5, start: 0 }];
  rippleFrame(frame, src, waves, 150, 0.6);
  const i = frame.data.findIndex((v, i) => i % 4 === 3 && v > 0);
  expect(i).toBeGreaterThan(0);
  expect(Array.from(frame.data.slice(i - 3, i))).toEqual([39, 68, 101]);
  rippleFrame(frame, src, waves, 1100, 0.6);
  expect(frame.data.some(Boolean)).toBe(false);
});
test("waves shift a patterned backdrop only when refraction is enabled", () => {
  const frame = { width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) } as ImageData;
  const src = new Uint8ClampedArray(frame.data.length);
  for (let i = 0; i < src.length; i += 4) src.set([(i / 4) % 64, 0, 0, 255], i);
  const taps = [{ x: 0.5, y: 0.5, start: 0 }];
  rippleFrame(frame, src, taps, 350, 0);
  expect(frame.data.some(Boolean)).toBe(false);
  rippleFrame(frame, src, taps, 350, 0.28);
  expect(frame.data.slice(0, 64 * 4).some(Boolean)).toBe(false);
  expect(frame.data.slice(-64 * 4).some(Boolean)).toBe(false);
  expect(frame.data.some((v, i) => i % 4 === 0 && frame.data[i + 3]! > 128 && v !== src[i])).toBe(true);
});
test("ripple still activates without a backdrop", () => {
  const click = vi.fn(),
    v = render(<Ripple label="tap" onClick={click} />);
  fireEvent.click(v.getByRole("button"));
  expect(click).toHaveBeenCalledOnce();
});
