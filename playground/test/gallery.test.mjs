import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as tick } from "node:timers/promises";
import { entries, snippet } from "../src/catalog.js";
import { gallery } from "./harness.mjs";

test("every offline demo mounts, changes framework and exposes its matching snippet", async (t) => {
  const { $, check } = gallery(t);
  for (const kit of ["react", "vue"]) {
    const framework = $('[data-kit="' + kit + '"]');
    framework.click();
    assert.equal(framework.getAttribute("aria-pressed"), "true");
    for (const item of entries) {
      const where = kit + " · " + item.id;
      const select = $('#library button[title="' + item.id + '"]');
      select.click();
      await tick();
      check(where);
      const scene = $("#mount .scene-" + item.id);
      assert.ok(scene?.firstElementChild, where + " is empty");
      assert.equal($("h1").textContent, item.title);
      assert.equal(select.getAttribute("aria-current"), "page");
      $("#code").click();
      assert.equal($("#source").open, true);
      assert.equal($("#source code").textContent, snippet(item, kit), where + " code");
      $("#dismiss").click();
      check(where);
    }
  }
});

test("keyboard search ranks exact API names, understands aliases and respects composition", async (t) => {
  const { $, win, check } = gallery(t);
  const input = $("#filter");
  const type = (text) => {
    input.value = text;
    input.dispatchEvent(new win.Event("input"));
  };
  const key = (key, isComposing = false) =>
    win.document.activeElement.dispatchEvent(
      new win.KeyboardEvent("keydown", { key, isComposing, bubbles: true, cancelable: true }),
    );
  key("/");
  assert.equal(win.document.activeElement, input);
  for (const [query, id] of [
    ["日历", "Calendar"],
    ["人脸识别", "FaceFeedback"],
    ["Face ID", "FaceFeedback"],
    ["滑块", "Slider"],
    ["气泡", "Popover"],
    ["分离液滴", "LiquidMerge"],
    ["确认滑块", "SwipeConfirm"],
    ["滚动条", "ScrollIndicator"],
    ["吸管", "ColorPicker"],
    ["命令面板", "CommandPalette"],
    ["Tabs", "Tabs"],
    ["Ｔａｂ Ｂａｒ", "TabBar"],
    ["弹窗", "Dialog"],
    ["liquid-progress", "LiquidProgress"],
    ["Menu", "Menu"],
    ["验证码", "PasscodeInput"],
    ["购物袋", "FlyToTarget"],
    ["语音留言", "VoiceActivity"],
    ["离线地图", "DownloadButton"],
  ]) {
    type(query);
    assert.equal($("#library button")?.title, id, query);
  }
  type("手势");
  assert.match($("#matchCount").textContent, /找到 [1-9]/);
  key("ArrowDown");
  assert.equal(win.document.activeElement, $("#library button"));
  key("End");
  assert.equal(win.document.activeElement, $("#library button:last-child"));
  key("Escape");
  assert.equal(win.document.activeElement, input);
  type("日历");
  key("Enter", true);
  assert.notEqual($("#identifier").textContent, "Calendar");
  key("Enter");
  await tick();
  assert.equal($("#identifier").textContent, "Calendar");
  type("不存在的组件名");
  assert.equal($("#empty").hidden, false);
  key("Escape");
  assert.equal($("#empty").hidden, true);
  assert.equal($("#library button[aria-current]").title, "Calendar");
  assert.equal(win.document.querySelectorAll("#library button").length, entries.length);
  check("search");
});

test("removing and undoing a filtered item preserves the scope and returns to its page", async (t) => {
  const { $, check } = gallery(t);
  for (const kit of ["react", "vue"]) {
    $('[data-kit="' + kit + '"]').click();
    $("#library [title=Carousel]").click();
    $("#reset").click();
    await tick();
    const click = async (selector) => {
      const el = $("#mount " + selector);
      assert.ok(el, kit + " " + selector);
      el.click();
      await tick();
    };
    await click(".tg-filter:last-child");
    await click("[data-page='2']");
    await click('[aria-label="移出收藏 观星坡"]');
    assert.equal($("#mount .tg-pages"), null);
    await click(".tg-undo-action");
    assert.equal($("#mount .tg-filter:last-child").getAttribute("aria-pressed"), "true");
    assert.equal($("#mount [aria-current=page]").getAttribute("data-page"), "2");
    assert.equal($("#mount .tg-carousel-page:not([aria-hidden]) strong").textContent, "观星坡");
    check(kit + " undo");
  }
});

