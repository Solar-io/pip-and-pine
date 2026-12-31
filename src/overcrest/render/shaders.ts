// All GLSL. Light is linear; colours arrive as screen values and are squared on the way in,
// and leave through a film curve and a square root. The alpha channel carries glow for the bloom.
import { CLOUD_TOP } from './clouds';

const HEAD = `precision highp float;
precision highp int;
precision highp sampler2DShadow;
`;
export const LIGHT = `
uniform vec3 uEye, uSun, uSunCol, uUp, uDown, uHor, uMid, uZen, uHaze;
uniform vec4 uFog; // density, fall with height, base height, most
uniform float uTime, uExpo, uSnow;
uniform vec4 uHead, uFlare; // headlamps and nitro: place, strength
uniform vec3 uHeadDir, uFlareCol;
uniform sampler2D uNoise;
uniform sampler2DShadow uShadow;
uniform mat4 uShadowM;
vec3 skyTone(vec3 d) {
  float h = max(d.y, 0.);
  vec3 c = mix(uHor, uMid, smoothstep(0., .2, h));
  c = mix(c, uZen, smoothstep(.12, .7, h));
  float s = max(dot(d, uSun), 0.);
  return c + uHaze * (pow(s, 5.) * .3 + pow(s, 40.) * .5) * (1. - .6 * h);
}
vec3 haze(vec3 c, vec3 p, float k) {
  vec3 v = p - uEye;
  float d = length(v);
  v /= max(d, .001);
  float f = 1. - exp(-pow(d * uFog.x * k, 1.35));
  f *= mix(.35, 1., exp(-max(p.y - uFog.z, 0.) * uFog.y));
  return mix(c, skyTone(normalize(vec3(v.x, max(v.y, 0.) * .4 + .015, v.z))), min(f, uFog.w));
}
float shade(vec3 p, vec3 n) {
  vec3 q = (uShadowM * vec4(p + n * .09, 1.)).xyz;
  float e = max(abs(q.x - .5), abs(q.y - .5)) * 2.;
  if (e > 1. || q.z > 1.) return 1.;
  q.z -= .0006;
  float t = 1. / 2048.;
  float s = texture(uShadow, q + vec3(-.7 * t, -.3 * t, 0.)) + texture(uShadow, q + vec3(.3 * t, -.7 * t, 0.)) +
    texture(uShadow, q + vec3(.7 * t, .3 * t, 0.)) + texture(uShadow, q + vec3(-.3 * t, .7 * t, 0.));
  return mix(s * .25, 1., smoothstep(.82, 1., e));
}
vec3 lamps(vec3 p, vec3 n) {
  vec3 out3 = vec3(0.);
  if (uHead.w > 0.) {
    vec3 v = p - uHead.xyz;
    float d = length(v);
    v /= d;
    float cone = smoothstep(.86, .985, dot(v, uHeadDir));
    out3 += vec3(1., .86, .6) * cone * uHead.w * max(dot(n, -v) * .8 + .2, 0.) * 26. / (18. + d * d * .12);
  }
  if (uFlare.w > 0.) {
    vec3 v = uFlare.xyz - p;
    float d2 = dot(v, v);
    out3 += uFlareCol * uFlare.w * max(dot(n, normalize(v)) * .7 + .3, 0.) * 5. / (1.6 + d2);
  }
  return out3;
}
vec3 film(vec3 c) {
  c *= uExpo;
  return sqrt(clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.));
}
`;

