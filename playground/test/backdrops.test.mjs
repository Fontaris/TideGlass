import assert from "node:assert/strict";
import test from "node:test";
import { actions, gallery } from "./harness.mjs";
import { prepareImage } from "../src/backdrops/local-image.js";

test("backgrounds change in place and keep the framework, glass, focus and zoom", async (t) => {
  const view = gallery(t, "?kit=vue&material=ios27&tone=light&backdrop=coast#TabBar");
  const { $, win } = view;
  const { click, render } = actions(view);
  await render();
  const tabs = $("#mount .lg-tab-bar");
  assert.ok(tabs);
  await click("#larger");
  const cycle = (key, extra = {}) =>
    $("#changeBackground").dispatchEvent(new win.KeyboardEvent("keydown", { key, ...extra }));
  cycle("ArrowLeft");
  assert.equal($("#changeBackground span").textContent, "山湖");
  cycle("ArrowLeft");
  assert.equal($("#changeBackground span").textContent, "墨蓝");
  cycle("ArrowRight", { altKey: true });
  assert.equal($("#changeBackground span").textContent, "墨蓝");
  cycle("ArrowRight");
  cycle("ArrowRight");
  assert.equal($("#wallpapers").open, false);
  await click("#changeBackground");
  assert.equal($("#wallpapers [aria-pressed=true]").dataset.scene, "coast");
  const choices = [...win.document.querySelectorAll("#wallpapers [data-scene]")];
  assert.deepEqual(
    choices.map((button) => button.dataset.scene),
    ["lake", "coast", "forest", "dunes", "harbor", "aurora", "coral", "ink", "local"],
  );
  for (const option of choices.slice(0, -1)) {
    if (!$("#wallpapers").open) await click("#changeBackground");
    await click(option);
    assert.equal($("#wallpapers").open, false);
    assert.equal(win.document.activeElement, $("#changeBackground"));
    assert.equal(option.getAttribute("aria-pressed"), "true");
    assert.equal($("#drift").hidden, true, "honor reduced motion");
    assert.equal(win.document.querySelectorAll("#backdrop [data-tideglass-backdrop]").length, 1);
    assert.equal($("#mount .lg-tab-bar"), tabs);
    assert.equal($("#zoom").textContent, "125%");
    assert.equal(win.document.body.dataset.tideglassMaterial, "ios27");
    assert.equal(win.location.hash, "#TabBar");
    assert.deepEqual(Object.fromEntries(new URL($("#showcase").href).searchParams), {
      kit: "vue",
      material: "ios27",
      backdrop: option.dataset.scene,
      from: "TabBar",
      tone: "light",
    });
  }
});

test("an unavailable local picture falls back to lake and a rejected file leaves the backdrop intact", async (t) => {
  const view = gallery(t, "?backdrop=local#Glass");
  const { $, win } = view;
  const { click, render } = actions(view);
  await click("#changeBackground");
  const original = $("#backdrop img");
  const input = $("#wallpapers input");
  Object.defineProperty(input, "files", {
    value: [new win.File(["X"], "my-picture.txt", { type: "text/plain" })],
  });
  input.dispatchEvent(new win.Event("change"));
  await render();
  assert.match($("#wallpapers [role=status]").textContent, /PNG/);
  assert.equal($("#wallpapers [aria-pressed=true]").dataset.scene, "lake");
  assert.equal($("#backdrop img"), original);
  assert.equal($("#wallpapers").open, true);
  assert.equal(new URL($("#showcase").href).searchParams.get("backdrop"), "lake");
  await click(".wp-heading button");
  assert.equal($("#changeBackground").getAttribute("aria-expanded"), "false");
});

test("local background import decodes only supported raster formats", async () => {
  for (const type of ["text/plain", "image/svg+xml", "application/octet-stream", "image/gif"]) {
    await assert.rejects(prepareImage({ type }), /PNG/);
  }
});
