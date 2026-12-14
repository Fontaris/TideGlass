export type Field = (x: number, y: number) => number;

export const primitives = {
  empty: 1,
  beads: 2,
  voice: 3,
  flight: 4,
  merge: 5,
  pool: 6,
  stream: 7,
} as const;
export class LiquidGeometry {
  kind: keyof typeof primitives = "empty";
  readonly values: Float32Array = new Float32Array(36);

  set(kind: keyof typeof primitives, ...dimensions: number[]): void {
    this.kind = kind;
    this.values.set(dimensions);
  }

  beads(drops: readonly { x: number; y: number; r: number }[], blend = 0): void {
    this.set("beads", drops.length, blend);
    drops.forEach(({ x, y, r }, i) => this.values.set([x, y, r], 4 * (i + 1)));
  }
}