const PLACE = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aNrm;
layout(location=2) in vec4 aCol;
layout(location=3) in vec2 aUv;
layout(location=4) in vec4 aMat;
layout(location=5) in vec4 iPos; // place and heading
layout(location=6) in vec4 iScl; // stretch and a number of its own
layout(location=7) in vec4 iTint; // colour and daylight
uniform float uFar;
uniform float uWind;
uniform vec3 uFrom;
uniform float uClock;
vec3 put(vec3 p) {
  float c = cos(iPos.w), s = sin(iPos.w);
  return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
}
vec3 world() {
  float near = 1. - smoothstep(uFar * .84, uFar, distance(iPos.xyz, uFrom) * step(.5, iScl.x + iScl.y));
  vec3 p = iPos.xyz + put(aPos * iScl.xyz * mix(1., near, step(1., uFar)));
  float w = max(aNrm.w, 0.);
  if (w > 0.) {
    float t = uClock * (1.4 + iScl.w * .5) + p.x * .23 + p.z * .19 + iScl.w * 6.;
    p += vec3(sin(t) + .4 * sin(t * 2.7 + 1.), .3 * sin(t * 1.9), cos(t * .83)) * w * uWind;
  }
  return p;
}
`;
export const WORLD_V = HEAD + PLACE + `
uniform mat4 uView;
out vec3 vPos;
out vec3 vNrm;
out vec4 vCol;
out vec2 vUv;
out float vDay;
flat out vec4 vMat;
flat out float vOwn;
void main() {
  vPos = world();
  vNrm = put(aNrm.xyz / iScl.xyz);
  vec3 c = aCol.rgb * mix(vec3(1.), iTint.rgb, aMat.y / 255.);
  vCol = vec4(c * c, aCol.a);
  vUv = aUv * mix(vec2(1.), vec2(max(iScl.x, iScl.z), iScl.y), step(1.5, aMat.x) * step(aMat.x, 3.5));
  vDay = iTint.a * (1. - aMat.w / 255.);
  vMat = vec4(aMat.xyz, step(iScl.x, 0.)); // a prop stretched by a minus number is a mirror image
  vOwn = iScl.w;
  gl_Position = uView * vec4(vPos, 1.);
}`;

export const WORLD_F = HEAD + LIGHT + `
in vec3 vPos;
in vec3 vNrm;
in vec4 vCol;
in vec2 vUv;
in float vDay;
flat in vec4 vMat;
flat in float vOwn;
uniform sampler2D uSigns;
uniform float uFogK, uNight;
uniform vec3 uLamp;
out vec4 color;
float bar(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vOwn * 61.7) * 43758.547); }
void main() {
  vec3 n = normalize(vNrm);
  if (gl_FrontFacing != (vMat.w < .5)) n = -n;
  vec3 v = normalize(uEye - vPos);
  vec3 a = vCol.rgb;
  float glow = vCol.a, thin = 0., gloss = 0., pale = 0.;
  int m = int(vMat.x + .5), look = int(vMat.z + .5);
  vec2 side = abs(n.y) > .6 ? vPos.xz : vec2(vPos.x + vPos.z, vPos.y);
  vec4 g1 = texture(uNoise, side * .021), g2 = texture(uNoise, side * .17);
  vec3 lit = vec3(0.);
  if (m == 1) { // leaves
    float speck = texture(uNoise, vec2(vPos.x + vPos.z, vPos.y - vPos.x * .3) * .11).g * .6 + g1.r * .4;
    a *= mix(.62, 1.42, smoothstep(.3, .72, speck));
    a = mix(a, a * vec3(1.25, 1.06, .7), g1.r * .5);
    thin = .55;
  } else if (m == 2) { // walls with windows
    vec2 cell = look == 1 ? vec2(2.3, 3.1) : look == 2 ? vec2(4.2, 3.4) : look == 3 ? vec2(2.7, 2.7) : look == 5 ? vec2(3.4, 3.2) : vec2(2.7, 3.05);
    vec2 q = vUv / cell, id = floor(q), f = fract(q) * cell;
    vec2 w = clamp(fwidth(vUv) * .8, .008, 2.);
    float soft = clamp(1. - max(w.x, w.y) / (cell.x * .42), 0., 1.);
    float r = rnd(id), r2 = rnd(id + 17.3);
    vec3 wall = a * (.86 + .3 * g1.r) * (.94 + .12 * g2.g);
    vec3 refl = skyTone(reflect(-v, n)) * .55 + vec3(.012, .02, .025);
    if (look == 0) { // harbour town: shutters, sills, flower boxes
      float win = bar(f.x, .86, 1.84, w.x) * bar(f.y, .85, 2.4, w.y);
      float frame = bar(f.x, .78, 1.92, w.x) * bar(f.y, .77, 2.5, w.y);
      float cross_ = max(bar(f.x, 1.31, 1.39, w.x), bar(f.y, 1.72, 1.8, w.y));
      float shut = (bar(f.x, .32, .8, w.x) + bar(f.x, 1.9, 2.38, w.x)) * bar(f.y, .8, 2.46, w.y);
      float slat = .8 + .2 * step(.5, fract(f.y * 6.));
      vec3 sc = mix(vec3(.02, .16, .17), vec3(.09, .2, .11), step(.4, rnd(vec2(3.1, 8.8))));
      sc = mix(sc, vec3(.4, .11, .05), step(.72, rnd(vec2(5.1, 2.8))));
      float box_ = bar(f.x, .72, 1.98, w.x) * bar(f.y, .58, .82, w.y) * step(.45, r2);
      wall = mix(wall, sc * slat, shut * soft);
      wall = mix(wall, vec3(.75, .7, .58), frame * soft);
      wall = mix(wall, mix(refl, vec3(.02, .03, .03), .35), win * (1. - cross_) * soft);
      wall = mix(wall, wall * .55, bar(f.y, 2.28, 2.42, w.y) * win * soft);
      wall = mix(wall, vec3(.16, .05, .02), box_ * soft);
      float petals = step(.52, texture(uNoise, vUv * 1.3).g) * bar(f.x, .7, 2., w.x) * bar(f.y, .74, 1.02, w.y) * step(.45, r2);
      wall = mix(wall, mix(vec3(.62, .06, .05), vec3(.1, .22, .06), step(.55, texture(uNoise, vUv * 2.1).r)), petals * soft);
      wall *= mix(.62, 1., smoothstep(0., 1.1, vUv.y));
      wall = mix(wall, wall * 1.12, bar(f.y, 0., .12, w.y));
      gloss = win * soft * .3;
    } else if (look == 1) { // towers at night
      float win = bar(f.x, .22, 2.08, w.x) * bar(f.y, .7, 2.62, w.y);
      float mull = bar(f.x, 1.1, 1.2, w.x);
      float on = step(.5, r) * (.45 + .75 * r2);
      vec3 warm = mix(vec3(1., .52, .16), vec3(1., .78, .45), rnd(id + 3.));
      warm = mix(warm, vec3(.25, .75, .7), step(.93, rnd(id + 9.)));
      float inner = mix(1., .45, smoothstep(.9, 2.5, f.y)) * (.75 + .5 * texture(uNoise, vUv * .6).g);
      wall = mix(wall, refl * .8, win * soft);
      lit += warm * on * inner * win * (1. - mull) * soft * 1.25 + warm * .2 * (1. - soft);
      glow = max(glow, on * win * .34 * soft);
      wall *= .8 + .3 * bar(f.y, 0., .22, w.y);
    } else if (look == 2) { // shop fronts, lit from inside
      float win = bar(f.x, .3, 3.9, w.x) * bar(f.y, .5, 2.7, w.y);
      float door = bar(f.x, 1.5, 2.6, w.x) * bar(f.y, .05, 2.7, w.y);
      float shelf = step(.42, texture(uNoise, vec2(vUv.x * .42, floor(f.y * 2.4) * .37)).g) * step(.2, fract(f.y * 2.4));
      vec3 warm = mix(vec3(1., .5, .16), vec3(1., .72, .36), r) * (uNight > .5 ? 1.7 : .42);
      float shut = step(r2, .2), cloth = bar(f.y, 2.1, 2.72, w.y) * bar(f.x, 1.35, 2.75, w.x) * step(.42, r2) * soft;
      warm = mix(warm, warm.bgr * vec3(.7, 1.1, 1.), step(.86, r2) * .8) * (1. - shut);
      wall = mix(wall, mix(vec3(.03), a * (.5 + .4 * step(.5, fract(f.y * 5.))), shut), max(win, door) * soft);
      vec3 dye = r < .4 ? vec3(.5, .045, .03) : r < .7 ? vec3(.03, .12, .25) : vec3(.03, .2, .15);
      wall = mix(wall, dye, cloth * (1. - .8 * bar(fract(f.x / .45) * .45, 0., .03, w.x)));
      warm *= 1. - cloth * .82;
      lit += warm * (.45 + .55 * smoothstep(3., .4, f.y)) * mix(1., .34, shelf) * max(win, door) * soft + warm * .25 * (1. - soft);
      glow = max(glow, max(win, door) * soft * (1. - shut) * (1. - cloth) * (uNight > .5 ? .38 : .06));
    } else if (look == 3) { // timber chalets
      wall *= .78 + .3 * smoothstep(0., .12, fract(vUv.y * 3.6)) * (.8 + .4 * texture(uNoise, vec2(vUv.x * .05, floor(vUv.y * 3.6) * .31)).r);
      float win = bar(f.x, .85, 1.85, w.x) * bar(f.y, .85, 1.95, w.y), frame = bar(f.x, .72, 1.98, w.x) * bar(f.y, .72, 2.08, w.y);
      float cross_ = max(bar(f.x, 1.31, 1.39, w.x), bar(f.y, 1.36, 1.44, w.y));
      wall = mix(wall, vec3(.72, .68, .6), frame * soft);
      wall = mix(wall, vec3(.05, .035, .02), win * soft);
      lit += vec3(1., .5, .16) * win * (1. - cross_) * soft * (.5 + .7 * r);
      glow = max(glow, win * soft * .3);
    } else if (look == 4) { // temple stone
      vec2 b = vUv / vec2(1.5, .8);
      b.x += .5 * step(1., mod(b.y, 2.));
      vec2 e = fract(b), be = fwidth(vUv) + .02;
      float gap = 1. - bar(e.x, be.x, 1. - be.x * .4, be.x) * bar(e.y, be.y * 1.4, 1. - be.y * .4, be.y);
      wall *= .72 + .5 * rnd(floor(b));
      wall *= 1. - .55 * gap;
      wall = mix(wall, vec3(.07, .13, .03), smoothstep(.52, .75, g1.r + g2.g * .25) * .85);
    } else { // adobe
      float win = bar(f.x, 1.2, 2.1, w.x) * bar(f.y, 1.1, 2.1, w.y) * step(.35, r);
      float beam = bar(f.x, 1.02, 2.28, w.x) * bar(f.y, 2.1, 2.34, w.y) * step(.35, r);
      wall = mix(wall, vec3(.03, .05, .05), win * soft);
      wall = mix(wall, vec3(.14, .06, .025), beam * soft);
    }
    a = wall;
  } else if (m == 3) { // rock in layers
    float y = vPos.y + (g1.r - .5) * mix(1.1, 3.4, vDay) + vPos.x * .01;
    float band = texture(uNoise, vec2(.13, y * mix(.11, .055, vDay))).r * .65 + texture(uNoise, vec2(.61, y * .21)).g * .35;
    a *= mix(.58, 1.34, smoothstep(.25, .75, band)) * (.82 + .36 * g2.g);
    a = mix(a, a * vec3(1.35, 1.12, .8), smoothstep(.6, .66, band) * .55);
    float crack = texture(uNoise, vec2(vPos.x + vPos.z, vPos.y * .35) * .06).b;
    a *= mix(mix(.86, .55, vDay), 1., smoothstep(.0, .22, crack));
    a = mix(a, dot(a, vec3(.35, .5, .15)) * vec3(1.35, .95, .72), .42 * (1. - vDay));
  } else if (m == 4) { // planks and trunks
    a *= .74 + .5 * texture(uNoise, vec2(vUv.x * .9, vUv.y * .07)).g;
    a *= .9 + .1 * smoothstep(0., .1, fract(vUv.x * 3.));
  } else if (m == 5) { // glass
    gloss = 1.;
    a *= .5;
  } else if (m == 6) { // printed boards
    vec4 s = texture(uSigns, vUv);
    a = s.rgb * s.rgb * vCol.rgb;
    glow *= max(a.r, max(a.g, a.b)) * 1.3;
    lit += a * vCol.a * 2.4;
  } else if (m == 7) { // lava
    vec2 q = side * .06 + vec2(uTime * .012, uTime * .03);
    float c = texture(uNoise, q + texture(uNoise, side * .02 - uTime * .008).r * .5).b;
    float heat = 1. - smoothstep(.05, .55, c);
    lit += mix(vec3(.5, .035, .004), vec3(1., .45, .07), heat) * (.35 + 2.2 * heat);
    a = vec3(.02);
    glow = .25 + .6 * heat;
  } else if (m == 8) { // cloth
    thin = .6;
    a *= .93 + .14 * g2.g;
    if (look == 1) a = mix(a, vec3(.86, .8, .66), step(.5, fract(vUv.x * .9)));
    if (look == 2) a = mix(a, vec3(.02, .02, .025), abs(step(.5, fract(vUv.x)) - step(.5, fract(vUv.y))));
  } else if (m == 9) { // open ground
    float fine = texture(uNoise, vPos.xz * .31).g, far = texture(uNoise, vPos.xz * .0068).r;
    a *= .62 + .42 * g2.r + .34 * fine;
    a *= mix(vec3(.86, .9, .95), vec3(1.16, 1.06, .92), smoothstep(.3, .7, far));
    pale = fine * .4;
  } else if (m == 10) { // roof tiles
    vec2 q = vUv * vec2(2.6, 2.2);
    float w = clamp(1.4 - fwidth(q.y) * 1.6, 0., 1.);
    a *= mix(.9, (.62 + .5 * smoothstep(0., .35, fract(q.y))) * (.8 + .25 * sin(q.x * 6.28)), w);
    a *= .8 + .42 * texture(uNoise, floor(q) * .13).g;
  } else if (m == 11) { // painted metal
    a *= .84 + .26 * g2.g;
    gloss = .35;
  } else if (m == 12) { // ice
    float vein = texture(uNoise, vPos.xz * .05 + vPos.y * .04).b;
    a *= .8 + .4 * g1.r;
    a = mix(a * 1.5 + .05, a, smoothstep(0., .16, vein));
    gloss = .7;
    thin = .5;
    lit += a * .1;
  } else if (m == 13) { // kerbs
    float w = fwidth(vUv.y) * .5;
    float k = smoothstep(.5 - w, .5 + w, abs(fract(vUv.y * .25) - .5) * 2.);
    a = mix(vec3(.82, .77, .64), a, w > .6 ? .5 : k) * (.75 + .35 * g2.g);
  } else if (m == 14) { // rough stone and concrete
    a *= .7 + .34 * g1.r + .3 * g2.g;
    float joint = smoothstep(0., .05 + fwidth(vUv.x), abs(fract(vUv.x * .4) - .5) * 2. < .97 ? 1. : 0.);
    a *= mix(.62, 1., joint);
  } else a *= .86 + .28 * g2.g;

  if (uSnow > 0. && look != 9 && m != 6 && m != 12 && m != 13 && m != 7) {
    float s = smoothstep(.42, .62, n.y + (g2.g - .5) * .35) * uSnow * step(.4, vDay);
    if (m == 9) s = 0.;
    a = mix(a, vec3(.86, .91, 1.) * (.9 + .12 * g2.r), s);
    gloss *= 1. - s;
    lit *= 1. - s;
    glow *= 1. - s;
  }
  float nl = dot(n, uSun);
  float sun = max(nl, 0.);
  float dark = vDay > .4 ? shade(vPos, n) : 0.;
  float through = thin * (max(-nl, 0.) * .7 + .22 + .5 * pow(max(dot(-v, uSun), 0.), 3.));
  vec3 day = mix(uDown, uUp, n.y * .5 + .5) * (.75 + .25 * max(dot(n, v), 0.));
  vec3 light = uSunCol * dark * (sun * (1. - thin * .3) + through) + day * mix(.22, 1., vDay) + uLamp * (1. - vDay) + lamps(vPos, n);
  vec3 c = a * light + lit;
  if (gloss > 0.) {
    vec3 r = reflect(-v, n);
    float fr = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.);
    vec3 env = r.y > 0. ? skyTone(r) : uDown * .7;
    c += (env * (fr * 1.1 + .06) * mix(.25, 1., vDay) + uSunCol * dark * pow(max(dot(r, uSun), 0.), 90.) * 1.6) * gloss;
  }
  c = haze(c, vPos, uFogK);
  color = vec4(film(c), glow * (1. - .5 * smoothstep(200., 900., distance(uEye, vPos))));
}`;

export const SHADOW_V = HEAD + PLACE + `
uniform mat4 uView;
void main() { gl_Position = uView * vec4(world(), 1.); }`;
export const SHADOW_F = HEAD + `void main() {}`;

// The road: x across and s along arrive as numbers, so every mark stays sharp.
export const ROAD_V = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aRoad; // across, along, half width, daylight
layout(location=2) in vec4 aKind; // curve, main or side road, wear, spare
uniform mat4 uView;
out vec3 vPos;
out vec4 vRoad;
out vec4 vKind;
void main() {
  vPos = aPos;
  vRoad = aRoad;
  vKind = aKind;
  gl_Position = uView * vec4(aPos, 1.);
}`;
export const ROAD_F = HEAD + LIGHT + `
in vec3 vPos;
in vec4 vRoad;
in vec4 vKind;
uniform vec3 uTar, uTar2, uMark, uEdge, uDust, uSide, uLamp;
uniform vec4 uStyle; // wet, dust or snow at the edges, side road look, lamp glow
uniform float uFinish;
uniform vec4 uCuts[2]; // from, to, side, spare
uniform sampler2D uPrev;
uniform mat4 uPrevM;
out vec4 color;
float bar(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
void main() {
  float x = vRoad.x, s = vRoad.y, hw = vRoad.z, day = vRoad.w;
  vec3 v = uEye - vPos;
  float far = length(v);
  v /= far;
  float wx = max(fwidth(x), .004), ws = max(fwidth(s), .004);
  vec4 big = texture(uNoise, vPos.xz * .017), mid = texture(uNoise, vPos.xz * .09), fine = texture(uNoise, vPos.xz * .72);
  // Streaks along the road: this is most of what the eye reads as speed.
  float streak = texture(uNoise, vec2(x * .16, s * .0065)).g;
  vec3 n = vec3(0., 1., 0.);
  vec3 a;
  float wet = 0., glow = 0.;
  if (vKind.y < .5) {
    a = mix(uTar, uTar2, smoothstep(.3, .72, big.r)) * (.7 + .34 * fine.g + .3 * mid.g) * (.8 + .4 * streak);
    float lane = hw * .5;
    float wheel = min(min(abs(abs(x) - lane - .85), abs(abs(x) - lane + .85)), 9.);
    a *= 1. - .26 * smoothstep(.55, .05, wheel) * (.5 + .7 * streak);
    // Seams and tar patches.
    float seam = bar(fract(s / 24. + .03 * mid.r) * 24., 0., .1, ws);
    a *= 1. - .4 * seam;
    float crack = smoothstep(.07, .0, texture(uNoise, vPos.xz * .043).b) * smoothstep(.55, .7, big.g + .1);
    a *= 1. - .5 * crack;
    float patch_ = step(.74, texture(uNoise, vec2(floor(s / 9.) * .173, floor(x / 3.) * .31)).g) * bar(fract(s / 9.), .1, .72, ws / 9.) * bar(fract(x / 3.), .08, .92, wx / 3.);
    a = mix(a, a * .68, patch_ * .8);
    // Paint, worn thin.
    float worn = smoothstep(.16, .5, fine.g * .5 + mid.g * .5 + .12);
    float dash = bar(fract(s / 12.) * 12., 0., 5., ws);
    float centre = bar(abs(x), -.1, .11, wx) * dash + (bar(abs(x), -.1, .11, wx) * step(.0035, abs(vKind.x))) * (1. - dash);
    float lanes = bar(abs(abs(x) - hw * .5), -.1, .08, wx) * bar(fract(s / 12. + .5) * 12., 0., 3., ws) * .7;
    float edge = bar(abs(x), hw - .62, hw - .4, wx);
    a = mix(a, uMark, clamp(centre, 0., 1.) * worn * .95);
    a = mix(a, uEdge, clamp(edge + lanes, 0., 1.) * worn * .85);
    // Start grid and the two chequered lines.
    if (s < 26.) {
      float slot = bar(fract((s + 2.) / 8.) * 8., 0., .22, ws) * bar(abs(abs(x) - 3.3), -1.2, 1.2, wx);
      slot += bar(abs(abs(abs(x) - 3.3) - 1.2), -.1, .1, wx) * bar(fract((s + 2.) / 8.) * 8., 0., 1.6, ws);
      a = mix(a, uEdge, clamp(slot, 0., 1.) * step(-14., s) * worn);
    }
    float line = max(bar(s, -.0 + 3.4, 6.4, ws), bar(s, uFinish - 1.5, uFinish + 2.5, ws));
    float check = mod(floor(x / .75) + floor((s - uFinish * step(100., s)) / .75), 2.);
    a = mix(a, mix(vec3(.02), vec3(.8, .76, .66), check), line * .95);
    // Arrows that say: this way to the side road.
    for (int i = 0; i < 2; i++) {
      float d = s - uCuts[i].x, xx = x * uCuts[i].z - (hw - 3.4);
      if (d > -72. && d < 22.) {
        float lead = smoothstep(-72., -60., d);
        float t = fract((d + abs(xx) * .9) / 7.);
        float chev = bar(t * 7., 0., 2.1, ws + wx) * bar(abs(xx), -1., 2.5, wx) * lead;
        float pulse = .55 + .45 * sin(uTime * 5. - d * .35);
        a = mix(a, vec3(.95, .5, .06), chev * .92);
        glow += chev * .12 * pulse;
        float rail = bar(xx, -3.05, -2.8, wx) * step(.4, fract(s / 3.)) * lead;
        a = mix(a, vec3(.95, .5, .06), rail);
      }
    }
    float drift = smoothstep(hw - 2.4 * mid.r - 1.2, hw + .2, abs(x) + (fine.g - .5) * .8) * uStyle.y;
    drift = max(drift, smoothstep(.62, .86, big.g + mid.g * .22 - .1) * uStyle.y * .55);
    a = mix(a, uDust * (.8 + .4 * fine.g), clamp(drift, 0., 1.));
    wet = uStyle.x * smoothstep(.25, .62, big.g * .7 + mid.r * .4) * (1. - drift);
  } else { // side roads
    float look = uStyle.z;
    float edge = smoothstep(hw - .9, hw, abs(x));
    if (look < .5) { // boards
      float board = floor(s / .34);
      a = uSide * (.6 + .6 * texture(uNoise, vec2(board * .137, x * .06)).g);
      a *= mix(1., .45, bar(fract(s / .34), 0., .12, ws * 3.) * clamp(1. - ws * 3., 0., 1.));
      a = mix(a, a * .6, bar(abs(abs(x) - 1.7), -.1, .06, wx));
    } else if (look < 1.5) { // dirt
      a = uSide * (.55 + .5 * mid.g + .35 * fine.g);
      a *= 1. - .3 * smoothstep(.7, .1, abs(abs(x) - 1.1)) * (.4 + streak);
      a = mix(a, a * 1.35, smoothstep(.55, .8, streak) * .5);
    } else if (look < 2.5) { // setts
      vec2 q = vec2(x / .5, s / .36);
      q.x += .5 * step(1., mod(q.y, 2.));
      vec2 e = fract(q);
      float gap = bar(e.x, .08, .95, wx * 2.) * bar(e.y, .1, .94, ws * 3.);
      a = uSide * (.6 + .6 * texture(uNoise, floor(q) * .113).g) * mix(.5, 1., mix(gap, .85, clamp(ws * 3., 0., 1.)));
      wet = uStyle.x;
    } else { // ice
      float vein = texture(uNoise, vPos.xz * .06).b;
      a = mix(vec3(.85, .95, 1.), uSide * (.75 + .5 * big.r), smoothstep(0., .13, vein));
      wet = .75;
    }
    a = mix(a, vec3(.95, .5, .06), bar(abs(x), hw - .42, hw - .16, wx) * step(.5, fract(s / 4.)) * .9);
    a *= 1. - .25 * edge;
  }
  vec2 rip = (vec2(fine.r, mid.g) - .5) * .05;
  if (uStyle.x > .3) {
    // Water draws a light out towards you, hardly sideways at all.
    vec2 line = normalize(v.xz + .0001);
    rip = line * (fine.r + mid.r - 1.) * .05 + vec2(-line.y, line.x) * (mid.g - .5) * .016;
  }
  n = normalize(vec3(rip.x, 1., rip.y));
  float dark = day > .35 ? shade(vPos, vec3(0., 1., 0.)) : 0.;
  // Lamps overhead in the tunnels pass as pools of light.
  float pool = pow(.5 + .5 * cos(s * 6.2832 / 12.), 3.);
  vec3 light = uSunCol * dark * max(uSun.y, 0.) + uUp * mix(.2, 1., day) + uLamp * (1. - day) * (.45 + 1.5 * pool) + lamps(vPos, vec3(0., 1., 0.));
  a = mix(a, a * .5, wet);
  vec3 c = a * light;
  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  float fr = .03 + .97 * pow(1. - max(dot(v, n), 0.), 5.);
  vec3 env = skyTone(r) * mix(.15, 1., day);
  if (uStyle.x > .3) {
    // Wet tar borrows last frame's picture, smeared downward as water smears it.
    vec3 sum = vec3(0.);
    float all = 0.;
    for (int i = 0; i < 4; i++) {
      float t = i == 0 ? 7. : i == 1 ? 16. : i == 2 ? 34. : 70.;
      vec4 q = uPrevM * vec4(vPos + r * t * (.86 + .28 * fine.r), 1.);
      if (q.w <= 0.) continue;
      vec2 at = q.xy / q.w * .5 + .5;
      float in_ = smoothstep(0., .06, min(min(at.x, 1. - at.x), min(at.y, 1. - at.y)));
      vec3 p = texture(uPrev, clamp(at, .01, .99)).rgb;
      sum += p * p * in_;
      all += in_;
    }
    env = mix(env, sum / max(all, .001) * 1.35, clamp(all, 0., 1.) * .9);
    fr = max(fr * 1.4, .1);
  }
  c += env * clamp(fr, 0., .8) * (.12 + 1.15 * wet);
  c += uSunCol * dark * pow(max(dot(r, uSun), 0.), mix(18., 180., wet)) * (.1 + .35 * wet);
  c = haze(c, vPos, 1.);
  color = vec4(film(c), glow);
}`;

