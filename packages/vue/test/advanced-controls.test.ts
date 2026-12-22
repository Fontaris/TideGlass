import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import { Avatar, AvatarGroup, HoverCard, NumberInput, Rating } from "../src/components/advanced-controls";

test("Avatar fallback and image readiness match the source", async () => {
  const v = mount(Avatar, { props: { name: "Lin Xi", src: "/avatar.png" } });
  expect(v.attributes("aria-label")).toBe("Lin Xi");
  expect(v.text()).toContain("LX");
  expect(v.get("img").attributes("data-loaded")).toBeUndefined();
  await v.get("img").trigger("load");
  expect(v.get("img").attributes("data-loaded")).toBe("");
  await v.setProps({ src: "/new.png" });
  expect(v.get("img").attributes("data-loaded")).toBeUndefined();
});

test("AvatarGroup handles capped counts with an accessible overflow", () => {
  const v = mount(AvatarGroup, { props: { items: [{ name: "林" }, { name: "周" }, { name: "陈" }], max: 1 } });
  expect(v.get('[aria-label="林"]')).toBeTruthy();
  expect(v.get('[aria-label="2 more people"]').text()).toContain("+2");
});

test("Rating controlled value waits for its model and keyboard selection wraps", async () => {
  const v = mount(Rating, { props: { value: 2 } });
  await v.get('[aria-label="2/5"]').trigger("keydown", { key: "ArrowLeft" });
  expect(v.emitted("update:value")).toEqual([[1]]);
  expect(v.get('[aria-label="2/5"]').attributes("aria-checked")).toBe("true");
  await v.setProps({ value: 1 });
  await v.get('[aria-label="1/5"]').trigger("keydown", { key: "ArrowLeft" });
  expect(v.emitted("update:value")).toEqual([[1], [5]]);
});

test("NumberInput handles a decimal step and clamps an invalid edit on blur", async () => {
  const v = mount(NumberInput, { props: { defaultValue: 0.2, min: 0, max: 1, step: 0.1 } });
  await v.get('[aria-label="Increase"]').trigger("click");
  expect(v.get("input").element.value).toBe("0.3");
  await v.get("input").trigger("focus");
  await v.get("input").setValue("2");
  expect(v.emitted("update:value")).toEqual([[0.3]]);
  await v.get("input").trigger("blur");
  expect(v.emitted("update:value")).toEqual([[0.3], [1]]);
  expect(v.get("input").element.value).toBe("1");
  expect(v.get('button[aria-label="Increase"]').attributes("disabled")).toBeDefined();
});

test("HoverCard opens on focus and Escape returns to trigger", async () => {
  const v = mount(HoverCard, {
    props: { trigger: "Profile" },
    slots: { default: "<button>Follow</button>" },
    attachTo: document.body,
  });
  const trigger = v.get("button");
  await trigger.trigger("focusin");
  expect(v.find(".tg-hover-card-panel").exists()).toBe(true);
  const follow = v.get(".tg-hover-card-panel button");
  (follow.element as HTMLButtonElement).focus();
  await follow.trigger("keydown", { key: "Escape" });
  expect(v.find(".tg-hover-card-panel").exists()).toBe(false);
  expect(document.activeElement).toBe(trigger.element);
});
