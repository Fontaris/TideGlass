import { floating } from "./floating";
export function attachTooltip(host: HTMLElement, panel: HTMLElement, delay: number) {
  const events = new AbortController(),
    { signal } = events;
  const pop = floating(host, panel, true);
  const focusable =
    "button:not(:disabled),input:not(:disabled),a[href],textarea:not(:disabled),select:not(:disabled),[tabindex]";
  let target: HTMLElement | null = null;
  function release() {
    if (!target) return;
    const other = (target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((t) => t && t !== panel.id);
    if (other.length) target.setAttribute("aria-describedby", other.join(" "));
    else target.removeAttribute("aria-describedby");
    if (target === host) host.removeAttribute("tabindex");
  }
  function describe() {
    const trigger = host.querySelector<HTMLElement>(focusable) ?? host;
    if (trigger !== target) {
      release();
      target = trigger;
    }
    if (trigger === host) host.tabIndex = 0;
    const ids = (trigger.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(panel.id)) trigger.setAttribute("aria-describedby", [...ids, panel.id].join(" "));
  }
  describe();
  let timer: number | undefined,
    focused = false,
    hover = false;
  const clear = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  function hide() {
    clear();
    pop.hide();
  }
  function reveal(ms: number) {
    clear();
    if (ms <= 0) pop.show();
    else timer = window.setTimeout(() => pop.show(), ms);
  }
  function leave() {
    clear();
    if (!focused && !hover) timer = window.setTimeout(hide, 130);
  }
  host.addEventListener(
    "pointerenter",
    (e) => {
      if (e.pointerType === "touch") return;
      hover = true;
      reveal(delay);
    },
    { signal },
  );
  host.addEventListener(
    "pointerleave",
    () => {
      hover = false;
      leave();
    },
    { signal },
  );
  panel.addEventListener(
    "pointerenter",
    () => {
      hover = true;
      clear();
    },
    { signal },
  );
  panel.addEventListener(
    "pointerleave",
    () => {
      hover = false;
      leave();
    },
    { signal },
  );
  host.addEventListener(
    "focusin",
    () => {
      focused = true;
      reveal(0);
    },
    { signal },
  );
  host.addEventListener(
    "focusout",
    () => {
      focused = false;
      if (!hover) hide();
    },
    { signal },
  );
  host.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch") reveal(0);
    },
    { signal },
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!host.contains(e.target as Node)) {
        hover = false;
        hide();
      }
    },
    { capture: true, signal },
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || (!pop.open && timer === undefined)) return;
      e.preventDefault();
      e.stopPropagation();
      hide();
    },
    { capture: true, signal },
  );
  window.addEventListener(
    "blur",
    () => {
      hover = focused = false;
      hide();
    },
    { signal },
  );
  const child = new MutationObserver(describe);
  child.observe(host, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled", "aria-describedby"],
  });
  return () => {
    child.disconnect();
    clear();
    release();
    events.abort();
    pop.dispose();
  };
}
