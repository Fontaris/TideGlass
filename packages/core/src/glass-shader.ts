import { liquidGLSL } from "./liquid-shader";
import { rayGLSL, waterIndex } from "./optical-profile";

export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D under;
uniform sampler2D glyph;
uniform vec2 size;
uniform float radius;
uniform float curve;
uniform float turn;
uniform float depth;
uniform float bend;
uniform float split;
uniform float zoom;
uniform float soft;
uniform float finest;
uniform vec2 origin;
uniform vec2 span;
uniform float saturation;
uniform float gain;
uniform vec3 light;
uniform vec4 tint;
uniform float backed;
uniform float curvature;
uniform float diffusion;
uniform float transmission;
uniform vec3 contact;
uniform int waveCount;
uniform vec4 waves[3];
${rayGLSL}
${liquidGLSL}
uniform int count;
uniform vec4 boxes[4];
uniform float rounds[4];
uniform float curves[4];
uniform vec4 paints[4];
in vec2 st;
out vec4 colour;

vec4 media(vec2 point, float level) {
  vec2 uv = (origin + point) / span;
  if (level < 0.5) return textureLod(under, uv, level);
  float finer = max(level - 1.0, 0.0);
  vec2 step_ = exp2(finer) / vec2(textureSize(under, 0));
  vec4 sum = textureLod(under, uv, finer) * 4.0;
  sum += (textureLod(under, uv + vec2(step_.x, 0.0), finer) + textureLod(under, uv - vec2(step_.x, 0.0), finer) +
          textureLod(under, uv + vec2(0.0, step_.y), finer) + textureLod(under, uv - vec2(0.0, step_.y), finer)) * 2.0;
  sum += textureLod(under, uv + step_, finer) + textureLod(under, uv - step_, finer) +
         textureLod(under, uv + vec2(step_.x, -step_.y), finer) + textureLod(under, uv + vec2(-step_.x, step_.y), finer);
  return sum / 16.0;
}

vec2 facing(vec2 at, float e) {
  return normalize(pow(at / max(at.x, at.y), vec2(e - 1.0)));
}

vec2 onto(vec2 at, float e) {
  float most = max(at.x, at.y);
  return at / (most * pow(pow(at.x / most, e) + pow(at.y / most, e), 1.0 / e));
}

float outside(vec2 corner, float r, float e) {
  if (e == 2.0 || r <= 0.0 || corner.x <= 0.0 || corner.y <= 0.0)
    return length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - r;
  vec2 at = corner / r;
  vec2 near = onto(at, e);
  for (int i = 0; i < 6; i++) {
    vec2 along = facing(near, e).yx * vec2(-1.0, 1.0);
    near = onto(max(near + along * dot(at - near, along), 1e-6), e);
  }
  return sign(dot(at - near, facing(near, e))) * distance(at, near) * r;
}

vec4 seen(vec2 point, float level) {
  vec4 shown = backed > 0.5 ? media(point, level) : vec4(0.0);
  float feather = max(1.0, exp2(soft) * 0.5);
  for (int i = 0; i < 4; i++) {
    if (i >= count) break;
    float away = outside(abs(point - boxes[i].xy) - boxes[i].zw + rounds[i], rounds[i], curves[i]);
    float cover = clamp(0.5 - away / feather, 0.0, 1.0) * paints[i].a * transmission;
    shown = shown * (1.0 - cover) + vec4(paints[i].rgb * cover, cover);
  }
  return shown;
}

