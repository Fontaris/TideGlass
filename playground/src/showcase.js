import { createRoot } from "react-dom/client";
import { render } from "vue";
import { previewElements } from "./preview-elements.js";
import { setupStudioPage } from "./studio-page.js";
import { chapters } from "./showcase/chapters";
import "./showcase/layout.css";
import "./showcase/scenes.css";
import "./showcase/responsive.css";

const $ = (name) => document.getElementById(name);
const kit = setupStudioPage();
const ui = previewElements(kit);
const { el, glyph, lib } = ui;
const items = chapters.map(({ id, label, path }) => ({ value: id, label, icon: glyph(id, path) }));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function renderer(host) {
  if (ui.v) return { draw: (node) => render(node, host), dispose: () => render(null, host) };
  const root = createRoot(host);
  return { draw: (node) => root.render(node), dispose: () => root.unmount() };
}

const rail = renderer($("rail"));
let current, outgoing;
function choose(id) {
  if (id !== current?.id) location.hash = id;
}
function show(reset = false) {
  const chapter = chapters.find(({ id }) => id === location.hash.slice(1)) ?? chapters[0];
  if (!reset && current?.id === chapter.id) return;
  outgoing?.dispose();
  outgoing = current;
  const from = chapters.findIndex(({ id }) => id === current?.id);
  const direction = from > chapters.indexOf(chapter) ? -1 : 1;
  if (outgoing) {
    outgoing.stop();
    outgoing.host.inert = true;
    outgoing.host.classList.add("leaving");
    const last = outgoing;
    if (reduced.matches) last.dispose();
    else setTimeout(last.dispose, 260);
  }
  const host = document.createElement("section");
  host.dataset.scene = chapter.id;
  host.setAttribute("aria-label", chapter.label);
  $("stage").style.setProperty("--direction", direction);
  $("stage").append(host);
  $("stage").scrollTop = 0;
  const view = renderer(host);
  const timers = new Set();
  let stopped = false;
  function stop() {
    stopped = true;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
  function dispose() {
    if (!host.isConnected) return;
    stop();
    view.dispose();
    host.remove();
  }
  function after(ms, callback) {
    if (stopped) return;
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!stopped) callback();
    }, ms);
    timers.add(timer);
  }
  const draw = chapter.create({
    ...ui,
    after,
    refresh: () => {
      if (!stopped) view.draw(draw());
    },
  });
  current = { id: chapter.id, host, dispose, stop };
  view.draw(draw());
  rail.draw(el(lib.TabBar, { items, value: chapter.id, onValueChange: choose, "aria-label": "切换动效场景" }));
  document.title = chapter.label + " · TideGlass 动效演示";
}
$("replay").onclick = () => show(true);
window.addEventListener("hashchange", () => show());
window.addEventListener("pagehide", (event) => {
  if (event.persisted) return;
  outgoing?.dispose();
  current?.dispose();
  rail.dispose();
});
show();
