import type { Field, LiquidGeometry } from "./liquid-geometry";

export const burstDuration = 760;
export const burstRadius = (span: number, t: number) => span * 0.046 * (1 - t * t);
export const typingRadius = (step: number, height: number) => Math.min(step * 0.37, height * 0.21);
export const voiceRadius = (stride: number, height: number) => Math.min(stride * 0.36, height * 0.15);

const angles = Array.from({ length: 8 }, (_, i) => {
  const angle = (Math.PI * i) / 4 + 0.14;
  const speed = i % 2 ? 0.42 : 0.35;
  return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
});

export function burstField(width: number, height: number, time: number, geometry?: LiquidGeometry): Field {
  const t = Math.min(1, Math.max(0, (time * 1000) / burstDuration));
  if (t >= 1) return () => 1;
  const span = Math.min(width, height);
  const travel = 1 - (1 - t) ** 3;
  const fall = span * (0.125 * t * t - 0.073 * t);
  const radius = burstRadius(span, t);
  const beads = angles.map((p) => ({
    x: width / 2 + p.x * travel * span,
    y: height / 2 + p.y * travel * span + fall,
    r: radius,
  }));
  geometry?.beads(beads);
  return (x, y) => {
    let best = Infinity;
    for (const p of beads) {
      const dx = x - p.x,
        dy = y - p.y;
      best = Math.min(best, dx * dx + dy * dy);
    }
    return Math.sqrt(best) - radius;
  };
}

export function typingField(width: number, height: number, time: number, geometry?: LiquidGeometry): Field {
  const step = width / 3;
  const drops = [0, 1, 2].map((i) => {
    const progress = time * 5.2 - i * 1.15;
    const lift = Math.max(0, Math.sin(progress));
    return {
      x: step * (i + 0.5),
      y: height * (0.6 - 0.3 * lift),
      r: typingRadius(step, height) * (1 + 0.1 * lift),
    };
  });
  geometry?.beads(drops);
  return (x, y) => {
    let d = Infinity;
    for (const bead of drops) {
      const dx = x - bead.x,
        dy = y - bead.y;
      d = Math.min(d, Math.sqrt(dx * dx + dy * dy) - bead.r);
    }
    return d;
  };
}

export function voiceLevels(values: readonly number[]) {
  const length = Math.max(1, Math.min(values.length || 12, 24));
  const levels = Array<number>(length).fill(0);
  for (let i = 0; i < values.length; i++) {
    const bucket = Math.floor((i * length) / values.length);
    const n = values[i]!;
    if (Number.isFinite(n)) levels[bucket] = Math.max(levels[bucket]!, Math.min(1, n));
  }
  return levels;
}

export function voiceField(width: number, height: number, levels: readonly number[], geometry?: LiquidGeometry): Field {
  if (!levels.length) return () => 1;
  if (levels.length > 24) levels = voiceLevels(levels);
  const stride = width / levels.length;
  const radius = voiceRadius(stride, height);
  geometry?.set("voice", levels.length, radius, stride, height * 0.48 - radius, ...levels);
  return (x, y) => {
    const i = Math.max(0, Math.min(levels.length - 1, Math.floor(x / stride)));
    const dx = x - stride * (i + 0.5);
    const dy = Math.max(0, Math.abs(y - height * 0.5) - levels[i]! * (height * 0.48 - radius));
    return Math.sqrt(dx * dx + dy * dy) - radius;
  };
}
