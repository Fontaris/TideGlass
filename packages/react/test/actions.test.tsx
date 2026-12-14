import { act, fireEvent, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import { Tabs, Tooltip, EdgeStretch, LongPressMenu, PressSurface } from "../src";
import { rubber } from "@tideglass/core/stretch";
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const tabs = [
  { label: "Lake", value: "a" },
  { label: "Disabled", value: "b", disabled: true },
  { label: "Ocean", value: "c" },
];
test("lazy tabs mount once and keep edits across navigation", () => {
  const change = vi.fn();
  const v = render(
    <Tabs items={tabs} onValueChange={change}>
      {(value) => <input aria-label={value} />}
    </Tabs>,
  );
  const [a, b, c] = v.getAllByRole("tab");
  const panel = v.getByRole("tabpanel");
  expect(a!.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.getAttribute("aria-labelledby")).toBe(a!.id);
  expect(v.queryByLabelText("c")).toBeNull();
  const input = v.getByLabelText("a") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "Draft" } });
  fireEvent.click(b!);
  expect(change).not.toHaveBeenCalled();
  fireEvent.keyDown(a!, { key: "ArrowRight" });
  expect(c!).toBe(document.activeElement);
  expect(v.getByLabelText("c")).toBeTruthy();
  expect(change).toHaveBeenLastCalledWith("c");
  fireEvent.keyDown(c!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(a);
  expect((v.getByLabelText("a") as HTMLInputElement).value).toBe("Draft");
  expect(change).toHaveBeenCalledTimes(2);
});
test("manual tabs move a single focus stop, selection waits for activation", () => {
  const change = vi.fn();
  const v = render(
    <Tabs items={tabs} value="c" activation="manual" onValueChange={change}>
      {(t) => t}
    </Tabs>,
  );
  const [a, , c] = v.getAllByRole("tab");
  c!.focus();
  fireEvent.keyDown(c!, { key: "Home" });
  expect(document.activeElement).toBe(a);
  expect(a!.tabIndex).toBe(0);
  expect(c!.tabIndex).toBe(-1);
  expect(v.getByRole("tabpanel").textContent).toBe("c");
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(a!);
  expect(change).toHaveBeenCalledWith("a");
  a!.blur();
  expect(c!.tabIndex).toBe(0);
});
test("tabs recover when all previously visible choices are removed or disabled", () => {
  const v = render(
    <Tabs items={tabs} value="b" lazy={false}>
      {(t) => <span>{t}</span>}
    </Tabs>,
  );
  expect(v.getByRole("tabpanel").textContent).toBe("a");
  expect(v.getByText("c")).toBeTruthy();
  v.rerender(
    <Tabs items={tabs.slice(1)} value="a">
      {(t) => t}
    </Tabs>,
  );
  expect(v.getByRole("tabpanel").textContent).toBe("c");
  v.rerender(<Tabs items={[]}>{(t) => t}</Tabs>);
  expect(v.queryByRole("tabpanel")).toBeNull();
});
test("tooltip keeps existing descriptions, opens on focus and closes on Escape", () => {
  const v = render(
    <Tooltip text="More information">
      <button aria-describedby="original">Info</button>
    </Tooltip>,
  );
  const button = v.getByRole("button");
  expect(v.queryByRole("tooltip")).toBeNull();
  button.focus();
  const panel = v.getByRole("tooltip");
  expect(button.getAttribute("aria-describedby")).toBe("original " + panel.id);
  fireEvent.keyDown(button, { key: "Escape" });
  expect(v.queryByRole("tooltip")).toBeNull();
  expect(document.activeElement).toBe(button);
  v.unmount();
  expect(button.getAttribute("aria-describedby")).toBe("original");
});
test("tooltip hover delay and transfer to the floating element", () => {
  vi.useFakeTimers();
  const v = render(
    <Tooltip text="Description" delay={200}>
      <button>Info</button>
    </Tooltip>,
  );
  const outer = v.getByRole("button").parentElement!;
  fireEvent.pointerEnter(outer, { pointerType: "mouse" });
  vi.advanceTimersByTime(199);
  expect(v.queryByRole("tooltip")).toBeNull();
  vi.advanceTimersByTime(1);
  const panel = v.getByRole("tooltip");
  fireEvent.pointerLeave(outer);
  fireEvent.pointerEnter(panel);
  vi.advanceTimersByTime(300);
  expect(panel.hidden).toBe(false);
  fireEvent.pointerLeave(panel);
  vi.advanceTimersByTime(150);
  expect(panel.hidden).toBe(true);
});
test("press surface retains a native keyboard button and disabled state", () => {
  const click = vi.fn(),
    v = render(<PressSurface onClick={click}>save</PressSurface>);
  const b = v.getByRole("button");
  expect(b.getAttribute("type")).toBe("button");
  fireEvent.keyDown(b, { key: "Enter" });
  expect(b.hasAttribute("data-pressed")).toBe(true);
  fireEvent.blur(window);
  expect(b.hasAttribute("data-pressed")).toBe(false);
  fireEvent.click(b);
  v.rerender(
    <PressSurface disabled onClick={click}>
      save
    </PressSurface>,
  );
  fireEvent.click(b);
  expect(click).toHaveBeenCalledOnce();
});
test("hold menu keyboard paths skip disabled choices and restore focus", () => {
  const pick = vi.fn(),
    v = render(
      <LongPressMenu
        label="A"
        items={[{ label: "first", disabled: true }, { label: "save", onSelect: pick }, "separator", { label: "last" }]}
      />,
    );
  const b = v.getByRole("button");
  fireEvent.keyDown(b, { key: "ArrowUp" });
  expect(document.activeElement?.textContent).toBe("last");
  fireEvent.keyDown(document.activeElement!, { key: "Home" });
  expect(document.activeElement?.textContent).toBe("save");
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(v.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(b);
  fireEvent.click(b);
  fireEvent.click(v.getByRole("menuitem", { name: "save" }));
  expect(pick).toHaveBeenCalledOnce();
  expect(b.getAttribute("aria-expanded")).toBe("false");
});
function pointer(el: Element, name: string, y: number, x = 12) {
  const e = new MouseEvent("pointer" + name, {
    clientX: x,
    clientY: y,
    bubbles: true,
    button: 0,
    cancelable: true,
  });
  Object.defineProperties(e, {
    pointerId: { value: 1 },
    pointerType: { value: "mouse" },
    isPrimary: { value: true },
  });
  fireEvent(el, e);
}
test("holding and scrubbing commits once despite the click generated on release", () => {
  vi.useFakeTimers();
  const pick = vi.fn(),
    v = render(<LongPressMenu label="A" items={[{ label: "save", onSelect: pick }]} />);
  const b = v.getByRole("button");
  pointer(b, "down", 10);
  act(() => {
    vi.advanceTimersByTime(445);
  });
  const row = v.getByRole("menuitem");
  const original = Object.getOwnPropertyDescriptor(document, "elementFromPoint");
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => row });
  try {
    pointer(b, "move", 110);
    expect(v.getByRole("menu").hasAttribute("data-scrubbing")).toBe(true);
    pointer(b, "up", 110);
    fireEvent.click(b, { detail: 1 });
    expect(pick).toHaveBeenCalledOnce();
    expect(v.queryByRole("menu")).toBeNull();
  } finally {
    if (original) Object.defineProperty(document, "elementFromPoint", original);
    else Reflect.deleteProperty(document, "elementFromPoint");
  }
});
test("a moved, cancelled or interrupted long press cannot activate a choice", () => {
  vi.useFakeTimers();
  const pick = vi.fn();
  const v = render(<LongPressMenu label="A" items={[{ label: "save", onSelect: pick }]} />);
  const b = v.getByRole("button");
  pointer(b, "down", 10);
  pointer(b, "move", 27);
  pointer(b, "up", 27);
  fireEvent.click(b, { detail: 1 });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(v.queryByRole("menu")).toBeNull();
  pointer(b, "down", 10);
  act(() => {
    vi.advanceTimersByTime(500);
  });
  pointer(b, "cancel", 20);
  expect(v.queryByRole("menu")).toBeNull();
  expect(pick).not.toHaveBeenCalled();
});
test("rubber response resists at both scroll ends and gives way to horizontal movement", () => {
  const v = render(
    <EdgeStretch maxDistance={60}>
      <button>control</button>
    </EdgeStretch>,
  );
  const view = v.getByRole("region"),
    body = view.firstElementChild as HTMLElement;
  Object.defineProperties(view, { scrollHeight: { value: 600 }, clientHeight: { value: 200 } });
  expect(rubber(-100, 60)).toBeCloseTo(-rubber(100, 60));
  expect(rubber(1000, 60)).toBeLessThan(60);
  pointer(view, "down", 0);
  pointer(view, "move", 80);
  expect(body.style.transform).toContain("translateY(");
  expect(view.hasAttribute("data-stretching")).toBe(true);
  pointer(view, "cancel", 80);
  expect(view.hasAttribute("data-stretching")).toBe(false);
  view.scrollTop = 400;
  pointer(view, "down", 100);
  pointer(view, "move", 10);
  expect(body.style.transform).toContain("translateY(-");
  pointer(view, "up", 10);
  pointer(view, "down", 60);
  pointer(view, "move", 50, 90);
  expect(view.hasAttribute("data-stretching")).toBe(false);
  pointer(v.getByRole("button"), "down", 90);
  pointer(view, "move", 10);
  expect(view.hasAttribute("data-stretching")).toBe(false);
  v.rerender(<EdgeStretch disabled>content</EdgeStretch>);
  expect(body.style.transform).toBe("");
});
