import type { Detail } from "./control-model";

export function attachControlDetail(root: HTMLElement, departed: (detail: Detail) => void) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let trigger: HTMLElement | null = null;
  let current: HTMLElement | null = null;
  let animation: Animation | undefined;
  let entering = false;

  function cancel() {
    if (animation) {
      animation.onfinish = animation.oncancel = null;
      animation.cancel();
      animation = undefined;
    }
  }

  function settle() {
    cancel();
    if (root.dataset.departing) departed(root.dataset.departing as Detail);
  }

  function remember(event: Event) {
    if (root.dataset.detail) return;
    const control = (event.target as Element).closest<HTMLElement>("button, input, [data-hold]");
    if (control && !control.closest(".tg-cc-detail")) trigger = control;
  }

  function update() {
    const panel = root.querySelector<HTMLElement>(".tg-cc-detail");
    if (panel !== current) {
      cancel();
      current = panel;
    }
    if (!panel) return;
    const open = !!root.dataset.detail;
    const anchor = trigger?.isConnected && root.contains(trigger) ? trigger : null;
    if (open) {
      panel.querySelector<HTMLElement>("[data-autofocus],button")?.focus({ preventScroll: true });
    } else {
      const fallback =
        root.querySelector<HTMLElement>("[data-page-link][aria-current=true]") ??
        root.querySelector<HTMLElement>(".tg-cc-edit");
      const target = anchor && !anchor.closest("[inert]") ? anchor : fallback;
      target?.focus({ preventScroll: true });
    }
    if (reduce.matches || document.hidden || typeof panel.animate !== "function") {
      settle();
      return;
    }
    if (animation && animation.playState !== "idle") {
      if (entering !== open) {
        entering = open;
        animation.reverse();
      }
      return;
    }

    const box = root.getBoundingClientRect();
    const source = anchor?.getBoundingClientRect();
    const zoom = root.offsetWidth ? box.width / root.offsetWidth : 1;
    const x = source && zoom ? (source.left + source.width / 2 - box.left - box.width / 2) / zoom : 0;
    const y = source && zoom ? (source.top + source.height / 2 - box.top - box.height / 2) / zoom : 0;
    const folded = "translate(" + x + "px," + y + "px) scale(.16,.22)";
    const frames: Keyframe[] = [
      { transform: folded, opacity: 0, easing: "cubic-bezier(.23,.78,.29,.99)" },
      { transform: "translate(0,0) scale(1.024,.994)", opacity: 1, offset: 0.67, easing: "ease-out" },
      { transform: "translate(0,0) scale(.996,1.011)", opacity: 1, offset: 0.85, easing: "ease-in-out" },
      { transform: "none", opacity: 1 },
    ];
    entering = open;
    const motion = panel.animate(frames, {
      duration: open ? 385 : 265,
      direction: open ? "normal" : "reverse",
      fill: "both",
    });
    animation = motion;
    motion.onfinish = motion.oncancel = () => {
      if (motion === animation) settle();
    };
  }

  const observer = new MutationObserver(update);
  observer.observe(root, { attributes: true, attributeFilter: ["data-detail", "data-departing"] });
  root.addEventListener("focusin", remember);
  root.addEventListener("pointerdown", remember, true);
  reduce.addEventListener?.("change", settle);
  document.addEventListener("visibilitychange", settle);
  update();
  return () => {
    observer.disconnect();
    cancel();
    reduce.removeEventListener?.("change", settle);
    document.removeEventListener("visibilitychange", settle);
    root.removeEventListener("focusin", remember);
    root.removeEventListener("pointerdown", remember, true);
  };
}
