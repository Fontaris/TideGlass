import { BACKGROUND } from "../aurora.js";

export function drift(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(
    gl.VERTEX_SHADER,
    `#version 300 es
    out vec2 vPixel;
    uniform vec2 uResolution;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
      vPixel = vec2(p.x,1.-p.y)*uResolution;
      gl_Position = vec4(p*2.-1.,0.,1.);
    }`,
  );
  attach(gl.FRAGMENT_SHADER, BACKGROUND);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const clock = uniform("uTime");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  return {
    upload(paper) {
      canvas.width = paper.width;
      canvas.height = paper.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform("uResolution"), canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
    },
    draw(t) {
      gl.uniform1f(clock, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
