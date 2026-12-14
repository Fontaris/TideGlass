import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { expect, test } from "vitest";
import { Sidebar, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../src";
import { watchSidebarSelection } from "@tideglass/core/sidebar";
import { selectionOrigin } from "@tideglass/motion/selection";

test("keyboard movement, controlled changes and cancellation keep selection separate from focus", async () => {
  const wrapper = mount(Sidebar, {
    attachTo: document.body,
    props: { value: "photos" },
    slots: {
      default: () =>
        h(SidebarMenu, () =>
          ["photos", "saved", "messages"].map((value) =>
            h(SidebarMenuItem, { key: value }, () => h(SidebarMenuButton, { value }, () => value)),
          ),
        ),
    },
  });
  const rows = wrapper.findAll("button");
  const focus = (index: number) => expect(document.activeElement).toBe(rows[index]!.element);
  const selected = () => wrapper.get('[aria-current="page"]').text();
  rows[0]!.element.focus();
  await rows[0]!.trigger("keydown", { key: "ArrowDown" });
  focus(1);
  expect(selected()).toBe("photos");
  await rows[1]!.trigger("click");
  expect(wrapper.emitted("update:value")).toEqual([["saved"]]);
  expect(selected()).toBe("photos");
  await wrapper.setProps({ value: "saved" });
  await nextTick();
  expect(selected()).toBe("saved");
  await rows[1]!.trigger("keydown", { key: "End" });
  focus(2);
  rows[2]!.element.addEventListener("keydown", (e) => e.preventDefault(), { once: true });
  await rows[2]!.trigger("keydown", { key: "Home" });
  focus(2);
  await rows[2]!.trigger("keydown", { key: "Home" });
  focus(0);
});

test("selection movement accounts for zoom and limits the travel after a large scroll", () => {
  const from = { x: 40, y: 64, width: 224, height: 48 };
  expect(selectionOrigin(from, { ...from, y: 128 }, 400, 2)).toEqual({
    transform: "translate(0px,-32px) scale(1,1)",
  });
  expect(selectionOrigin(from, { ...from, y: 700 }, 400)).toEqual({
    transform: "translateY(-16px)",
    opacity: 0.2,
  });
});

test("the CSS selection fallback stays scoped to the mounted panel", () => {
  const panel = document.createElement("aside");
  Object.defineProperty(panel, "animate", { value: undefined });
  const stop = watchSidebarSelection(panel);
  expect(panel.hasAttribute("data-lg-sidebar-fade")).toBe(true);
  stop();
  expect(panel.hasAttribute("data-lg-sidebar-fade")).toBe(false);
});
