export interface GlyphField {
  width: number;
  height: number;
  radius: number;
  pixels: Uint8Array;
}

function distances(grid: Float32Array, width: number, height: number) {
  const n = Math.max(width, height);
  const vertices = new Int32Array(n);
  const limits = new Float64Array(n + 1);
  const line = new Float32Array(n);
  function pass(start: number, stride: number, length: number) {
    let tail = 0;
    vertices[0] = 0;
    limits[0] = -Infinity;
    limits[1] = Infinity;
    line[0] = grid[start]!;
    for (let i = 1; i < length; ++i) {
      line[i] = grid[start + stride * i]!;
      let cross: number;
      for (;;) {
        const j = vertices[tail]!;
        cross = (line[i]! - line[j]! + i * i - j * j) / (2 * (i - j));
        if (cross > limits[tail]!) break;
        tail--;
      }
      vertices[++tail] = i;
      limits[tail] = cross;
      limits[tail + 1] = Infinity;
    }
    tail = 0;
    for (let i = 0; i < length; ++i) {
      while (limits[tail + 1]! < i) tail++;
      const j = vertices[tail]!;
      grid[start + stride * i] = line[j]! + (i - j) ** 2;
    }
  }
  for (let y = 0; y < height; y++) pass(y * width, 1, width);
  for (let x = 0; x < width; x++) pass(x, width, height);
}

export function glyphField(mask: ImageData): GlyphField | null {
  const { width, height, data } = mask;
  const size = width * height;
  const far = width * width + height * height + 1;
  const inner = new Float32Array(size);
  const outer = new Float32Array(size);
  let ink = false;
  for (let i = 0; i < size; i++) {
    const a = data[4 * i + 3]! / 255;
    if (a > 0) ink = true;
    inner[i] = a === 1 ? far : Math.max(0, a - 0.5) ** 2;
    outer[i] = a === 0 ? far : Math.max(0, 0.5 - a) ** 2;
  }
  if (!ink) return null;
  distances(inner, width, height);
  distances(outer, width, height);
  let radius = 1;
  for (let i = 0; i < size; i++) {
    const a = data[4 * i + 3]!;
    const d = Math.sqrt(outer[i]!) - Math.sqrt(inner[i]!);
    inner[i] = a === 0 || a === 255 ? d : 0.5 - a / 255;
    radius = Math.max(radius, -inner[i]!);
  }
  for (let i = 0; i < size; i++) {
    const x = i % width;
    const left = inner[x ? i - 1 : i]!;
    const right = inner[x + 1 < width ? i + 1 : i]!;
    outer[i] = (left + 2 * inner[i]! + right) * 0.25;
  }
  for (let i = 0; i < size; i++) {
    const top = outer[i >= width ? i - width : i]!;
    const bottom = outer[i + width < size ? i + width : i]!;
    inner[i] = (top + 2 * outer[i]! + bottom) * 0.25;
  }
  const pixels = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const x = i % width;
    const dx = inner[x + 2 < width ? i + 2 : i]! - inner[x >= 2 ? i - 2 : i]!;
    const dy = inner[i + width * 2 < size ? i + width * 2 : i]! - inner[i >= width * 2 ? i - width * 2 : i]!;
    const norm = 127 / Math.max(3.8, Math.hypot(dx, dy));
    pixels[i * 4] = Math.round(128 + dx * norm);
    pixels[i * 4 + 1] = Math.round(128 + dy * norm);
    pixels[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(128 + (inner[i]! * 118) / radius)));
    pixels[i * 4 + 3] = 255;
  }
  return { pixels, radius, width, height };
}
