const VERTEX = `#version 300 es
out vec2 uv;
out vec2 st;
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  uv = vec2(corner.x + 1.0, 1.0 - corner.y) * 0.5;
  st = (corner + 1.0) * 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const BEND = `#version 300 es
precision highp float;
uniform sampler2D under;
uniform sampler2D field;
uniform vec2 size;
uniform vec2 window;
uniform vec2 origin;
uniform float scale;
uniform float reach;
uniform float split;
in vec2 st;
out vec4 colour;

vec4 at(vec2 point) {
  vec2 from = (origin + point * scale) / window;
  if (any(lessThan(from, vec2(0.0))) || any(greaterThan(from, vec2(1.0)))) return vec4(0.0);
  return texture(under, from);
}

void main() {
  vec2 point = st * size;
  vec2 pull = texture(field, st).rg * reach;
  vec4 red = at(point - pull * (1.0 + 0.2 * split));
  vec4 green = at(point - pull * (1.0 + 0.1 * split));
  vec4 blue = at(point - pull);
  colour = vec4(red.r, green.g, blue.b, (red.a + green.a + blue.a) / 3.0);
}`;

const SOFTEN = `#version 300 es
precision highp float;
uniform sampler2D under;
uniform vec2 stride;
in vec2 st;
out vec4 colour;
void main() {
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int i = -8; i <= 8; i++) {
    float x = float(i) * 0.375;
    float weight = exp(-0.5 * x * x);
    sum += texture(under, st + stride * x) * weight;
    total += weight;
  }
  colour = sum / total;
}`;

const FINISH = `#version 300 es
precision highp float;
uniform sampler2D under;
uniform sampler2D field;
uniform float saturation;
uniform float gain;
uniform vec4 tint;
in vec2 uv;
out vec4 colour;
void main() {
  vec4 lens = texture(field, uv);
  vec4 seen = texture(under, uv);
  seen.rgb = min(seen.rgb * gain, seen.a);
  float grey = dot(seen.rgb, vec3(0.2126, 0.7152, 0.0722));
  seen.rgb = clamp(mix(vec3(grey), seen.rgb, saturation), 0.0, seen.a);
  seen.rgb = seen.rgb * (1.0 - tint.a) + tint.rgb * tint.a * seen.a;
  colour = seen * min(lens.b, lens.a);
}`;

export interface Step {
  program: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

export interface Stage {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  bend: Step;
  soften: Step;
  finish: Step;
  under: WebGLTexture;
  largest: number;
  drawn: Map<string, [WebGLTexture, WebGLTexture, WebGLTexture]>;
  frame: WebGLFramebuffer;
  paper: HTMLCanvasElement;
  pen: CanvasRenderingContext2D;
}

let shared: Stage | null | undefined;

export function stage(): Stage | null {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof document === "undefined") return null;
  try {
    shared = build();
  } catch {}
  return shared;
}

function build(): Stage | null {
  const canvas = document.createElement("canvas");
  const paper = document.createElement("canvas");
  const gl = canvas.getContext?.("webgl2", { antialias: false, depth: false, stencil: false });
  const pen = paper.getContext?.("2d");
  if (!gl || !pen) return null;
  const step = (fragment: string, ...names: string[]): Step | null => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, "under"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "field"), 1);
    return { program, at: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) };
  };
  const bend = step(BEND, "size", "window", "origin", "scale", "reach", "split");
  const soften = step(SOFTEN, "stride");
  const finish = step(FINISH, "saturation", "gain", "tint");
  if (!bend || !soften || !finish) return null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.SCISSOR_TEST);
  const under = texture(gl);
  const frame = gl.createFramebuffer();
  canvas.addEventListener("webglcontextlost", () => {
    shared = undefined;
  });
  const largest = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
  return { canvas, gl, bend, soften, finish, under, largest, drawn: new Map(), frame, paper, pen };
}

export function texture(gl: WebGL2RenderingContext): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return made;
}

export function dropTexture(owner: Stage, image: WebGLTexture): void {
  if (owner === shared) owner.gl.deleteTexture(image);
}
