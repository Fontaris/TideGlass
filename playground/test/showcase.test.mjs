import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { actions, gallery, offline, simulationClock } from "./harness.mjs";

const page = await readFile(new URL("../dist/showcase.html", import.meta.url), "utf8");

test("the offline gallery passes background, material and framework to the showcase", async (t) => {
  const view = gallery(t, "?kit=vue&material=ios27&backdrop=lake&tone=light#Ripple");
  const { $ } = view;
  const { render, click } = actions(view);
  await render();
  assert.equal($('[data-kit="vue"]').getAttribute("aria-pressed"), "true");
  const link = () => new URL($("#showcase").href);
  assert.equal(link().pathname, "/tideglass/showcase.html");
  assert.deepEqual(Object.fromEntries(link().searchParams), {
    kit: "vue",
    material: "ios27",
    backdrop: "lake",
    tone: "light",
    from: "Ripple",
  });
  await click('[data-kit="react"]');
  assert.equal(link().searchParams.get("kit"), "react");
  assert.equal(link().searchParams.get("material"), "ios27");
});

for (const kit of ["react", "vue"]) {
  test(kit + " · replay, interrupt and revisit the six offline scenes", async (t) => {
    const view = offline(t, page, "showcase.html?kit=" + kit + "&material=ios26&backdrop=lake#water");
    const { $, win } = view;
    const { click, render } = actions(view);
    const advance = simulationClock(win, render);
    await render();
    const paper = $("#paper");
    const go = async (id) => {
      win.location.hash = id;
      await render();
      assert.equal(win.document.querySelectorAll("#stage > section").length, 1);
      assert.equal($("#stage > section").dataset.scene, id);
      assert.equal($("#paper"), paper);
      assert.equal(win.document.body.dataset.tideglassMaterial, "ios26");
    };
    const link = new URL($("#gallery").href);
    assert.equal(link.searchParams.get("kit"), kit);
    assert.equal(link.searchParams.get("material"), "ios26");
    assert.equal(link.searchParams.get("backdrop"), "lake");
    const water = $("#stage > section");
    await click("#changeBackground");
    await click('#wallpapers [data-scene="forest"]');
    assert.equal(new URL($("#gallery").href).searchParams.get("backdrop"), "forest");
    assert.equal($("#stage > section"), water);
    assert.equal(water.hasAttribute("aria-pressed"), false);
    assert.equal($("#paper [data-tideglass-backdrop]").localName, "img");
    await click(".tg-ripple");
    assert.equal($(".tg-merge").getAttribute("aria-valuenow"), "0");
    await click("#replay");
    assert.equal($(".tg-merge").getAttribute("aria-valuenow"), "100");

    await click(win.document.querySelectorAll("#rail .lg-tab")[1]);
    await render();
    assert.equal(win.location.hash, "#wake");
    await click("[data-clear]");
    assert.ok($(".tg-notice-empty"));
    await go("controls");
    await advance(2200);
    assert.equal($(".tg-face"), null);
    await click(".tg-launch");
    assert.equal($(".tg-bubble").hidden, false);
    await click(".tg-bubble .lg-switch");
    assert.equal($(".tg-bubble .lg-switch").getAttribute("aria-checked"), "true");

    await go("sound");
    assert.equal($(".tg-bubble"), null);
    await click(".tg-play");
    assert.equal($(".tg-play").getAttribute("aria-label"), "暂停");
    await click('[aria-label="下一首"]');
    assert.equal($(".tg-track-info strong").textContent, "云层之上");
    await go("chat");
    assert.ok($(".tg-record-button"));
    await go("trip");
    assert.ok($(".trip-state"));
    await go("wake");
    await click("[data-clear]");
    await advance(560);
    assert.ok($('.tg-face[data-state="scanning"]'));
    await advance(1240);
    assert.ok($('.tg-face[data-state="success"]'));
    await click("#replay");
    assert.ok($(".tg-open-notice"));
    assert.equal($(".tg-face"), null);
  });
}
