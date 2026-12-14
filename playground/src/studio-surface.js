import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { h, render } from "vue";
import { Glass as ReactGlass } from "@tideglass/react";
import { Glass as VueGlass } from "@tideglass/vue";
import "./studio-surface.css";

export function mountGlass(surface, kit) {
  const host = surface.querySelector(".studio-lens");
  if (kit === "vue") {
    render(h(VueGlass), host);
    return () => render(null, host);
  }
  const root = createRoot(host);
  flushSync(() => root.render(createElement(ReactGlass)));
  return () => root.unmount();
}

export function transientGlass(surface) {
  let release;
  function clear() {
    release?.();
    release = undefined;
  }
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) clear();
  });
  return {
    show(kit) {
      clear();
      release = mountGlass(surface, kit);
    },
    async hide() {
      const current = release;
      const motion = surface.getAnimations?.() ?? [];
      if (motion.length) await Promise.allSettled(motion.map((animation) => animation.finished));
      if (current === release) clear();
    },
  };
}
