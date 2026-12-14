import { createSpring, prefersReducedMotion } from "@tideglass/motion/spring";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => (3 - 2 * v) * v * v;

interface BubbleBox {
  width: number;
  height: number;
  tip: number;
  gap: number;
  origin: number;
  up: boolean;
}

export function bubbleFrame(box: BubbleBox, phase: number) {
  const { width: w, height: h, tip, gap, origin, up } = box;
  const t = clamp(phase);
  const bounce = Math.max(0, Math.min(0.12, phase - 1));
  const body = ease(clamp((t - 0.21) / 0.79));
  const stretch = Math.sin(Math.PI * t);
  const span = origin + (w - origin) * body + w * bounce * 0.65;
  const rise = origin + (h - origin) * t + h * (stretch * 0.16 + bounce);
  const edge = -(gap + origin * 0.84) * (1 - t) + stretch * Math.min(20, h * 0.15);
  const x = tip + (w / 2 - tip) * body - span / 2;
  const y = up ? h - rise - edge : edge;
  const radius = Math.min(32, span / 2, rise / 2);
  const content = ease(clamp((t - 0.52) / 0.46));
  const neck = Math.min(1, t * 6) * clamp((0.96 - t) / 0.29);
  return { x, y, sx: span / w, sy: rise / h, span, rise, edge, radius, content, neck };
}

function filament(box: BubbleBox, frame: ReturnType<typeof bubbleFrame>) {
  const { height, tip, up, gap } = box;
  const { x, span, radius, edge, neck } = frame;
  const r = Math.min(span * 0.42, 23) * neck;
  const from = -gap - 4;
  const to = edge + Math.min(radius * 0.65, 10);
  const aim = Math.max(x + radius, Math.min(x + span - radius, tip));
  const join = (from + to) / 2;
  const point = (x: number, y: number) => x.toFixed(2) + " " + (90 + (up ? height - y : y)).toFixed(2);
  const side = (s: number) =>
    " Q" +
    point(tip + s * r * 0.18, from + 3) +
    " " +
    point((aim + tip) / 2 + s * r * 0.19, join) +
    " Q" +
    point(aim + s * r * 0.2, to - 4) +
    " " +
    point(aim + s * r, to);
  const path =
    "M" +
    point(tip - r, from) +
    side(-1) +
    " L" +
    point(aim + r, to) +
    " Q" +
    point(aim + r * 0.2, to - 4) +
    " " +
    point((aim + tip) / 2 + r * 0.19, join) +
    " Q" +
    point(tip + r * 0.18, from + 3) +
    " " +
    point(tip + r, from) +
    " Z";
  return 'path("' + path + '")';
}

export function bubbleMotion(button: HTMLElement, panel: HTMLElement, closed: () => void) {
  const card = panel.querySelector<HTMLElement>(".tg-surface-body")!;
  const summary = button.querySelector<HTMLElement>(".tg-summary")!;
  let box: BubbleBox | undefined;
  let shown = false,
    idle = true;
  const rest = () => {
    delete panel.dataset.stretching;
    for (const name of ["--tg-neck", "--tg-neck-alpha", "--tg-reveal"]) panel.style.removeProperty(name);
    card.style.removeProperty("border-radius");
    card.style.removeProperty("transform");
    summary.style.removeProperty("transform");
  };
  const spring = createSpring(0, 168, 17, (phase) => {
    if (!shown && phase <= 0.002) {
      spring.stop();
      idle = true;
      rest();
      closed();
      return;
    }
    if (!box || phase === 1) {
      rest();
      return;
    }
    const frame = bubbleFrame(box, phase);
    const { x, y, sx, sy, neck, radius, content } = frame;
    panel.dataset.stretching = "";
    panel.style.setProperty("--tg-reveal", String(content));
    panel.style.setProperty("--tg-neck-alpha", String(neck));
    if (neck > 0) panel.style.setProperty("--tg-neck", filament(box, frame));
    card.style.transform = "translate(" + x + "px," + y + "px) scale(" + sx + "," + sy + ")";
    card.style.borderRadius = radius / sx + "px / " + radius / sy + "px";
    const pull = Math.sin(Math.PI * clamp(phase)) * (box.up ? -1 : 1);
    summary.style.transform =
      "translateY(" + pull * 3.5 + "px) scale(" + (1 - Math.abs(pull) * 0.039) + "," + (1 + Math.abs(pull) * 0.1) + ")";
  });
  return {
    measure(placement: BubbleBox) {
      box = placement;
      if (panel.hasAttribute("data-stretching")) spring.paint();
    },
    play(open: boolean) {
      shown = open;
      const instant = prefersReducedMotion() || !box?.width || !box.height;
      spring.tune(open ? 168 : 196, open ? 17 : 22);
      if (open && !instant) spring.paint();
      const fromRest = idle;
      idle = false;
      spring.set(open ? 1 : 0, instant, fromRest ? 0 : undefined);
    },
    dispose() {
      spring.stop();
      rest();
    },
  };
}
