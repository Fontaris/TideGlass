import { quiet, understudy, unseen } from "./lens";
import { kindOf, rehearsing } from "./rehearsal";
import { createSpring } from "@tideglass/motion/spring";

import { feelOf, response, type Response as Feel } from "@tideglass/motion/tide";

const POINTER = response("natural");

const STEPS = 20;

export const stretches = (el: Element): boolean =>
  getComputedStyle(el).getPropertyValue("--lg-press-stretch").trim() !== "none";

const HELD = 120;

export function attachPress(el: HTMLElement): () => void {
  const value = [1, 1, 0, 0];
  const paint = () => {
    el.style.scale = `${value[0]} ${value[1]}`;
    el.style.translate = `${value[2]}px ${value[3]}px`;
  };
  const springs = value.map((initial, i) =>
    createSpring(initial, ...POINTER.release, (next) => {
      value[i] = next;
      paint();
    }),
  );

  let pointer: { id: number; x: number; y: number; box: DOMRect; feel: Feel; stretches: boolean } | null = null;

  const target = (next: number[], [stiffness, damping]: readonly [number, number]) => {
    springs.forEach((spring, i) => {
      spring.tune(stiffness, damping);
      spring.set(next[i] ?? 0);
    });
  };

  const track = (event: PointerEvent) => {
    if (!pointer) return;
    const { box, feel } = pointer;
    el.style.setProperty("--lg-x", `${((event.clientX - box.left) / box.width) * 100}%`);
    el.style.setProperty("--lg-y", `${((event.clientY - box.top) / box.height) * 100}%`);

    const { width, height } = box;
    const base = 1 + feel.grow / Math.max(width, height);
    const aspect = width / height;
    const dx = (event.clientX - pointer.x) / aspect;
    const dy = event.clientY - pointer.y;
    const length = Math.hypot(dx, dy);
    if (!length || !pointer.stretches) return target([base, base, 0, 0], feel.press);

    const nx = dx / length;
    const ny = dy / length;
    const rubber = 1 - 1 / (1 + length / height / (5 * aspect));
    const stretch = 1 + (6 / height) * rubber * Math.abs(Math.abs(nx) - Math.abs(ny));
    const horizontal = Math.abs(nx) > Math.abs(ny);
    target(
      [
        base * (horizontal ? stretch : 1 / stretch),
        base * (horizontal ? 1 / stretch : stretch),
        nx * 8 * rubber,
        ny * 8 * rubber,
      ],
      feel.press,
    );
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId === pointer?.id) track(event);
  };

  const end = (event?: PointerEvent) => {
    if (event && event.pointerId !== pointer?.id) return;
    const feel = pointer?.feel ?? POINTER;
    pointer = null;
    delete el.dataset.pressed;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    target([1, 1, 0, 0], feel.release);
  };

  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || pointer || el.matches(":disabled, [aria-disabled='true']")) return;
    lift();
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      box: el.getBoundingClientRect(),
      feel: feelOf(el, event.pointerType !== "mouse"),
      stretches: stretches(el),
    };
    el.dataset.pressed = "";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    track(event);
  };

  let key: { key: string; at: HTMLElement; since: number; timer: number } | null = null;

  const lift = () => {
    if (!key) return;
    clearTimeout(key.timer);
    delete key.at.dataset.pressed;
    key = null;
    window.removeEventListener("keyup", keyUp);
    if (pointer) return;
    delete el.dataset.pressed;
    target([1, 1, 0, 0], feelOf(el).release);
  };

  const keyUp = (event?: KeyboardEvent) => {
    if (!key || (event && event.key !== key.key)) return;
    clearTimeout(key.timer);
    key.timer = window.setTimeout(lift, Math.max(0, HELD - (performance.now() - key.since)));
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.repeat || key || pointer || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    const at = (event.target as Element).closest<HTMLElement>("button, a[href], [role='button']");
    if (
      !at ||
      !el.contains(at) ||
      at.matches(":disabled, [aria-disabled='true']") ||
      (event.key === " " && at.tagName === "A")
    )
      return;
    const box = el.getBoundingClientRect();
    const middle = at.getBoundingClientRect();
    el.style.setProperty("--lg-x", `${((middle.left + middle.width / 2 - box.left) / box.width) * 100}%`);
    el.style.setProperty("--lg-y", `${((middle.top + middle.height / 2 - box.top) / box.height) * 100}%`);
    el.dataset.pressed = "";
    at.dataset.pressed = "";
    const feel = feelOf(el);
    const grown = 1 + feel.grow / Math.max(box.width, box.height, 1);
    target([grown, grown, 0, 0], feel.press);
    key = { key: event.key, at, since: performance.now(), timer: 0 };
    window.addEventListener("keyup", keyUp);
  };

  const reset = () => {
    end();
    lift();
  };

  let copy: HTMLElement | null = null;
  let frame = 0;
  const call = () => {
    cancelAnimationFrame(frame);
    copy?.remove();
    copy = null;
  };
  const ready = rehearsing(
    (done) => {
      if (quiet() || pointer || el.matches(":disabled") || unseen(el)) return done();
      const { width, height } = el.getBoundingClientRect();
      const pulled = stretches(el);
      copy = understudy(el);
      copy.dataset.pressed = "";
      copy.style.setProperty("--lg-x", "50%");
      copy.style.setProperty("--lg-y", "50%");
      let step = 0;
      frame = requestAnimationFrame(function next() {
        if (!copy) return;
        if (step === STEPS) {
          call();
          return done(true);
        }
        const amount = ++step / STEPS;
        const grown = 1 + (POINTER.grow / Math.max(width, height, 1)) * Math.min(1, 2 * amount);
        const pull = pulled ? Math.max(0, 2 * amount - 1) : 0;
        const stretch = 1 + (3 / Math.max(height, 1)) * pull;
        copy.style.scale = `${grown * stretch} ${grown / stretch}`;
        copy.style.translate = `${4.5 * pull}px 0px`;
        frame = requestAnimationFrame(next);
      });
    },
    call,
    () => `press|${kindOf(el)}`,
    el,
  );
  const enabled = new MutationObserver(() => el.matches(":disabled") || ready.retry());
  enabled.observe(el, { attributeFilter: ["disabled"] });
  for (let set = el.closest("fieldset"); set; set = set.parentElement?.closest("fieldset") ?? null) {
    enabled.observe(set, { attributeFilter: ["disabled"] });
  }

  el.addEventListener("pointerdown", down);
  el.addEventListener("keydown", keyDown);
  el.addEventListener("focusout", keyUp as () => void);
  window.addEventListener("blur", reset);
  return () => {
    end();
    lift();
    ready();
    enabled.disconnect();
    springs.forEach((spring) => spring.stop());
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("keydown", keyDown);
    el.removeEventListener("focusout", keyUp as () => void);
    window.removeEventListener("blur", reset);
    el.style.removeProperty("scale");
    el.style.removeProperty("translate");
  };
}
