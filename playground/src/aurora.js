export function paintRibbons(context, w, h, dpr, palette, dark = false) {
  const base = context.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, palette[0]);
  base.addColorStop(0.5, palette[1]);
  base.addColorStop(1, palette[5]);
  context.fillStyle = base;
  context.fillRect(0, 0, w, h);

  const ribbon = (offset, color1, color2) => {
    const contour = new Path2D();
    contour.moveTo(-w * 0.1, h * (0.98 + offset));
    contour.bezierCurveTo(w * 0.13, h * (0.39 + offset), w * 0.48, h * (0.86 + offset), w * 1.1, h * (-0.32 + offset));
    const shape = new Path2D(contour);
    shape.lineTo(w * 1.15, h * 1.4);
    shape.lineTo(-w * 0.1, h * 1.4);
    shape.closePath();

    const face = context.createLinearGradient(w * 0.05, h * 0.1, w * 0.87, h * 0.92);
    face.addColorStop(0, color1);
    face.addColorStop(0.48, color2);
    face.addColorStop(1, palette[5]);
    context.save();
    context.shadowColor = "#0b23484a";
    context.shadowBlur = 27 * dpr;
    context.shadowOffsetY = -7 * dpr;
    context.fillStyle = face;
    context.fill(shape);
    context.restore();

    context.save();
    context.clip(shape);
    context.filter = `blur(${15 * dpr}px)`;
    context.strokeStyle = "#ffffff45";
    context.lineWidth = 37 * dpr;
    context.stroke(contour);
    context.filter = "none";
    context.strokeStyle = "#ffffff25";
    context.lineWidth = 1.2 * dpr;
    context.stroke(contour);
    const roll = context.createLinearGradient(0, h * (0.25 + offset), w * 0.7, h * (1.08 + offset));
    roll.addColorStop(0, "#ffffff00");
    roll.addColorStop(0.45, "#ffffff00");
    roll.addColorStop(0.72, "#324e7e13");
    roll.addColorStop(1, "#ffffff1c");
    context.fillStyle = roll;
    context.fill(shape);
    context.restore();
  };

  ribbon(-0.31, palette[1], palette[2]);
  ribbon(-0.1, palette[2], palette[3]);
  ribbon(0.18, palette[3], palette[4]);
  ribbon(0.44, palette[4], palette[5]);

  const glow = context.createRadialGradient(w * 0.12, h * 0.08, 0, w * 0.12, h * 0.08, w * 0.85);
  glow.addColorStop(0, dark ? "#c4ddff25" : "#ffffff55");
  glow.addColorStop(1, "#ffffff00");
  context.fillStyle = glow;
  context.fillRect(0, 0, w, h);

  context.fillStyle = dark ? "#06143510" : "#ffffff29";
  context.fillRect(0, 0, w, h);

  context.strokeStyle = dark ? "#b8daff1b" : "rgba(34,48,72,0.10)";
  context.lineWidth = Math.max(1, dpr);
  const fine = Math.max(1, Math.round(10 * dpr));
  for (let x = -h; x < w; x += fine) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + h, h);
    context.stroke();
  }
  context.strokeStyle = "rgba(34,48,72,0.06)";
  const cross = Math.max(1, Math.round(46 * dpr));
  for (let y = 0; y < h; y += cross) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(w, y);
    context.stroke();
  }
}

export const BACKGROUND = `#version 300 es
precision highp float;
in vec2 vPixel;
out vec4 outColor;
uniform sampler2D uArtwork;
uniform vec2 uResolution;
uniform float uTime;
void main(){
  vec2 uv = vPixel / uResolution;
  uv = (uv - .5) * .972 + .5;
  uv.x += sin(uv.y * 5.8 + uTime * .21) * .012;
  uv.y += sin(uv.x * 5. + uTime * .16) * .010;
  vec3 c = texture(uArtwork, clamp(uv, .001, .999)).rgb;
  c *= .95;
  outColor = vec4(c, 1.);
}`;
