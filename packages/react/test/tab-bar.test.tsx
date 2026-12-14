import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, forwardRef, type AnchorHTMLAttributes } from "react";
import { expect, test, vi } from "vitest";
import { TabBar } from "../src";
import { items } from "./tab-bar-fixture";

test("selects tabs by click", () => {
  const onValueChange = vi.fn();
  render(<TabBar aria-label="Range" items={items} defaultValue="day" onValueChange={onValueChange} />);
  expect(screen.getByRole("tablist", { name: "Range" })).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Month" }));
  expect(onValueChange).toHaveBeenLastCalledWith("month");
  expect(screen.getByRole("tab", { name: "Month" }).getAttribute("aria-selected")).toBe("true");
});

test("moves between tabs with arrow keys", () => {
  render(<TabBar aria-label="Range" items={items} defaultValue="week" />);
  fireEvent.keyDown(screen.getByRole("tab", { name: "Week" }), { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Month" }).getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Month" }));

  fireEvent.keyDown(screen.getByRole("tab", { name: "Month" }), { key: "Home" });
  expect(screen.getByRole("tab", { name: "Day" }).getAttribute("aria-selected")).toBe("true");
});

test("keeps one tab in the tab order", () => {
  render(<TabBar aria-label="Range" items={items} value="week" />);
  const order = screen.getAllByRole("tab").map((tab) => tab.tabIndex);
  expect(order).toEqual([-1, 0, -1]);
});

test("renders links through a custom component", () => {
  const Link = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>((props, ref) => (
    <a ref={ref} data-custom="" {...props} />
  ));
  const links = [
    { value: "/", label: "Home", href: "/" },
    { value: "/blog", label: "Blog", href: "/blog" },
  ];
  render(<TabBar aria-label="Main" items={links} value="/blog" link={Link} />);

  expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
  const current = screen.getByRole("link", { name: "Blog" });
  expect(current.getAttribute("aria-current")).toBe("page");
  expect(current.hasAttribute("data-custom")).toBe(true);
});

test("draws each tab's icon above its label, and copies both for the selection", () => {
  const icon = (name: string) => <svg data-icon={name} viewBox="0 0 24 24" />;
  render(
    <TabBar
      aria-label="Sections"
      items={[
        { value: "today", label: "Today", icon: icon("today") },
        { value: "sports", label: "Sports", icon: icon("sports") },
      ]}
      defaultValue="sports"
    />,
  );
  const bar = screen.getByRole("tablist", { name: "Sections" });
  expect(bar.hasAttribute("data-icons")).toBe(true);
  const sports = screen.getByRole("tab", { name: "Sports" });
  expect(sports.querySelector(".lg-tab-icon [data-icon='sports']")).not.toBeNull();
  expect(sports.querySelector(".lg-tab-icon")!.getAttribute("aria-hidden")).toBe("true");
  expect(bar.querySelectorAll(".lg-tab-copy [data-icon='sports']")).toHaveLength(2);
});

test("keeps the plain layout when no tab has an icon", () => {
  render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  expect(screen.getByRole("tablist").hasAttribute("data-icons")).toBe(false);
  expect(screen.getByRole("tab", { name: "Day" }).querySelector(".lg-tab-icon")).toBeNull();
});

test("its first lift is drawn ahead on a copy, out of sight and out of reach, and the bar is left alone", async () => {
  vi.useFakeTimers();
  render(<TabBar id="range" aria-label="Range" items={items} defaultValue="week" />);
  const bar = screen.getByRole("tablist", { name: "Range" });
  const before = bar.outerHTML;

  for (let i = 0; i < 60 && !bar.querySelector(".lg-tab-bar"); i++) await act(() => vi.advanceTimersByTimeAsync(20));
  const copy = bar.lastElementChild as HTMLElement;
  expect(copy.className).toBe(bar.className);
  expect(copy.inert).toBe(true);
  expect(copy.matches("[role]") || copy.querySelector("[role]")).toBeFalsy();
  expect(copy.getAttribute("aria-hidden")).toBe("true");
  expect(copy.hasAttribute("id")).toBe(false);
  expect(copy.style.position).toBe("absolute");
  expect(copy.style.opacity).toBe("0.01");
  expect(copy.style.pointerEvents).toBe("none");
  expect(screen.getAllByRole("tab")).toHaveLength(3);

  await act(() => vi.advanceTimersToNextTimerAsync());
  await act(() => vi.advanceTimersToNextTimerAsync());
  expect(copy.hasAttribute("data-lifted")).toBe(true);
  expect(
    parseFloat(copy.querySelector<HTMLElement>(".lg-tab-lens")!.style.getPropertyValue("--lg-lift")),
  ).toBeGreaterThan(0);
  expect(bar.hasAttribute("data-lifted")).toBe(false);
  expect(bar.querySelector(".lg-tab-lens")!.hasAttribute("data-pressed")).toBe(false);

  await act(() => vi.runAllTimersAsync());
  expect(copy.isConnected).toBe(false);
  expect(bar.outerHTML).toBe(before);
  expect(screen.getByRole("tab", { name: "Week" }).getAttribute("aria-selected")).toBe("true");
  vi.useRealTimers();
});

test("its first lift is drawn ahead again when what's behind the bar is swapped", async () => {
  vi.useFakeTimers();
  const { container } = render(
    <div>
      <img data-tideglass-backdrop="" alt="" />
      <TabBar aria-label="Range" items={items} defaultValue="day" />
    </div>,
  );
  const bars = () => document.querySelectorAll(".lg-tab-bar").length;
  await act(() => vi.runAllTimersAsync());
  expect(bars()).toBe(1);

  const next = document.createElement("img");
  next.setAttribute("data-tideglass-backdrop", "");
  container.querySelector("img")!.replaceWith(next);
  await act(() => vi.advanceTimersByTimeAsync(450));
  expect(bars()).toBe(2);
  await act(() => vi.runAllTimersAsync());
  expect(bars()).toBe(1);

  document.documentElement.setAttribute("data-theme", "light");
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(bars()).toBe(2);
  await act(() => vi.runAllTimersAsync());
  expect(bars()).toBe(1);
  document.documentElement.removeAttribute("data-theme");
  vi.useRealTimers();
});

test("the copy goes with the bar, and isn't made for someone who's asked for less to move", async () => {
  vi.useFakeTimers();
  const { unmount, container } = render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  for (let i = 0; i < 60 && !container.querySelector(".lg-tab-bar .lg-tab-bar"); i++)
    await act(() => vi.advanceTimersByTimeAsync(20));
  expect(container.querySelectorAll(".lg-tab-bar")).toHaveLength(2);
  unmount();
  expect(document.querySelector(".lg-tab-bar")).toBeNull();

  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  await act(() => vi.runAllTimersAsync());
  expect(document.querySelectorAll(".lg-tab-bar")).toHaveLength(1);
  vi.useRealTimers();
});

test("hands its element to a ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<TabBar ref={ref} items={[{ value: "a", label: "A" }]} defaultValue="a" />);
  expect(ref.current).toBe(document.querySelector(".lg-tab-bar"));
});
