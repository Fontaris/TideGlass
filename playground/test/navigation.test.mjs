import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate as tick } from "node:timers/promises";
import { gallery } from "./harness.mjs";

test("a mobile drawer keeps its exit visible, cancels a stale close and returns keyboard focus", async (t) => {
  const running = new Map();
  const { $, win, check } = gallery(t, "#Combobox", (win) => {
    const media = win.matchMedia;
    win.matchMedia = (query) => ({
      ...media(query),
      matches: query === "(max-width: 800px)",
    });
    win.Element.prototype.animate = function (frames) {
      const node = this;
      const motion = {
        frames,
        cancel() {
          running.delete(node);
        },
        finish() {
          this.onfinish?.();
        },
      };
      running.set(node, motion);
      return motion;
    };
  });
  const sidebar = $("#sidebar"),
    toggle = $("#expand");
  assert.equal(sidebar.hidden, true);
  toggle.click();
  assert.equal($("main").inert, true);
  assert.equal(win.document.activeElement, $("#collapse"));
  running.get(sidebar).finish();
  $("#collapse").click();
  const closing = running.get(sidebar);
  assert.equal(closing.frames.at(-1).opacity, 0);
  assert.equal(sidebar.hidden, false);
  assert.equal(sidebar.inert, true);
  assert.equal(win.document.activeElement, toggle);
  toggle.click();
  closing.finish();
  assert.equal(sidebar.hidden, false);
  assert.equal(sidebar.inert, false);
  $("#library button[title=Ripple]").click();
  await tick();
  assert.equal(running.get($("#mount")).frames.at(-1).opacity, 1);
  assert.equal($("#library [aria-current] .selection-plate").parentElement.title, "Ripple");
  assert.equal($("main").inert, false);
  running.get(sidebar).finish();
  running.get($(".scrim")).finish();
  assert.equal(sidebar.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal($(".scrim").hidden, true);
  check("mobile drawer");
});

test("reduced motion skips pending exits and preserves independent layout settings", (t) => {
  const { $, win, check } = gallery(t, "#Sidebar");
  $("#collapse").click();
  assert.equal($("#sidebar").hidden, true);
  $("#tune").click();
  $("#focus").click();
  assert.equal($("#material").hidden, true);
  $("#restore").click();
  assert.equal($("#material").hidden, false);
  assert.equal($("#sidebar").hidden, true);
  $("#hideTune").click();
  win.document.body.dispatchEvent(new win.KeyboardEvent("keydown", { key: "/", bubbles: true }));
  assert.equal(win.document.activeElement, $("#filter"));
  assert.equal($("#sidebar").hidden, false);
  assert.equal($("[data-leaving]"), null);
  check("reduced motion");
});
