import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Sheet } from "../src";
import { settle, panel } from "./sheet-fixture";

function scrolling() {
  const body = document.querySelector<HTMLElement>(".lg-sheet-body")!;
  vi.spyOn(body, "scrollHeight", "get").mockReturnValue(2000);
  vi.spyOn(body, "clientHeight", "get").mockReturnValue(500);
  const styled = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = styled(element, pseudo);
    return element === body ? ({ ...style, overflowY: "auto" } as CSSStyleDeclaration) : style;
  });
  return body;
}
const refused = (on: Element, clientY: number) => {
  const event = new Event("touchmove", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "changedTouches", { value: [{ clientY }] });
  on.dispatchEvent(event);
  return event.defaultPrevented;
};

test("a finger drawn down from the top of what scrolls drags the sheet, and keeps it from scrolling", async () => {
  const onOpenChange = vi.fn();
  render(
    <Sheet aria-label="Places" open onOpenChange={onOpenChange}>
      <p>Place 1</p>
    </Sheet>,
  );
  await settle();
  scrolling();
  const place = screen.getByText("Place 1");

  fireEvent.pointerDown(place, { pointerId: 1, isPrimary: true, button: 0, pointerType: "touch", clientY: 100 });
  expect(refused(place, 102)).toBe(false);
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 110 });
  expect(panel().hasAttribute("data-dragging")).toBe(true);
  expect(refused(place, 110)).toBe(true);
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 140 });
  expect(panel().style.transform).toBe("translateY(36px)");
  expect(refused(place, 140)).toBe(true);
  await act(() => vi.advanceTimersByTimeAsync(300));
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 140 });
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  vi.restoreAllMocks();
});

test("a finger on what scrolls scrolls it, when it's drawn up, or down from anywhere but its top, or just after a scroll", async () => {
  render(
    <Sheet aria-label="Places" open>
      <p>Place 1</p>
    </Sheet>,
  );
  await settle();
  const body = scrolling();
  const place = screen.getByText("Place 1");
  const still = () => {
    expect(panel().hasAttribute("data-dragging")).toBe(false);
    expect(panel().style.transform).toBe("translateY(0px)");
  };

  fireEvent.pointerDown(place, { pointerId: 1, isPrimary: true, button: 0, pointerType: "touch", clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 80 });
  expect(refused(place, 80)).toBe(false);
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 140 });
  still();
  fireEvent.pointerCancel(window, { pointerId: 1 });

  body.scrollTop = 50;
  fireEvent.pointerDown(place, { pointerId: 2, isPrimary: true, button: 0, pointerType: "touch", clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 2, clientY: 130 });
  expect(refused(place, 130)).toBe(false);
  still();
  fireEvent.pointerCancel(window, { pointerId: 2 });

  body.scrollTop = 0;
  const scroll = new Event("scroll");
  body.dispatchEvent(scroll);
  const down = new PointerEvent("pointerdown", {
    pointerId: 3,
    isPrimary: true,
    button: 0,
    pointerType: "touch",
    clientY: 100,
    bubbles: true,
  });
  place.dispatchEvent(down);
  const soon = new PointerEvent("pointermove", { pointerId: 3, clientY: 130, bubbles: true });
  Object.defineProperty(soon, "timeStamp", { value: scroll.timeStamp + 50 });
  window.dispatchEvent(soon);
  still();
  fireEvent.pointerCancel(window, { pointerId: 3 });

  place.dispatchEvent(
    new PointerEvent("pointerdown", {
      pointerId: 4,
      isPrimary: true,
      button: 0,
      pointerType: "touch",
      clientY: 100,
      bubbles: true,
    }),
  );
  const later = new PointerEvent("pointermove", { pointerId: 4, clientY: 130, bubbles: true });
  Object.defineProperty(later, "timeStamp", { value: scroll.timeStamp + 500 });
  act(() => void window.dispatchEvent(later));
  expect(panel().hasAttribute("data-dragging")).toBe(true);
  fireEvent.pointerUp(window, { pointerId: 4, clientY: 130 });
  vi.restoreAllMocks();
});

test("a mouse on what scrolls drags the sheet whichever way it goes", async () => {
  render(
    <Sheet aria-label="Places" open>
      <p>Place 1</p>
    </Sheet>,
  );
  await settle();
  scrolling().scrollTop = 50;
  const place = screen.getByText("Place 1");
  fireEvent.pointerDown(place, { pointerId: 1, isPrimary: true, button: 0, pointerType: "mouse", clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 130 });
  expect(panel().hasAttribute("data-dragging")).toBe(true);
  expect(panel().style.transform).toBe("translateY(26px)");
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 130 });
  vi.restoreAllMocks();
});

test("a panel that hangs below the window's edge rests by what of it can be seen", async () => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(696);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(200);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
  render(
    <Sheet aria-label="Places" open snapPoints={["200px", "600px"]}>
      Places
    </Sheet>,
  );
  await settle();
  expect(panel().style.height).toBe("696px");
  expect(panel().style.transform).toBe("translateY(400px)");
  vi.restoreAllMocks();
});

test("an image or a link under the pointer isn't picked up to drag off the page while the sheet is", async () => {
  render(
    <Sheet aria-label="Share" defaultOpen>
      <img alt="" />
    </Sheet>,
  );
  await settle();
  const image = panel().querySelector("img")!;

  expect(fireEvent.dragStart(image)).toBe(true);

  fireEvent.pointerDown(image, { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  expect(fireEvent.dragStart(image)).toBe(false);
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 100 });
  expect(fireEvent.dragStart(image)).toBe(true);
});

test("text a mouse began selecting is let go of once the press is a drag", async () => {
  render(
    <Sheet aria-label="Share" defaultOpen>
      <p>Photos</p>
    </Sheet>,
  );
  await settle();
  const text = screen.getByText("Photos");
  getSelection()!.selectAllChildren(text);
  expect(getSelection()!.rangeCount).toBe(1);

  fireEvent.pointerDown(text, { pointerId: 1, isPrimary: true, button: 0, clientY: 100 });
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 102 });
  expect(getSelection()!.rangeCount).toBe(1);
  fireEvent.pointerMove(window, { pointerId: 1, clientY: 120 });
  expect(getSelection()!.rangeCount).toBe(0);
  fireEvent.pointerUp(window, { pointerId: 1, clientY: 120 });
});
