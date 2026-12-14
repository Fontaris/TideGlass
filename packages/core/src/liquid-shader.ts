import { primitives } from "@tideglass/motion/liquid-geometry";

export const liquidGLSL = `
uniform int primitive;
uniform vec4 shapeData[9];

float unionSdf(float a, float b, float blend) {
  if (blend <= 0.0) return min(a, b);
  float d = max(0.0, blend - abs(a - b));
  return min(a, b) - d * d / (4.0 * blend);
}

float liquidDistance(vec2 p) {
  vec2 c = p - size * 0.5;
  vec4 a = shapeData[0];
  vec4 b = shapeData[1];
  if (primitive == ${primitives.beads}) {
    float d = max(size.x,size.y);
    for (int i=0;i<8;i++) {
      if (i >= int(a.x)) break;
      vec4 bead = shapeData[i+1];
      d = unionSdf(d, length(p-bead.xy) - bead.z, a.y);
    }
    return d;
  }
  if (primitive == ${primitives.voice}) {
    int bin = int(clamp(floor(p.x/a.z), 0., a.x-1.));
    float level = shapeData[1+bin/4][bin%4];
    return length(vec2(p.x - a.z*(float(bin)+0.5),max(0.,abs(c.y)-a.w*level))) - a.y;
  }
  if (primitive == ${primitives.flight}) {
    return length(vec2(dot(c, a.xy)/a.z, dot(c,vec2(-a.y,a.x))*a.z))-a.w;
  }
  if (primitive == ${primitives.merge}) {
    vec2 uv = vec2(abs(c.x)/a.w, c.y*a.w);
    vec2 dx = vec2(a.x/a.w,0.);
    return unionSdf(length(uv-dx), length(uv+dx),a.z)-a.y;
  }
  if (primitive == ${primitives.pool}) {
    float wave = b.y * sin(c.x/b.x*3.) * max(0.,(a.y-p.y)/a.z);
    vec2 q = abs(vec2(c.x,p.y-a.y+wave))-a.xz+a.w;
    return length(max(q,0.))+min(max(q.x,q.y),0.)-a.w;
  }
  if (primitive == ${primitives.stream}) {
    float bulb = p.x-a.x;
    float head = length(vec2(bulb,c.y*sqrt(1.-b.x*0.18)))-a.z;
    float wake = exp(-bulb*bulb/(a.z*a.z*7.84))*b.x;
    float stream = length(vec2(p.x-clamp(p.x,a.y,a.x),c.y))-a.w*(1.-0.16*wake);
    return unionSdf(stream,head,a.z*0.58+0.001);
  }
  return 1.;
}
`;
