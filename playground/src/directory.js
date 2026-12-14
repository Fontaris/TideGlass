import { entries, groups } from "./catalog.js";
import { motionNames } from "../../scripts/motion-components.mjs";
import { icon } from "./icons.js";
import { searchIndex } from "./search.js";
import { enter, selection } from "./gallery-motion.js";

export function setupDirectory(choose) {
  const library = document.querySelector("#library");
  const indicate = selection(library);
  const search = document.querySelector("#filter");
  const empty = document.querySelector("#empty");
  const count = document.querySelector("#matchCount");
  const group = new Map();
  const buttons = new Map();
  const sections = groups.map(([name, items]) => {
    const section = document.createElement("section");
    const heading = document.createElement("h2");
    heading.textContent = name;
    section.append(heading);
    for (const { id, title, icon: symbol } of items) {
      group.set(id, name);
      const button = document.createElement("button");
      button.title = id;
      button.setAttribute("aria-label", title);
      button.innerHTML = icon(id, symbol) + "<span>" + title + "<small>" + id + "</small></span>";
      button.onclick = () => choose(id);
      buttons.set(id, button);
    }
    return { section, items };
  });
  const find = searchIndex(entries, (item) =>
    [group.get(item.id), item.hint, item.note, motionNames.includes(item.id) ? "动效 动画 motion animation" : ""].join(
      " ",
    ),
  );
  const kinds = [...document.querySelectorAll("#kinds button")];
  let motionOnly = new URLSearchParams(location.search).get("scope") === "motion";
  for (const button of kinds) {
    const subset = button.dataset.kind === "motion";
    button.querySelector("span").textContent = subset ? motionNames.length : entries.length;
    button.setAttribute("aria-pressed", String(motionOnly === subset));
    button.onclick = () => {
      if (motionOnly === subset) return;
      motionOnly = subset;
      kinds.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      list();
      enter(library, subset ? 9 : -9);
    };
  }
  let visible = [];
  let current;
  function list() {
    const term = search.value.trim();
    const matches = find(term).filter((item) => !motionOnly || motionNames.includes(item.id));
    visible = matches.map((item) => buttons.get(item.id));
    library.toggleAttribute("data-searching", !!term);
    count.textContent = term ? "找到 " + visible.length + " 个组件" : "";
    empty.hidden = visible.length !== 0;
    if (term) library.replaceChildren(...visible);
    else {
      const allowed = new Set(matches);
      const displayed = [];
      for (const { section, items } of sections) {
        const subset = items.filter((item) => allowed.has(item));
        if (!subset.length) continue;
        section.replaceChildren(section.firstElementChild, ...subset.map((i) => buttons.get(i.id)));
        displayed.push(section);
      }
      library.replaceChildren(...displayed);
    }
    library.scrollTop = 0;
    if (!term && current?.isConnected) current.scrollIntoView({ block: "nearest" });
  }
  function highlight(id) {
    current?.removeAttribute("aria-current");
    current = buttons.get(id);
    current.setAttribute("aria-current", "page");
    if (current.isConnected) current.scrollIntoView({ block: "nearest" });
    indicate(current);
  }
  function clear() {
    search.value = "";
    list();
    search.focus();
  }
  const composing = (event) => event.isComposing || event.ctrlKey || event.metaKey || event.altKey;
  search.oninput = list;
  search.onkeydown = (event) => {
    if (composing(event)) return;
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      clear();
    } else if (event.key === "Enter") {
      event.preventDefault();
      visible[0]?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      visible.at(event.key === "ArrowDown" ? 0 : -1)?.focus();
    }
  };
  library.onkeydown = (event) => {
    if (composing(event)) return;
    const index = visible.indexOf(event.target);
    if (index < 0) return;
    const targets = {
      Home: visible[0],
      End: visible.at(-1),
      Escape: search,
      ArrowUp: visible[index - 1] || search,
      ArrowDown: visible[index + 1] || search,
    };
    if (Object.hasOwn(targets, event.key)) {
      event.preventDefault();
      targets[event.key].focus();
    }
  };
  empty.querySelector("button").onclick = clear;
  list();
  return highlight;
}
