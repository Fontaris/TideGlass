import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Avatar, AvatarGroup, HoverCard, NumberInput, Rating } from "../src/advanced-controls";

test("Avatar preserves its label and reveals only a successfully loaded image", () => {
  const { container, rerender } = render(<Avatar name="Lin Xi" src="/avatar.png" />);
  const image = container.querySelector("img")!;
  expect(screen.getByRole("img", { name: "Lin Xi" })).toBeTruthy();
  expect(container.textContent).toContain("LX");
  expect(image.hasAttribute("data-loaded")).toBe(false);
  fireEvent.load(image);
  expect(image.hasAttribute("data-loaded")).toBe(true);
  rerender(<Avatar name="Lin Xi" src="/new.png" />);
  expect(container.querySelector("img")!.hasAttribute("data-loaded")).toBe(false);
  fireEvent.error(container.querySelector("img")!);
  expect(container.textContent).toContain("LX");
});

test("AvatarGroup handles capped counts and accessible overflow", () => {
  render(<AvatarGroup items={[{ name: "林" }, { name: "周" }, { name: "陈" }]} max={1} />);
  expect(screen.getByRole("img", { name: "林" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "2 more people" })).toBeTruthy();
});

test("Rating controlled value waits for parent and roving keyboard selection wraps", () => {
  const changed = vi.fn();
  const { rerender } = render(<Rating value={2} onValueChange={changed} />);
  const selected = screen.getByRole("radio", { name: "2/5" });
  fireEvent.keyDown(selected, { key: "ArrowLeft" });
  expect(changed).toHaveBeenLastCalledWith(1);
  expect(screen.getByRole("radio", { checked: true })).toBe(selected);
  rerender(<Rating value={1} onValueChange={changed} />);
  fireEvent.keyDown(screen.getByRole("radio", { name: "1/5" }), { key: "ArrowLeft" });
  expect(changed).toHaveBeenLastCalledWith(5);
  expect(screen.getByRole("radio", { name: "1/5" }).tabIndex).toBe(0);
});

test("NumberInput supports decimal steps, valid typing, bounds and form values", () => {
  const changed = vi.fn();
  const { container } = render(
    <form>
      <NumberInput name="zoom" label="Zoom" defaultValue={0.2} min={0} max={1} step={0.1} onValueChange={changed} />
    </form>,
  );
  const input = screen.getByRole("spinbutton", { name: "Zoom" }) as HTMLInputElement;
  fireEvent.click(screen.getByRole("button", { name: "Increase" }));
  expect(input.value).toBe("0.3");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "2" } });
  expect(changed).toHaveBeenLastCalledWith(0.3);
  fireEvent.blur(input);
  expect(input.value).toBe("1");
  expect(screen.getByRole("button", { name: "Increase" })).toHaveProperty("disabled", true);
  expect(new FormData(container.querySelector("form")!).get("zoom")).toBe("1");
});

test("HoverCard opens via focus and Escape dismisses without reopening", () => {
  render(
    <HoverCard trigger="Profile">
      <button>Follow</button>
    </HoverCard>,
  );
  const trigger = screen.getByRole("button", { name: "Profile" });
  fireEvent.focusIn(trigger);
  expect(screen.getByRole("button", { name: "Follow" })).toBeTruthy();
  act(() => screen.getByRole("button", { name: "Follow" }).focus());
  fireEvent.keyDown(screen.getByRole("button", { name: "Follow" }), { key: "Escape" });
  expect(screen.queryByRole("button", { name: "Follow" })).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
