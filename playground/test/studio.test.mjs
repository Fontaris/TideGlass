import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { actions, gallery, offline } from "./harness.mjs";

const page = (name) => readFile(new URL("../dist/" + name + ".html", import.meta.url), "utf8");
const about = await page("about");
const showcase = await page("showcase");

test("the install guide and code dialog mount one live glass surface and release it on close", async (t) => {
  const copied = [];
  const view = gallery(t, "?material=ios26&tone=light#Switch", (win) => {
    win.navigator.clipboard = { writeText: async (value) => copied.push(value) };
  });
  const { $, win } = view;
  const { click } = actions(view);
  for (const kit of ["react", "vue"]) {
    await click('[data-kit="' + kit + '"]');
    await click("#guide");
    const lens = $("#source .studio-lens .lg-glass");
    assert.ok(lens);
    assert.equal(lens.closest("[data-tideglass-material]"), win.document.body);
    assert.match($("#sourceTitle").textContent, /接入指南/);
    const command = $("#source code").textContent;
    assert.ok(command.startsWith("npm install ./tideglass-" + kit + "-"));
    await click("#copy");
    assert.equal(copied.at(-1), command);
    await click("#materialTab");
    assert.ok($("#source code").textContent.includes("@tideglass/" + kit + "/styles.css"));
    assert.equal($("#source .lg-glass"), lens);
    await click("#dismiss");
    assert.equal($("#source .lg-glass"), null);
    await click("#code");
    assert.equal(win.document.querySelectorAll("#source .lg-glass").length, 1);
    assert.match($("#source code").textContent, /<Switch/);
    await click("#dismiss");
    assert.equal($("#source .lg-glass"), null);
  }
});

for (const [name, html, kit] of [
  ["about", about, "react"],
  ["showcase", showcase, "vue"],
]) {
  test(name + " shares the gallery controls and returns to the same scene with the edited material", async (t) => {
    const start = gallery(t, "?kit=" + kit + "&material=ios26&tone=dark&backdrop=forest#FlyToTarget/scene");
    await actions(start).render();
    const destination = new URL(start.$("#" + name).href);
    assert.equal(destination.searchParams.get("from"), "FlyToTarget/scene");
    const view = offline(t, html, name + ".html" + destination.search);
    const { $, win } = view;
    const { click, render } = actions(view);
    await render();
    const target = () => new URL($("#gallery").href);
    const sample = name === "about" ? "article .lg-glass" : "#stage > section";
    const original = $(sample);
    assert.ok(original);
    assert.equal($("#gallery").textContent.trim(), "返回");
    assert.equal($("#tune").textContent.trim(), "材质");
    assert.equal(target().hash, "#FlyToTarget/scene");
    assert.equal(target().searchParams.get("kit"), kit);
    assert.equal(target().searchParams.get("backdrop"), "forest");
    await click("#tune");
    assert.equal($("#material").hidden, false);
    assert.ok($("#material .studio-lens .lg-glass"));
    assert.equal($("#tune").getAttribute("aria-expanded"), "true");
    assert.equal(win.document.querySelectorAll("#ranges input").length, 9);
    assert.equal($("#showSample"), null);
    assert.equal($("#setting-glint").value, "0");
    await click('[data-preset="ios27"]');
    await click('[data-mode="light"]');
    assert.equal(win.document.body.dataset.tideglassMaterial, "ios27");
    assert.equal(win.document.body.dataset.theme, "light");
    const input = $("#setting-blur");
    input.value = "11";
    input.dispatchEvent(new win.Event("input"));
    await render();
    assert.equal(win.document.body.style.getPropertyValue("--tg-blur"), "11px");
    assert.equal(target().searchParams.get("material"), "custom");
    assert.match(target().searchParams.get("optics"), /^508cff,11,/);
    assert.equal(target().searchParams.get("tone"), "light");
    win.document.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape" }));
    await render();
    assert.equal(win.document.activeElement, $("#tune"));
    assert.equal($("#material").hidden, true);
    assert.equal($("#material .lg-glass"), null);
    await click("#tune");
    await click("#resetMaterial");
    await click("#hideTune");
    assert.equal(target().searchParams.has("optics"), false);
    assert.equal(target().searchParams.get("material"), "ios18");
    assert.equal(target().hash, "#FlyToTarget/scene");
    assert.equal($(sample), original, "changing glass must not reset the live scene");
  });
}