// Sea, canal, lava and lake ice share one sheet; uLiquid picks which.
export const WATER_V = HEAD + `
layout(location=0) in vec4 aPos; // place and depth
uniform mat4 uView;
out vec3 vPos;
out float vDeep;
void main() {
  vPos = aPos.xyz;
  vDeep = aPos.w;
  gl_Position = uView * vec4(aPos.xyz, 1.);
}`;
export const WATER_F = HEAD + LIGHT + `
in vec3 vPos;
in float vDeep;
uniform float uLiquid; // 0 water, 1 lava, 2 ice
uniform vec3 uDeep, uShoal;
out vec4 color;
void main() {
  if (vDeep < -.4) discard;
  vec3 v = uEye - vPos;
  float far = length(v);
  v /= far;
  vec2 p = vPos.xz;
  if (uLiquid > .5 && uLiquid < 1.5) {
    float warp = texture(uNoise, p * .006 + uTime * .004).r;
    float c1 = texture(uNoise, p * .013 + warp * .5 + vec2(0., uTime * .011)).b;
    float c2 = texture(uNoise, p * .047 + warp + vec2(uTime * .01, 0.)).b;
    float heat = (1. - smoothstep(.02, .3, c1)) * .9 + (1. - smoothstep(.02, .22, c2)) * .3 * smoothstep(.35, .65, warp);
    heat = max(heat, smoothstep(1.4, .0, vDeep) * .9);
    vec3 crust = vec3(.035, .02, .02) * (.6 + texture(uNoise, p * .2).g);
    vec3 c = crust + mix(vec3(.7, .03, .002), vec3(1., .42, .05), clamp(heat, 0., 1.)) * heat * 2.2 + vec3(.3, .02, .004) * (.4 + warp);
    color = vec4(film(haze(c, vPos, .45)), .12 + .7 * clamp(heat, 0., 1.));
    return;
  }
  vec2 a = p * .036 + vec2(uTime * .012, uTime * .02), b = p * .083 - vec2(uTime * .021, uTime * .008);
  float e = .004;
  float h0 = texture(uNoise, a).r + texture(uNoise, b).g * .5;
  float hx = texture(uNoise, a + vec2(e, 0.)).r + texture(uNoise, b + vec2(e, 0.)).g * .5;
  float hz = texture(uNoise, a + vec2(0., e)).r + texture(uNoise, b + vec2(0., e)).g * .5;
  float calm = 1. / (1. + far * .006);
  float rough = uLiquid > 1.5 ? .05 : .9;
  vec3 n = normalize(vec3((h0 - hx) * rough * (.5 + calm), .13, (h0 - hz) * rough * (.5 + calm)));
  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  float fr = .03 + .97 * pow(1. - max(dot(v, n), 0.), 5.);
  float dark = shade(vPos, vec3(0., 1., 0.));
  vec3 body = mix(uShoal, uDeep, smoothstep(0., 5.5, vDeep));
  if (uLiquid > 1.5) {
    float vein = texture(uNoise, p * .022).b, fine = texture(uNoise, p * .11).b;
    body = mix(uShoal, uDeep, smoothstep(.2, .8, texture(uNoise, p * .009).r));
    body = mix(vec3(.8, .92, 1.), body, smoothstep(0., .07, vein) * .9 + .1);
    body = mix(body * 1.5, body, smoothstep(0., .12, fine) * .6 + .4);
    body = mix(body, vec3(.86, .91, 1.), smoothstep(.5, .75, texture(uNoise, p * .017 + .4).g));
  }
  vec3 c = body * (uSunCol * dark * max(uSun.y, .1) * .8 + uUp) + body * uSunCol * .1 * h0;
  c = mix(c, skyTone(r), clamp(fr, 0., .82));
  float spark = pow(max(dot(r, uSun), 0.), 220.) * 5. + pow(max(dot(r, uSun), 0.), 24.) * .25;
  c += uSunCol * spark * dark * .6;
  if (uLiquid < .5) {
    float edge = smoothstep(1.5, .1, vDeep + (texture(uNoise, p * .06 + uTime * .01).g - .5) * 1.6 + sin(uTime * .9 + vDeep * 3.) * .2);
    float crest = smoothstep(.68, .8, texture(uNoise, p * vec2(.018, .05) + uTime * vec2(.006, .014)).g) * calm;
    c = mix(c, vec3(.85, .88, .82) * (uSunCol * dark * .35 + uUp), clamp(edge * .85 + crest * .4, 0., 1.));
  }
  c = haze(c, vPos, .8);
  color = vec4(film(c), clamp(spark * .12, 0., .35));
}`;