test("shared material is copied once for either framework and survives file navigation", async (t) => {
  const { $, win, check } = gallery(t, "?material=custom&tone=light&optics=ff6b58,13,80,90,10,28,34,82,46,9#GlassText");
  for (const kit of ["react", "vue"]) {
    $('[data-kit="' + kit + '"]').click();
    await tick();
    $("#code").click();
    const source = () => $("#source code").textContent;
    assert.match(source(), /<GlassText/);
    assert.doesNotMatch(source(), /data-tideglass-material/);
    $("#materialTab").click();
    assert.ok(source().includes("@tideglass/" + kit + "/styles.css"));
    assert.ok(source().includes('root.dataset.theme = "light"'));
    assert.ok(source().includes('"--tg-blur", "13px"'));
    assert.ok(source().includes('"--tg-dye", "9%"'));
    assert.ok(source().includes('"--tg-tint", "#ff6b58"'));
    assert.equal(new URL($("#showcase").href).searchParams.get("material"), "custom");
    $("#exampleTab").click();
    assert.match(source(), /<GlassText/);
    $("#dismiss").click();
  }
  $('[data-preset="ios27"]').click();
  assert.equal(win.document.body.dataset.tideglassMaterial, "ios27");
  assert.equal(win.document.body.style.getPropertyValue("--tg-blur"), "");
  assert.equal(new URL($("#showcase").href).searchParams.has("optics"), false);
  $("#library [title=ControlPanel]").click();
  await tick();
  $("#code").click();
  $("#materialTab").click();
  assert.match($("#source code").textContent, /root.dataset.tideglassMaterial = "ios27"/);
  $("#dismiss").click();
  check("material");
});

test("the three global materials keep their optics when renamed, including reset and offline links", (t) => {
  const { $, win, check } = gallery(t, "?material=retired#DynamicIsland");
  const group = $("#presets");
  const choices = Array.from(group.querySelectorAll("button"), (b) => [b.dataset.preset, b.textContent]);
  assert.deepEqual(choices, [
    ["ios18", "自然"],
    ["ios26", "通透"],
    ["ios27", "极致"],
  ]);
  const current = () => group.querySelector('[aria-pressed="true"]').dataset.preset;
  assert.equal(current(), "ios18");
  for (const [id, blur, bend] of [
    ["ios18", "16px", 0.04],
    ["ios26", "3px", 0.46],
    ["ios27", "6px", 0.4],
  ]) {
    group.querySelector('[data-preset="' + id + '"]').click();
    assert.equal(current(), id);
    const style = win.getComputedStyle(win.document.body);
    assert.equal(style.getPropertyValue("--tg-blur").trim(), blur);
    assert.equal(parseFloat(style.getPropertyValue("--tg-bend")), bend);
    assert.equal(style.getPropertyValue("--tg-glint").trim(), "0");
    assert.equal($("#setting-glint").value, "0");
    assert.equal(style.getPropertyValue("--tg-dye").trim(), "0%");
    assert.equal(new URL($("#showcase").href).searchParams.get("material"), id);
  }
  const highlight = $("#setting-glint");
  highlight.value = "65";
  highlight.dispatchEvent(new win.Event("input"));
  assert.equal(highlight.getAttribute("aria-valuetext"), "65%");
  $("#resetMaterial").click();
  assert.equal(highlight.getAttribute("aria-valuetext"), "0%");
  assert.equal(current(), "ios18");
  assert.equal(win.document.body.dataset.tideglassMaterial, "ios18");
  check("material presets");
});
