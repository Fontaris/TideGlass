import { selectionOrigin } from "@tideglass/motion/selection";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(.2,.8,.22,1)";
const settle = "cubic-bezier(.24,.93,.3,1.1)";
const active = new Map();

export function stop(node) {
  const effect = active.get(node);
  if (!effect) return;
  effect.onfinish = null;
  effect.cancel();
  active.delete(node);
}

function play(node, frames, duration, easing = ease, finish) {
  stop(node);
  if (reduced.matches || !node.animate) {
    finish?.();
    return;
  }
  const effect = node.animate(frames, { duration, easing, fill: "both" });
  active.set(node, effect);
  effect.oncancel = () => {
    if (active.get(node) === effect) active.delete(node);
  };
  effect.onfinish = () => {
    active.delete(node);
    finish?.();
    effect.cancel();
  };
}

reduced.addEventListener("change", () => {
  if (reduced.matches) for (const motion of active.values()) motion.finish();
});

export function reveal(panel, open, animate = true) {
  const leaving = panel.hasAttribute("data-leaving");
  if (animate && open === (!panel.hidden && !leaving)) return;
  const running = active.has(panel);
  const start = running && getComputedStyle(panel);
  const hidden = {
    opacity: 0,
    transform: getComputedStyle(panel).getPropertyValue("--away").trim() || "none",
  };
  const shown = { opacity: 1, transform: "none" };
  const from = start ? { opacity: start.opacity, transform: start.transform } : open ? hidden : shown;
  stop(panel);
  panel.inert = !open;
  const done = () => {
    panel.hidden = !open;
    panel.removeAttribute("data-leaving");
  };
  if (!animate || reduced.matches || !panel.animate) return done();
  panel.hidden = false;
  panel.toggleAttribute("data-leaving", !open);
  play(panel, [from, open ? shown : hidden], open ? 330 : 245, open ? settle : ease, done);
}

export function reflow(update) {
  if (reduced.matches || !Element.prototype.animate) return update();
  const pieces = Array.from(document.querySelectorAll("#preview, header .title, main > .bottom"));
  const before = pieces.map((node) => node.getBoundingClientRect());
  pieces.forEach(stop);
  update();
  const after = pieces.map((node) => node.getBoundingClientRect());
  pieces.forEach((node, i) => {
    const a = before[i],
      b = after[i];
    if (!a.width || !b.width) return;
    const x = a.left - b.left + (a.width - b.width) / 2;
    const y = a.top - b.top + (a.height - b.height) / 2;
    if (Math.abs(x) + Math.abs(y) < 1) return;
    play(node, [{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], 345, settle);
  });
}

export function enter(node, distance = 8) {
  play(
    node,
    [
      { opacity: 0.2, transform: "translateY(" + distance + "px)" },
      { opacity: 1, transform: "none" },
    ],
    225,
  );
}

export function selection(group) {
  const plate = document.createElement("em");
  plate.className = "selection-plate";
  plate.setAttribute("aria-hidden", "true");
  return (target) => {
    if (target === plate.parentElement) return;
    const before = plate.getBoundingClientRect();
    stop(plate);
    if (!target) return plate.remove();
    target.append(plate);
    if (!before.width || reduced.matches || !group.contains(target)) return;
    const after = plate.getBoundingClientRect();
    if (!after.width) return;
    const origin = selectionOrigin(before, after, group.clientHeight);
    play(plate, [origin, { opacity: 1, transform: "none" }], 285, settle);
  };
}

export function followChoices() {
  for (const group of document.querySelectorAll("#kinds, .choice, #presets, #appearance")) {
    const move = selection(group);
    const sync = () => move(group.querySelector('button[aria-pressed="true"]'));
    sync();
    new MutationObserver(sync).observe(group, { subtree: true, attributeFilter: ["aria-pressed"] });
  }
}
