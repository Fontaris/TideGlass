import { prefersReducedMotion } from "@tideglass/motion/spring";

export function layoutMotion(root: HTMLElement, selector: string) {
  const running = new Set<Animation>();
  let frame = 0;
  function cancel() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    for (const a of running) a.cancel();
    running.clear();
  }

  function capture() {
    if (typeof root.animate !== "function" || prefersReducedMotion() || document.hidden) {
      cancel();
      return;
    }
    const items = Array.from(root.querySelectorAll<HTMLElement>(selector));
    const before = items.map((item) => item.getBoundingClientRect());
    cancel();
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!root.isConnected || prefersReducedMotion() || document.hidden) return;
      const after = items.map((item) => item.getBoundingClientRect());
      const zoom = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
      items.forEach((item, i) => {
        const a = before[i]!,
          b = after[i]!;
        if (!zoom || !a.width || !a.height || !b.width || !b.height || !root.contains(item)) return;
        const dx = (a.left - b.left + (a.width - b.width) / 2) / zoom;
        const dy = (a.top - b.top + (a.height - b.height) / 2) / zoom;
        const sx = a.width / b.width,
          sy = a.height / b.height;
        if (Math.abs(dx) + Math.abs(dy) < 0.5 && Math.abs(1 - sx) + Math.abs(1 - sy) < 0.005) return;
        const move = item.animate(
          [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: "none" }],
          { duration: 355, easing: "cubic-bezier(.19,1.2,.31,1)" },
        );
        running.add(move);
        move.onfinish = move.oncancel = () => running.delete(move);
      });
    });
  }

  return { capture, cancel };
}
