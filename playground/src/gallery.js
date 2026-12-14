import { showCode } from "./gallery-code.js";
import { previewElements } from "./preview-elements.js";
import { linkKit, previewKit, updatePreviewLinks } from "./preview-links.js";
import { createRoot } from "react-dom/client";
import { render } from "vue";
import { entries } from "./catalog.js";
import { recipeFor } from "./recipes/index.js";
import { present } from "./demos/presentation.js";
import { setupDirectory } from "./directory.js";
import { setupLayout } from "./gallery-layout.js";
import { enter, followChoices, stop } from "./gallery-motion.js";
import { fillIcons } from "./icons.js";
import { setupMaterial } from "./material.js";
import { setupStage } from "./wallpaper.js";
import lake from "./lake.png?inline";
import "./gallery.css";
import "./source.css";
import "./gallery-motion.css";
import "./demos/browse.css";
import "./demos/features.css";
import "./demos/signals.css";
import "./demos/cues.css";

const $ = (s) => document.querySelector(s);
let kit = previewKit();
const states = new Map(entries.map((item) => [item.id, { ...item.initial }]));
const timers = new Map();
function cancel(id) {
  clearTimeout(timers.get(id));
  timers.delete(id);
}
function reset(item) {
  cancel(item.id);
  const state = { ...item.initial };
  if (recipeFor(item.id, kit) && location.hash === "#" + item.id + "/scene") state.layout = "scene";
  states.set(item.id, state);
}
function changeLayout(item, layout) {
  const ui = states.get(item.id);
  if (layout !== "scene" && ui.layout !== "scene") {
    ui.layout = layout;
    return;
  }
  cancel(item.id);
  const start = item.transient && !item.keepPreviewOnKitChange ? item.initial : ui;
  const next = { ...start, layout };
  if (item.layouts) Object.assign(next, { playing: false, paused: false });
  states.set(item.id, next);
}
function demo(item) {
  const { id } = item;
  const ui = states.get(id);
  const cancelAction = () => cancel(id);
  function schedule(callback, ms) {
    cancelAction();
    timers.set(
      id,
      setTimeout(() => {
        timers.delete(id);
        callback();
      }, ms),
    );
  }
  function set(changes) {
    Object.assign(ui, changes);
    if (current === item && states.get(id) === ui) paint();
  }
  const { v, lib, el, cls, wrap, hint, glyph } = previewElements(kit);
  const C = lib[id];
  const btn = (s, fn) => el("button", { type: "button", ...cls("mini"), onClick: fn }, s);
  const recipe = recipeFor(id, kit);
  if (recipe) $("#hint").textContent = ui.layout === "scene" ? recipe.hint : item.hint;
  function chooseLayout(layout) {
    if (layout === (ui.layout ?? "demo")) return;
    if (layout === "scene" || ui.layout === "scene") location.replace("#" + id + (layout === "scene" ? "/scene" : ""));
    changeLayout(item, layout);
    paint();
    enter(mount);
  }
  const content = present(item, {
    recipe,
    chooseLayout,
    C,
    lake,
    lib,
    v,
    ui,
    el,
    cls,
    wrap,
    hint,
    glyph,
    btn,
    set,
    schedule,
    cancel: cancelAction,
  });
  return wrap("scene scene-" + id, content);
}
const display = $("#preview");
let mount = $("#mount");
const highlight = setupDirectory(choose);
let current,
  root,
  scale = 100;
setupMaterial();
fillIcons();
setupStage($("#backdrop"));
const dismissDrawer = setupLayout();
followChoices();

function paint() {
  const state = states.get(current.id);
  const brightness =
    current.id === "Brightness" ? state.brightness : current.id === "ControlPanel" ? state.settings.brightness : 68;
  const offset = brightness - 68;
  $("#exposure").style.opacity = Math.abs(offset) * 0.009;
  $("#exposure").style.backgroundColor = offset > 0 ? "#ffffff" : "#081933";
  document.body.classList.toggle("dimmed", brightness < 34);
  const tree = demo(current);
  if (kit === "react") {
    root ??= createRoot(mount);
    root.render(tree);
  } else render(tree, mount);
}
function dispose(replace = true) {
  stop(mount);
  if (root) {
    root.unmount();
    root = null;
  } else render(null, mount);
  if (replace) {
    const next = mount.cloneNode(false);
    mount.replaceWith(next);
    mount = next;
  }
}
window.addEventListener("pagehide", (event) => {
  if (event.persisted) return;
  if (current) cancel(current.id);
  dispose(false);
});
function select(path) {
  const [id, mode] = path.split("/");
  const item = entries.find((entry) => entry.id === id) || entries.find((entry) => entry.id === "TabBar");
  if (recipeFor(item.id, kit)) {
    const ui = states.get(item.id);
    const scene = mode === "scene";
    if (scene !== (ui.layout === "scene")) {
      changeLayout(item, scene ? "scene" : (item.initial.layout ?? "demo"));
      if (current === item) {
        paint();
        enter(mount);
      }
    }
  }
  const origin = item.id + (states.get(item.id).layout === "scene" ? "/scene" : "");
  updatePreviewLinks((url) => url.searchParams.set("from", origin));
  if (current === item) return;
  const changing = Boolean(current);
  if (current) {
    dispose();
    if (
      current.transient ||
      timers.has(current.id) ||
      ["Dialog", "Modal", "Sheet", "ImageViewer", "ActionSheet"].includes(current.id)
    )
      reset(current);
  }
  current = item;
  display.dataset.component = item.id;
  $("h1").textContent = item.title;
  $("#identifier").textContent = item.id;
  $("#hint").textContent = item.hint;
  document.title = item.title + " · TideGlass";
  highlight(item.id);
  paint();
  if (changing) {
    enter(mount, 12);
    enter($("header .title"), 6);
    enter($("#hint"), 5);
  }
}
function choose(id) {
  dismissDrawer();
  if (location.hash !== "#" + id) location.hash = id;
  select(id);
}
const kitButtons = document.querySelectorAll("[data-kit]");
function syncKit() {
  linkKit(kit);
  for (const button of kitButtons) button.setAttribute("aria-pressed", String(kit === button.dataset.kit));
}
syncKit();
for (const button of kitButtons) {
  button.onclick = () => {
    if (kit === button.dataset.kit) return;
    dispose();
    if (current.transient && !current.keepPreviewOnKitChange) reset(current);
    kit = button.dataset.kit;
    syncKit();
    paint();
    enter(mount);
  };
}
function zoom(value) {
  scale = Math.max(75, Math.min(175, value));
  display.style.setProperty("--scale", String(scale / 100));
  $("#zoom").textContent = scale + "%";
  $("#smaller").disabled = scale === 75;
  $("#larger").disabled = scale === 175;
}
$("#smaller").onclick = () => zoom(scale - 25);
$("#larger").onclick = () => zoom(scale + 25);
$("#zoom").onclick = () => zoom(100);
$("#reset").onclick = () => {
  reset(current);
  dispose();
  paint();
};
$("#code").onclick = () => showCode(kit, current, states.get(current.id));
window.addEventListener("hashchange", () => select(location.hash.slice(1)));
select(location.hash.slice(1));

$("#guide").onclick = () => showCode(kit);
