import { StrictMode } from "react";
import { fireEvent, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { NotificationCenter, SharePanel, FloatingWindow, CollapsingHeader, LockScreen, CommandPalette } from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const notices = [
  { id: "first", title: "Sunrise" },
  { id: "second", title: "Mountains" },
];
const actions = [
  { id: "note", label: "Note" },
  { id: "copy", label: "Copy", disabled: true },
  { id: "album", label: "Photos", keywords: ["Lake", "Travel"] },
];

test("a stack expands before selecting and passes stable ids for dismissal", () => {
  const onDismiss = vi.fn(),
    onClear = vi.fn(),
    onSelect = vi.fn();
  const { container, getByRole, rerender } = render(
    <NotificationCenter items={notices} {...{ onDismiss, onClear, onSelect }} />,
  );
  const rows = container.querySelectorAll(".tg-open-notice");
  expect(rows[1]!.closest("[inert]")).not.toBeNull();
  fireEvent.click(rows[0]!);
  expect(onSelect).not.toHaveBeenCalled();
  expect(rows[1]!.closest("[inert]")).toBeNull();
  fireEvent.click(rows[1]!);
  expect(onSelect).toHaveBeenCalledWith("second");
  fireEvent.keyDown(rows[1]!, { key: "Delete" });
  expect(onDismiss).toHaveBeenCalledWith("second");
  fireEvent.click(getByRole("button", { name: "清除全部" }));
  expect(onClear).toHaveBeenCalledOnce();
  rerender(<NotificationCenter items={[]} />);
  expect(getByRole("status").textContent).toContain("暂无通知");
});

test("dismissal follows the surviving notification without stealing focus from the host", () => {
  const props = { onDismiss: vi.fn(), onClear: vi.fn(), defaultExpanded: true };
  const list = (items: typeof notices) => (
    <>
      <NotificationCenter items={items} {...props} />
      <button>Elsewhere</button>
    </>
  );
  const { container, getByRole, rerender } = render(list(notices));
  const first = container.querySelector<HTMLElement>(".tg-open-notice")!;
  first.focus();
  fireEvent.keyDown(first, { key: "Delete" });
  expect(document.activeElement).toBe(first);
  rerender(list(notices.slice(1)));
  expect(document.activeElement).toBe(container.querySelector(".tg-open-notice"));
  const close = getByRole("button", { name: "清除全部" });
  close.focus();
  fireEvent.click(close);
  rerender(list([]));
  expect(document.activeElement).toBe(getByRole("status"));

  rerender(list(notices));
  const row = getByRole("button", { name: "清除Sunrise" });
  row.focus();
  fireEvent.click(row);
  const other = getByRole("button", { name: "Elsewhere" });
  other.focus();
  rerender(list(notices.slice(1)));
  expect(document.activeElement).toBe(other);
});

test("predominantly vertical and cancelled drags never dismiss a notification", () => {
  const dismiss = vi.fn();
  const { container } = render(<NotificationCenter items={notices} defaultExpanded onDismiss={dismiss} />);
  const item = container.querySelector(".tg-open-notice")!;
  const start = { isPrimary: true, pointerId: 1, button: 0, clientX: 15, clientY: 18 };
  const right = { ...start, clientX: 135 };
  fireEvent.pointerDown(item, start);
  fireEvent.pointerMove(item, right);
  fireEvent.pointerUp(item, { ...right, clientY: 222 });
  fireEvent.pointerDown(item, start);
  fireEvent.pointerMove(item, right);
  fireEvent.pointerCancel(item, right);
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.pointerDown(item, start);
  fireEvent.pointerMove(item, right);
  fireEvent.pointerUp(item, right);
  expect(dismiss.mock.calls).toEqual([["first"]]);
});

test("clearing the entire stack replaces a pending single-row motion and commits once", () => {
  const clear = vi.fn(),
    dismiss = vi.fn();
  const { container } = render(
    <NotificationCenter items={notices} defaultExpanded onDismiss={dismiss} onClear={clear} />,
  );
  const stack = container.querySelector<HTMLElement>(".tg-notice-stack")!;
  const row = container.querySelector<HTMLElement>(".tg-notice-row")!;
  const leaving = { cancel: vi.fn(), onfinish: null as null | (() => void) };
  const all = { cancel: vi.fn(), onfinish: null as null | (() => void) };
  for (const [node, motion] of [
    [stack, all],
    [row, leaving],
  ] as const) {
    Object.defineProperties(node, { offsetWidth: { value: 300 }, animate: { value: () => motion } });
  }
  fireEvent.click(row.querySelector("[data-close-item]")!);
  expect(leaving.onfinish).toBeTypeOf("function");
  fireEvent.click(container.querySelector("[data-clear]")!);
  expect(leaving.cancel).toHaveBeenCalledOnce();
  expect(leaving.onfinish).toBeNull();
  expect(dismiss).not.toHaveBeenCalled();
  expect(clear).not.toHaveBeenCalled();
  expect(all.onfinish).toBeTypeOf("function");
  all.onfinish?.();
  expect(clear).toHaveBeenCalledOnce();
});

test("the share dialog restores focus and sends the chosen id exactly once", () => {
  const change = vi.fn(),
    select = vi.fn();
  const { container, getByRole } = render(
    <SharePanel title="Album" actions={actions} onOpenChange={change} onSelect={select} />,
  );
  const open = container.querySelector<HTMLButtonElement>(".tg-share-open")!;
  open.focus();
  fireEvent.click(open);
  const dialog = container.querySelector("dialog")!;
  expect(dialog.open).toBe(true);
  fireEvent.click(getByRole("button", { name: "Copy" }));
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(getByRole("button", { name: "Photos" }));
  expect(select.mock.calls).toEqual([["album"]]);
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(open);
  expect(change.mock.calls).toEqual([[true], [false]]);
});

test("minimize and close keep the contents mounted, hidden and restorable", () => {
  const minimize = vi.fn(),
    close = vi.fn();
  const { container, getByRole } = render(
    <FloatingWindow title="Player" onMinimizeChange={minimize} onClose={close}>
      <input defaultValue="A" />
    </FloatingWindow>,
  );
  const field = container.querySelector("input")!;
  field.value = "B";
  fireEvent.click(getByRole("button", { name: "最小化" }));
  expect(field.closest("[inert]")).not.toBeNull();
  fireEvent.click(getByRole("button", { name: "还原" }));
  expect(minimize.mock.calls).toEqual([[true], [false]]);
  fireEvent.click(getByRole("button", { name: "关闭" }));
  expect(close).toHaveBeenCalledOnce();
  expect(field.closest("[inert]")).not.toBeNull();
  fireEvent.click(container.querySelector(".tg-restore-window")!);
  expect(field.closest("[inert]")).toBeNull();
  expect(field.value).toBe("B");
});

test("the folding header clamps both ends and keeps its action usable", () => {
  const action = vi.fn();
  const { getByRole } = render(
    <CollapsingHeader title="Diary" actionLabel="Add" onAction={action}>
      Pages
    </CollapsingHeader>,
  );
  const view = getByRole("region");
  for (const [y, fraction] of [
    [-7, "0"],
    [36, "0.5"],
    [107, "1"],
  ] as const) {
    view.scrollTop = y;
    fireEvent.scroll(view);
    expect(view.style.getPropertyValue("--tg-folded")).toBe(fraction);
  }
  fireEvent.click(getByRole("button"));
  expect(action).toHaveBeenCalledOnce();
});

test("lock screen gestures use the current track and never send on a short touch", () => {
  const action = vi.fn(),
    select = vi.fn();
  const clock = (playing: boolean) => (
    <LockScreen
      time="16:00"
      date="June"
      notifications={notices}
      track="Song"
      playing={playing}
      onSelect={select}
      onAction={action}
    />
  );
  const { container, getByRole, rerender } = render(clock(true));
  fireEvent.click(getByRole("button", { name: "暂停" }));
  rerender(clock(false));
  fireEvent.click(getByRole("button", { name: "播放" }));
  const unlock = container.querySelector(".tg-unlock")!;
  fireEvent.click(unlock, { detail: 1 });
  fireEvent.click(unlock, { detail: 0 });
  expect(action.mock.calls).toEqual([["pause"], ["play"], ["unlock"]]);
  fireEvent.click(container.querySelector(".tg-lock-item")!);
  expect(select).toHaveBeenCalledWith("first");
});

test("palette search combines terms, respects composition and remembers commands for the current session", () => {
  const select = vi.fn(),
    change = vi.fn();
  const { container, getByRole, unmount } = render(
    <StrictMode>
      <CommandPalette items={actions} shortcut onOpenChange={change} onSelect={select} />
    </StrictMode>,
  );
  const origin = container.querySelector<HTMLButtonElement>(".tg-palette-open")!;
  origin.focus();
  fireEvent.keyDown(document, { ctrlKey: true, key: "k" });
  const input = getByRole("combobox");
  expect(input).toBe(document.activeElement);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(input.getAttribute("aria-activedescendant")).toBe(container.querySelectorAll("[role=option]")[2]!.id);
  fireEvent.input(input, { target: { value: "TrAvEl   lake" } });
  expect(container.querySelectorAll("[role=option]")).toHaveLength(1);
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(select).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(select.mock.calls).toEqual([["album"]]);
  expect(document.activeElement).toBe(origin);
  fireEvent.click(origin);
  expect(container.querySelector("[role=option]")!.textContent).toContain("Photos");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(change.mock.calls).toEqual([[true], [false], [true], [false]]);
  unmount();
  expect(fireEvent.keyDown(document, { key: "k", ctrlKey: true })).toBe(true);
  expect(change).toHaveBeenCalledTimes(4);
});

test("no global shortcut is installed by default and controlled open requests do not bypass the host", () => {
  const change = vi.fn();
  const view = (open: boolean) => <CommandPalette open={open} onOpenChange={change} items={actions} />;
  const { container, rerender } = render(view(false));
  fireEvent.keyDown(document, { key: "k", metaKey: true });
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(container.querySelector(".tg-palette-open")!);
  expect(change).toHaveBeenCalledWith(true);
  const dialog = container.querySelector("dialog")!;
  expect(dialog.open).toBe(false);
  rerender(view(true));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(dialog.open).toBe(true);
  expect(change).toHaveBeenLastCalledWith(false);
  rerender(view(false));
  expect(dialog.open).toBe(false);
});
