export interface LensOptions {
  strength: number;
  strengthProperty?: string;
  darkStrength?: number;
  shine?: number;
  edgeWidth?: number;
  dispersion: number;
  dispersionProperty?: string;
  depth: number;
  dome: number;
  splay: number;
  relative?: boolean;
  paintsLight?: boolean;
  ink?: boolean;
  blur?: number;
  bezel?: boolean;
  maxDepth?: number;
  lightLifts?: boolean;
}

export interface Light {
  angle: number;
  glow: number;
  spread: number;
  glowPower: number;
  edge: number;
  edgeWidth: number;
  edgePower: number;
}

export interface Shape {
  width: number;
  height: number;
  radius: number;
  exponent?: number;
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const erf = (x: number) => Math.tanh(1.7724538509 * x);

export interface Edge {
  distance: number;
  x: number;
  y: number;
}

function squarer(x: number, y: number, radius: number, exponent: number, edge: Edge): void {
  const most = Math.max(x, y);
  const across = x / most;
  const down = y / most;
  const level = most * (across ** exponent + down ** exponent) ** (1 / exponent);
  const nx = across ** (exponent - 1);
  const ny = down ** (exponent - 1);
  const length = Math.hypot(nx, ny);
  const slope = length / (level / most) ** (exponent - 1);
  const depth = radius - level;
  const eased = depth > 0 ? slope + ((1 - slope) * depth) / radius : slope;
  edge.distance = -Math.min(radius, depth / eased);
  edge.x = nx / length;
  edge.y = ny / length;
}

export function edgeOf(
  x: number,
  y: number,
  halfWidth: number,
  halfHeight: number,
  radius: number,
  exponent: number,
  edge: Edge,
): void {
  const qx = Math.abs(x) - halfWidth + radius;
  const qy = Math.abs(y) - halfHeight + radius;
  if (qx > 0 && qy > 0) {
    if (exponent === 2 || radius <= 0) {
      const length = Math.hypot(qx, qy);
      edge.distance = length - radius;
      edge.x = qx / length;
      edge.y = qy / length;
    } else squarer(qx, qy, radius, exponent, edge);
  } else if (qx > qy) {
    edge.distance = qx - radius;
    edge.x = 1;
    edge.y = 0;
  } else {
    edge.distance = qy - radius;
    edge.x = 0;
    edge.y = 1;
  }
}

const measured: Edge = { distance: 0, x: 0, y: 0 };

export function distance(
  x: number,
  y: number,
  halfWidth: number,
  halfHeight: number,
  radius: number,
  exponent: number = 2,
): number {
  if (exponent !== 2) {
    edgeOf(x, y, halfWidth, halfHeight, radius, exponent, measured);
    return measured.distance;
  }
  const qx = Math.abs(x) - halfWidth + radius;
  const qy = Math.abs(y) - halfHeight + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

export function outline({ width, height, radius, exponent = 2 }: Shape): string {
  let path = "";
  const corners: [x: number, y: number, across: number, down: number][] = [
    [width - radius, radius, 1, -1],
    [width - radius, height - radius, 1, 1],
    [radius, height - radius, -1, 1],
    [radius, radius, -1, -1],
  ];
  corners.forEach(([x, y, across, down], corner) => {
    for (let step = 0; step <= 32; step++) {
      const angle = ((corner % 2 ? step : 32 - step) / 32) * (Math.PI / 2);
      const [u, v] = [Math.cos(angle) ** (2 / exponent), Math.sin(angle) ** (2 / exponent)];
      path += `${path ? "L" : "M"}${(x + across * radius * u).toFixed(2)} ${(y + down * radius * v).toFixed(2)}`;
    }
  });
  return `${path}Z`;
}

interface Arc {
  radius: number;
  scale: number;
}

function arc(sag: number, half: number): Arc {
  const radius = (half * half + sag * sag) / (2 * sag);
  let sum = 0;
  for (let i = 0; i <= 200; i++) {
    const x = (i / 200) * half;
    const slope = x / Math.sqrt(radius * radius - x * x);
    sum += i === 0 || i === 200 ? slope / 2 : slope;
  }
  const mean = sum / 200;
  return { radius, scale: mean > 0 ? 0.5 / mean : 1 };
}

const slope = (x: number, { radius, scale }: Arc) => {
  const inside = Math.min(x, 0.999 * radius);
  return (inside / Math.sqrt(radius * radius - inside * inside)) * scale;
};

const BEZEL = (() => {
  const samples = new Float32Array(256);
  let most = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = Math.max(0.004, i / (samples.length - 1));
    const surface = (1 - (1 - t) ** 4) ** 0.25;
    const incident = Math.atan((1 - t) ** 3 / surface ** 3);
    const refracted = Math.asin(Math.sin(incident) / 1.5);
    samples[i] = Math.tan(incident - refracted) * (0.6 + surface);
    most = Math.max(most, samples[i]!);
  }
  return samples.map((sample) => sample / most);
})();

function bezel(t: number): number {
  const at = clamp(t, 0, 1) * (BEZEL.length - 1);
  const lower = Math.floor(at);
  const a = BEZEL[lower]!;
  return a + (BEZEL[Math.min(lower + 1, BEZEL.length - 1)]! - a) * (at - lower);
}

export function depthOf({ width, height }: Shape, options: LensOptions): number {
  const depth = options.depth * (options.relative ? Math.min(width, height) : 1);
  return options.maxDepth === undefined ? depth : Math.min(depth, options.maxDepth);
}

interface Pull {
  edge: number;
  x: number;
  y: number;
  amount: number;
}

function puller(shape: Shape, options: LensOptions): (x: number, y: number, pull: Pull) => void {
  const halfWidth = shape.width / 2;
  const halfHeight = shape.height / 2;
  const radius = clamp(shape.radius, 0, Math.min(halfWidth, halfHeight));
  const exponent = shape.exponent ?? 2;
  const depth = depthOf(shape, options);

  if (options.bezel) {
    const round = clamp(Math.max(radius, depth), 0, Math.min(halfWidth, halfHeight));
    return (x, y, pull) => {
      pull.edge = distance(x, y, halfWidth, halfHeight, radius, exponent);
      pull.x = pull.y = pull.amount = 0;
      if (pull.edge >= 0 || depth <= 0 || -pull.edge >= depth) return;
      const qx = Math.abs(x) - halfWidth + round;
      const qy = Math.abs(y) - halfHeight + round;
      if (qx > 0 && qy > 0) {
        const most = Math.max(qx, qy);
        const towardsX = exponent === 2 ? qx : (qx / most) ** (exponent - 1);
        const towardsY = exponent === 2 ? qy : (qy / most) ** (exponent - 1);
        const length = Math.hypot(towardsX, towardsY);
        pull.x = (Math.sign(x) * towardsX) / length;
        pull.y = (Math.sign(y) * towardsY) / length;
      } else if (qx > qy) pull.x = Math.sign(x);
      else pull.y = Math.sign(y);
      pull.amount = bezel(-pull.edge / depth);
    };
  }

  const dome = options.dome * (options.relative ? Math.min(shape.width, shape.height) : 1);
  const { splay } = options;
  const innerWidth = Math.max(0, halfWidth - depth);
  const innerHeight = Math.max(0, halfHeight - depth);
  const innerRadius = clamp(radius, 0, Math.min(innerWidth, innerHeight));
  const ramp = depth > 0 ? 1 / (depth * Math.SQRT2) : 1e6;
  const sag = Math.max(0.01, Math.min(dome, Math.min(halfWidth, halfHeight) - 1));
  const across = dome > 0 ? arc(sag, halfWidth) : null;
  const down = dome > 0 ? arc(sag, halfHeight) : null;
  const reach = 0.5 * Math.min(halfWidth, halfHeight);

  return (x, y, pull) => {
    pull.edge = distance(x, y, halfWidth, halfHeight, radius, exponent);
    pull.x = pull.y = pull.amount = 0;
    if (pull.edge >= 0) return;
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    let dx = across ? Math.sign(x) * slope(ax, across) : clamp(x / halfWidth, -1, 1);
    let dy = down ? Math.sign(y) * slope(ay, down) : clamp(y / halfHeight, -1, 1);

    if (splay < 1 && reach > 0) {
      const keepX = Math.max(0, 1 - (halfHeight - ay) / reach) * (1 - splay);
      const keepY = Math.max(0, 1 - (halfWidth - ax) / reach) * (1 - splay);
      if (keepX > 0.001 || keepY > 0.001) {
        const before = Math.hypot(dx, dy);
        dx *= 1 - keepX;
        dy *= 1 - keepY;
        const after = Math.hypot(dx, dy);
        if (after > 0.001) {
          dx *= before / after;
          dy *= before / after;
        }
      }
    }
    pull.x = dx;
    pull.y = dy;
    pull.amount = 0.5 * (1 + erf(distance(x, y, innerWidth, innerHeight, innerRadius, exponent) * ramp));
  };
}

const bends = ({ edge, amount }: Pull) => Math.min(1, amount * 20, -edge);

export interface LensMap {
  columns: number;
  rows: number;
  across: Uint8ClampedArray;
  down: Uint8ClampedArray;
  light: Uint8ClampedArray;
  shape: Uint8ClampedArray;
}

export function lensMap(shape: Shape, options: LensOptions, light: Light, density: number): LensMap {
  const { width, height } = shape;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const pullAcross = new Uint8ClampedArray(columns * rows * 4);
  const pullDown = new Uint8ClampedArray(columns * rows * 4);
  const caught = new Uint8ClampedArray(columns * rows * 4);
  const shapeMask = new Uint8ClampedArray(columns * rows * 4);
  const grey = (data: Uint8ClampedArray, i: number, value: number, alpha = 255) => {
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = alpha;
  };

  const pullAt = puller(shape, options);
  const pull: Pull = { edge: 0, x: 0, y: 0, amount: 0 };
  const cos = Math.cos((light.angle * Math.PI) / 180);
  const sin = Math.sin((light.angle * Math.PI) / 180);
  const glowStart = (1 - light.spread) * Math.SQRT2;
  const glowRange = light.spread * Math.SQRT2;

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const i = (row * columns + column) * 4;
      const x = ((column + 0.5) / columns) * width - halfWidth;
      const y = ((row + 0.5) / rows) * height - halfHeight;
      pullAt(x, y, pull);
      const { edge, amount: falloff } = pull;
      const inside = Math.round(255 * clamp(-edge, 0, 1));
      if (edge >= 0) {
        grey(shapeMask, i, 0, inside);
        grey(pullAcross, i, 128);
        grey(pullDown, i, 128);
        grey(caught, i, 128, 0);
        continue;
      }

      grey(shapeMask, i, Math.round(255 * falloff), inside);
      grey(pullAcross, i, Math.round((0.5 - 0.5 * pull.x * falloff) * 255));
      grey(pullDown, i, Math.round((0.5 - 0.5 * pull.y * falloff) * 255));

      const facing = Math.abs(clamp(x / halfWidth, -1, 1) * cos + clamp(y / halfHeight, -1, 1) * sin);
      const glow =
        glowRange > 0.001 ? light.glow * clamp((facing - glowStart) / glowRange, 0, 1) ** light.glowPower * falloff : 0;
      const rim = light.edge * Math.max(0, 1 + edge / light.edgeWidth) * facing ** light.edgePower;
      const amount = Math.min(1, glow + rim);
      grey(caught, i, Math.round(127 * amount + 128), Math.round(255 * bends(pull)));
    }
  }
  return { columns, rows, across: pullAcross, down: pullDown, light: caught, shape: shapeMask };
}

export function lensField(
  shape: Shape,
  options: LensOptions,
  density: number,
): { columns: number; rows: number; data: Float32Array } {
  const { width, height } = shape;
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Float32Array(columns * rows * 4);
  const pullAt = puller(shape, options);
  const pull: Pull = { edge: 0, x: 0, y: 0, amount: 0 };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      pullAt(((column + 0.5) / columns) * width - width / 2, ((row + 0.5) / rows) * height - height / 2, pull);
      if (pull.edge >= 0) continue;
      const i = (row * columns + column) * 4;
      data[i] = pull.x * pull.amount;
      data[i + 1] = pull.y * pull.amount;
      data[i + 2] = Math.max(0, bends(pull));
      data[i + 3] = clamp(-pull.edge, 0, 1);
    }
  }
  return { columns, rows, data };
}
