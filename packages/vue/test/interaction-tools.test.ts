import { mount } from "@vue/test-utils";
import { nextTick, h } from "vue";
import { test, expect, afterEach, vi } from "vitest";
import {
  FloatingMenu,
  LiquidBadge,
  SwipeConfirm,
  IndexBar,
  ImageCompare,
  ColorPicker,
  Magnifier,
  ScrollIndicator,
  VoiceRecorder,
  CollectButton,
  MorphButton,
  MessageBubble,
  MagneticDrop,
  LiquidSteps,
  Dissolve,
  RippleTransition,
  SharePanel,
  CommandPalette,
  NotificationCenter,
  LockScreen,
  CollapsingHeader,
  FloatingWindow,
} from "../src";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const actions = [
  { id: "a", label: "Mountains" },
  { id: "b", label: "Lake", disabled: true },
];

test("quick actions become inactive when the menu closes or loses all available items", async () => {
  const w = mount(FloatingMenu, { props: { items: actions } });
  await w.get(".tg-fan-origin").trigger("click");
  await w.get(".tg-fan-button").trigger("click");
  expect(w.emitted("select")).toEqual([["a"]]);
  await w.get(".tg-fan-origin").trigger("click");
  await w.setProps({ items: [] });
  await nextTick();
  expect(w.emitted("openChange")).toEqual([[true], [false], [true], [false]]);
  expect(w.get(".tg-fan-origin").attributes("disabled")).toBeDefined();
});

test("a dismissed badge remains hidden for its current count only", async () => {
  const w = mount(LiquidBadge, { props: { count: 3 }, slots: { default: () => h("span", "Inbox") } });
  await w.get(".tg-bead").trigger("click");
  expect(w.emitted("dismiss")).toHaveLength(1);
  expect(w.get(".tg-bead-anchor").attributes("hidden")).toBeDefined();
  await w.setProps({ count: 4 });
  expect(w.get(".tg-bead-anchor").attributes("hidden")).toBeUndefined();
  expect(w.text()).toContain("Inbox");
});

test("swipe confirmation is locked during success and releases its timer when removed", async () => {
  vi.useFakeTimers();
  const w = mount(SwipeConfirm);
  expect(w.get(".tg-swipe-knob").element.hasAttribute("data-within")).toBe(false);
  await w.get(".tg-swipe-knob").trigger("click");
  expect(w.emitted("confirm")).toHaveLength(1);
  expect(w.get(".tg-swipe-knob").attributes("disabled")).toBeDefined();
  w.unmount();
  vi.advanceTimersByTime(2000);
});

test("controlled navigation and comparison emit both the typed event and Vue model", async () => {
  const bar = mount(IndexBar, { props: { items: ["A", "B", "C"], value: "A" } });
  await bar.get("[role=listbox]").trigger("keydown", { key: "End" });
  expect(bar.emitted("update:value")).toEqual([["C"]]);
  expect(bar.emitted("valueChange")).toEqual([["C"]]);
  expect(bar.get('[aria-selected="true"]').text()).toBe("A");
  await bar.setProps({ value: "C" });
  expect(bar.get('[aria-selected="true"]').text()).toBe("C");
  const picture = mount(ImageCompare, { props: { before: "a", after: "b", defaultValue: 40 } });
  await picture.get("input").setValue("74");
  expect(picture.emitted("update:value")).toEqual([[74]]);
});

test("a source error, escape and the no-overflow state are distinct", async () => {
  const picker = mount(ColorPicker, { props: { src: "poster.png", alt: "Poster" } });
  await picker.get(".tg-loupe-source img").trigger("error");
  expect(picker.emitted("error")).toEqual([["load"]]);
  const lens = mount(Magnifier, { props: { text: "Enlarge" } });
  const field = lens.get(".tg-loupe-field");
  await field.trigger("keydown", { key: "Enter" });
  expect(field.attributes("aria-pressed")).toBe("true");
  await field.trigger("keydown", { key: "Escape" });
  expect(field.attributes("aria-pressed")).toBe("false");
  const view = mount(ScrollIndicator, { slots: { default: "Short" } });
  expect(view.get("[role=scrollbar]").attributes("hidden")).toBeDefined();
});

test("recording callbacks pair up on Escape and on expiry", async () => {
  vi.useFakeTimers();
  const w = mount(VoiceRecorder, { props: { maxSeconds: 1 } });
  await w.get("button").trigger("click");
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();
  expect(w.emitted("cancel")).toEqual([["escape"]]);
  await w.get("button").trigger("click");
  vi.advanceTimersByTime(1500);
  await nextTick();
  expect(w.emitted("start")).toHaveLength(2);
  expect(w.emitted("finish")).toEqual([[1000]]);
});

test("feedback controls expose uncoerced ids, booleans and step numbers", async () => {
  const collect = mount(CollectButton);
  await collect.get("button").trigger("click");
  expect(collect.emitted("update:checked")).toEqual([[true]]);
  expect(collect.get("button").attributes("aria-pressed")).toBe("true");
  const morph = mount(MorphButton, { props: { value: "stop" as const } });
  await morph.get("button").trigger("click");
  expect(morph.emitted("update:value")).toEqual([["play"]]);
  const steps = mount(LiquidSteps, { props: { items: ["One", "Two"], value: 0 } });
  await steps.findAll(".tg-step")[1]!.trigger("click");
  expect(steps.emitted("update:value")).toEqual([[1]]);
  const message = mount(MessageBubble, { props: { text: "Hi", status: "failed" as const } });
  await message.get("button").trigger("click");
  expect(message.emitted("retry")).toHaveLength(1);
  const drop = mount(MagneticDrop);
  await drop.get("button").trigger("click");
  expect(drop.emitted("drop")).toHaveLength(1);
});

