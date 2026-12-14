import type { TabItem } from "./contracts";
import { prefersReducedMotion } from "@tideglass/motion/spring";

export function activeTab(items: readonly TabItem[], value?: string) {
  return items.find((item) => !item.disabled && item.value === value) ?? items.find((item) => !item.disabled);
}
export function tabKey(list: HTMLElement, key: string, index: number) {
  const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>(':scope > [role="tab"]'));
  const enabled = buttons.filter((b) => !b.disabled);
  if (!enabled.length) return;
  if (key === "Home") return enabled[0];
  if (key === "End") return enabled.at(-1);
  if (key !== "ArrowLeft" && key !== "ArrowRight") return;
  const step = (key === "ArrowRight" ? 1 : -1) * (getComputedStyle(list).direction === "rtl" ? -1 : 1);
  return enabled[(enabled.indexOf(buttons[index]!) + enabled.length + step) % enabled.length];
}

export function attachTabMarker(bar: HTMLElement) {
  const marker = bar.querySelector<HTMLElement>("[data-marker]")!;
  let active: Element | null = null;
  function place() {
    const button = bar.querySelector<HTMLElement>('[role="tab"][aria-selected=true]');
    marker.hidden = !button;
    if (!button) {
      active = null;
      return;
    }
    const left = button.offsetLeft,
      width = button.offsetWidth;
    marker.style.width = width + "px";
    marker.style.transform = "translateX(" + left + "px)";
    if (active !== button) {
      const dx = left - bar.scrollLeft;
      if (dx < 0 || dx + width > bar.clientWidth) {
        const to = left - (bar.clientWidth - width) / 2;
        if (bar.scrollTo)
          bar.scrollTo({ left: to, behavior: active && !prefersReducedMotion() ? "smooth" : "instant" });
        else bar.scrollLeft = to;
      }
      active = button;
    }
    if (width && !marker.hasAttribute("data-ready")) {
      void marker.offsetWidth;
      marker.setAttribute("data-ready", "");
    }
  }
  const rove = (focus: EventTarget | null) => {
    for (const el of bar.querySelectorAll<HTMLElement>('[role="tab"]')) {
      el.tabIndex = (focus ? el === focus : el.getAttribute("aria-selected") === "true") ? 0 : -1;
    }
  };
  const enter = (e: FocusEvent) => rove(e.target);
  const leave = (e: FocusEvent) => {
    if (!bar.contains(e.relatedTarget as Node | null)) rove(null);
  };
  bar.addEventListener("focusin", enter);
  bar.addEventListener("focusout", leave);
  const resize = new ResizeObserver(place);
  function watch() {
    resize.disconnect();
    resize.observe(bar);
    for (const button of bar.querySelectorAll('[role="tab"]')) resize.observe(button);
    place();
  }
  const changes = new MutationObserver((records) => (records.some((r) => r.type === "childList") ? watch() : place()));
  changes.observe(bar, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-selected", "disabled", "dir"],
  });
  watch();
  return () => {
    changes.disconnect();
    resize.disconnect();
    bar.removeEventListener("focusin", enter);
    bar.removeEventListener("focusout", leave);
  };
}