test("about keeps a local portrait offline, supports copying contacts and falls back to manual selection", async (t) => {
  let copied;
  const view = offline(t, about, "about.html?kit=vue&from=https://example.org", (win) => {
    Object.defineProperty(win.navigator, "onLine", { value: false });
    win.navigator.clipboard = {
      writeText: async (value) => {
        copied = value;
      },
    };
  });
  const { $, win } = view;
  const { click } = actions(view);
  assert.ok($("article .lg-glass"));
  assert.equal($("#project").textContent.trim(), "TideGlass");
  assert.equal($("#developer").textContent, "fontaris");
  assert.equal($("#avatar").src.startsWith("data:image/jpeg"), true);
  assert.equal(new URL($("#gallery").href).hash, "");
  assert.equal($("#email").href, "mailto:" + $("#email").textContent);
  await click("#qq + button");
  assert.equal(copied, $("#qq").textContent);
  await click("#email + button");
  assert.equal(copied, $("#email").textContent);
  win.navigator.clipboard = undefined;
  await click("#qq + button");
  assert.equal(win.getSelection().toString(), $("#qq").textContent);
});

test("only the about page requests the QQ portrait and keeps the fallback until it loads", async (t) => {
  const images = [];
  const track = (win) => {
    const Original = win.Image;
    win.Image = function (...args) {
      const image = new Original(...args);
      images.push(image);
      return image;
    };
  };
  const qq = () => images.filter((image) => image.src.startsWith("https://q1.qlogo.cn/"));
  gallery(t, "", track);
  offline(t, showcase, "showcase.html", track);
  assert.equal(qq().length, 0);
  const { $, win } = offline(t, about, "about.html", track);
  assert.equal(qq().length, 1);
  const [portrait] = qq();
  assert.equal(new URL(portrait.src).searchParams.get("nk"), $("#qq").textContent);
  assert.equal(portrait.referrerPolicy, "no-referrer");
  const backup = $("#avatar");
  portrait.dispatchEvent(new win.Event("error"));
  assert.equal($("#avatar"), backup);
  assert.notEqual(backup, portrait);
  portrait.dispatchEvent(new win.Event("load"));
  assert.equal($("#avatar"), portrait);
});

const license = (await readFile(new URL("../../LICENSE", import.meta.url), "utf8")).trim();

for (const kit of ["react", "vue"]) {
  test(kit + " links to the repository and shows the bundled MIT license in a glass dialog", async (t) => {
    const view = offline(t, about, "about.html?kit=" + kit + "&material=ios27&tone=dark");
    const { $, win } = view;
    const { click } = actions(view);
    assert.equal($("#repository").href, "https://github.com/Fontaris/TideGlass");
    assert.equal($("#repository").target, "_blank");
    assert.ok($("#repository").relList.contains("noopener"));
    assert.equal($("#license .lg-glass"), null);
    await click("#license-trigger");
    assert.ok($("#license").open);
    const paragraphs = Array.from(win.document.querySelectorAll("#license-text p"), (p) => p.textContent);
    assert.equal(paragraphs.join("\n\n").replaceAll("\r", ""), license.replaceAll("\r", ""));
    assert.equal($("#license .lg-glass").closest("[data-tideglass-material]"), win.document.body);
    await click("#license-dismiss");
    assert.equal($("#license").open, false);
    assert.equal($("#license .lg-glass"), null);
    assert.ok($("article .lg-glass"));
  });
}