test("transition slots survive zero-duration and repeated updates", async () => {
  const dissolve = mount(Dissolve, {
    props: { hidden: false, duration: 0 },
    slots: { default: () => h("input") },
  });
  const input = dissolve.get("input").element;
  await dissolve.setProps({ hidden: true });
  expect(input.closest("[inert]")).not.toBeNull();
  await dissolve.setProps({ hidden: false });
  expect(dissolve.get("input").element).toBe(input);
  expect(dissolve.emitted("finish")).toEqual([[true], [false]]);
  const reveal = mount(RippleTransition, {
    props: { trigger: "a", duration: 0 },
    slots: { default: "Image" },
  });
  await reveal.setProps({ trigger: "b" });
  await reveal.setProps({ trigger: "b", x: 0.2 });
  expect(reveal.emitted("finish")).toHaveLength(1);
});

test("share requests a controlled change and command shortcuts detach on unmount", async () => {
  const panel = mount(SharePanel, { props: { title: "Share", actions, open: false } });
  await panel.get(".tg-share-open").trigger("click");
  expect(panel.emitted("update:open")).toEqual([[true]]);
  expect(panel.get("dialog").element.open).toBe(false);
  await panel.setProps({ open: true });
  await panel.get(".tg-share-list button").trigger("click");
  expect(panel.emitted("update:open")).toEqual([[true], [false]]);
  expect(panel.emitted("select")).toEqual([["a"]]);
  panel.unmount();
  const palette = mount(CommandPalette, {
    props: { items: actions, shortcut: true },
    attachTo: document.body,
  });
  const shortcut = () =>
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
  expect(shortcut()).toBe(false);
  await nextTick();
  expect(document.activeElement).toBe(palette.get("input").element);
  await palette.get("input").trigger("keydown", { key: "Enter" });
  expect(palette.emitted("select")).toEqual([["a"]]);
  palette.unmount();
  expect(shortcut()).toBe(true);
});

test("removing the last row preserves keyboard access to the stack and its empty state", async () => {
  const items = [
    { id: "one", title: "A" },
    { id: "two", title: "B" },
  ];
  const stack = mount(NotificationCenter, {
    props: { items, defaultExpanded: true },
    attachTo: document.body,
  });
  try {
    const last = stack.get<HTMLButtonElement>('[aria-label="清除B"]');
    last.element.focus();
    await last.trigger("keydown", { key: "Delete" });
    expect(stack.emitted("dismiss")).toEqual([["two"]]);
    await stack.setProps({ items: items.slice(0, 1) });
    const first = stack.get('[aria-label="清除A"]');
    expect(document.activeElement).toBe(first.element);
    await first.trigger("click");
    await stack.setProps({ items: [] });
    expect(document.activeElement).toBe(stack.get('[role="status"]').element);
  } finally {
    stack.unmount();
  }
});

test("the notification stack expands before selection and exposes dismissal by id", async () => {
  const items = [
    { id: "first", title: "A" },
    { id: "second", title: "B" },
  ];
  const w = mount(NotificationCenter, { props: { items } });
  await w.get(".tg-open-notice").trigger("click");
  expect(w.emitted("select")).toBeUndefined();
  await w.findAll(".tg-open-notice")[1]!.trigger("click");
  expect(w.emitted("select")).toEqual([["second"]]);
  await w.get("[data-close-item]").trigger("click");
  expect(w.emitted("dismiss")).toEqual([["first"]]);
  await w.get("[data-clear]").trigger("click");
  expect(w.emitted("clear")).toHaveLength(1);
});

test("window and header keep their named actions, lock screen updates without accessing the device", async () => {
  const card = mount(FloatingWindow, { props: { title: "Player" }, slots: { default: "Music" } });
  await card.get('[aria-label="最小化"]').trigger("click");
  expect(card.emitted("minimizeChange")).toEqual([[true]]);
  expect(card.get(".tg-window-body").attributes("inert")).toBeDefined();
  const header = mount(CollapsingHeader, { props: { title: "Gallery", actionLabel: "Add" } });
  await header.get("button").trigger("click");
  expect(header.emitted("action")).toHaveLength(1);
  const clock = mount(LockScreen, { props: { date: "June", time: "11:31", track: "Song" } });
  await clock.get(".tg-lock-music button").trigger("click");
  await clock.setProps({ time: "11:32", playing: true });
  expect(clock.get(".tg-lock-time").text()).toBe("11:32");
  await clock.get(".tg-lock-music button").trigger("click");
  expect(clock.emitted("action")).toEqual([["play"], ["pause"]]);
});

test("a controlled floating menu emits its open model and waits for the host", async () => {
  const w = mount(FloatingMenu, { props: { items: actions, open: false } });
  await w.get(".tg-fan-origin").trigger("click");
  expect(w.emitted("update:open")).toEqual([[true]]);
  expect(w.get(".tg-fan-origin").attributes("aria-expanded")).toBe("false");
  await w.setProps({ open: true });
  await w.get(".tg-fan-origin").trigger("keydown", { key: "Escape" });
  expect(w.emitted("update:open")).toEqual([[true], [false]]);
});
