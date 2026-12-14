import { fillIcons } from "./icons.js";
import { followChoices, reveal } from "./gallery-motion.js";
import { setupMaterial } from "./material.js";
import { previewKit, linkKit } from "./preview-links.js";
import { transientGlass } from "./studio-surface.js";
import tools from "./studio-tools.html?raw";
import { setupStage } from "./wallpaper.js";
import "./studio-page.css";

const $ = (selector) => document.querySelector(selector);

function setupTuning(kit) {
  const trigger = $("#tune");
  const panel = $("#material");
  const lens = transientGlass(panel);
  const open = () => trigger.getAttribute("aria-expanded") === "true";
  function toggle(show, restore = true) {
    if (open() === show) return;
    trigger.setAttribute("aria-expanded", String(show));
    reveal(panel, show);
    if (show) {
      lens.show(kit);
      panel.querySelector(".material-fields").scrollTop = 0;
      $("#hideTune").focus({ preventScroll: true });
    } else {
      lens.hide();
      if (restore) trigger.focus({ preventScroll: true });
    }
  }
  trigger.onclick = () => toggle(!open());
  $("#hideTune").onclick = () => toggle(false);
  function outside(event) {
    if (open() && !panel.contains(event.target) && !trigger.contains(event.target)) toggle(false, false);
  }
  document.addEventListener("pointerdown", outside);
  document.addEventListener("focusin", outside);
  document.addEventListener("keydown", (event) => {
    if (open() && event.key === "Escape" && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      toggle(false);
    }
  });
}

export function setupStudioPage() {
  const header = $(".studio-header");
  const replay = $("#replay");
  header.insertAdjacentHTML(
    "afterbegin",
    '<a id="gallery" data-preview href="./index.html" aria-label="返回组件预览" title="返回组件预览" data-icon="back">返回</a>',
  );
  if (replay) replay.insertAdjacentHTML("beforebegin", tools);
  else header.insertAdjacentHTML("beforeend", tools);
  const kit = previewKit();
  const query = new URLSearchParams(location.search);
  const origin = query.get("from");
  if (origin && /^[A-Za-z][A-Za-z0-9]*(\/scene)?$/.test(origin)) $("#gallery").hash = origin;
  linkKit(kit);
  setupMaterial();
  setupStage($("#paper"));
  fillIcons();
  followChoices();
  setupTuning(kit);
  if (replay && query.get("clean") === "1") {
    for (const tool of [replay, $("#backgroundTools"), $("#tune"), $("#gallery")]) tool.hidden = true;
  }
  return kit;
}
