import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Sidebar, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, useSidebar } from "../src";
import { App, room, trigger, rows } from "./sidebar-fixture";

test("lists its rows under their headings, and marks the one that's open", () => {
  render(<App defaultValue="inbox" />);
  expect(screen.getByRole("navigation", { name: "Mailboxes" })).toBeTruthy();
  expect(screen.getByText("Mail")).toBeTruthy();
  expect(screen.getByText("12").className).toContain("lg-sidebar-menu-badge");
  expect(screen.getByRole("button", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("button", { name: "Sent" }).getAttribute("aria-current")).toBeNull();
});

test("draws a row as the element it's given", () => {
  render(<App />);
  const help = screen.getByRole("link", { name: "Help" });
  expect(help.getAttribute("href")).toBe("/help");
  expect(help.className).toContain("lg-sidebar-menu-button");
});

test("opens the row that's pressed", () => {
  const changed = vi.fn();
  render(<App defaultValue="inbox" onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Sent" }));
  expect(changed).toHaveBeenCalledWith("sent");
  expect(screen.getByRole("button", { name: "Sent" }).getAttribute("aria-current")).toBe("page");
  document.addEventListener("click", (event) => event.preventDefault(), { once: true });
  fireEvent.click(screen.getByRole("link", { name: "Help" }));
  expect(changed).toHaveBeenLastCalledWith("help");
  expect(screen.getByRole("link", { name: "Help" }).getAttribute("aria-current")).toBe("page");
});

test("leaves the open row to its owner when controlled", () => {
  const changed = vi.fn();
  render(<App value="inbox" onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Sent" }));
  expect(changed).toHaveBeenCalledWith("sent");
  expect(screen.getByRole("button", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
});

test("marks a row open by isActive, without a value", () => {
  render(
    <Sidebar>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton isActive>Here</SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </Sidebar>,
  );
  expect(screen.getByRole("button", { name: "Here" }).getAttribute("aria-current")).toBe("page");
});

test("moves between rows with the arrows, across groups", () => {
  render(<App />);
  const inbox = screen.getByText("Inbox");
  const sent = screen.getByText("Sent");
  const help = screen.getByText("Help");
  inbox.focus();
  fireEvent.keyDown(inbox, { key: "ArrowDown" });
  expect(document.activeElement).toBe(sent);
  fireEvent.keyDown(sent, { key: "ArrowDown" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "ArrowDown" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "Home" });
  expect(document.activeElement).toBe(inbox);
  fireEvent.keyDown(inbox, { key: "End" });
  expect(document.activeElement).toBe(help);
  fireEvent.keyDown(help, { key: "ArrowUp" });
  expect(document.activeElement).toBe(sent);
});

test("starts open, and its trigger shows and hides it", () => {
  const changed = vi.fn();
  render(<App provider={{ onOpenChange: changed }} />);
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(room().getAttribute("data-collapsible")).toBe("offcanvas");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(trigger().getAttribute("aria-controls")).toBe(screen.getByRole("navigation").id);
  fireEvent.click(trigger());
  expect(changed).toHaveBeenLastCalledWith(false);
  expect(room().getAttribute("data-state")).toBe("collapsed");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("starts closed with defaultOpen false", () => {
  render(<App provider={{ defaultOpen: false }} />);
  expect(room().getAttribute("data-state")).toBe("collapsed");
});

test("leaves whether it's open to its owner when controlled", () => {
  const changed = vi.fn();
  render(<App provider={{ open: true, onOpenChange: changed }} />);
  fireEvent.click(trigger());
  expect(changed).toHaveBeenCalledWith(false);
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("⌘B and Ctrl+B show and hide it, and no other chord does", () => {
  render(<App />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("collapsed");
  fireEvent.keyDown(window, { key: "B", ctrlKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
  fireEvent.keyDown(window, { key: "b" });
  fireEvent.keyDown(window, { key: "b", metaKey: true, shiftKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("takes another shortcut, or none", () => {
  const { unmount } = render(<App provider={{ shortcut: "\\" }} />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
  fireEvent.keyDown(window, { key: "\\", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("collapsed");
  unmount();
  render(<App provider={{ shortcut: false }} />);
  fireEvent.keyDown(window, { key: "b", metaKey: true });
  expect(room().getAttribute("data-state")).toBe("expanded");
});

test("useSidebar reaches the provider, and throws without one", () => {
  const Probe = () => {
    const { state, toggleSidebar } = useSidebar();
    return <button onClick={toggleSidebar}>{state}</button>;
  };
  render(
    <SidebarProvider>
      <Probe />
    </SidebarProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "expanded" }));
  expect(screen.getByRole("button", { name: "collapsed" })).toBeTruthy();
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Probe />)).toThrow(/SidebarProvider/);
});

test("stays open when it doesn't collapse, or has no provider", () => {
  render(<App collapsible="none" />);
  fireEvent.click(trigger());
  expect(room().getAttribute("data-state")).toBe("expanded");
  expect(room().getAttribute("data-collapsible")).toBe("none");
  render(<Sidebar aria-label="Alone">{rows}</Sidebar>);
  expect(screen.getByRole("navigation", { name: "Alone" }).parentElement!.getAttribute("data-collapsible")).toBe(
    "none",
  );
});

test("down to its icons, a row's tooltip names it while the pointer or the keyboard is on it", () => {
  render(<App collapsible="icon" provider={{ defaultOpen: false }} />);
  expect(room().getAttribute("data-collapsible")).toBe("icon");
  expect(room().getAttribute("data-state")).toBe("collapsed");
  const inbox = screen.getByRole("button", { name: "Inbox" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerEnter(inbox);
  expect(screen.getByRole("tooltip").textContent).toBe("Inbox");
  fireEvent.pointerLeave(inbox);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.focus(inbox);
  expect(screen.getByRole("tooltip")).toBeTruthy();
  fireEvent.blur(inbox);
  fireEvent.click(trigger());
  fireEvent.pointerEnter(inbox);
  expect(screen.queryByRole("tooltip")).toBeNull();
});
