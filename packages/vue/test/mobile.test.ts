import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { test, vi, expect, afterEach } from "vitest";
import { MusicPlayer, MediaScrubber, SwipeActions, ActionSheet, DynamicIsland, ImageViewer, ContextMenu } from "../src";
afterEach(() => vi.restoreAllMocks());
test("island opens on first tap and closes on escape", async () => {
  const v = mount(DynamicIsland, { props: { label: "Timer" } });
  await v.get("button").trigger("click");
  await v.get("button").trigger("keydown", { key: "Escape" });
  expect(v.emitted("openChange")).toEqual([[true], [false]]);
  v.unmount();
});
test("swipe actions have a keyboard alternative", async () => {
  const v = mount(SwipeActions);
  await v.get('[aria-label="更多操作"]').trigger("click");
  await v.get(".tg-remove").trigger("click");
  expect(v.emitted("delete")).toHaveLength(1);
  v.unmount();
});
test("time axis handles unknown duration and input", async () => {
  const v = mount(MediaScrubber, { props: { value: 50, duration: 0 } });
  expect(v.get("input").element.disabled).toBe(true);
  const lens = v.get<HTMLElement>(".tg-seek-thumb[data-tg-lens]").element;
  expect(lens.style.insetInlineStart).toBe("0%");
  await v.setProps({ duration: 70 });
  expect(parseFloat(lens.style.insetInlineStart)).toBeCloseTo(5000 / 70);
  await v.get("input").setValue("25");
  expect(v.emitted("seek")).toEqual([[25]]);
  v.unmount();
});
test("player updates the media source and handles empty playlists", async () => {
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  const v = mount(MusicPlayer, {
    props: {
      tracks: [
        { src: "a.wav", title: "a" },
        { src: "b.wav", title: "b" },
      ],
    },
  });
  await nextTick();
  expect(v.get("audio").attributes("src")).toBe("a.wav");
  await v.get('[aria-label="下一首"]').trigger("click");
  expect(v.get("audio").attributes("src")).toBe("b.wav");
  await v.setProps({ tracks: [] });
  expect(v.text()).toContain("暂无曲目");
  v.unmount();
});
test("viewer supports both model bindings", async () => {
  const v = mount(ImageViewer, {
    props: {
      open: true,
      images: [
        { src: "a", alt: "A" },
        { src: "b", alt: "B" },
      ],
    },
  });
  await nextTick();
  expect(v.get("dialog").element.open).toBe(true);
  await v.get('[aria-label="下一张"]').trigger("click");
  expect(v.emitted("update:index")).toEqual([[1]]);
  await v.get('[aria-label="关闭"]').trigger("click");
  expect(v.emitted("update:open")).toEqual([[false]]);
  v.unmount();
});
test("action sheet selection dismisses it", async () => {
  const save = vi.fn();
  const v = mount(ActionSheet, {
    props: { open: true, title: "Draft", actions: [{ label: "Save", onSelect: save }] },
    attachTo: document.body,
  });
  await nextTick();
  const button = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Save");
  button!.click();
  expect(save).toHaveBeenCalledOnce();
  expect(v.emitted("update:open")).toEqual([[false]]);
  v.unmount();
});
test("menu opens from keyboard", async () => {
  const v = mount(ContextMenu, {
    props: { "aria-label": "actions", items: [{ label: "save" }] },
    attrs: { tabindex: 0 },
  });
  await v.trigger("keydown", { shiftKey: true, key: "F10" });
  await nextTick();
  expect(v.emitted("openChange")).toEqual([[true]]);
  v.unmount();
});
