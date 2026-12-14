import { selectionOrigin } from "@tideglass/motion/selection";
import { prefersReducedMotion } from "@tideglass/motion/spring";

const row = "[data-lg-sidebar-row]";
const current = row + "[aria-current]";

export function focusSidebar(panel: HTMLElement, close: () => void): () => void {
  const before = document.activeElement as HTMLElement | null;
  if (!panel.contains(before)) (panel.querySelector<HTMLElement>(current) ?? panel).focus({ preventScroll: true });
  const pressed = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) close();
  };
  document.addEventListener("keydown", pressed);
  return () => {
    document.removeEventListener("keydown", pressed);
    if (panel.contains(document.activeElement)) before?.focus?.({ preventScroll: true });
  };
}

export function focusTrigger(panel: HTMLElement): void {
  if (!panel.contains(document.activeElement)) return;
  const trigger = [...document.querySelectorAll<HTMLElement>("[aria-controls]")].find(
    (button) => button.getAttribute("aria-controls") === panel.id,
  );
  if (trigger) trigger.focus({ preventScroll: true });
  else (document.activeElement as HTMLElement).blur();
}

export function stepSidebar(
  panel: HTMLElement | null,
  event: Pick<KeyboardEvent, "key" | "target" | "defaultPrevented" | "preventDefault">,
): void {
  if (!panel || event.defaultPrevented || !(event.target instanceof Element)) return;
  const at = event.target.closest<HTMLElement>(row);
  if (!at) return;
  const by = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  const edge = event.key === "Home" ? 0 : event.key === "End" ? -1 : null;
  let to: HTMLElement | null | undefined;
  if (by || edge !== null) {
    const rows = [...panel.querySelectorAll<HTMLElement>(row)].filter((item) => !item.closest("[data-lg-collapsed]"));
    to = edge === null ? rows[rows.indexOf(at) + by] : rows.at(edge);
  } else if (event.key === (getComputedStyle(at).direction === "rtl" ? "ArrowRight" : "ArrowLeft")) {
    to = at.closest(".lg-sidebar-menu-sub")?.closest(".lg-sidebar-menu-item")?.querySelector<HTMLElement>(row);
  }
  if (!to) return;
  event.preventDefault();
  to.focus();
}

export function watchSidebarSelection(panel: HTMLElement): () => void {
  if (typeof KeyframeEffect === "undefined" || !("pseudoElement" in KeyframeEffect.prototype) || !panel.animate) {
    panel.setAttribute("data-lg-sidebar-fade", "");
    return () => panel.removeAttribute("data-lg-sidebar-fade");
  }
  const selected = () => panel.querySelector<HTMLElement>(current);
  let previous = selected();
  let running: Animation | undefined;
  const release = () => {
    if (!running) return;
    running.onfinish = null;
    running.cancel();
    previous?.removeAttribute("data-lg-travel");
    running = undefined;
  };
  const move = () => {
    const next = selected();
    if (previous === next) return;
    const old = previous;
    const from = old?.getBoundingClientRect();
    if (old && from && running) {
      const transform = getComputedStyle(old, "::before").transform;
      if (transform !== "none") {
        const matrix = new DOMMatrixReadOnly(transform);
        const zoom = from.width / (old.offsetWidth || from.width || 1);
        from.x += matrix.e * zoom;
        from.y += matrix.f * zoom;
      }
    }
    release();
    previous = next;
    if (!next || !from?.width || !from.height || prefersReducedMotion()) return;
    const to = next.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const origin = selectionOrigin(from, to, panel.clientHeight, to.width / (next.offsetWidth || to.width));
    next.setAttribute("data-lg-travel", "");
    running = next.animate([origin, { opacity: 1, transform: "none" }], {
      duration: 280,
      easing: "cubic-bezier(.24,.93,.3,1.1)",
      pseudoElement: "::before",
    });
    running.onfinish = release;
  };
  const observer = new MutationObserver(move);
  observer.observe(panel, { subtree: true, attributeFilter: ["aria-current"] });
  return () => {
    observer.disconnect();
    release();
  };
}
