import { enter, reflow, reveal } from "./gallery-motion.js";

const $ = (selector) => document.querySelector(selector);

export function setupLayout() {
  const compact = matchMedia("(max-width: 800px)");
  const rail = matchMedia("(min-width: 801px) and (max-width: 1150px)");
  const sidebar = $("#sidebar");
  const material = $("#material");
  const expand = $("#expand");
  const main = $("main");
  let collapsed = false;
  let opened = false;
  let focused = false;
  let tuning = false;

  function viewport(animate = true) {
    const drawer = compact.matches && opened && !focused;
    const visible = !focused && (compact.matches ? drawer : !collapsed);
    const update = () => {
      reveal(sidebar, visible, animate);
      reveal($(".scrim"), drawer, animate);
      reveal(material, tuning && !focused, animate);
      main.inert = drawer;
      expand.hidden = visible && !compact.matches;
      expand.setAttribute("aria-expanded", String(visible));
      $("#tune").setAttribute("aria-expanded", String(tuning && !focused));
      document.body.classList.toggle("tuning", tuning && !focused);
      document.body.classList.toggle("solo", focused);
      $("#restore").hidden = !focused;
    };
    if (animate) reflow(update);
    else update();
  }

  function menu(show, search = false) {
    if (show && rail.matches && tuning) tuning = false;
    if (compact.matches) opened = show;
    else collapsed = !show;
    viewport();
    const target = show ? (compact.matches && !search ? $("#collapse") : $("#filter")) : expand;
    target.focus({ preventScroll: true });
    if (show) $("#library [aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  function focusMode(value) {
    focused = value;
    viewport();
    const target = $(focused ? "#restore" : "#focus");
    target.focus({ preventScroll: true });
    enter(focused ? target : $("header"));
    if (!focused) enter($(".bottom"));
  }

  function tune(show) {
    tuning = show;
    viewport();
    if (!show) $("#tune").focus({ preventScroll: true });
    if (rail.matches) $("#library [aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  $("#collapse").onclick = $(".scrim").onclick = () => menu(false);
  expand.onclick = () => menu(true);
  $("#focus").onclick = () => focusMode(true);
  $("#restore").onclick = () => focusMode(false);
  $("#tune").onclick = () => tune(!tuning);
  $("#hideTune").onclick = () => tune(false);
  compact.addEventListener("change", () => {
    const hadFocus = sidebar.contains(document.activeElement);
    opened = false;
    viewport(false);
    if (!focused && sidebar.inert && hadFocus) expand.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.isComposing ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      document.querySelector("dialog[open]")
    )
      return;
    if (event.key === "Escape") {
      if (event.target.closest?.('[role="menu"]') || document.querySelector('.lg-menu [aria-expanded="true"]')) return;
      if (focused) focusMode(false);
      else if (compact.matches && opened) menu(false);
      else if (tuning) tune(false);
    }
    if (event.key === "/" && !event.target.closest?.("input, textarea, [contenteditable]") && !focused) {
      event.preventDefault();
      menu(true, true);
    }
  });
  viewport(false);
  return () => {
    if (compact.matches && opened) menu(false);
  };
}
