// GLSL ES 3.00. One vertex layout for everything solid; the sun is the only light, plus coloured shade.
const head = `#version 300 es
precision highp float;
`;
export const BONES = 22;

const lay = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aColor;
layout(location=3) in vec2 aUv;
layout(location=4) in vec4 aMeta;
`;

export const depthVs = `${head}${lay}
uniform mat4 uShadow;
uniform mat4 uBones[${BONES}];
void main() { gl_Position = uShadow * uBones[int(aMeta.x)] * vec4(aPos, 1.); }
`;
export const depthFs = `${head}
out vec4 o;
void main() { o = vec4(1.); }
`;

const light = `
uniform mat4 uShadow;
uniform highp sampler2DShadow uDepth;
uniform vec3 uSunWay, uSun, uShade, uHaze, uEye;
uniform float uSoft;
float shade(vec3 p, vec3 n) {
  vec3 q = (uShadow * vec4(p + n * .06, 1.)).xyz * .5 + .5;
  vec2 far = abs(q.xy - .5);
  float edge = smoothstep(.5, .42, max(far.x, far.y));
  if (edge <= 0. || q.z > 1.) return 1.;
  q.z -= .0011;
  float s = 0.;
  s += texture(uDepth, q + vec3(-uSoft, -uSoft * .4, 0.));
  s += texture(uDepth, q + vec3(uSoft * .4, -uSoft, 0.));
  s += texture(uDepth, q + vec3(uSoft, uSoft * .4, 0.));
  s += texture(uDepth, q + vec3(-uSoft * .4, uSoft, 0.));
  return mix(1., s * .25, edge);
}
vec3 lit(vec3 base, vec3 n, float s) {
  float d = max(dot(n, uSunWay), 0.) * s;
  return base * (uShade * (.62 + .38 * n.y) + uSun * d);
}
vec3 haze(vec3 c, vec3 p) {
  float d = distance(p, uEye);
  return mix(c, uHaze, clamp((d - 60.) / 420., 0., .5));
}
`;

// Anything standing between the camera and the truck dissolves: the start sign, a board, a wall.
const cutaway = `
uniform vec4 uTruck; // where, and how wide a hole
uniform float uAbove; // leave what is lower than this
void cut(vec3 p, float up) {
  if (p.y < uAbove || up > .5 && up < .99) return; // a slope is road, whatever is painted on it
  vec3 way = uTruck.xyz - uEye, q = p - uEye;
  float t = dot(q, way) / dot(way, way);
  float gone = smoothstep(uTruck.w + 1.5, uTruck.w, length(q - way * t)) * smoothstep(.88, .7, t);
  if (gone > fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584))))) discard;
}
`;

export const solidVs = `${head}${lay}
uniform mat4 uView;
uniform mat4 uBones[${BONES}];
uniform vec3 uInk[3];
uniform vec2 uNumber;
uniform float uNumberSize;
out vec3 vPos, vNormal, vColor;
out vec2 vUv;
flat out vec3 vKind;
void main() {
  mat4 m = uBones[int(aMeta.x)];
  vec4 p = m * vec4(aPos, 1.);
  vPos = p.xyz;
  vNormal = mat3(m) * aNormal;
  int ink = int(aMeta.y);
  vColor = ink > 0 ? uInk[ink - 1] * aColor.rgb : aColor.rgb;
  vUv = aMeta.w > 1.5 ? uNumber + aUv * uNumberSize : aUv;
  vKind = vec3(aMeta.z / 255., aMeta.w, ink > 0 ? 1. : 0.);
  gl_Position = uView * p;
}
`;
export const solidFs = `${head}
in vec3 vPos, vNormal, vColor;
in vec2 vUv;
flat in vec3 vKind;
uniform sampler2D uSheet;
uniform float uGlow, uFlash;
out vec4 o;
${light}
//CUT
void main() {
  //cut
  vec3 n = normalize(vNormal);
  vec3 base = vColor;
  if (vKind.y > .5) base *= texture(uSheet, vUv).rgb;
  float s = shade(vPos, n);
  vec3 c = lit(base, n, s);
  if (vKind.z > .5) {
    vec3 e = normalize(uEye - vPos), h = normalize(e + uSunWay);
    c += uSun * (pow(max(dot(n, h), 0.), 48.) * .55 * s + pow(1. - max(dot(n, e), 0.), 3.) * .1);
  }
  c = mix(c, vColor, vKind.x * uGlow);
  c = mix(c, vec3(1., .96, .86), uFlash);
  o = vec4(haze(c, vPos), 1.);
}
`;

/** The same for things that never move out of the way. */
export const arenaFs = solidFs.replace('//CUT', cutaway).replace('//cut', 'cut(vPos, normalize(vNormal).y);');

export const groundFs = `${head}
in vec3 vPos, vNormal, vColor;
in vec2 vUv;
flat in vec3 vKind;
uniform sampler2D uFloor, uGrit;
uniform vec4 uBounds; // corner x, z and 1/size
uniform vec4 uPools[8]; // x, z, radius, 1 mud or 2 water
uniform vec3 uOutside, uSkyLow;
uniform float uTime;
out vec4 o;
${light}
void main() {
  vec3 n = normalize(vNormal);
  vec2 uv = (vPos.xz - uBounds.xy) * uBounds.zw;
  vec3 g1 = texture(uGrit, vPos.xz * .11).rgb, g2 = texture(uGrit, vPos.xz * .6).rgb;
  vec2 e = smoothstep(vec2(0.), vec2(.015), uv) * smoothstep(vec2(0.), vec2(.015), 1. - uv);
  vec3 base = mix(uOutside, texture(uFloor, uv + (g2.rg - .5) * .0016).rgb, e.x * e.y) * vColor;
  float near = smoothstep(75., 8., distance(vPos, uEye));
  base *= .84 + .16 * g1.g * 2. + (g2.r - .5) * .42 * near + (g1.r - .5) * .12;
  vec3 bump = normalize(n + vec3(g2.r - .5, 0., g2.g - .5) * .5 * near);
  float wet = 0., deep = 0.;
  for (int i = 0; i < 8; i++) {
    if (uPools[i].w < .5) continue;
    float d = distance(vPos.xz, uPools[i].xy) + (g1.g - .5) * 5.;
    float in1 = smoothstep(uPools[i].z, uPools[i].z - .5, d) * step(vPos.y, .05);
    wet = max(wet, in1);
    if (uPools[i].w > 1.5) deep = max(deep, smoothstep(uPools[i].z - .4, uPools[i].z - 1.2, d) * step(vPos.y, .05));
  }
  float s = shade(vPos, n);
  base *= 1. - wet * .45;
  vec3 c = lit(base, bump, s);
  vec3 eye = normalize(uEye - vPos);
  vec3 ripple = normalize(vec3(sin(vPos.x * 2.1 + uTime * 1.7) + sin(vPos.z * 3.3 - uTime * 1.3), 16., cos(vPos.z * 2.4 + uTime * 1.5) + sin(vPos.x * 3.1 + uTime)));
  float fres = .16 + .7 * pow(1. - max(dot(eye, ripple), 0.), 3.);
  c = mix(c, uSkyLow, deep * fres);
  c += uSun * pow(max(dot(ripple, normalize(eye + uSunWay)), 0.), 90.) * (deep + wet * .25) * s;
  o = vec4(haze(c, vPos), 1.);
}
`;

// The crowd and the horizon share this: a cut-out picture, optionally hopping.
export const crowdVs = `${head}${lay}
uniform mat4 uView;
uniform float uTime, uCheer;
uniform vec3 uFocus;
out vec2 vUv;
out vec3 vPos, vColor;
void main() {
  vec3 p = aPos;
  float phase = aMeta.x * .37;
  float near = smoothstep(46., 10., distance(p.xz, uFocus.xz));
  float go = clamp(uCheer * (.35 + near) + near * .3, 0., 1.);
  p.y += max(0., sin(uTime * (5.5 + mod(aMeta.x, 5.) * .6) + phase)) * .42 * go * step(.5, aMeta.x);
  vUv = aUv;
  vPos = p;
  vColor = aColor.rgb;
  gl_Position = uView * vec4(p, 1.);
}
`;
export const crowdFs = `${head}
in vec2 vUv;
in vec3 vPos, vColor;
uniform sampler2D uSheet;
uniform vec3 uTint, uHaze, uEye;
uniform float uFar;
out vec4 o;
${cutaway}
void main() {
  cut(vPos, 0.);
  vec4 t = texture(uSheet, vUv);
  if (t.a < .45) discard;
  vec3 c = t.rgb / max(t.a, .01) * vColor * uTint;
  o = vec4(mix(c, uHaze, uFar), 1.);
}
`;

export const skyVs = `${head}
uniform vec3 uRight, uUp, uAhead;
out vec3 vRay;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1.;
  vRay = uAhead + uRight * p.x + uUp * p.y;
  gl_Position = vec4(p, .99999, 1.);
}
`;
export const skyFs = `${head}
in vec3 vRay;
uniform vec3 uTop, uLow, uSunWay, uSun;
uniform sampler2D uGrit;
uniform float uTime, uNight;
out vec4 o;
void main() {
  vec3 r = normalize(vRay);
  float h = clamp(r.y, 0., 1.);
  vec3 c = mix(uLow, uTop, smoothstep(0., .42, h));
  // Flat bands of cloud, the way they are cut out of paper.
  vec2 q = r.xz / (h + .22);
  float f = texture(uGrit, q * vec2(.05, .11) + vec2(uTime * .0004, 0.)).g + texture(uGrit, q * vec2(.13, .3)).g * .45;
  float cloud = smoothstep(.78, .83, f) * smoothstep(.1, .24, h) * (1. - uNight * .75);
  c = mix(c, mix(uLow, vec3(1.), .5), cloud * .62);
  float d = max(dot(r, normalize(vec3(uSunWay.x, uSunWay.y * .42, uSunWay.z))), 0.);
  c += uSun * (pow(d, 9.) * .1 + smoothstep(.9972, .998, d) * .55 * (1. - cloud));
  float star = step(.988, texture(uGrit, q * 1.7).b) * step(.45, h) * uNight;
  c += star * .5;
  o = vec4(c, 1.);
}
`;

// Dust, clods, glows and confetti. Premultiplied: .add near 1 adds light, 0 covers.
export const speckVs = `${head}
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aAt; // xyz, size
layout(location=2) in vec4 aInk;
layout(location=3) in vec4 aKind; // cell, add, turn, unused
uniform mat4 uView;
uniform vec3 uRight, uUp;
out vec2 vUv;
out vec4 vInk;
out float vAdd;
void main() {
  float a = aKind.z * 6.2831853;
  vec2 c = mat2(cos(a), sin(a), -sin(a), cos(a)) * aCorner * aAt.w;
  vUv = vec2((aKind.x * 255. + (aCorner.x * .96 + 1.) * .5) * .25, (aCorner.y * .96 + 1.) * .5);
  vInk = aInk;
  vAdd = aKind.y;
  gl_Position = uView * vec4(aAt.xyz + uRight * c.x + uUp * c.y, 1.);
}
`;
export const speckFs = `${head}
in vec2 vUv;
in vec4 vInk;
in float vAdd;
uniform sampler2D uSheet;
out vec4 o;
void main() {
  float a = texture(uSheet, vUv).a * vInk.a;
  o = vec4(vInk.rgb * a, a * (1. - vAdd));
}
`;

export const skidVs = `${head}
layout(location=0) in vec4 aAt; // xyz, alpha
uniform mat4 uView;
out float vA;
void main() { vA = aAt.w; gl_Position = uView * vec4(aAt.xyz, 1.); gl_Position.z -= .0004 * gl_Position.w; }
`;
export const skidFs = `${head}
in float vA;
uniform vec3 uRut;
out vec4 o;
void main() { o = vec4(uRut * vA, vA); }
`;