// Sky as a poster: a flat sun, cut-paper clouds and two or three printed ridges.
export const FULL_V = HEAD + `
out vec2 vAt;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vAt = p;
  gl_Position = vec4(p * 2. - 1., .99999, 1.);
}`;
export const SKY_F = HEAD + LIGHT + `
in vec2 vAt;
uniform mat4 uBack;
uniform sampler2D uRidge;
uniform vec3 uRidgeCol[3];
uniform vec4 uDisc; // size, rays, stars, ridge glow
uniform vec3 uDiscCol, uCloud, uCloudLow;
uniform vec4 uClouds; // strength, spare, drift, streaks
uniform vec4 uFire; // where the volcano stands, strength
uniform sampler2D uCloudMap;
out vec4 color;
void main() {
  vec4 q = uBack * vec4(vAt * 2. - 1., 1., 1.);
  vec3 d = normalize(q.xyz / q.w - uEye);
  float az = atan(d.x, -d.z), h = d.y;
  vec3 c = skyTone(d);
  float glow = 0.;
  float aa = fwidth(h) * 1.2;
  if (uDisc.z > 0. && h > 0.) {
    vec2 g = vec2(az * 60., asin(clamp(h, -1., 1.)) * 60.);
    vec2 id = floor(g);
    float r = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
    vec2 o = fract(g) - .5 - (vec2(fract(r * 71.), fract(r * 133.)) - .5) * .6;
    float star = step(.86, r) * smoothstep(.09 + .06 * fract(r * 17.), .0, length(o));
    c += star * uDisc.z * smoothstep(.04, .4, h) * (.6 + .4 * sin(uTime * 2. + r * 90.));
  }
  // Sun or moon, with printed rays.
  float ang = acos(clamp(dot(d, uSun), -1., 1.));
  if (uDisc.y > 0.) {
    vec3 up = abs(uSun.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.);
    vec3 tx = normalize(cross(up, uSun)), ty = cross(uSun, tx);
    float turn = atan(dot(d, ty), dot(d, tx));
    float ray = smoothstep(.42, .5, abs(fract(turn * 14. / 6.2832 + uTime * .004) - .5) * 2. * (.8 + .2 * smoothstep(.1, .8, ang)));
    c += uHaze * ray * uDisc.y * smoothstep(.95, uDisc.x, ang) * smoothstep(-.02, .08, h);
  }
  float ring = smoothstep(uDisc.x * 1.9 + aa, uDisc.x * 1.9 - aa, ang) * .28 + smoothstep(uDisc.x * 1.42 + aa, uDisc.x * 1.42 - aa, ang) * .3;
  c = mix(c, uDiscCol, ring * .55);
  float disc = smoothstep(uDisc.x + aa, uDisc.x - aa, ang);
  c = mix(c, uDiscCol, disc);
  glow += disc * .5;
  float u = az / 6.2832 + .5;
  if (uClouds.x > 0.) {
    // Thin streaks high up, then banks of cumulus cut from paper in three tones.
    vec2 s = d.xz / max(h + .12, .05);
    float wisp = texture(uNoise, s * vec2(.05, .16) + uTime * .001).r * .7 + texture(uNoise, s * vec2(.13, .43)).r * .3;
    c = mix(c, uCloud, smoothstep(.55, .62, wisp) * .34 * uClouds.w * smoothstep(.1, .3, h));
    vec4 k = texture(uCloudMap, vec2(u + uTime * uClouds.z * .3, (h + .02) / ${CLOUD_TOP.toFixed(2)}));
    float w = fwidth(k.r) * .8 + .004;
    float edge = smoothstep(.14 - w, .14 + w, k.r);
    vec3 cc = mix(uCloudLow, uCloud, smoothstep(.34, .4, k.g) * .55 + smoothstep(.56, .62, k.g) * .45);
    cc = mix(cc, uCloud * 1.12, smoothstep(.28, .14, k.r) * smoothstep(.5, .7, k.g) * .6);
    c = mix(c, mix(cc, skyTone(d), (1. - k.b) * .42 + .3 * smoothstep(.12, .0, h)), edge * uClouds.x);
  }
  // Ridges, far to near, each a flat ink with mist at its foot. The light falls down one side of every peak.
  vec4 tops = texture(uRidge, vec2(u, .5));
  float sunny = sin(atan(uSun.x, -uSun.z) - az) >= 0. ? 1. : -1.;
  for (int i = 0; i < 3; i++) {
    float top = i == 0 ? tops.r : i == 1 ? tops.g : tops.b;
    float in_ = smoothstep(top + aa, top - aa, h);
    if (in_ <= 0.) continue;
    float down = top - h;
    vec2 grain = textureLod(uNoise, vec2(u * 26. + float(i) * .37, h * 5.), 0.).rg;
    float at = u + (grain.r - .5) * down * .22;
    float slope = (textureLod(uRidge, vec2(at + .0016, .5), 0.)[i] - textureLod(uRidge, vec2(at - .0016, .5), 0.)[i]) * 50.;
    float lit = smoothstep(-.2, .2, -slope * sunny);
    vec3 ink = uRidgeCol[i] * mix(.7, 1.22, lit) * (.92 + .16 * grain.g);
    if (uSnow > 0.) ink = mix(ink, uRidgeCol[2] * .62, step(.6, textureLod(uNoise, vec2(u * 70. + h * 6., h * 9.), 0.).g) * (1. - lit * .7) * smoothstep(.005, .05, down) * .5);
    vec3 rc = mix(ink, uHor, smoothstep(top, -.03, h) * (.8 - .18 * float(i)));
    c = mix(c, rc, in_);
    glow *= 1. - in_;
    if (uDisc.w > 0.) {
      vec2 g = vec2(u * 1500., h * 330.);
      float lamp = step(.84 - .1 * float(i), fract(sin(dot(floor(g), vec2(12.7, 78.3))) * 4378.5)) * step(.25, fract(g.x)) * step(.3, fract(g.y));
      c += vec3(1., .5, .17) * lamp * in_ * smoothstep(top, top - .012, h) * uDisc.w * (.3 + .25 * float(i));
    }
  }
  if (uFire.y > 0.) { // fire on the mountain
    float from = mod(az - uFire.x + 3.1416, 6.2832) - 3.1416;
    float rim = textureLod(uRidge, vec2(uFire.x / 6.2832 + .5, .5), 0.).g, down = rim - h, run = 0.;
    if (down > 0. && h < tops.g + aa && h > tops.b - aa && abs(from) < .7) {
      for (int k = 0; k < 5; k++) {
        float n = float(k), way = (n - 2.) * .52 + .16 * sin(n * 5.1);
        float path = way * down + (textureLod(uNoise, vec2(down * 1.7 + n * .23, n * .19), 0.).r - .5) * down * .55;
        float wide = .0035 + .034 * down * textureLod(uNoise, vec2(down * 2.6 + n * .4, .7), 0.).g;
        float end = .12 + .2 * fract(n * .618 + .3);
        run = max(run, smoothstep(wide, wide * .35, abs(from - path)) * smoothstep(end, end * .7, down));
      }
      run *= .72 + .28 * textureLod(uNoise, vec2(from * 6., h * 5. + uTime * .03), 0.).g;
      c = mix(c, vec3(1., .2, .02) * 1.5 + vec3(.5, .45, .1) * run * run, run);
      c += vec3(1., .16, .02) * exp(-abs(from) * 9.) * exp(-down * 12.) * .55;
      glow = max(glow, run * .65);
    }
    // Smoke stands on the crater and leans with the wind.
    float up = h - rim + .012, bend = from - up * .55, wide = .02 + up * .62;
    if (up > 0. && abs(bend) < wide * 1.4) {
      float puff = texture(uNoise, vec2(bend * 1.1, up * 1.3 - uTime * .008)).r * .62 + texture(uNoise, vec2(bend * 3.1, up * 3.3 - uTime * .02)).r * .38;
      float body = puff + .42 * (1. - abs(bend) / wide) - .3 * smoothstep(.1, .5, up);
      float edge = smoothstep(.55, .565, body);
      vec3 sm = mix(vec3(.05, .032, .036), vec3(.15, .07, .06), smoothstep(.66, .69, body));
      sm = mix(sm, vec3(.95, .2, .035), smoothstep(.2, .0, up) * (.35 + .6 * smoothstep(.6, .75, body)));
      c = mix(c, mix(sm, skyTone(d), smoothstep(.08, .5, up) * .7), edge * .92);
      glow = max(glow, edge * smoothstep(.07, .0, up) * .5);
    }
  }
  c = mix(uDown * .6 + uHor * .3, c, smoothstep(-.12, -.015, h));
  color = vec4(film(c), glow);
}`;

