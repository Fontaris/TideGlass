import type { Field, LiquidGeometry } from "./liquid-geometry";
import { burstField, typingField, voiceField } from "./particles";

export type { Field } from "./liquid-geometry";

export type LiquidKind = "brightness" | "progress" | "loader" | "merge" | "typing" | "voice" | "burst" | "flight";
export interface FlightShape {
  rotation: number;
  scale: number;
  stretch: number;
}
export const flightMargin = 1.32;

function merge(a: number, b: number, width: number): number {
  const overlap = Math.max(width - Math.abs(a - b), 0);
  return Math.min(a, b) - (overlap * overlap) / (4 * width);
}

function capsule(x: number, y: number, halfWidth: number, halfHeight: number, r: number): number {
  const dx = Math.abs(x) - halfWidth + r;
  const dy = Math.abs(y) - halfHeight + r;
  const u = Math.max(dx, 0),
    v = Math.max(dy, 0);
  return Math.min(Math.max(dx, dy), 0) + Math.sqrt(u * u + v * v) - r;
}

function orbit(width: number, height: number, time: number, geometry?: LiquidGeometry): Field {
  const size = Math.min(width, height);
  const phase = time * 2.65;
  const drops = [0, 1, 2].map((index) => {
    const angle = phase + (index * Math.PI * 2) / 3 - Math.PI / 2;
    const wave = Math.cos(phase * 1.65 - index * 1.1);
    const arm = size * (0.212 + wave * 0.073);
    return {
      x: width / 2 + Math.cos(angle) * arm,
      y: height / 2 + Math.sin(angle) * arm,
      r: size * (0.184 - wave * 0.018),
    };
  });
  geometry?.beads(drops, size * 0.131);
  return (x, y) => {
    let d = size;
    for (const drop of drops) {
      const dx = x - drop.x,
        dy = y - drop.y;
      d = merge(d, Math.sqrt(dx * dx + dy * dy) - drop.r, size * 0.131);
    }
    return d;
  };
}

export function liquidField(
  kind: LiquidKind,
  w: number,
  h: number,
  fraction: number,
  lag: number,
  time: number,
  busy: boolean,
  levels: readonly number[] = [0],
  flight?: FlightShape,
  geometry?: LiquidGeometry,
): Field {
  if (geometry) geometry.kind = "empty";
  if (kind === "flight" && flight) {
    const a = Math.cos(flight.rotation),
      b = Math.sin(flight.rotation),
      k = 1 + flight.stretch;
    const radius = (Math.min(w, h) * flight.scale) / (2 * flightMargin);
    geometry?.set("flight", a, b, k, radius);
    return (x, y) => {
      const u = x - w * 0.5,
        v = y - h * 0.5;
      const dx = (u * a + v * b) / k,
        dy = (v * a - u * b) * k;
      return Math.sqrt(dx * dx + dy * dy) - radius;
    };
  }
  if (kind === "flight") return () => 1;
  if (kind === "typing") return typingField(w, h, time, geometry);
  if (kind === "voice") return voiceField(w, h, levels, geometry);
  if (kind === "burst") return burstField(w, h, time, geometry);
  if (kind === "loader") return orbit(w, h, time, geometry);
  const amount = Math.min(1, Math.max(0, fraction));
  if (kind === "merge") {
    const recoil = Math.min(0.14, Math.max(0, -fraction));
    const impact = Math.min(0.14, Math.max(0, fraction - 1));
    const dx = w * 0.3 * (1 - amount + recoil);
    const radius = h * (0.29 + 0.082 * amount ** 4);
    const neck = h * (0.15 + 0.33 * Math.abs(lag));
    const stretch = Math.max(0.855, Math.min(1.16, 1 + 0.48 * lag - impact * 1.18 + recoil * 0.76));
    geometry?.set("merge", dx, radius, neck, stretch);
    return (x, y) => {
      const u = Math.abs(x - w * 0.5),
        v = (y - h * 0.5) * stretch;
      const near = (u - dx) / stretch,
        far = (u + dx) / stretch;
      return merge(Math.sqrt(near * near + v * v), Math.sqrt(far * far + v * v), neck) - radius;
    };
  }
  if (amount <= 0 && !busy) return () => 1;
  const tilt = Math.max(-1, Math.min(1, lag * 6));
  if (kind === "brightness") {
    const inset = w * 0.055,
      half = w / 2 - inset;
    const level = (h - 2 * inset) * amount;
    const radius = Math.min(half, level / 2);
    const spread = Math.sqrt(radius * half);
    const center = h - inset - level / 2;
    const ripple = Math.min(radius * 0.24, half * 0.22) * tilt;
    geometry?.set("pool", spread, center, level / 2, radius, half, ripple);
    return (x, y) => {
      const dx = x - w / 2;
      const surface = ripple * Math.sin((dx / half) * 3) * Math.max(0, (center - y) / (level / 2));
      return capsule(dx, y - center + surface, spread, level / 2, radius);
    };
  }
  const inset = h * 0.075;
  const length = (w - 2 * inset) * (busy ? 0.36 : amount);
  const start = inset + (busy ? (w - 2 * inset - length) * (0.5 - 0.5 * Math.cos(time * 3.3)) : 0);
  const r = Math.min(h * 0.42, length / 2);
  const head = start + length - r;
  const tail = start + r;
  const body = r * (0.68 + (busy ? 0 : 0.32 * Math.pow(amount, 9)));
  geometry?.set("stream", head, tail, r, body, tilt);
  return (x, y) => {
    const dy = y - h / 2;
    const dx = x - Math.min(head, Math.max(tail, x));
    const bulb = x - head;
    const bead = Math.sqrt(bulb * bulb + dy * dy * (1 - tilt * 0.18)) - r;
    const wake = Math.exp(-((bulb * bulb) / (r * r * 7.84))) * tilt;
    const stream = Math.sqrt(dx * dx + dy * dy) - body * (1 - 0.16 * wake);
    return merge(stream, bead, r * 0.58 + 0.001);
  };
}
