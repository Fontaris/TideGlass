import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "../src";
import { App, room, trigger } from "./sidebar-fixture";

const nested = (
  <SidebarContent>
    <SidebarGroup collapsible>
      <SidebarGroupLabel>Playlists</SidebarGroupLabel>
      <SidebarGroupAction aria-label="New Playlist">+</SidebarGroupAction>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem collapsible defaultOpen={false}>
            <SidebarMenuButton>Focus</SidebarMenuButton>
            <SidebarMenuAction aria-label="Share Focus" showOnHover>
              s
            </SidebarMenuAction>
            <SidebarMenuSub>
              <SidebarMenuSubItem>
                <SidebarMenuSubButton value="deep">Deep Work</SidebarMenuSubButton>
              </SidebarMenuSubItem>
            </SidebarMenuSub>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton value="all">All</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </SidebarContent>
);

const closed = (name: string) => !!screen.getByText(name).closest("[data-lg-collapsed]");

test("a collapsible group's label shows and hides its content", () => {
  const added = vi.fn();
  render(<App>{nested}</App>);
  const label = screen.getByRole("button", { name: "Playlists" });
  expect(label.getAttribute("aria-expanded")).toBe("true");
  expect(document.getElementById(label.getAttribute("aria-controls")!)).toBeTruthy();
  expect(closed("All")).toBe(false);
  fireEvent.click(label);
  expect(label.getAttribute("aria-expanded")).toBe("false");
  expect(closed("All")).toBe(true);
  screen.getByRole("button", { name: "New Playlist" }).onclick = added;
  fireEvent.click(screen.getByRole("button", { name: "New Playlist" }));
  expect(added).toHaveBeenCalled();
  expect(label.getAttribute("aria-expanded")).toBe("false");
});

test("a row that holds others shows them on → and a press, hides them on ←, and ← from one of them goes back to it", () => {
  const changed = vi.fn();
  render(<App onValueChange={changed}>{nested}</App>);
  const focus = screen.getByText("Focus");
  const deep = screen.getByText("Deep Work");
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  expect(closed("Deep Work")).toBe(true);
  focus.focus();
  fireEvent.keyDown(focus, { key: "ArrowDown" });
  expect(document.activeElement).toBe(screen.getByText("All"));
  fireEvent.keyDown(focus, { key: "ArrowRight" });
  expect(focus.getAttribute("aria-expanded")).toBe("true");
  expect(closed("Deep Work")).toBe(false);
  focus.focus();
  fireEvent.keyDown(focus, { key: "ArrowDown" });
  expect(document.activeElement).toBe(deep);
  fireEvent.keyDown(deep, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(focus);
  fireEvent.keyDown(focus, { key: "ArrowLeft" });
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(focus);
  expect(focus.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(deep);
  expect(changed).toHaveBeenCalledWith("deep");
  expect(deep.getAttribute("aria-current")).toBe("page");
  const chevron = screen.getAllByRole("button", { name: "Focus" }).find((button) => button !== focus)!;
  fireEvent.click(chevron);
  expect(focus.getAttribute("aria-expanded")).toBe("false");
  expect(screen.getByRole("button", { name: "Share Focus" }).getAttribute("data-hover")).toBe("");
});

test("a row's own open state can be controlled", () => {
  const changed = vi.fn();
  render(
    <Sidebar>
      <SidebarMenu>
        <SidebarMenuItem collapsible open={false} onOpenChange={changed}>
          <SidebarMenuButton>Focus</SidebarMenuButton>
          <SidebarMenuSub>
            <SidebarMenuSubItem>
              <SidebarMenuSubButton>Deep Work</SidebarMenuSubButton>
            </SidebarMenuSubItem>
          </SidebarMenuSub>
        </SidebarMenuItem>
      </SidebarMenu>
    </Sidebar>,
  );
  fireEvent.click(screen.getByText("Focus"));
  expect(changed).toHaveBeenCalledWith(true);
  expect(closed("Deep Work")).toBe(true);
});

test("gives the keyboard to its trigger when it goes off the edge with it", () => {
  render(<App />);
  screen.getByText("Sent").focus();
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(document.activeElement).toBe(trigger());
});

test("in a narrow provider it lies over the content, closed, and Escape, its scrim or a row closes it", () => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  render(<App />);
  expect(room().hasAttribute("data-mobile")).toBe(true);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  trigger().focus();
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("navigation").contains(document.activeElement)).toBe(true);
  act(() => void fireEvent.keyDown(document, { key: "Escape" }));
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(document.activeElement).toBe(trigger());
  fireEvent.click(trigger());
  fireEvent.click(document.querySelector(".lg-sidebar-scrim")!);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  fireEvent.click(trigger());
  fireEvent.click(screen.getByText("Sent"));
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(screen.getByText("Sent").getAttribute("aria-current")).toBe("page");
});

test("crossing its breakpoint as it's resized changes the layout at once, without the slide", () => {
  const observers: ResizeObserverCallback[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(900);
  render(<App />);
  const wrapper = room().parentElement!;
  expect(room().hasAttribute("data-mobile")).toBe(false);

  width.mockReturnValue(400);
  for (const observer of observers) observer([], {} as ResizeObserver);
  expect(room().hasAttribute("data-mobile")).toBe(true);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(wrapper.hasAttribute("data-resizing")).toBe(true);
  frames.shift()!(0);
  frames.shift()!(0);
  expect(wrapper.hasAttribute("data-resizing")).toBe(false);

  width.mockReturnValue(380);
  for (const observer of observers) observer([], {} as ResizeObserver);
  expect(wrapper.hasAttribute("data-resizing")).toBe(false);
});

test("keeps a trigger written in the sidebar out of the panel that slides away", () => {
  render(
    <SidebarProvider>
      <Sidebar aria-label="Mail">
        <SidebarHeader>
          <SidebarTrigger />
        </SidebarHeader>
      </Sidebar>
      <SidebarInset />
    </SidebarProvider>,
  );
  const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
  const panel = screen.getByRole("navigation", { name: "Mail" });
  expect(panel.contains(trigger)).toBe(false);
  expect(trigger.parentElement!.className).toBe("lg-sidebar-bar");
  expect(panel.parentElement!.contains(trigger)).toBe(true);
  expect(panel.querySelector(".lg-sidebar-trigger-slot")).not.toBeNull();
  fireEvent.click(trigger);
  expect(panel.parentElement!.getAttribute("data-state")).toBe("collapsed");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  expect(panel.parentElement!.getAttribute("data-state")).toBe("expanded");
});