export const CAR_V = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aNrm;
layout(location=2) in vec4 aCol;
layout(location=3) in vec2 aUv;
layout(location=4) in vec4 aMat;
layout(location=5) in vec4 iX; // three rows of the car's frame
layout(location=6) in vec4 iY;
layout(location=7) in vec4 iZ;
layout(location=8) in vec4 iPaint; // colour and livery
layout(location=9) in vec4 iTrim; // colour and lights: 0 off, 1 on, 2 braking
layout(location=10) in vec4 iAir; // daylight, boost, dirt, spare
uniform mat4 uView;
out vec3 vPos;
out vec3 vNrm;
out vec3 vOwn;
out vec4 vCol;
flat out vec4 vMat;
flat out vec4 vPaint;
flat out vec4 vTrim;
flat out vec4 vAir;
out vec2 vUv;
void main() {
  vec4 p = vec4(aPos, 1.);
  vPos = vec3(dot(iX, p), dot(iY, p), dot(iZ, p));
  vNrm = vec3(dot(iX.xyz, aNrm.xyz), dot(iY.xyz, aNrm.xyz), dot(iZ.xyz, aNrm.xyz));
  vOwn = aPos;
  vCol = vec4(aCol.rgb * aCol.rgb, aCol.a);
  vMat = aMat;
  vPaint = vec4(iPaint.rgb * iPaint.rgb, iPaint.a);
  vTrim = vec4(iTrim.rgb * iTrim.rgb, iTrim.a);
  vAir = iAir;
  vUv = aUv;
  gl_Position = uView * vec4(vPos, 1.);
}`;
// Paint, trim, glass, rubber, lamps, tail lamps, chrome, black, then for the finer cars: gloss (deeper paint), art (gloss under racing art), mirror (plated metal), pane (clearer glass), satin (paint with no shine to speak of).
export const CAR_F = HEAD + LIGHT + `
in vec3 vPos;
in vec3 vNrm;
in vec3 vOwn;
in vec4 vCol;
flat in vec4 vMat;
flat in vec4 vPaint;
flat in vec4 vTrim;
flat in vec4 vAir;
in vec2 vUv;
uniform sampler2D uArt;
uniform vec3 uLamp;
uniform float uSolid; // 1 when the car stands alone on paper
out vec4 color;
float bar(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
void main() {
  vec3 n = normalize(vNrm);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(uEye - vPos);
  int m = int(vMat.x + .5), livery = int(vPaint.a + .5);
  float day = vAir.x, coat = 0., glow = 0., metal = 0., deep = m > 7 && m != 12 ? 1. : 0.;
  vec3 a = vCol.rgb, lit = vec3(0.);
  float w = max(fwidth(vOwn.x), .002);
  vec2 du = dFdx(vUv), dv = dFdy(vUv);
  if (m == 0 || m == 8) {
    a = vPaint.rgb * vCol.rgb;
    float x = abs(vOwn.x), z = vOwn.z, y = vOwn.y;
    float wz = max(fwidth(z), .002), wy = max(fwidth(y), .002);
    float mask = 0.;
    if (livery == 1) mask = bar(x, .1, .3, w); // twin stripes
    else if (livery == 2) mask = max(bar(x, -1., .2, w), bar(y - z * .05, .4, .5, wy) * step(.6, x)); // one broad stripe, a side line
    else if (livery == 3) mask = max(bar(z + y * .9, .35, .6, wz), bar(z + y * .9, .72, .82, wz)) + bar(y, .3, .42, wy) * step(.6, x); // sashes
    else if (livery == 4) mask = bar(vOwn.x + z * .12, .18, .34, w); // offset stripe
    else if (livery == 5) mask = bar(abs(y - .5 - z * .06), -1., .035, wy) * step(.6, x) + bar(abs(x - .3 - .1 * abs(z)), -1., .03, w) * step(.62, y) * step(-.2, z); // speed lines
    a = mix(a, vTrim.rgb * vCol.rgb, clamp(mask, 0., 1.));
    coat = 1.;
    a = mix(a, uDown * 1.5, vAir.z * smoothstep(.62, .2, y) * .7);
  } else if (m == 1) { a = vTrim.rgb * vCol.rgb; coat = .8; }
  else if (m == 2) { a = vec3(.012, .02, .024); coat = 1.5; }
  else if (m == 3) { a *= .9; }
  else if (m == 4) { lit = vCol.rgb * (vTrim.a > .5 ? 2.6 : .5); glow = vTrim.a > .5 ? .75 : .1; coat = .8; }
  else if (m == 5) { lit = vCol.rgb * (vTrim.a > 1.5 ? 3.6 : vTrim.a > .5 ? 1.15 : .22); glow = vTrim.a > 1.5 ? .95 : vTrim.a > .5 ? .4 : 0.; a *= .5; coat = .6; }
  else if (m == 6) { metal = 1.; }
  else if (m == 7) { coat = .25; }
  else if (m == 9) {
    vec4 t = textureGrad(uArt, vUv, du, dv);
    vec3 ink = t.rgb / max(t.a, .01);
    a = mix(vPaint.rgb, ink * ink, t.a) * vCol.rgb;
    a = mix(a, uDown * 1.5, vAir.z * smoothstep(.62, .2, vOwn.y) * .7);
    coat = 1.;
  }
  else if (m == 10) { a *= .16; metal = 1.; }
  else if (m == 11) {
    // Dark inside, with two slanting glints that stay put on the glass.
    float g = fract((vOwn.z * .9 + vOwn.y * 1.5 + vOwn.x * .8) * .62 + .08);
    a = mix(vec3(.006, .011, .013), vec3(.05, .075, .08), (bar(g, .3, .46, .012) + bar(g, .51, .56, .012)) * smoothstep(.5, 1., vOwn.y));
    coat = 1.25;
  }
  else if (m == 12) { a = mix(vPaint.rgb * vCol.rgb, uDown * 1.5, vAir.z * smoothstep(.62, .2, vOwn.y) * .7) * .5; coat = .55; }
  if (m == 8 || m == 9) a *= .64;
  float nl = dot(n, uSun);
  float dark = day > .4 ? shade(vPos + v * .02, n) : 0.;
  vec3 light = uSunCol * dark * max(nl, 0.) + mix(uDown, uUp, n.y * .5 + .5) * mix(.25, 1., day) + uLamp * (1. - day) * (.4 + .6 * max(n.y, 0.));
  if (m != 4 && m != 5) light += lamps(vPos, n) * .25;
  // Sunk into its own shadow near the sills.
  float ao = mix(.45, 1., smoothstep(.05, .5, vOwn.y));
  vec3 c = a * light * ao + lit;
  if (coat > 0. || metal > 0.) {
    vec3 r = reflect(-v, n);
    float f0 = metal > 0. ? .6 : .045;
    float fr = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.);
    // A bright sky over a dark horizon: the band that makes paint look wet.
    float edge = smoothstep(-.06, .1, r.y + .05 * sin(atan(r.x, r.z) * 7.));
    vec3 env = mix(uDown * .35, skyTone(vec3(r.x, max(r.y, .02), r.z)) * 1.15, edge) * mix(.3, 1., day) + uLamp * (1. - day) * pow(max(r.y, 0.), 2.) * 1.5;
    if (deep > 0.) {
      // Lacquer: panels that look at the ground go dark, those that look at the sky carry a bright line above the horizon.
      float rim = pow(1. - max(dot(n, v), 0.), 4.), line = r.y - .2;
      c *= mix(mix(.55, 1.16, smoothstep(-.3, .22, r.y)), 1., metal);
      fr = mix(mix(.075, m == 9 ? .3 : .62, rim), .78, metal);
      vec3 floor3 = mix(uDown * .22, vec3(dot(uDown, vec3(.33))) * mix(.12, .9, smoothstep(0., -.8, r.y)), metal);
      env = mix(floor3, skyTone(vec3(r.x, max(r.y, .02), r.z)), smoothstep(mix(-.1, -.03, metal), mix(.12, .05, metal), r.y)) * mix(vec3(1.), vCol.rgb * 1.3, metal) * mix(.3, 1., day) * (1. + 1.3 * exp(-line * line * 60.)) + uLamp * (1. - day) * pow(max(r.y, 0.), 2.) * 1.5;
    }
    c += env * fr * mix(1.1 * coat, 1., metal) * mix(.6, 1., ao);
    c += uSunCol * dark * (pow(max(dot(r, uSun), 0.), 260.) * 5. + pow(max(dot(r, uSun), 0.), 26.) * .22) * (coat + metal * .8);
    if (uFlare.w > 0.) c += uFlareCol * uFlare.w * .05 * fr;
  }
  c = haze(c, vPos, 1.);
  color = vec4(film(c), mix(glow, 1., uSolid));
}`;
export const CAR_SHADOW_V = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=5) in vec4 iX;
layout(location=6) in vec4 iY;
layout(location=7) in vec4 iZ;
uniform mat4 uView;
void main() { vec4 p = vec4(aPos, 1.); gl_Position = uView * vec4(dot(iX, p), dot(iY, p), dot(iZ, p), 1.); }`;