void main() {
  vec2 point = st * size;
  vec2 from = point - size * 0.5;
  float edge;
  vec2 out_;
  if (primitive < 0) {
    vec3 field = textureLod(glyph, st, 0.0).rgb * 255.0 - 128.0;
    out_ = field.rg / 127.0;
    edge = field.b * depth / 118.0;
  } else if (primitive == 0) {
    edge = outside(abs(from) - size * 0.5 + radius, radius, curve);
    vec2 round = abs(from) - size * 0.5 + turn;
    out_ = round.x > 0.0 && round.y > 0.0
      ? sign(from) * (curve == 2.0 ? normalize(round) : facing(round, curve))
      : round.x > round.y ? vec2(sign(from.x), 0.0) : vec2(0.0, sign(from.y));
  } else {
    edge = liquidDistance(point);
    vec2 d = vec2(liquidDistance(point+vec2(0.65,0.))-liquidDistance(point-vec2(0.65,0.)),
                  liquidDistance(point+vec2(0.,0.65))-liquidDistance(point-vec2(0.,0.65)));
    out_ = d / max(1.30, length(d));
  }
  if (edge >= 0.5) { colour = vec4(0.0); return; }

  float slope = clamp(1.0 + edge / max(depth, 0.001), 0.0, 1.0);
  float response = curvature * smoothstep(0.0, 0.6, abs(bend) / max(depth, 0.001));
  float profile = mix(1.0 - sqrt(max(0.0, 1.0 - slope*slope)), curvedRay(slope, ${waterIndex}), response);
  float side = min(size.x, size.y);
  vec2 offset = (point - contact.xy * size) / max(side, 1.0);
  float pressure = contact.z * response * exp(-dot(offset, offset) * 4.5);
  float pull = bend * profile * (1.0 + pressure * 0.24);
  vec2 base = size * 0.5 + from / zoom - out_ * pull;
  base += offset * pressure * side * 0.19;
  vec2 spread = out_ * pull * split;

  if (waveCount > 0) {
    float taper = smoothstep(0.0, side * 0.1, -edge);
    vec2 displacement = vec2(0.);
    for (int i = 0; i < 3; i++) {
      if (i >= waveCount) break;
      vec2 centre = waves[i].xy * size;
      vec2 direction = point - centre;
      float r = length(direction);
      float age = waves[i].z;
      float front = age * length(max(centre, size - centre));
      float band = (r - front) / (side * 0.38);
      float envelope = max(0., 1. - band * band);
      float amount = waves[i].w * side * 0.27 * pow(1. - age, 1.5);
      displacement += direction / max(0.1, r) * amount * sin(band*9.) * envelope * envelope;
    }
    base += displacement * taper;
    spread -= displacement * taper * split;
  }

  float shoulder = response * smoothstep(0.17, 0.90, slope);
  float level = max(0.0, finest + mix(soft, min(soft, 0.65), shoulder) - 0.5 * pressure);
  level += diffusion * min(soft, 1.0) * (0.78 - 0.50 * shoulder);

  vec4 shown;
  if (dot(spread, spread) < 0.04) {
    shown = seen(base, level);
  } else {
    float wide = max(level, finest + log2(max(length(spread) / 3.0, 1.0)));
    vec4 a = seen(base + spread, wide);
    vec4 b = seen(base + spread * 0.6667, wide);
    vec4 c = seen(base + spread * 0.3333, wide);
    vec4 d = seen(base, wide);
    vec4 e = seen(base - spread * 0.3333, wide);
    vec4 f = seen(base - spread * 0.6667, wide);
    vec4 g = seen(base - spread, wide);
    shown = vec4(
      (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
      (b.g * 0.3333 + c.g * 0.6667 + d.g + e.g * 0.6667 + f.g * 0.3333) / 3.0,
      (e.b * 0.3333 + f.b * 0.6667 + g.b) * 0.5,
      (a.a + b.a + c.a + d.a + e.a + f.a + g.a) / 7.0
    );
  }

  vec3 reflection = vec3(0.);
  vec2 key = normalize(vec2(-0.46,-0.89) + contact.z * (contact.xy - 0.5));
  float incidence = dot(out_, key);
  if (backed > 0.5 && (response > 0.0 || light.y > 0.0) && slope > 0.0) {
    float reach = min(span.x, span.y) * 0.29;
    vec2 reflected = point - out_ * (reach * reflectionReach(slope) + pull);
    reflected += contact.z * (contact.xy - 0.5) * 0.26 * reach;
    float footprint = max(0.0, log2(reach / max(1.0, 9.0 * depth)));
    float reflectedLevel = max(0.0, finest + 2.35 + min(2.5, footprint * 0.75));
    vec2 uv = (origin + reflected) / span;
    vec2 margin = min(uv, 1.0 - uv) * span;
    float coverage = smoothstep(0.0, max(1.0,reach * 0.14), min(margin.x,margin.y));
    if (coverage > 0.0) {
      vec4 scene = textureLod(under, uv, reflectedLevel);
      vec3 delta = (scene.rgb * shown.a - shown.rgb * scene.a) * coverage;
      reflection = max(vec3(0.0), delta);
      float weight = response * reflectionWeight(slope) * (0.23 + pressure * 0.11);
      shown.rgb += delta * weight;
    }
    vec2 skyRay = normalize(vec2(out_.x * 0.85 + key.x * 0.32, -0.9 - abs(out_.y)));
    vec2 skyUV = (origin + point + skyRay * reach * (0.34 + 0.69 * reflectionReach(slope))) / span;
    vec4 sky = textureLod(under, clamp(skyUV, vec2(0.01), vec2(0.99)), reflectedLevel + 0.50);
    vec3 glimmer = max(vec3(0.0), sky.rgb * shown.a - shown.rgb * sky.a);
    float turnToLight = smoothstep(-0.40,0.86,incidence);
    float reflectedLight = response * reflectionWeight(slope) * (0.035 + 0.18 * turnToLight);
    shown.rgb += reflectedLight * glimmer;
    reflection = max(reflection, glimmer * (0.25 + turnToLight));
  }

  shown.rgb = min(shown.rgb * gain, shown.a);
  float grey = dot(shown.rgb, vec3(0.2126, 0.7152, 0.0722));
  shown.rgb = clamp(mix(vec3(grey), shown.rgb, saturation), 0.0, shown.a);
  float thickness = smoothstep(1.0, 11.0, depth / max(0.001, light.x));
  float wash = tint.a * (1.0 - shoulder * (1.0 - tint.a*tint.a) * 0.84);
  wash *= 1.0 - (1.0 - tint.a) * (1.0 - thickness) * 0.54;
  if (light.z > 0.0 && wash > 0.0 && backed > 0.5) {
    float chroma = max(max(tint.r,tint.g),tint.b) - min(min(tint.r,tint.g),tint.b);
    float neutral = 1.0 - smoothstep(0.012, 0.055, chroma);
    vec2 centre = clamp((origin + point) / span, vec2(0.0), vec2(1.0));
    float neighbourhood = max(0.0, finest + log2(32.0 * light.x));
    vec4 ambient = textureLod(under, centre, neighbourhood);
    float luminance = dot(ambient.rgb, vec3(0.2126, 0.7152, 0.0722));
    float opposing = mix(luminance, ambient.a - luminance, step(0.5,tint.g));
    float strength = neutral * thickness * smoothstep(0.0,0.23,tint.a);
    float adapt = light.z * strength * smoothstep(0.30,1.10,opposing);
    wash += 0.49 * adapt * (1.0 - wash) * (1.0 - 0.25 * shoulder);
  }
  if (primitive > 0) wash *= 0.28 + 0.72 * tint.a * tint.a;
  shown = shown * (1.0 - wash) + vec4(tint.rgb * wash, wash);

  if (slope > 0.0) {
    float lobe = pow(max(0.0, incidence), 5.0) + 0.72 * pow(max(0.0, -incidence), 7.0);
    float ridge = (slope - 0.885) * 9.25;
    float fresnel = exp(-ridge * ridge) * (1.0 - smoothstep(0.97, 1.0, slope));
    float shine = light.y * (lobe + 0.36 * abs(pressure)) * fresnel;
    float absorb = max(0.0, -out_.y * 0.65 + out_.x * 0.35);
    float shadowSide = (1.0 - smoothstep(-0.90,0.7,incidence)) * reflectionWeight(slope);
    shown.rgb *= 1.0 - response * (diffusion * shoulder * absorb * 0.25 + shadowSide * 0.1);
    vec3 specular = 1.45 * reflection + (1.72 - thickness * 0.70) * shown.rgb * (shown.a - shown.rgb);
    shown.rgb = min(vec3(shown.a), shown.rgb + shine * specular);
  }
  colour = shown * clamp(0.5 - edge, 0.0, 1.0);
}`;

export const UNIFORMS = [
  "size",
  "primitive",
  "glyph",
  "shapeData",
  "radius",
  "curve",
  "turn",
  "depth",
  "bend",
  "split",
  "zoom",
  "soft",
  "finest",
  "origin",
  "span",
  "saturation",
  "gain",
  "light",
  "tint",
  "backed",
  "curvature",
  "diffusion",
  "transmission",
  "contact",
  "waveCount",
  "waves",
  "count",
  "boxes",
  "rounds",
  "curves",
  "paints",
] as const;
