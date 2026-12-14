import { render, fireEvent } from "@testing-library/react";
import { test, vi, expect, afterEach } from "vitest";
import { MusicPlayer, MediaScrubber, SwipeActions, ActionSheet, DynamicIsland, ImageViewer, ContextMenu } from "../src";
afterEach(() => vi.restoreAllMocks());
function pointer(el: Element, kind: string, x: number, y = 0) {
  fireEvent(
    el,
    Object.assign(new MouseEvent("pointer" + kind, { clientX: x, clientY: y, bubbles: true }), {
      pointerId: 1,
      isPrimary: true,
    }),
  );
}
test("swipe reveals an explicit action, cancelled and vertical drags leave the row alone", () => {
  const del = vi.fn(),
    v = render(<SwipeActions onDelete={del}>message</SwipeActions>);
  const row = v.getByText("message"),
    button = v.getByText("删除") as HTMLButtonElement;
  pointer(row, "down", 100);
  pointer(row, "move", 0, 200);
  pointer(row, "up", 0, 200);
  expect(button.disabled).toBe(true);
  pointer(row, "down", 100);
  pointer(row, "move", 0);
  pointer(row, "cancel", 0);
  expect(button.disabled).toBe(true);
  pointer(row, "down", 100);
  pointer(row, "move", 0);
  pointer(row, "up", 0);
  expect(button.disabled).toBe(false);
  expect(del).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(del).toHaveBeenCalledOnce();
});
test("island collapses to its button", () => {
  const v = render(
    <DynamicIsland label="Timer">
      <button>stop</button>
    </DynamicIsland>,
  );
  const btn = v.getByRole("button", { name: "Timer" });
  fireEvent.click(btn);
  fireEvent.keyDown(v.getByText("stop"), { key: "Escape" });
  expect(btn.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(btn);
});
test("seek previews, cancels, then commits on release", () => {
  const seek = vi.fn(),
    v = render(<MediaScrubber value={12} duration={100} onSeek={seek} />);
  const input = v.getByRole("slider");
  const lens = v.container.querySelector<HTMLElement>(".tg-seek-thumb[data-tg-lens]")!;
  expect(lens.style.insetInlineStart).toBe("12%");
  pointer(input, "down", 20);
  fireEvent.input(input, { target: { value: "55" } });
  expect(input.getAttribute("aria-valuetext")).toContain("0:55");
  expect(parseFloat(lens.style.insetInlineStart)).toBeCloseTo(55);
  pointer(input, "cancel", 20);
  expect(seek).not.toHaveBeenCalled();
  expect(input.getAttribute("aria-valuetext")).toContain("0:12");
  expect(lens.style.insetInlineStart).toBe("12%");
  pointer(input, "down", 20);
  fireEvent.input(input, { target: { value: "68" } });
  pointer(input, "up", 80);
  expect(seek.mock.calls).toEqual([[68]]);
});
test("playlist wraps and releases the media element", () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const v = render(
    <MusicPlayer
      tracks={[
        { src: "a.wav", title: "first" },
        { src: "b.wav", title: "second" },
      ]}
    />,
  );
  fireEvent.click(v.getByLabelText("上一首"));
  expect(v.getByText("second")).toBeTruthy();
  fireEvent.ended(v.container.querySelector("audio")!);
  expect(v.getByText("first")).toBeTruthy();
  expect(play).toHaveBeenCalledOnce();
  v.unmount();
  expect(pause).toHaveBeenCalled();
});
test("viewer handles bounds, keyboard, failed images and cancel", () => {
  const change = vi.fn(),
    close = vi.fn();
  const v = render(
    <ImageViewer
      open
      images={[
        { src: "a", alt: "A" },
        { src: "b", alt: "B" },
      ]}
      index={0}
      onIndexChange={change}
      onOpenChange={close}
    />,
  );
  const d = v.getByRole("dialog");
  fireEvent.keyDown(d, { key: "ArrowLeft" });
  fireEvent.keyDown(d, { key: "ArrowRight" });
  expect(change.mock.calls).toEqual([[1]]);
  fireEvent.error(v.getByAltText("A"));
  expect(v.getByRole("alert")).toBeTruthy();
  fireEvent(d, new Event("cancel", { cancelable: true }));
  expect(close).toHaveBeenCalledWith(false);
});
test("an action sheet can be cancelled without selecting a choice", () => {
  const close = vi.fn(),
    save = vi.fn();
  const v = render(
    <ActionSheet open onOpenChange={close} title="Draft" actions={[{ label: "Save", onSelect: save }]} />,
  );
  fireEvent.click(v.getByText("取消"));
  expect(close).toHaveBeenCalledWith(false);
  expect(save).not.toHaveBeenCalled();
});
test("shift F10 opens the context menu without a pointer", () => {
  const open = vi.fn(),
    v = render(
      <ContextMenu aria-label="actions" items={[{ label: "save" }]} onOpenChange={open}>
        <button>photo</button>
      </ContextMenu>,
    );
  fireEvent.keyDown(v.getByText("photo"), { key: "F10", shiftKey: true });
  expect(open).toHaveBeenCalledWith(true);
});