// Smoke, sparks, flame, snow: one quad each. Skids and light trails use the same layout.
export const PUFF_V = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;
layout(location=2) in vec4 aUv; // across, up, shape, own number
uniform mat4 uView;
out vec3 vPos;
out vec4 vCol;
out vec4 vUv;
void main() { vPos = aPos; vCol = aCol; vUv = aUv; gl_Position = uView * vec4(aPos, 1.); }`;
export const PUFF_F = HEAD + LIGHT + `
in vec3 vPos;
in vec4 vCol;
in vec4 vUv;
out vec4 color;
void main() {
  // Blending is premultiplied: colour adds on top of what alpha leaves, and alpha also dims the glow.
  vec2 p = vUv.xy;
  float r = length(p), a = vCol.a;
  vec3 c = vCol.rgb * vCol.rgb;
  float shape = vUv.z;
  if (shape < .5) { // smoke
    float n = texture(uNoise, p * .23 + vUv.w).r * .7 + texture(uNoise, p * .55 + vUv.w * 1.7).g * .3;
    a *= smoothstep(1., .25, r + (n - .5) * .9);
    vec3 lit = c * (uUp * 1.05 + uSunCol * (.3 + .22 * p.y + .3 * (n - .5)));
    color = vec4(film(haze(lit, vPos, 1.)) * a, a);
  } else if (shape < 1.5) { // spark or ember
    float k = smoothstep(1., .0, r) * a;
    color = vec4(sqrt(c) * k * 1.4 + k * k * .5, 0.);
  } else if (shape < 2.5) { // flame: x across, y from the pipe (0) to the tip (1)
    float n = texture(uNoise, vec2(p.x * .2 + vUv.w, p.y * .3 - uTime * 2.2)).g;
    float wide = (1. - p.y) * (.5 + .5 * smoothstep(0., .18, p.y)) + .03;
    float k = smoothstep(wide, wide * .2, abs(p.x) + (n - .5) * .6 * p.y) * a * smoothstep(1., .35, p.y + (n - .5) * .5);
    vec3 hot = mix(vec3(1., .96, .84), sqrt(c), smoothstep(.0, .3, p.y + abs(p.x) * .7));
    color = vec4(hot * k, k * .55);
  } else if (shape < 3.5) { // skid mark
    float k = a * smoothstep(1., .55, abs(p.x)) * (.7 + .3 * texture(uNoise, vPos.xz * .8).g);
    color = vec4(film(haze(c, vPos, 1.)) * k, k);
  } else if (shape < 4.5) { // light trail
    float k = a * smoothstep(1., .0, abs(p.x));
    color = vec4(sqrt(c) * k, k * .7);
  } else if (shape < 5.5) { // flake or petal
    float k = a * smoothstep(1., .7, r);
    color = vec4(film(haze(c * (uUp * 1.4 + uSunCol * .6), vPos, 1.)) * k, k);
  } else if (shape < 6.5) { // soft halo
    float k = a * pow(max(1. - r, 0.), 2.2);
    color = vec4(sqrt(c) * k, 0.);
  } else if (shape < 7.5) { // contact shadow
    float k = a * smoothstep(1., .1, max(r, max(abs(p.x), abs(p.y))));
    color = vec4(0., 0., 0., k);
  } else { // a chip of bodywork
    float edge = max(abs(p.x) * (1. + .8 * vUv.w) + abs(p.y) * .55, abs(p.y + p.x * (vUv.w - .5)));
    float k = a * smoothstep(1., .88, edge);
    color = vec4(film(haze(c * (uUp * 1.2 + uSunCol * (.45 + .35 * p.y)), vPos, 1.)) * k, k);
  }
}`;

export const BLOOM_F = HEAD + `
in vec2 vAt;
uniform sampler2D uTex;
uniform vec4 uStep; // blur direction, first pass, threshold
out vec4 color;
void main() {
  if (uStep.z > .5) {
    vec4 s = texture(uTex, vAt + uStep.xy * vec2(-1., -1.)) + texture(uTex, vAt + uStep.xy * vec2(1., -1.)) + texture(uTex, vAt + uStep.xy * vec2(-1., 1.)) + texture(uTex, vAt + uStep.xy);
    color = s * .25;
    return;
  }
  if (uStep.w > .5) {
    vec4 s = texture(uTex, vAt);
    float peak = max(s.r, max(s.g, s.b));
    color = vec4(s.rgb * (s.a * 1.15 + smoothstep(.9, 1., peak) * .16), 1.);
    return;
  }
  vec3 c = texture(uTex, vAt).rgb * .227;
  c += (texture(uTex, vAt + uStep.xy * 1.385).rgb + texture(uTex, vAt - uStep.xy * 1.385).rgb) * .316;
  c += (texture(uTex, vAt + uStep.xy * 3.23).rgb + texture(uTex, vAt - uStep.xy * 3.23).rgb) * .0703;
  color = vec4(c, 1.);
}`;
export const FINAL_F = HEAD + `
in vec2 vAt;
uniform sampler2D uTex, uBloom, uWide, uNoise;
uniform vec4 uRush; // blur, lines, strength of colour, clock
uniform vec4 uSize; // width, height, vignette, fade
uniform vec3 uGain, uLift, uPaper;
uniform vec2 uVanish;
out vec4 color;
void main() {
  vec2 to = vAt - uVanish;
  float off = length(to * vec2(uSize.x / uSize.y, 1.) / max(1., uSize.x / uSize.y));
  vec3 c;
  float smear = uRush.x * smoothstep(.3, .95, off);
  if (smear > .001) {
    c = vec3(0.);
    float j = texture(uNoise, gl_FragCoord.xy / 256.).a;
    for (int i = 0; i < 7; i++) c += texture(uTex, uVanish + to * (1. - smear * (float(i) + j) / 7.)).rgb;
    c /= 7.;
    vec2 split = to * smear * .035;
    c.r = mix(c.r, texture(uTex, vAt + split).r, .35);
    c.b = mix(c.b, texture(uTex, vAt - split).b, .35);
  } else c = texture(uTex, vAt).rgb;
  vec3 b = texture(uBloom, vAt).rgb * .85 + texture(uWide, vAt).rgb * .8;
  c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(b, 0., 1.));
  if (uRush.y > .01) {
    // Drawn speed lines, cream on the wind.
    float turn = atan(to.y, to.x * uSize.x / uSize.y);
    float lane = floor(turn * 26.);
    float r = fract(sin(lane * 91.7 + floor(uRush.w * 13.) * 7.3) * 4375.5);
    float across = abs(fract(turn * 26.) - .5) * 2.;
    float from = .42 + .4 * fract(r * 13.);
    float ln = step(.66, r) * smoothstep(from, from + .25, off) * smoothstep(1., .25, across + .35 * (1. - off));
    c = mix(c, vec3(1., .97, .88), ln * .5 * uRush.y);
  }
  c = max(mix(vec3(dot(c, vec3(.3, .58, .12))), c, uRush.z), 0.);
  c = c * uGain + uLift * (1. - c);
  float edge = smoothstep(.45, 1.15, off);
  c *= 1. - uSize.z * edge;
  // Paper tooth, so the picture belongs with the rest of the shelf.
  vec4 g = texture(uNoise, gl_FragCoord.xy / 256.);
  c += ((g.a - .5) * .5 + (g.g - .5) * .5) * .035;
  color = vec4(mix(uPaper, c, uSize.w), 1.);
}`;
