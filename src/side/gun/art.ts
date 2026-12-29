// Every picture in Rustwood. The same screenprint as the rest of the shelf, run hard:
// flat cut shapes, a plum key line round anything you can touch, light from the upper left.
// One rule keeps a small screen readable in a firefight. Hot coral with a white core means
// danger (their eyes, their shots, the place to hit them) and nothing else may wear it;
// gold and mint belong to Juniper.
import { TILE, type Edges, type View } from '../art';
import { type Brush, type Ink, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import type { GunActor, GunArt, GunTheme, GunTile, Weapon } from './contract';

const { abs, acos, atan2, ceil, cos, floor, hypot, max, min, PI, round, sign, sin, sqrt } = Math;
const TAU = PI * 2;
const clamp = (v: number, low = 0, high = 1) => max(low, min(high, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const loop = (v: number, span: number) => ((v % span) + span) % span;

const plum = '#3b1c26', paper = '#fff3d6', gold = '#ffc83d', straw = '#ffe58f', honey = '#e8932b', mint = '#8ff2d2';
const danger = '#ff3a66', scald = '#ffe3e6', ember = '#a81440';

// ── Printing ────────────────────────────────────────────────────────────────
// Anything that keeps its shape is drawn once into an offscreen sheet and stamped from then on.

let zoom = 2; // device pixels per world unit, as of the last backdrop
let sill = Infinity; // foot of the stage
let hot = false; // something has just been hit: print it in white
const prints = new Map<string, HTMLCanvasElement>();
const bricks = new Map<string, HTMLCanvasElement>(); // tiles of the current stage only

function sheet(w: number, h: number, scale: number) {
  const s = document.createElement('canvas');
  s.width = max(1, ceil(w * scale));
  s.height = max(1, ceil(h * scale));
  return s;
}
function pen(p: HTMLCanvasElement, scale: number, x = 0, y = 0) {
  const g = p.getContext('2d')!;
  g.scale(scale, scale);
  g.translate(-x, -y);
  g.lineJoin = g.lineCap = 'round';
  return g;
}

// Stamps a cached drawing whose box, in the units now in force, is (x, y, w, h).
// `unit` is how many world units one of those is worth.
function print(c: Brush, key: string, x: number, y: number, w: number, h: number, draw: (g: Brush) => void, unit = 1, shelf = prints) {
  const name = dress + (hot ? key + '!' : key), scale = zoom * unit;
  let p = shelf.get(name);
  if (!p) {
    p = sheet(w, h, scale);
    const g = pen(p, scale, x, y);
    draw(g);
    if (hot) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#fffdf6cc';
      g.fillRect(x, y, w, h);
    }
    shelf.set(name, p);
  }
  c.drawImage(p, x, y, p.width / scale, p.height / scale);
}

function at(c: Brush, x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  draw();
  c.restore();
}
function faint(c: Brush, k: number, draw: () => void) {
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp(k);
  draw();
  c.globalAlpha = was;
}
function mixInk(a: string, b: string, k: number) {
  const u = parseInt(a.slice(1, 7), 16), v = parseInt(b.slice(1, 7), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= round(mix((u >> s) & 255, (v >> s) & 255, k)) << s;
  return '#' + out.toString(16).padStart(6, '0');
}
// A soft light, printed once per colour and stretched to fit.
function halo(c: Brush, ink: string, x: number, y: number, r: number) {
  const was = hot;
  hot = false;
  at(c, x, y, 0, r / 32, r / 32, () => print(c, `halo${ink}`, -32, -32, 64, 64, (g) => glow(g, 0, 0, 32, ink + 'aa')));
  hot = was;
}

// The same light with a hole in it, for round lamps that must stay sharp.
function aura(c: Brush, x: number, y: number, r: number, hole = 0.34) {
  if (hot) return;
  at(c, x, y, 0, r / 32, r / 32, () => print(c, `aura${hole}`, -32, -32, 64, 64, (g) => {
    const w = g.createRadialGradient(0, 0, 32 * hole, 0, 0, 32);
    w.addColorStop(0, danger + '00');
    w.addColorStop(0.12, danger + 'cc');
    w.addColorStop(1, danger + '00');
    oval(g, w, 0, 0, 32);
  }));
}

// ── Shapes ──────────────────────────────────────────────────────────────────
// The cast is drawn four times life size and the giants at twice, feet at the origin, facing right.

const KEY = 6; // key line, in quarter units
type Paint = readonly [body: string, shade: string, light: string];
const paints = {
  iron: ['#5f7079', '#3b4756', '#a9bcb8'],
  soot: ['#454a58', '#2b2c3b', '#7d8890'],
  rust: ['#bd5a2e', '#7d3126', '#f09a50'],
  mustard: ['#dc9f2f', '#a05c22', '#fbdc74'],
  verdigris: ['#3d8f86', '#24606a', '#8ad8b8'],
  bone: ['#ead9b2', '#b3946f', '#fff8e4'],
  olive: ['#8d9440', '#575c2b', '#d3cf70'],
  steel: ['#c3cfc9', '#7f929a', '#fbfff4'],
  brass: ['#d99a34', '#8f5524', '#ffe08a'],
  timber: ['#b8713a', '#7c422b', '#eeaf66'],
} satisfies Record<string, Paint>;

const shapes = new Map<string, Path2D>();
function shape(d: string) {
  let p = shapes.get(d);
  if (!p) shapes.set(d, (p = new Path2D(d)));
  return p;
}
const inked = (c: Brush, ink: Ink, d: string, width = KEY, edge = plum) => cut(c, ink, d, edge, width);

// A lit solid: body colour, a crescent of shade low on the right, a crescent of light high on
// the left, then the key line. `s` is how deep the shade goes. For prints, not for every frame.
function solid(c: Brush, [body, shade, light]: Paint, d: string, width = KEY, s = 9) {
  const p = shape(d), around = shape('M-3000-3000H3000V3000H-3000Z' + d);
  c.fillStyle = body;
  c.fill(p);
  c.save();
  c.clip(p);
  const rim = (dx: number, dy: number, ink: string) => {
    c.save();
    c.translate(dx, dy);
    c.fillStyle = ink;
    c.fill(around, 'evenodd');
    c.restore();
  };
  rim(-s, -s * 0.8, shade);
  rim(s * 0.4 + width * 0.5, s * 0.45 + width * 0.5, light);
  c.restore();
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.stroke(p);
}
function limb(c: Brush, ink: string, width: number, ...points: number[]) {
  line(c, plum, width + KEY * 1.7, ...points);
  line(c, ink, width, ...points);
}
function ring(c: Brush, ink: Ink, x: number, y: number, rx: number, ry = rx, width = KEY) {
  oval(c, ink, x, y, rx, ry);
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.stroke();
}
// A round solid, lit like the rest.
function ball(c: Brush, [body, shade, light]: Paint, x: number, y: number, r: number, width = KEY) {
  oval(c, shade, x, y, r);
  oval(c, body, x - r * 0.12, y - r * 0.13, r * 0.86);
  c.lineWidth = r * 0.13;
  c.strokeStyle = light;
  c.beginPath();
  c.arc(x, y, r * 0.72, PI * 1.02, PI * 1.55);
  c.stroke();
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}
function rivets(c: Brush, r: number, ...points: number[]) {
  for (let i = 0; i < points.length; i += 2) {
    oval(c, '#3b1c2699', points[i] + r * 0.3, points[i + 1] + r * 0.4, r * 1.15);
    oval(c, '#fff3d6c8', points[i], points[i + 1], r * 0.8);
  }
}
const fourPoint = 'M0-10Q1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6 0-10Z';
function glint(c: Brush, x: number, y: number, r: number, ink = '#fffbe2') {
  at(c, x, y, 0, r / 10, r / 10, () => cut(c, ink, fourPoint));
}
// Their one eye. Lit it is the brightest thing on the machine; out, it is a dead bulb.
function lens(c: Brush, x: number, y: number, r: number, on = true, width = KEY) {
  ring(c, paints.soot[1], x, y, r * 1.28, r * 1.28, width);
  oval(c, on ? ember : '#5a5560', x, y, r);
  if (on) {
    oval(c, danger, x, y, r * 0.86);
    oval(c, scald, x + r * 0.12, y, r * 0.46);
    oval(c, '#ffffff', x - r * 0.42, y - r * 0.44, r * 0.2);
  } else {
    line(c, '#2b2c3b', width * 0.6, x - r * 0.5, y - r * 0.5, x + r * 0.1, y, x - r * 0.1, y + r * 0.6);
    oval(c, '#8d8890', x - r * 0.4, y - r * 0.44, r * 0.18);
  }
}
// Where two bones of length a and b meet between two points. `bend` picks the side.
function knee(x0: number, y0: number, x1: number, y1: number, a: number, b: number, bend: 1 | -1) {
  const d = clamp(hypot(x1 - x0, y1 - y0), 1, a + b - 0.5), k = atan2(y1 - y0, x1 - x0);
  const q = acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * bend;
  return [x0 + cos(k - q) * a, y0 + sin(k - q) * a] as const;
}
// Blades of any size: n raked teeth round a disc.
function saw(c: Brush, r: number, n: number, width: number, bore = 0.24) {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 0.72) / n) * TAU;
    out.push(cos(a) * r * 0.8, sin(a) * r * 0.8, cos(b) * r, sin(b) * r);
  }
  const trace = () => {
    c.beginPath();
    for (let i = 0; i < out.length; i += 2) c.lineTo(out[i], out[i + 1]);
    c.closePath();
  };
  trace();
  c.fillStyle = paints.steel[0];
  c.fill();
  c.lineWidth = width;
  c.strokeStyle = plum;
  c.stroke();
  oval(c, paints.steel[1], 0, 0, r * 0.76);
  oval(c, paints.steel[0], -r * 0.03, -r * 0.03, r * 0.7);
  // Two bright wedges, so that you can see it turn.
  for (const a of [0.4, 0.4 + PI]) {
    c.fillStyle = paints.steel[2];
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r * 0.68, a, a + 0.62);
    c.fill();
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 1.3;
    oval(c, paints.steel[1], cos(a) * r * 0.5, sin(a) * r * 0.5, r * 0.075);
  }
  ring(c, paints.rust[0], 0, 0, r * bore, r * bore, width);
  oval(c, plum, 0, 0, r * bore * 0.36);
}
// Live strokes have to be told; prints whiten themselves.
const tone = (ink: string) => (hot ? mixInk(ink, '#fffdf6', 0.8) : ink);

// Values that ease toward wherever a pose wants them, so that nothing snaps.
let who = ''; // which actor is being drawn, for anything it remembers
const cast = new Map<string, number>(); // how many of each kind so far this frame
const eased = new Map<string, { v: number; t: number }>();
function ease(part: string, to: number, t: number, rate = 10) {
  const key = who + part;
  let e = eased.get(key);
  if (!e || t < e.t || t - e.t > 0.4) eased.set(key, (e = { v: to, t }));
  e.v += (to - e.v) * (1 - Math.exp(-rate * (t - e.t)));
  e.t = t;
  return e.v;
}

// ── Juniper ─────────────────────────────────────────────────────────────────
// A badger in a ranger's hat, with a launcher built from a brass stove valve.

// Rowan, the second ranger, is cut from the same plate in other inks.
const juniperInks = { coat: ['#1f7d66', '#10504f', '#6fd0a0'] as Paint, felt: ['#dba24a', '#98602f', '#ffdf8c'] as Paint, stripe: '#2c2230', grey: '#8f8c98', scarf: '#f0572b', scarfLight: '#ff9a55', scarfDark: '#b4321f' };
const rowanInks: typeof juniperInks = { coat: ['#3a6fc4', '#264a8e', '#8fc0f2'], felt: ['#6f9a4a', '#46662f', '#b9dc86'], stripe: '#7d3a1e', grey: '#d9823f', scarf: '#f2c230', scarfLight: '#ffe58f', scarfDark: '#b57f14' };
let { coat, felt, stripe, grey, scarf, scarfLight, scarfDark } = juniperInks;
let dress = ''; // keeps each ranger's prints apart
function wear(rowan: boolean) {
  ({ coat, felt, stripe, grey, scarf, scarfLight, scarfDark } = rowan ? rowanInks : juniperInks);
  dress = rowan ? '~' : '';
}
const hide: Paint = ['#8a4a30', '#5a2b29', '#c98050'], canvas: Paint = ['#c9a066', '#8a5f42', '#f0d29a'];
const white = '#fffaee';

interface Look { eyes: 'open' | 'shut' | 'fierce' | 'wince'; mouth: 'set' | 'open' | 'grit' }
function face(g: Brush, look: Look, hat: boolean) {
  const cream = '#efe2cc';
  // Far ear, then the wedge of a badger's head.
  ring(g, stripe, 20, -33, 9, 9, 5);
  inked(g, white, 'M-37 6C-42-22-22-39 4-38 22-38 34-28 42-15 52-10 60-5 60 4 60 14 48 19 36 21 26 30 8 33-8 30L-16 37-20 29-31 32-29 22-41 21-35 13Z', 5);
  cut(g, grey, 'M-37 6C-42-22-22-39 4-38-14-32-24-16-22 6-20 18-14 26-8 30L-16 37-20 29-31 32-29 22-41 21-35 13Z');
  cut(g, cream, 'M-8 30Q12 26 36 13 50 15 60 6 58 16 36 21 26 30 8 33T-8 30Z');
  // The stripes: this is what you see of her from across a room.
  cut(g, stripe, 'M46-4C34 3 24 9 10 9-6 9-20 2-31-6-34-20-22-32-10-33 4-26 20-14 46-4Z');
  cut(g, stripe, 'M48-11C40-14 28-22 18-37 30-34 40-24 48-11Z');
  const wide = look.eyes === 'fierce';
  if (look.eyes === 'shut') {
    line(g, white, 4.4, 2, -8, 10, -4, 19, -7);
  } else if (look.eyes === 'wince') {
    line(g, white, 5, 1, -15, 14, -7, 1, 0);
  } else {
    oval(g, white, 10, -8, 9.6, wide ? 10 : 9.6);
    oval(g, '#e9a22a', 12.6, -7.4, 6.4, 7.4);
    oval(g, '#20141c', 13.8, -7.2, 4, 5.2);
    oval(g, white, 11.4, -11, 2.3);
    oval(g, white, 36, -17, 3.4, 4.6);
    oval(g, '#20141c', 37.2, -16.4, 1.9, 2.8);
    // A heavy lid does the scowling.
    if (wide) cut(g, stripe, 'M-3-22L24-12 20-8-2-15Z');
  }
  ring(g, '#33202a', 57, -4, 8, 6.6, 4);
  oval(g, '#b8a2a4', 55, -7, 3, 1.8);
  if (look.mouth === 'open') {
    inked(g, '#8e1f2c', 'M22 17Q36 17 48 12 48 25 35 27 25 26 22 17Z', 4);
    cut(g, white, 'M27 18Q36 17 44 14.5L43 19 28 21.5Z');
  } else if (look.mouth === 'grit') {
    inked(g, white, 'M22 14L47 9 47 18 24 23Z', 3.6);
    line(g, plum, 2.2, 31, 12, 32, 21);
    line(g, plum, 2.2, 39, 11, 40, 19);
  } else line(g, plum, 4.2, 26, 19, 34, 20, 46, 13);
  // Near ear, tipped white, folded under the brim.
  at(g, -21, -21, -0.5, 1, 1, () => {
    ring(g, stripe, 0, 0, 12, 13, 5);
    oval(g, white, -2, -6, 7, 5);
    oval(g, '#8a5a5c', 1, 3, 5.4, 6);
  });
  if (hat) brim(g);
}
function brim(g: Brush) {
  // Pinched crown, flat brim, pine badge.
  solid(g, felt, 'M-27-31C-30-52-22-72-9-73-4-80 10-81 15-74 28-72 31-52 30-35Z', 5, 8);
  cut(g, felt[1], 'M-6-72Q-2-58-7-46-12-58-14-68ZM14-73Q12-60 17-50 21-60 21-68Z');
  cut(g, '#7a2c22', 'M-28-42Q2-34 31-46L31-34Q2-24-28-30Z', plum, 4);
  solid(g, felt, 'M-55-23C-46-36-24-35 2-36 26-37 46-46 63-43 60-30 34-23 6-21-18-19-44-15-55-23Z', 5, 6);
  ring(g, gold, 13, -40, 8, 8, 4);
  cut(g, '#125a4a', 'M13-46L18-38H15V-35H11V-38H8Z');
}

function torso(g: Brush) {
  // Ranger's coat, belted, with a strap and two brass buttons.
  solid(g, coat, 'M-25 10C-30-14-24-38-14-50H15C27-38 30-12 27 9 8 18-10 17-25 10Z', 5, 9);
  cut(g, coat[1], 'M-3-49L9-20 17-49Z');
  cut(g, canvas[0], 'M2-49L9-30 12-49Z');
  line(g, plum, 11, -14, -46, 22, -4);
  line(g, hide[0], 6, -14, -46, 22, -4);
  line(g, hide[2], 1.8, -12, -46, 22, -7);
  inked(g, hide[1], 'M-27 1Q2 12 29 0L28 11Q4 22-26 12Z', 4);
  inked(g, gold, 'M4 6H16V17H4Z', 3.6);
  oval(g, hide[1], 10, 11.5, 2.6);
}
function pack(g: Brush) {
  // Tail first: a badger's is mostly an afterthought.
  inked(g, grey, 'M4 20Q-14 14-24 26-15 27-22 36-8 38 8 30Z', 5);
  solid(g, canvas, 'M-34-34Q-38 8-28 14H2V-40H-26Q-34-40-34-34Z', 5, 8);
  inked(g, hide[0], 'M-36-32H0V-16Q-18-6-36-16Z', 4);
  oval(g, gold, -18, -12, 3.4);
  // A bedroll across the top.
  solid(g, ['#d8b13c', '#a06c26', '#ffe48e'], 'M-40-52Q-40-62-30-62H4V-40H-30Q-40-40-40-52Z', 5, 6);
  line(g, '#b4321f', 4, -22, -61, -22, -41);
  line(g, '#b4321f', 4, -8, -61, -8, -41);
  ring(g, '#f3d77c', -31, -51, 7, 9, 4);
  oval(g, '#a06c26', -31, -51, 2.6, 4);
}
// The launcher. The hand and the shoulder both sit on the pivot's line.
const REACH = 92; // pivot to muzzle
function launcher(g: Brush) {
  solid(g, hide, 'M-26-3L-4-11 8-10 6 6-6 8-22 17Q-30 8-26-3Z', 5, 6);
  solid(g, paints.steel, 'M34-8H80V7H34Z', 5, 5);
  solid(g, paints.brass, 'M-2-13H38L42-7V8L36 13H2Q-6 6-2-13Z', 5, 7);
  // A jar of something that glows, and the bell it leaves by.
  inked(g, '#1c8f80', 'M8-26H30Q34-26 34-20V-11H4V-20Q4-26 8-26Z', 4.4);
  cut(g, mint, 'M9-22H28V-14H9Z');
  cut(g, '#f1fff6', 'M11-21H15V-15H11Z');
  solid(g, paints.brass, 'M72-14L92-17V16L72 12Z', 5, 6);
  cut(g, plum, 'M88-13H92V12H88Z');
  line(g, plum, 4, 48, -7, 48, 6);
  line(g, plum, 4, 60, -7, 60, 6);
  inked(g, hide[0], 'M12 10L22 10 18 27 9 26Z', 4);
}
function boot(g: Brush, far: boolean) {
  solid(g, far ? [hide[1], '#43202a', hide[0]] : hide, 'M-13-27H9L11-14Q26-12 27-3 27 2 20 2H-11Q-16 2-15-4Z', 5, 6);
  line(g, far ? scarfDark : scarf, 7, -11, -27, 7, -27);
  line(g, plum, 4, -13, 1, 24, 1);
}
const legInk = '#566179', legFar = '#363d53', legLight = '#93a0b4';

// One frame of muzzle flash: a ragged star that never repeats twice running.
function flare(c: Brush, x: number, y: number, a: number, t: number) {
  const n = floor(t * 24) % 3;
  halo(c, '#ffd35a', x + cos(a) * 14, y + sin(a) * 14, 84);
  at(c, x, y, a, 1, 1, () =>
    print(c, `flare${n}`, -26, -50, 116, 100, (g) => {
      const long = [78, 62, 70][n], up = [36, 44, 30][n];
      g.scale(1, n === 1 ? -1 : 1);
      inked(g, honey, `M-14 0L6-13 ${8 - n * 4}${-up} 22-15 ${long * 0.7}${-18 - n * 4} 40-4 ${long} 2 42 9 ${long * 0.62} 24 22 15 ${12 + n * 3} ${up - 4} 4 12Z`, 4.6, '#c8442a');
      cut(g, straw, `M-8 0L10-9 14${-up * 0.6} 23-9 ${long * 0.52}-10 36 0 ${long * 0.78} 2 34 6 ${long * 0.46} 14 20 8 12 ${up * 0.5} 6 8Z`);
      oval(g, '#ffffff', 14, 0, 14, 7);
    }, 0.25));
}

// The two tails of her neckerchief: where they stream says which way she is going.
function tails(c: Brush, x: number, y: number, a: number, long: number, beat: number, flap: number) {
  for (const k of [1, 0]) at(c, x, y, a + k * 0.3 - 0.1, 1, 1, () => {
    const far = long * (k ? 0.84 : 1), wave = (u: number) => sin(beat - u * 0.075 - k * 1.1) * flap * (u / 60);
    c.beginPath();
    c.moveTo(2, -7);
    for (let u = 14; u <= far - 10; u += 13) c.lineTo(-u, wave(u) - 9.5 - u * 0.05);
    c.lineTo(-far + 8, wave(far) - 1);
    c.lineTo(-far - 7, wave(far) + 9);
    for (let u = far - 12; u > 0; u -= 13) c.lineTo(-u, wave(u) + 7.5);
    c.lineTo(2, 7);
    c.closePath();
    c.fillStyle = k ? scarfDark : scarf;
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = plum;
    c.stroke();
    if (k) return;
    c.beginPath();
    c.moveTo(-6, -4);
    for (let u = 16; u <= far - 16; u += 12) c.lineTo(-u, wave(u) - 5.5);
    c.lineWidth = 3.4;
    c.strokeStyle = scarfLight;
    c.stroke();
  });
}

const fresh0 = () => ({ t: -9, pose: '', land: -9, rise: 0, aim: 0, shot: -9 });
const memory = { juniper: fresh0(), rowan: fresh0() };
interface Rig { pose: string; phase: number; rise: number; t: number; squash: number; aim: number; kick: number; firing: boolean }
function juniper(c: Brush, r: Rig) {
  const { pose, t, phase } = r;
  const run = pose === 'run' || pose === 'walk', duck = pose === 'duck', jump = pose === 'jump' || pose === 'fall';
  const swim = pose === 'swim', hurt = pose === 'hurt', still = !run && !jump && !swim && !hurt;
  const breath = still ? sin(t * 2.7) : 0;
  const aim = hurt ? -0.9 + 0.2 * sin(t * 20) : r.aim, up = clamp(-sin(aim), -1, 1);
  const bob = run ? abs(sin(phase)) * 7 : swim ? sin(t * 5) * 3 : 0;
  const lean = run ? 0.2 - up * 0.1 : jump ? 0.1 - r.rise * 0.06 - up * 0.08 : duck ? 1.22 : hurt ? -0.42 : swim ? 0.1 : -up * 0.07;
  const hip = duck ? -25 : -68, waist = duck ? -46 : hurt ? 4 : 0; // ducking, she drops to her elbows

  c.save();
  const flat = r.squash;
  c.scale(1 + flat * 0.17, 1 - flat * 0.15);
  if (jump) c.scale(1 - abs(r.rise) * 0.04, 1 + abs(r.rise) * 0.05);
  c.translate(0, duck ? -9 : -bob);

  const feet: number[][] = [];
  for (const side of [0, 1]) {
    const f = phase + side * PI;
    if (run) feet.push([cos(f) * 40 + 3, bob - max(0, -sin(f)) * 36, sin(f) < 0 ? 0.35 + 0.75 * cos(f) * sin(f) * -1 + (cos(f) < 0 ? 0.55 : -0.2) : 0]);
    else if (pose === 'jump') feet.push(side ? [30, -30, -0.25] : [-28, -8, 0.8]);
    else if (pose === 'fall') feet.push(side ? [21, -12, -0.15] : [-15, -16, 0.4]);
    else if (swim) feet.push(side ? [9 + 16 * sin(t * 8), -7 + 5 * cos(t * 8), 0.3] : [-10 - 16 * sin(t * 8), -7 - 5 * cos(t * 8), 0.6]);
    else if (duck) feet.push(side ? [-92, -12, 1.25] : [-104, -12, 1.4]);
    else if (hurt) feet.push(side ? [34, -20, -0.55] : [4, 0, 0.1]);
    else feet.push(side ? [19, 0, 0] : [-17, 0, 0]);
  }
  const hx = waist;
  const leg = (side: 0 | 1) => {
    const [fx, fy, tilt] = feet[side], far = side === 1;
    const x = hx + (far ? 8 : -5), y = hip + 2, ax = fx - 3 - sin(tilt) * -14, ay = fy - 20 * cos(tilt);
    const [kx, ky] = knee(x, y, ax, ay, 31, 29, 1);
    limb(c, far ? legFar : legInk, 15, x, y, kx, ky, ax, ay);
    if (!far) line(c, legLight, 4, x + 3, y, kx + 3, ky - 2);
    at(c, fx, fy, tilt, 1, 1, () => print(c, `boot${far}`, -20, -36, 52, 44, (g) => boot(g, far), 0.25));
  };
  const top = duck ? 0.86 : 0.93, long = 49 * top; // hip to neck
  const nx = hx + sin(lean) * long, ny = hip - cos(lean) * long + breath * 0.8;
  const sx = nx + (duck ? 33 : 2), sy = ny + (duck ? -12 : 9); // where the gun hangs
  // Held out from the chest as it rises, so that it never covers her face.
  const out = 2 + 40 * clamp(up) ** 1.5;
  const gx = sx + cos(aim) * (-r.kick * 9) + out, gy = sy + sin(aim) * (-r.kick * 9) + 6;
  const grip = (u: number, v: number) => [gx + cos(aim) * u - sin(aim) * v, gy + sin(aim) * u + cos(aim) * v] as const;

  leg(1);
  // Pack, scarf and far arm, all behind the coat.
  at(c, hx, hip, lean, 1, top, () => print(c, 'pack', -48, -68, 64, 112, pack, 0.25));
  const wind = run ? 0.1 + 0.06 * sin(phase * 2) : jump ? 0.1 - r.rise * 0.75 : swim ? -0.3 : hurt ? -0.2 : duck ? 0.08 : -1.02;
  const [fhx, fhy] = grip(54, 5), far = knee(sx + 8, sy + 2, fhx, fhy, 29, 29, -1);
  limb(c, coat[1], 13, sx + 8, sy + 2, far[0], far[1], fhx, fhy);
  at(c, hx, hip, lean, 1 + breath * 0.012, top, () => print(c, 'torso', -34, -60, 68, 84, torso, 0.25));
  leg(0);
  tails(c, nx - 12, ny + 1, wind, still ? 46 : 74, t * (still ? 2.6 : 17), still ? 3 : 8);
  // Hanging on to her hat, or losing it.
  const nod = hurt ? -0.35 : clamp(aim, -1.2, 1.1) * (aim < 0 ? 0.36 : 0.3) + (run ? 0.03 * sin(phase * 2) : 0);
  const eyes: Look['eyes'] = hurt ? 'wince' : r.firing ? 'fierce' : still && t % 3.7 > 3.55 ? 'shut' : run || jump || duck ? 'fierce' : 'open';
  const mouth: Look['mouth'] = hurt ? 'grit' : r.firing && !duck ? 'open' : pose === 'jump' ? 'open' : 'set';
  at(c, duck ? nx - 3 : nx + 4 + sin(lean) * 14, ny - (duck ? 8 : 21) + breath * 1.1, nod + (duck ? 0.04 : lean * 0.25), 0.85, 0.85, () => {
    print(c, `face${eyes}${mouth}${hurt}`, -62, -88, 134, 132, (g) => face(g, { eyes, mouth }, !hurt), 0.25);
    if (hurt) at(c, -20 - 10 * sin(t * 9), -34 - 8 * abs(sin(t * 6)), -0.5 + 0.2 * sin(t * 14), 1, 1, () => print(c, 'hat', -62, -88, 134, 78, brim, 0.25));
  });
  // Knot of the scarf sits over the chin.
  at(c, nx + 1, ny + 5, lean * 0.7, 1, 1, () =>
    print(c, 'knot', -30, -18, 62, 40, (g) => {
      inked(g, scarf, 'M-24-9Q0 0 26-10 32 2 25 10 2 19-22 10-30 0-24-9Z', 5);
      line(g, scarfLight, 3.6, -17, -2, 0, 3, 18, -2);
      cut(g, scarfDark, 'M-22 10Q2 19 25 10 28 7 28 3 2 14-26 4Z');
    }, 0.25));

  // Launcher, then the near arm over it.
  at(c, gx, gy, aim, 1, 1, () => print(c, 'launcher', -34, -32, 134, 66, launcher, 0.25));
  const [nhx, nhy] = grip(15, 17), near = knee(sx - 9, sy + 3, nhx, nhy, 24, 25, -1);
  limb(c, coat[0], 15, sx - 9, sy + 3, near[0], near[1], nhx, nhy);
  line(c, coat[2], 4.4, sx - 10, sy - 1, near[0] - 2, near[1] - 4);
  ring(c, hide[0], nhx, nhy, 8.6, 8.2, 5);
  ring(c, hide[1], fhx, fhy + 2, 7.6, 7.2, 5);
  if (r.firing) flare(c, ...grip(REACH + 2, -1), aim, t);
  if (swim) {
    // Water thrown off as she kicks along.
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.6 + i / 4) % 1, s = i % 2 ? 1 : -1;
      faint(c, 1 - u, () => oval(c, '#eafff6', s * (22 + u * 34), -46 - 60 * u * (1 - u) * 1.6, 5 * (1 - u) + 1.5));
    }
  }
  c.restore();
}
// Over she goes: tucked round the gun, one print turned about its middle.
function tuck(g: Brush) {
  limb(g, legFar, 14, 8, 18, 34, 6, 22, 30);
  at(g, 24, 38, 0.9, 0.9, 0.9, () => boot(g, true));
  at(g, -12, 14, -0.35, 0.96, 0.96, () => pack(g));
  at(g, -2, 20, 0.55, 1.04, 1, () => torso(g));
  limb(g, legInk, 15, -6, 24, 28, 18, 8, 40);
  at(g, 8, 48, 0.7, 0.92, 0.92, () => boot(g, false));
  at(g, 22, -20, 0.62, 0.84, 0.84, () => face(g, { eyes: 'fierce', mouth: 'open' }, true));
  at(g, 0, 8, 0.75, 0.86, 0.86, () => launcher(g));
  limb(g, coat[0], 14, 0, -10, 18, 6, 30, 14);
  ring(g, hide[0], 32, 15, 8, 8, 5);
}
function flip(c: Brush, spin: number, t: number) {
  // The scarf draws the circle she is turning in.
  c.save();
  c.rotate(spin);
  c.lineCap = 'round';
  for (const [r, w, ink, from, to] of [[67, 12, plum, -2.7, -0.95], [67, 6, scarf, -2.65, -1], [55, 9, plum, 0.5, 2], [55, 4, scarfLight, 0.55, 1.95]] as const) {
    c.beginPath();
    c.arc(0, 0, r, from + PI, to + PI);
    c.lineWidth = w;
    c.strokeStyle = ink;
    c.stroke();
  }
  faint(c, 0.7, () => {
    c.beginPath();
    c.arc(0, 0, 82, -0.5 + 0.2 * sin(t * 30), 0.7);
    c.lineWidth = 5;
    c.strokeStyle = paper;
    c.stroke();
  });
  print(c, 'tuck', -78, -92, 172, 178, tuck, 0.25);
  c.restore();
}

// ── The swarm ───────────────────────────────────────────────────────────────
// Things people threw away, put back together wrong. `u` runs 0..1 through one cycle.

// Wind-up beetle: a saucepan with a trap for a mouth and a key in its back.
function scuttler(g: Brush, u: number) {
  const a = u * TAU, w = abs(sin(a));
  for (const far of [true, false]) for (let i = 0; i < 3; i++) {
    const f = a + (i * TAU) / 3 + (far ? PI : 0), x = -28 + i * 26 + (far ? 7 : 0);
    const fx = x + cos(f) * 15, fy = -max(0, -sin(f)) * 15;
    limb(g, far ? paints.soot[1] : paints.iron[0], 6, x * 0.86, -32, x + 5 + cos(f) * 5, -19 + fy * 0.4, fx, fy - 4);
    line(g, plum, 9, fx - 5, fy - 3, fx + 7, fy - 3);
  }
  at(g, 0, -w * 3, 0.05 * sin(a), 1, 1, () => {
    // The key turns once a stride.
    limb(g, paints.iron[0], 5, -24, -72, -30, -88);
    at(g, -32, -94, -0.35, cos(a) * 0.86 + (cos(a) < 0 ? -0.14 : 0.14), 1, () => {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(s * 10, -4, 9, 8, 0, 0, TAU);
        g.lineWidth = 11;
        g.strokeStyle = plum;
        g.stroke();
        g.lineWidth = 4.6;
        g.strokeStyle = gold;
        g.stroke();
      }
    });
    // Trap jaw, snapping as it runs.
    const bite = 0.16 + 0.24 * w;
    at(g, 14, -32, bite, 1, 1, () => {
      cut(g, white, 'M14-5L20-16 25-6 31-16 36-6 42-15 47-3Z', plum, 4);
      solid(g, paints.iron, 'M-4-6H50Q54 6 40 9H0Z', 5, 6);
    });
    cut(g, white, 'M20-36L25-25 31-35 36-25 42-36 47-28 52-38Z', plum, 4);
    solid(g, paints.mustard, 'M-50-32C-52-68-26-82 0-82 32-82 54-64 56-36L48-31H-46Z', KEY, 11);
    cut(g, paints.rust[0], 'M-47-44Q-38-50-31-44-22-49-20-38L-24-33H-47ZM-6-81Q2-72 14-75 18-78 14-80Z');
    solid(g, paints.iron, 'M-54-38H20V-28H-52Z', 5, 5);
    rivets(g, 2.4, -44, -34, -28, -34, -12, -34, 4, -34);
    line(g, plum, 4, -4, -80, -8, -40);
    lens(g, 32, -56, 13);
    inked(g, paints.mustard[1], 'M12-74L50-66 46-58 14-66Z', 4.6);
  });
}

// Boiler on legs, wearing a coal scuttle.
function trooper(g: Brush, u: number, braced: boolean) {
  const a = u * TAU, bob = braced ? 0 : abs(sin(a)) * 5;
  const leg = (f: number, far: boolean) => {
    const fx = braced ? (far ? 22 : -20) : cos(f) * 24, fy = braced ? 0 : -max(0, -sin(f)) * 18;
    const [kx, ky] = knee(far ? 9 : -7, -58 - bob, fx - 3, fy - 13, 25, 25, 1);
    limb(g, far ? paints.soot[1] : paints.iron[0], 12, far ? 9 : -7, -58 - bob, kx, ky);
    limb(g, far ? paints.brass[1] : paints.brass[0], 7, kx, ky, fx - 3, fy - 12);
    ring(g, far ? paints.soot[0] : paints.iron[0], kx, ky, 8, 8, 5);
    at(g, fx, fy, braced ? 0 : sin(f) < 0 ? 0.3 : 0, 1, 1, () => solid(g, far ? paints.soot : paints.iron, 'M-17-1L-13-14H12L25-5V-1Z', 5, 5));
  };
  leg(a + PI, true);
  g.save();
  g.translate(0, -bob);
  // Flue up the back.
  solid(g, paints.soot, 'M-40-96V-158H-24V-96Z', 5, 6);
  inked(g, paints.soot[0], 'M-46-160L-32-174-18-160Z', 5);
  solid(g, paints.verdigris, 'M-34-58L-40-112Q-40-136-16-138H18Q42-136 41-110L34-58Q0-48-34-58Z', KEY, 11);
  cut(g, paints.rust[0], 'M-36-74Q-24-80-20-70-10-72-8-55-24-54-33-59ZM28-134Q24-124 34-118 41-110 41-112 41-130 28-134Z');
  line(g, plum, 4, -38, -104, 40, -104);
  // Firebox door: it is hungry.
  inked(g, '#2a1420', 'M-8-94H28V-68Q10-62-8-68Z', 5);
  cut(g, ember, 'M-4-82Q2-88 6-82 12-92 16-82 22-88 24-80V-70Q10-66-4-70Z');
  cut(g, danger, 'M0-76Q6-80 10-76 16-82 20-74V-70Q10-67 0-70Z');
  for (const x of [1, 10, 19]) line(g, plum, 4, x, -94, x, -67);
  rivets(g, 2.4, -30, -96, -28, -64, 34, -96, 30, -64);
  // Scuttle helmet with one lamp under it.
  inked(g, '#2a1420', 'M-14-140H36V-158H-14Z', 5);
  lens(g, 21, -146, 10.5, true, 5);
  solid(g, paints.rust, 'M-26-142C-30-172-10-184 10-184 32-184 44-172 47-156L56-150 52-144 20-157-4-150-8-138Z', KEY, 9);
  line(g, paints.rust[2], 4, 8, -178, 18, -162);
  g.restore();
  leg(a, false);
}
function rivetGun(g: Brush, stretch: number) {
  limb(g, paints.brass[0], 10, -2, 4, 14, 8);
  solid(g, paints.iron, 'M4-12H42V12H4Q-2 0 4-12Z', 5, 6);
  solid(g, paints.soot, `M38-7H${62 + stretch}V7H38Z`, 5, 4);
  inked(g, paints.mustard[0], `M${58 + stretch}-11H${68 + stretch}V11H${58 + stretch}Z`, 5);
  inked(g, paints.rust[0], 'M12 10H30V22Q21 28 12 22Z', 5);
  ball(g, paints.iron, 0, 0, 13, 5);
}

// Stove bolted to the ground, with a mind of its own.
function turretBase(g: Brush) {
  solid(g, paints.soot, 'M-58 1L-50-18H50L58 1Z', KEY, 6);
  g.save();
  g.clip(shape('M-50-16H50L54-3H-54Z'));
  for (let i = -4; i < 5; i++) cut(g, gold, `M${i * 26}-20L${i * 26 + 12}-20 ${i * 26} 4 ${i * 26 - 12} 4Z`);
  g.restore();
  solid(g, paints.iron, 'M-36-18L-30-50H30L36-18Z', KEY, 8);
  rivets(g, 2.6, -24, -28, 0, -28, 24, -28);
}
function turretBarrel(g: Brush) {
  solid(g, paints.soot, 'M10-13H64V13H10Z', 5, 6);
  solid(g, paints.rust, 'M22-17H40V17H22Z', 5, 6);
  solid(g, paints.iron, 'M60-18L80-15V15L60 18Z', 5, 6);
  cut(g, plum, 'M75-9H80V9H75Z');
}
function turretHead(g: Brush) {
  ball(g, paints.rust, 0, 0, 36);
  cut(g, paints.rust[1], 'M-36 6Q0 18 36 6 34 14 28 22 0 30-28 22Z');
  line(g, plum, 4, -35, 7, -14, 12, 14, 12, 35, 7);
  rivets(g, 2.6, -26, 16, -10, 20, 10, 20, 26, 16);
  inked(g, paints.iron[0], 'M-9-36H9L6-46H-6Z', 5);
}

// A school bell on a bedspring.
function bell(g: Brush, open: number) {
  at(g, 6, -4, 0, 1, 1, () => {
    solid(g, paints.iron, `M-30 ${6 + open}H38Q36 ${24 + open} 4 ${26 + open} -28 ${24 + open}-30 ${6 + open}Z`, 5, 6);
    cut(g, white, `M-24 ${8 + open}L-17 ${-3 + open}-11 ${8 + open}-3 ${-3 + open} 3 ${8 + open} 11 ${-3 + open} 17 ${8 + open} 25 ${-3 + open} 31 ${8 + open}Z`, plum, 4);
  });
  if (open > 6) cut(g, ember, `M-24 0H38V${4 + open * 0.6}H-24Z`);
  solid(g, paints.olive, 'M-52 4Q-40-6-39-26C-38-58-22-72 0-72 24-72 40-58 41-26 42-6 54 4 54 4Q2 18-52 4Z', KEY, 12);
  cut(g, paints.rust[0], 'M-44 2Q-34-8-33-20-22-16-26-2-34 4-44 2ZM20-68Q22-54 34-50 30-64 20-68Z');
  solid(g, paints.brass, 'M-12-70Q-12-88 1-88T14-70Z', 5, 5);
  g.beginPath();
  g.arc(1, -92, 8, 0, TAU);
  g.lineWidth = 5;
  g.strokeStyle = plum;
  g.stroke();
  line(g, paints.olive[1], 4, -42, -10, 44, -10);
  lens(g, 17, -36, 14);
  inked(g, paints.olive[1], 'M-6-58L36-48 34-39-4-49Z', 4.6);
}
function spring(c: Brush, y0: number, y1: number) {
  const out: number[] = [], n = 5;
  for (let i = 0; i <= n * 2; i++) out.push(i % 2 ? 19 : -19, mix(y0, y1, i / (n * 2)));
  line(c, tone(plum), 14, ...out);
  line(c, tone(paints.steel[1]), 6.6, ...out);
  for (let i = 0; i < n; i++) line(c, tone(paints.steel[2]), 3, out[i * 4], out[i * 4 + 1] - 1, out[i * 4 + 2], out[i * 4 + 3] - 1);
}

// Oil can with ideas above its station.
function drone(g: Brush, u: number) {
  const a = u * TAU;
  // Pincers under, tail behind.
  for (const s of [-1, 1]) limb(g, paints.iron[0], 5, s * 7, -22, s * (15 + 3 * sin(a)), -10, s * 6, 0);
  limb(g, paints.iron[0], 8, -36, -46, -58, -56);
  solid(g, paints.rust, 'M-52-58L-70-76-72-46Z', 5, 5);
  solid(g, paints.bone, 'M-42-44C-44-22-22-16 4-16 30-16 48-26 48-44 48-58 34-66 20-68H-22C-34-66-42-58-42-44Z', KEY, 11);
  g.save();
  g.clip(shape('M-42-44C-44-22-22-16 4-16 30-16 48-26 48-44 48-58 34-66 20-68H-22C-34-66-42-58-42-44Z'));
  cut(g, '#c6432b', 'M-26-80H-8V0H-26Z');
  cut(g, '#8b2b28', 'M-26-30H-8V0H-26Z');
  g.restore();
  g.lineWidth = KEY;
  g.strokeStyle = plum;
  g.stroke(shape('M-42-44C-44-22-22-16 4-16 30-16 48-26 48-44 48-58 34-66 20-68H-22C-34-66-42-58-42-44Z'));
  lens(g, 22, -40, 13);
  inked(g, paints.iron[0], 'M4-60L44-52 42-46 4-52Z', 4.6);
  // Rotor.
  limb(g, paints.iron[0], 6, -2, -68, -2, -82);
  faint(g, 0.42, () => oval(g, paper, -2, -84, 58, 7));
  for (const s of [-1, 1]) {
    const reach = s * (0.3 + 0.7 * abs(cos(a / 2 + (s > 0 ? 0 : 0.3))));
    at(g, -2, -84, 0, reach, 1, () => solid(g, paints.iron, 'M4-4L58-7V4L4 3Z', 4.4, 4));
  }
  ring(g, gold, -2, -85, 7, 6, 4.4);
}

// A tin whale that lays mines. Somebody painted teeth on it.
const hull = 'M-92-62C-84-96-40-106 6-106 56-106 94-90 98-60 96-34 62-20 14-20-40-20-84-34-92-62Z';
function bomber(g: Brush, u: number, open: boolean) {
  const a = u * TAU;
  solid(g, paints.rust, 'M-78-70L-112-100-104-62-114-34-78-52Z', KEY, 8);
  // Tail screw, edge on.
  for (const s of [-1, 1]) at(g, -102, -64, 0, 1, s * (0.25 + 0.75 * abs(cos(a))), () => solid(g, paints.steel, 'M-5-2L-9-36 5-36 5-2Z', 4.4, 4));
  ring(g, gold, -101, -64, 7, 7, 4.6);
  if (open) {
    at(g, -4, -10, 0, 1, 1, () => minePrint(g, 0.62));
    inked(g, paints.soot[0], 'M-40-24L-48-2-38 0-28-20ZM28-20L36 0 46-2 40-24Z', 5);
  }
  solid(g, paints.verdigris, hull, KEY, 13);
  g.save();
  g.clip(shape(hull));
  cut(g, paints.bone[0], 'M-100-40Q0-24 104-46V0H-100Z');
  cut(g, paints.bone[1], 'M-90-26Q0-22 100-36V0H-100Z');
  cut(g, '#7a1f33', 'M30-46Q66-40 100-56V-40Q70-26 40-30Z');
  cut(g, white, 'M34-46L42-34 50-45 58-33 66-46 74-36 80-50 88-41 92-54ZM40-29L48-37 54-28 62-37 68-29 76-39 84-32Z');
  line(g, plum, 4, 28, -47, 62, -44, 100, -57);
  cut(g, paints.rust[0], 'M-60-98Q-40-92-34-100-20-90-10-104L-20-112H-60ZM-84-46Q-66-52-60-40-70-32-84-40Z');
  g.restore();
  g.lineWidth = KEY;
  g.strokeStyle = plum;
  g.stroke(shape(hull));
  line(g, plum, 4, -46, -100, -54, -62, -46, -26);
  line(g, plum, 4, 2, -105, -2, -64, 4, -22);
  rivets(g, 2.6, -40, -92, -46, -64, -40, -38, 10, -94, 8, -64, 12, -36);
  lens(g, 58, -70, 15);
  inked(g, paints.verdigris[1], 'M36-94L80-80 76-70 36-82Z', 4.6);
  solid(g, paints.iron, 'M-26-106L-20-120H16L22-106Z', 5, 5);
}

function minePrint(g: Brush, lit: number) {
  for (let i = 0; i < 8; i++) at(g, 0, 0, (i / 8) * TAU + PI / 8, 1, 1, () => (solid(g, paints.brass, 'M20-6H33V6H20Z', 4.4, 3), oval(g, plum, 34, 0, 4.4, 7)));
  ball(g, paints.soot, 0, 0, 26);
  line(g, plum, 4, -25, 5, 0, 10, 25, 5);
  ring(g, ember, 2, -4, 11, 11, 4.4);
  if (lit > 0.4) (oval(g, danger, 2, -4, 9.4), oval(g, scald, 3, -4, 5.4), oval(g, '#ffffff', -1, -8, 2.4));
}

// ── Supplies ────────────────────────────────────────────────────────────────

const enamel: Record<Weapon, Paint> = {
  pebble: ['#6d8088', '#43535f', '#c3d2cc'],
  fan: ['#f0a126', '#b0601f', '#ffe07a'],
  beam: ['#17a08c', '#0c5f66', '#8ff2d2'],
  seeker: ['#2f78b8', '#1c4579', '#8fd0f0'],
  blaze: ['#e8481f', '#96231f', '#ffa24a'],
};
function emblem(g: Brush, w: Weapon) {
  if (w === 'pebble') {
    for (const [x, y, r] of [[13, 0, 8], [-4, 0, 6], [-18, 0, 4]]) oval(g, white, x, y, r);
  } else if (w === 'fan') {
    for (const a of [-0.96, -0.48, 0, 0.48, 0.96]) at(g, -15, 0, a, 1, 1, () => cut(g, white, 'M9-3L29-4.6 34 0 29 4.6 9 3Z'));
    oval(g, white, -15, 0, 5);
  } else if (w === 'beam') {
    cut(g, white, 'M-24-3.6H8V-12L27 0 8 12V3.6H-24Z');
    cut(g, white, 'M-20-12H-2V-8H-20ZM-20 8H-2V12H-20Z');
  } else if (w === 'seeker') {
    // A dart bending after its target.
    g.beginPath();
    g.moveTo(-20, 13);
    g.quadraticCurveTo(2, 18, 6, -2);
    g.lineWidth = 6.4;
    g.strokeStyle = white;
    g.stroke();
    cut(g, white, 'M-6 0L9-20 20 2Z');
  } else {
    cut(g, white, 'M-1-23C2-12 16-8 16 6 16 18 8 23 0 23-10 23-16 17-16 7-16-2-10-6-8-13-4-8-2-6-2-3 1-9 1-16-1-23Z');
    cut(g, enamel.blaze[0], 'M0 20C-6 20-9 15-8 10-7 5-2 4 0-3 4 4 9 6 8 12 7 17 5 20 0 20Z');
  }
}
function badge(g: Brush, w: Weapon) {
  // Fir wings, enamel boss.
  for (const s of [-1, 1]) at(g, 0, 0, 0, s, 1, () => {
    cut(g, '#1f7d66', 'M20-20L56-26 47-17 62-13 48-8 60 0 45 2 52 12 36 10 38 20 20 18Z', plum, 5);
    cut(g, '#7ed29c', 'M24-16L50-23 40-15 26-10Z');
    line(g, '#10504f', 3, 24, 0, 46, -8);
  });
  ring(g, gold, 0, 0, 33);
  cut(g, honey, 'M-25 17A30 30 0 0 0 29-6L33 0A33 33 0 0 1-23 23Z');
  ball(g, enamel[w], 0, 0, 25.5, 4.4);
  at(g, 0, 0, 0, 0.72, 0.72, () => emblem(g, w));
}
function supply(g: Brush) {
  solid(g, paints.timber, 'M-54-70H54V-4Q54 0 50 0H-50Q-54 0-54-4Z', KEY, 9);
  for (const y of [-47, -24]) line(g, plum, 3.6, -52, y, 52, y);
  cut(g, paints.timber[1], 'M-48-60H-20V-57H-48ZM24-36H46V-33H24ZM-44-13H-14V-10H-44Z');
  solid(g, coat, 'M-20-73H20V1H-20Z', 5, 7);
  solid(g, coat, 'M-60-76H60V-62H-60Z', 5, 5);
  ring(g, gold, 0, -34, 21, 21, 5);
  cut(g, '#125a4a', 'M0-52L13-33H7L16-20H3V-14H-3V-20H-16L-7-33H-13Z');
  rivets(g, 2.6, -48, -69, 48, -69, -48, -8, 48, -8);
}
function whirl(g: Brush, u: number) {
  const a = u * TAU;
  limb(g, paints.brass[0], 6, 0, -4, 0, -18);
  faint(g, 0.42, () => oval(g, paper, 0, -20, 50, 6));
  for (const s of [-1, 1]) at(g, 0, -20, 0, s * (0.3 + 0.7 * abs(cos(a / 2 + (s > 0 ? 0 : 0.3)))), 1, () => solid(g, ['#1f7d66', '#10504f', '#7ed29c'], 'M4-4L50-7V4L4 3Z', 4.4, 4));
  ring(g, gold, 0, -21, 6, 5.4, 4.4);
}

// ── Shots ───────────────────────────────────────────────────────────────────
// Hers are gold or mint, slim, and never outlined heavily; theirs are round, hot coral, and ringed.

function heroShot(g: Brush, w: Weapon) {
  if (w === 'pebble') {
    cut(g, '#ffb52e66', 'M-66 0L-6-10V10Z');
    cut(g, '#ffd75a', 'M-44 0L4-7V7Z');
    inked(g, gold, 'M-8-12H6Q21-9 21 0T6 12H-8Q-14 0-8-12Z', 4.4, '#8a3d1c');
    cut(g, '#fffbe0', 'M-5-7H6Q14-5 14 0H-7Q-8-4-5-7Z');
  } else if (w === 'fan') {
    cut(g, '#ff8a2e77', 'M-52 0L-4-9V9Z');
    inked(g, '#ffa52e', 'M22 0L5 7 3 18-5 9-17 11-10 0-17-11-5-9 3-18 5-7Z', 4.4, '#96321c');
    cut(g, '#fff6c0', 'M15 0L2 4-6 5-3 0-6-5 2-4Z');
  } else if (w === 'beam') {
    cut(g, '#3fe0bb55', 'M-92 0Q-70-17 0-15 50-14 82 0 50 14 0 15-70 17-92 0Z');
    inked(g, mint, 'M-82 0Q-50-9 0-9 44-9 76 0 44 9 0 9-50 9-82 0Z', 3.6, '#0d6a63');
    cut(g, '#ffffff', 'M-62 0Q-30-4.4 0-4.4 40-4 64 0 40 4 0 4.4-30 4.4-62 0Z');
  } else {
    cut(g, '#ffb52eaa', 'M-50 0L-14-7-24 0-14 7Z');
    cut(g, '#fff6c0', 'M-34 0L-12-4V4Z');
    inked(g, '#57b8e8', 'M24 0Q12-11-6-10L-18-20-14-4-18 0-14 4-18 20-6 10Q12 11 24 0Z', 4.4, '#173e63');
    cut(g, '#e8fbff', 'M18-1Q8-7-6-6L-8-1Z');
  }
}
function lick(g: Brush, i: number) {
  // Her fire is gold with an amber edge: tongues trail behind, the head rolls forward.
  const q = [0, 7, -5, 3][i % 4], p = [6, -5, 4, -7][i % 4];
  g.scale(1, i % 2 ? -1 : 1);
  cut(g, '#ef5420', `M-40 ${q}Q-26 ${q - 5}-20-9L-31 ${-20 + p}Q-15-19-7-25L-12-36Q8-34 19-25 37-20 38-2 38 20 20 27 8 32-4 28L-17 ${34 + p}Q-15 22-22 15-26 8-40 ${q}Z`);
  cut(g, '#ff8f26', `M-28 ${q}Q-18-2-13-8L-19 ${-16 + p}Q-4-14 3-21 27-22 31-3 31 15 16 22 3 25-6 20L-12 ${24 + p}Q-10 12-15 8-20 4-28 ${q}Z`);
  cut(g, gold, `M-15 ${q * 0.6}Q-8-3-5-10L3-15Q23-16 25-2 25 12 13 16 2 18-4 11-8 6-15 ${q * 0.6}Z`);
  cut(g, '#fffbd8', 'M-3 1Q2-8 10-9 19-8 19-1 18 8 10 9 1 9-3 1Z');
}
function foeShot(g: Brush, pose: string, i: number) {
  if (pose === 'bolt') {
    inked(g, danger, 'M-40 0L-18-17H14Q38-13 43 0 38 13 14 17H-18Z', 7);
    cut(g, '#ffffff', 'M-16-7H14Q29-6 32 0 29 6 14 7H-16L-23 0Z');
  } else if (pose === 'flame') {
    const q = [0, 4, -3, -5][i % 4];
    inked(g, ember, `M-52 ${q}Q-34-6-36-18-22-16-20-26 4-34 22-26 38-16 38 0 38 16 22 26 4 34-20 26-22 16-36 20-34 8-52 ${q}Z`, 7);
    cut(g, danger, `M-34 ${q * 0.6}Q-22-6-20-16 2-26 18-19 30-12 30 0 30 12 18 19 2 26-20 16-22 6-34 ${q * 0.6}Z`);
    oval(g, '#ffffff', 11, 0, 13, 11);
  } else {
    ring(g, danger, 0, 0, 25, 25, 7);
    oval(g, scald, 0, 0, 14.5);
    oval(g, '#ffffff', 0, 0, 11);
  }
}

// ── Bangs ───────────────────────────────────────────────────────────────────

const STAGES = 16;
// One stage of an explosion a hundred units across: flash, fireball, smoke, all with a shared outline.
function bang(g: Brush, u: number, big: boolean) {
  const grow = 1 - (1 - u) ** 3, n = big ? 13 : 8, seed = big ? 40 : 0;
  // Pressure ring.
  if (u > 0.02 && u < 0.5) {
    const k = u / 0.5;
    g.beginPath();
    g.arc(0, 0, 40 + k * 92, 0, TAU);
    g.lineWidth = 13 * (1 - k);
    g.strokeStyle = '#fff3d6';
    g.stroke();
  }
  // Long spikes, first instant only.
  if (u < 0.34) {
    const k = 1 - u / 0.34;
    for (let i = 0; i < n + 3; i++) {
      const a = (i / (n + 3)) * TAU + grain(i + seed) * 0.4, long = (74 + 66 * grain(i + seed + 9)) * (0.55 + grow * 0.7), fat = (11 + 9 * grain(i + 3)) * k;
      at(g, 0, 0, a, 1, 1, () => {
        poly(g, plum, 10, -fat - 4, long + 12, 0, 10, fat + 4);
        poly(g, i % 2 ? '#ff8a2a' : gold, 10, -fat, long, 0, 10, fat);
      });
    }
  }
  const lobes: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + grain(i + seed + 20) * 0.9, inner = i % 3 === 0;
    const d = (inner ? 12 : 34 + 16 * grain(i + seed + 30)) * (0.35 + grow * 1.15);
    const r = (inner ? 36 : 25 + 13 * grain(i + seed + 50)) * (0.5 + 0.75 * min(1, u * 5)) * clamp((1.02 - u) / 0.7) ** 1.15;
    if (r > 1.5) lobes.push([cos(a) * d, sin(a) * d - u * u * 26, r]);
  }
  const fire = clamp(1 - (u - 0.2) / 0.42); // 1 all flame, 0 all smoke
  for (const [x, y, r] of lobes) oval(g, plum, x, y, r + 4.4);
  for (const [x, y, r] of lobes) oval(g, mixInk('#6d5158', '#e4491f', fire), x, y, r);
  for (const [x, y, r] of lobes) oval(g, mixInk('#a88a80', '#ff9328', fire), x - r * 0.12, y - r * 0.16, r * 0.8);
  if (fire > 0.42) {
    for (const [x, y, r] of lobes) oval(g, mixInk('#e2802f', gold, clamp((fire - 0.4) * 3)), x * 0.8, y * 0.8, r * 0.62);
    if (fire > 0.72) for (const [x, y, r] of lobes) oval(g, '#fff6c4', x * 0.56, y * 0.56, r * 0.5);
  } else for (const [x, y, r] of lobes) oval(g, '#cdb29c', x - r * 0.3, y - r * 0.36, r * 0.32);
  if (u < 0.16) oval(g, '#ffffff', 0, 0, 52 * (1 - u * 2.6));
  // What is left of them.
  const bits = ['M-9-3L6-7 9 3-6 7Z', 'M-8-8L8-5 3 9Z', 'M-11-2H11V3H-11Z'];
  for (let i = 0; i < (big ? 11 : 6); i++) {
    const a = grain(i + seed + 70) * TAU, d = 24 + grow * (70 + 56 * grain(i + seed + 80)), s = (big ? 0.95 : 1.15) * clamp((1 - u) * 2.6);
    if (s < 0.1 || u < 0.05) continue;
    at(g, cos(a) * d, sin(a) * d - 34 * sin(u * PI) + 40 * u * u, u * 9 * (i % 2 ? 1 : -1) + i, s, s, () => {
      if (i % 4 === 3) {
        for (let k = 0; k < 6; k++) at(g, 0, 0, (k / 6) * TAU, 1, 1, () => inked(g, paints.iron[2], 'M6-4H14V4H6Z', 3));
        ring(g, paints.iron[2], 0, 0, 9, 9, 3.6);
        oval(g, plum, 0, 0, 3.4);
      } else inked(g, [paints.rust[2], paints.steel[0], paints.mustard[0]][i % 3], bits[i % 3], 3.6);
    });
  }
}
function blast(c: Brush, a: GunActor) {
  const big = a.pose === 'big', i = min(STAGES - 1, floor(clamp(a.age ?? 0) * STAGES));
  if (i < 6) faint(c, 0.75 * (1 - i / 6), () => halo(c, '#ffb648', 0, 0, big ? 92 : 44));
  // No two at the same angle, and none of them upside down.
  c.rotate((grain(round(a.x) * 3 + round(a.y)) - 0.5) * 1.1);
  if (round(a.x) & 1) c.scale(-1, 1);
  const s = big ? 0.5 : 0.23;
  c.scale(s, s);
  print(c, `bang${big}${i}`, -168, -168, 336, 336, (g) => bang(g, (i + 0.5) / STAGES, big), s);
}

// ── Everybody on stage ──────────────────────────────────────────────────────

// Who casts a shadow on the ground below, and how wide beside its body: it says where a jump will land.
const shadows: Partial<Record<GunActor['kind'], number>> = {
  juniper: 0.6, rowan: 0.6, handcar: 0.55, scuttler: 0.6, trooper: 0.56, hopper: 0.55, drone: 0.42, bomber: 0.42, crate: 0.45, pickup: 0.45, mine: 0.45,
  sawjaw: 0.5, crane: 0.5, engine: 0.5, hook: 0.45, tipper: 0.5,
};
// ── On the line ─────────────────────────────────────────────────────────────
function cartTub(g: Brush) {
  solid(g, paints.timber, 'M-72-84H72L58-24H-58Z', 6, 10);
  for (const x of [-30, 4, 38]) line(g, plum, 3, x, -80, x - x * 0.14, -28);
  solid(g, paints.iron, 'M-76-92H76V-78H-76Z', 5, 4);
  solid(g, paints.iron, 'M-62-38H62V-24H-62Z', 5, 4);
  rivets(g, 3, -66, -85, -34, -85, 0, -85, 34, -85, 66, -85, -52, -31, 0, -31, 52, -31);
  ring(g, gold, 0, -57, 11, 11, 4);
  cut(g, '#125a4a', 'M0-65L7-54H3V-50H-3V-54H-7Z');
}
function rubblePile(g: Brush) {
  solid(g, paints.soot, 'M-58 0L-46-38-22-30-14-66 12-78 30-46 50-52 60 0Z', 6, 10);
  solid(g, paints.iron, 'M-40 0L-30-26-8-34 6-12 2 0Z', 5, 6);
  solid(g, paints.rust, 'M4 0L12-30 32-36 46-14 42 0Z', 5, 6);
  lens(g, 6, -56, 8);
}
// Chains from out of sight, and a striped timber at the height of a head.
function stamp2(c: Brush, h: number) {
  for (const x of [-7, 7]) {
    line(c, plum, 3.4, x, -h, x, -16);
    line(c, paints.iron[2], 1.2, x, -h, x, -16);
  }
  c.scale(0.25, 0.25);
  print(c, 'beamtimber', -76, -76, 152, 82, (g) => {
    solid(g, paints.timber, 'M-68-68H68V-4H-68Z', 6, 9);
    g.save();
    g.clip(shape('M-60-40H60V-14H-60Z'));
    cut(g, plum, 'M-64-44H64V-10H-64Z');
    for (let x = -96; x < 70; x += 30) cut(g, gold, `M${x}-10L${x + 30}-44H${x + 45}L${x + 15}-10Z`);
    g.restore();
    lens(g, 0, -56, 7);
  }, 0.25);
}
function signBoard(g: Brush, pose: string) {
  solid(g, paints.timber, 'M-7 0V-150H7V0Z', 5, 4);
  solid(g, paints.mustard, 'M0-232L48-184 0-136-48-184Z', 7, 8);
  // An arrow up for a jump, down for a duck.
  at(g, 0, -184, pose === 'duck' ? PI : 0, 1, 1, () => cut(g, plum, 'M0-30L24-2H10V28H-10V-2H-24Z'));
}
// The end of the line: a great tipping wagon that will not stop filling itself.
function tipperHull(g: Brush) {
  solid(g, paints.soot, 'M-150-78H150L134-40H-134Z', 6, 10);
  solid(g, paints.rust, 'M-168-242L-150-250 142-222 120-78H-124Z', 7, 16);
  for (const x of [-92, -30, 32, 88]) line(g, plum, 5, x, -234 + (x + 92) * 0.14, x * 0.86, -84);
  solid(g, paints.mustard, 'M-176-256L148-232 144-212-172-236Z', 6, 6);
  rivets(g, 5, -140, -238, -80, -233, -20, -229, 40, -224, 100, -220, -110, -92, -40, -92, 30, -92, 100, -92);
  // Spoil heaped above the rim.
  solid(g, paints.iron, 'M-140-250L-112-292-76-268-48-306-8-274 26-296 58-260 96-272 122-230Z', 6, 10);
}
function tipperJaw(g: Brush) {
  solid(g, paints.iron, 'M-4-64L-60-8-92-14-70 6H8Z', 6, 8);
  for (let i = 0; i < 4; i++) inked(g, paints.bone[0], `M${-88 + i * 20}-6l8 26 12-24Z`, 4);
}
const HOG = 0.46; // world units to one of the hog's drawing units
function tipper(c: Brush, a: GunActor, t: number) {
  const { pose } = a, dead = down(pose), busy = pose === 'attack', ready = pose === 'warn';
  c.scale(HOG, HOG);
  c.translate(0, dead ? 8 : ready ? sin(t * 34) * 2.4 : sin(t * 3) * 1.2);
  if (dead) c.rotate(-0.07);
  for (const x of [-92, 0, 92]) at(c, x, -40, busy ? t * 7 : t * 0.8, 1, 1, () => print(c, 'tipwheel', -52, -52, 104, 104, (g) => wheel(g, 44, 8, paints.iron), HOG));
  print(c, 'tipper', -190, -316, 360, 290, tipperHull, HOG);
  lens(c, -112, -186, 22, !dead);
  lens(c, -52, -178, 14, !dead);
}
function tipjaw(c: Brush, a: GunActor, t: number) {
  const { pose } = a, turn = pose === 'warn' ? -0.3 : pose === 'attack' ? 0.22 * sin(t * 9) : 0.04;
  c.scale(0.25, 0.25);
  at(c, 80, -80, turn, 1.5, 1.5, () => print(c, 'tipjaw', -108, -72, 124, 108, tipperJaw, 0.375));
}

function actor(c: Brush, a: GunActor, t: number) {
  const { kind, pose, w, h, face } = a, count = cast.get(kind) ?? 0;
  who = kind + count;
  cast.set(kind, count + 1);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  // She blinks while nothing can touch her; machines go white where the shot landed.
  if (a.flash) kind === 'juniper' || kind === 'rowan' ? (c.globalAlpha *= sin(t * 40) > 0 ? 0.38 : 1) : (hot = true);
  const wide = shadows[kind];
  if (wide) {
    const feet = a.y + h, on = floorUnder(a.x + w / 2, feet - 6), far = on - feet;
    if (far < 230) oval(c, `rgba(26,14,30,${(0.34 * (1 - far / 250)).toFixed(3)})`, a.x + w / 2, on + 2, w * wide * (1 - far / 520), 3.4 - far / 130);
  }
  const mid = kind === 'shot' || kind === 'enemyshot' || kind === 'blast' || kind === 'mine' || kind === 'pickup' || kind === 'weakpoint' || kind === 'core';
  c.translate(a.x + w / 2, mid ? a.y + h / 2 : a.y + h);
  const travel = a.x * face, seed = grain(round(w + h));
  // The gun angle as it looks once she is mirrored to face right.
  const raise = a.aim === undefined ? 0 : atan2(sin(a.aim), cos(a.aim) * face);
  const cycle = (n: number, turn: number) => loop(floor(turn * n), n);
  const quarter = () => c.scale(face * 0.25, 0.25);
  const stamp = (tag: string, x: number, y: number, bw: number, bh: number, draw: (g: Brush) => void) => print(c, kind + tag, x, y, bw, bh, draw, 0.25);
  switch (kind) {
    case 'juniper':
    case 'rowan': {
      wear(kind === 'rowan');
      const last = memory[kind];
      const air = pose === 'jump' || pose === 'fall' || pose === 'flip';
      if (t < last.t || t - last.t > 0.3) Object.assign(last, { pose, land: -9, rise: 0, aim: raise, shot: -9 });
      else if (pose !== last.pose) {
        if (!air && (last.pose === 'jump' || last.pose === 'fall' || last.pose === 'flip')) last.land = t;
        last.pose = pose;
      }
      const dt = clamp(t - last.t, 0, 0.05);
      last.t = t;
      last.rise += (clamp(a.vy / 420, -1, 1) - last.rise) * min(1, dt * 14);
      // The barrel swings to a new angle fast, but it does swing.
      const turn = atan2(sin(raise - last.aim), cos(raise - last.aim));
      last.aim += turn * (1 - Math.exp(-34 * dt));
      if (a.firing) last.shot = t;
      if (pose === 'flip') {
        c.translate(0, -h / 2);
        c.scale(face * 0.25, 0.25);
        flip(c, t * 15, t);
        wear(false);
        break;
      }
      const age = t - last.land;
      quarter();
      juniper(c, {
        pose, t, aim: last.aim, rise: last.rise, phase: travel * 0.118,
        squash: age < 0.2 ? sin((age / 0.2) * PI) : pose === 'jump' ? -0.1 : 0,
        kick: clamp(1 - (t - last.shot) * 9), firing: !!a.firing,
      });
      wear(false);
      break;
    }
    case 'scuttler': {
      const i = cycle(12, abs(a.vx) > 1 ? travel / 30 : 0);
      quarter();
      stamp(`${i}`, -66, -114, 136, 120, (g) => scuttler(g, i / 12));
      break;
    }
    case 'trooper': {
      const braced = pose !== 'walk' || abs(a.vx) < 1, i = braced ? 0 : cycle(12, travel / 40);
      quarter();
      const bob = braced ? 0 : abs(sin((i / 12) * TAU)) * 5;
      puff(c, -32, -178, t, seed + a.w, braced ? 0.5 : 1);
      stamp(`${braced}${i}`, -56, -192, 122, 198, (g) => trooper(g, i / 12, braced));
      const kick = a.firing ? 5 : 0;
      at(c, 4 - cos(raise) * kick, -108 - bob - sin(raise) * kick, raise, 1, 1, () => {
        stamp('gun', -18, -20, 96, 52, (g) => rivetGun(g, 0));
        if (a.firing) foeFlare(c, 76, 0, t);
        else charge(c, 80, 0, 'charge', pose === 'aim' || pose === 'warn', t);
      });
      break;
    }
    case 'turret': {
      const to = a.aim ?? (face > 0 ? 0 : PI), side = cos(to) < 0 ? -1 : 1;
      c.scale(0.25, 0.25);
      stamp('base', -64, -56, 128, 62, turretBase);
      at(c, 0, -66, 0, side, 1, () => {
        const local = atan2(sin(to), cos(to) * side);
        at(c, 0, 0, local, 1, 1, () => {
          stamp('barrel', 4, -24, 84, 48, turretBarrel);
          if (a.firing) foeFlare(c, 86, 0, t);
          else charge(c, 90, 0, 'charge', pose === 'warn' || pose === 'aim', t);
        });
        stamp('head', -42, -52, 84, 94, turretHead);
        at(c, cos(local) * 14, sin(local) * 14 - 2, 0, 1, 1, () => stamp('eye', -26, -26, 52, 52, (g) => lens(g, 0, 0, 14)));
      });
      break;
    }
    case 'hopper': {
      // Coiled on the ground, stretched in the air.
      const flying = abs(a.vy) > 20 || pose === 'jump' || pose === 'hop';
      const long = flying ? 30 - clamp(a.vy / 320, -1, 1) * 10 : 18 + 5 * sin(t * 9 + seed);
      const open = round(clamp(flying ? 0.35 - a.vy / 500 : 0.1 + 0.1 * sin(t * 9 + seed)) * 5) * 4;
      quarter();
      c.rotate(clamp(a.vx / 900, -0.16, 0.16) * face);
      spring(c, -10, -14 - long);
      stamp('foot', -34, -18, 68, 22, (g) => solid(g, paints.soot, 'M-28 0Q-28-13-10-14H12Q28-12 28 0Z', 5, 5));
      at(c, 0, -34 - long, 0, 1 + (18 - long) * 0.004, 1 - (18 - long) * 0.004, () => stamp(`${open}`, -60, -106, 122, 162, (g) => bell(g, open)));
      break;
    }
    case 'drone': {
      const i = cycle(8, t * 5.5 + seed);
      quarter();
      c.translate(0, sin(t * 6 + a.w) * 5);
      c.rotate(clamp(a.vx / 700, -0.2, 0.2) * face);
      stamp(`${i}`, -80, -98, 144, 106, (g) => drone(g, i / 8));
      break;
    }
    case 'bomber': {
      const i = cycle(8, t * 4), open = pose === 'drop' || pose === 'attack' || pose === 'open' || !!a.firing;
      c.translate(0, sin(t * 2.6) * 1.4);
      quarter();
      c.rotate(0.03 * sin(t * 1.9));
      stamp(`${open}${i}`, -122, -126, 228, 146, (g) => bomber(g, i / 8, open));
      break;
    }
    case 'mine': {
      const lit = sin(t * 11) > 0;
      if (lit) halo(c, danger, 0, 0, 20);
      c.scale(0.25, 0.25);
      c.rotate(abs(a.vy) > 8 ? 0.35 * sin(t * 5 + a.x) : 0.2);
      stamp(`${lit}`, -44, -44, 88, 88, (g) => minePrint(g, lit ? 1 : 0));
      break;
    }
    case 'crate': {
      const i = cycle(8, t * 5);
      c.translate(0, sin(t * 3) * 1.6);
      c.scale(0.25, 0.25);
      c.rotate(0.05 * sin(t * 2.2));
      c.translate(0, -76);
      stamp(`whirl${i}`, -58, -34, 116, 34, (g) => whirl(g, i / 8));
      c.translate(0, 76);
      stamp('', -66, -82, 132, 90, supply);
      const u = (t * 0.7) % 1;
      if (u < 0.3) glint(c, -34 + u * 180, -52 + u * 60, 24 * sin((u / 0.3) * PI));
      break;
    }
    case 'pickup': {
      const which = (pose in enamel ? pose : 'pebble') as Weapon;
      halo(c, '#ffd35a', 0, 0, 25 + 2 * sin(t * 6));
      c.translate(0, sin(t * 3.4) * 1.4);
      const s = 0.27 + 0.012 * sin(t * 6);
      c.scale(s, s);
      print(c, `badge${which}`, -68, -40, 136, 80, (g) => badge(g, which), 0.27);
      const u = (t * 0.8) % 1;
      if (u < 0.3) glint(c, -16 + u * 90, -18 + u * 70, 20 * sin((u / 0.3) * PI));
      break;
    }
    case 'shot': {
      const which = (pose in enamel ? pose : 'pebble') as Weapon, way = atan2(a.vy, a.vx || (a.vy ? 0 : face));
      if (which === 'blaze') {
        const i = cycle(4, t * 5 + a.x * 0.02), s = (max(w, h) / 64) * 1.35;
        c.rotate(way);
        c.scale(s, s);
        print(c, `lick${i}`, -42, -42, 88, 84, (g) => lick(g, i), 0.4);
        break;
      }
      const s = which === 'beam' ? max(0.25, max(w, h) / 150) : max(0.25, min(w, h) / 44);
      c.rotate(way);
      c.scale(s, s);
      if (which === 'seeker') {
        // Smoke rings left behind on the bend.
        for (let i = 1; i < 4; i++) faint(c, 0.6 - i * 0.15, () => oval(c, paper, -38 - i * 21, 5 * sin(t * 26 - i), 9 - i * 1.6));
      }
      print(c, `shot${which}`, -96, -24, 184, 48, (g) => heroShot(g, which), 0.3);
      break;
    }
    case 'enemyshot': {
      const s = max(0.25, min(w, h) / 46), way = pose === 'orb' ? 0 : atan2(a.vy, a.vx || (a.vy ? 0 : face));
      halo(c, danger, 0, 0, s * (54 + 8 * sin(t * 18)));
      c.rotate(way);
      const beat = pose === 'orb' ? 1 + 0.09 * sin(t * 22) : 1;
      c.scale(s * beat, s * beat);
      const i = pose === 'flame' ? cycle(4, t * 4) : 0;
      print(c, `foe${pose}${i}`, -58, -34, 104, 68, (g) => foeShot(g, pose, i), 0.27);
      break;
    }
    case 'cart': {
      c.scale(0.25, 0.25);
      // It rattles on the rails and hangs level in the air.
      if (pose === 'roll') c.translate(0, -abs(sin(a.x * 0.2)) * 3);
      stamp('tub', -80, -96, 160, 76, cartTub);
      for (const x of [-42, 42]) at(c, x, -16, (a.x / 9) % TAU, 1, 1, () => stamp('wheel', -22, -22, 44, 44, (g) => wheel(g, 17, 6, paints.iron)));
      break;
    }
    case 'handcar': {
      c.scale(face * 0.25, 0.25);
      for (const x of [-46, 46]) at(c, x, -18, (travel / 9) % TAU, 1, 1, () => stamp('wheel', -24, -24, 48, 48, (g) => wheel(g, 19, 6, paints.soot)));
      stamp('deck', -76, -70, 152, 52, (g) => solid(g, paints.rust, 'M-70-28H62L72-44 68-22H-70Z', 5, 6));
      // The pump arm saws up and down with nobody on it.
      const rock = sin(t * 14) * 0.32;
      stamp('post', -16, -96, 32, 66, (g) => solid(g, paints.soot, 'M-9-34L-6-90H6L9-34Z', 5, 5));
      at(c, 0, -90, rock, 1, 1, () => stamp('arm', -60, -14, 120, 28, (g) => (solid(g, paints.brass, 'M-52-6H52V6H-52Z', 5, 4), ball(g, paints.rust, -50, 0, 8, 4), ball(g, paints.rust, 50, 0, 8, 4))));
      stamp('eye', 30, -84, 52, 52, (g) => (solid(g, paints.iron, 'M40-44Q40-78 58-78T76-44Z', 5, 6), lens(g, 62, -58, 10)));
      break;
    }
    case 'rubble':
      c.scale(0.25, 0.25);
      stamp('', -64, -92, 128, 98, rubblePile);
      break;
    case 'beam':
      stamp2(c, h);
      break;
    case 'sign':
      c.scale(0.25, 0.25);
      stamp(pose, -56, -240, 112, 244, (g) => signBoard(g, pose));
      break;
    case 'blast':
      blast(c, a);
      break;
    default:
      giant(c, a, t, raise);
  }
  hot = false;
  c.restore();
}

// Steam and smoke: three rings, always rising, always the same puff.
function puff(c: Brush, x: number, y: number, t: number, seed: number, k: number, ink = '#e9dcc8', wide = 1) {
  if (hot) return;
  for (let i = 0; i < 3; i++) {
    const u = loop(t * 0.9 + i / 3 + seed, 1), r = (5 + 13 * u) * wide;
    faint(c, (1 - u) * 0.8 * k, () => ring(c, ink, x - u * 26 * wide, y - u * 50 * wide + 3 * sin(u * 9), r, r * 0.92, 3.4 * wide));
  }
}
// About to fire: a coral ring closes on the muzzle, then lets go. `k` runs 0 to 1 and back.
function charge(c: Brush, x: number, y: number, part: string, warning: boolean, t: number) {
  const k = ease(part, warning ? 1 : 0, t, warning ? 7 : 16);
  if (k < 0.05 || hot) return;
  if (!warning) return void (k > 0.35 && foeFlare(c, x, y, t));
  halo(c, danger, x, y, 40 + 26 * k);
  oval(c, danger, x, y, 9 * k + 3);
  oval(c, '#ffffff', x, y, 5.5 * k + 1);
  c.beginPath();
  c.arc(x, y, 54 - 38 * k, 0, TAU);
  c.lineWidth = 5;
  c.strokeStyle = '#ffd9e0';
  c.stroke();
}
function foeFlare(c: Brush, x: number, y: number, t: number) {
  const n = floor(t * 20) % 2, was = hot;
  hot = false;
  halo(c, danger, x + 14, y, 74);
  at(c, x, y, 0, 1, n ? -1 : 1, () => print(c, 'foeflare', -14, -38, 84, 76, (g) => {
    inked(g, danger, 'M-8-8L12-30 20-12 46-20 38-4 62 2 38 9 44 24 20 14 8 32-8 8Z', 5);
    cut(g, '#ffffff', 'M-4-5L12-16 18-7 34-9 28 0 40 3 26 6 20 9 8 16-4 5Z');
  }, 0.25));
  hot = was;
}

// ── Giants ──────────────────────────────────────────────────────────────────
// Drawn at twice life size. Bodies are prints; jaws, wheels, blades and hearts move over them.

const BOLD = 4; // key line, in half units
// Guns, glowing spots and the hook are separate things that the game may hang anywhere around
// a giant, or shoot off. Each leaves word of where it is, and the giant grows a strut to meet it.
interface Loose { kind: string; x: number; y: number; t: number; open: boolean }
const loose = new Map<string, Loose>();
function hang(kind: string, x: number, y: number, t: number, open = false) {
  const known = loose.get(who);
  if (known) (known.x = x, known.y = y, known.t = t, known.open = open);
  else loose.set(who, { kind, x, y, t, open });
}
const fresh = (l: Loose, a: GunActor, t: number) => t >= l.t && t - l.t < 0.12 && abs(l.x - a.x - a.w / 2) < a.w + 60 && l.y > a.y - 70 && l.y < a.y + a.h + 90;
// Behind the body, from its origin. `root` says where on the body a piece is held.
function struts(c: Brush, a: GunActor, t: number, oy: number, root: (l: Loose) => [number, number]) {
  const ox = a.x + a.w / 2;
  for (const l of loose.values()) {
    if (l.kind === 'hook' || l.kind === 'sawarm' || !fresh(l, a, t)) continue;
    const [rx, ry] = root(l), x = l.x - ox, y = l.y - oy;
    line(c, tone(plum), 13, x, y, rx, ry);
    line(c, tone(paints.iron[1]), 9, x, y, rx, ry);
    line(c, tone(paints.iron[0]), 5, x, y - 1.4, rx, ry - 1.4);
    line(c, tone(paints.iron[2]), 1.2, x, y - 3.6, rx, ry - 3.6);
    if (l.kind === 'cannon') (oval(c, tone(plum), x, y, 9), oval(c, tone(paints.brass[1]), x, y, 7), oval(c, tone(paints.brass[0]), x - 0.8, y - 0.8, 5));
  }
}
// Tops of the ground on screen this frame, as told by the tiles: column, then height.
const tops: number[] = [];
function floorUnder(x: number, y: number) {
  const col = floor(x / TILE);
  let best = Infinity;
  for (let i = 0; i < tops.length; i += 2) if (tops[i] === col && tops[i + 1] >= y && tops[i + 1] < best) best = tops[i + 1];
  return best;
}

// How a giant is feeling, eased: jaws open, lamps flare, everything sags when it is done.
const down = (pose: string) => pose === 'dead';

function wheel(g: Brush, r: number, n: number, paint: Paint) {
  ball(g, paints.soot, 0, 0, r, BOLD);
  oval(g, paint[0], 0, 0, r * 0.78);
  for (let i = 0; i < n; i++) at(g, 0, 0, (i / n) * TAU, 1, 1, () => cut(g, '#2a2030', `M${r * 0.3} ${-r * 0.13}L${r * 0.68} ${-r * 0.2}V${r * 0.2}L${r * 0.3} ${r * 0.13}Z`));
  g.lineWidth = r * 0.09;
  g.strokeStyle = paint[2];
  g.beginPath();
  g.arc(0, 0, r * 0.76, PI, PI * 1.6);
  g.stroke();
  ring(g, paints.brass[0], 0, 0, r * 0.2, r * 0.2, 3);
}
// Sparks and smoke off something that has taken too much.
function wreck(c: Brush, spots: number[][], t: number, k: number) {
  if (hot) return;
  spots.forEach(([x, y], i) => {
    if (k > i / spots.length) puff(c, x, y, t * 0.8, i * 0.37, 0.9, '#6d5a60', 1.5);
    const u = (t * 2.2 + i * 0.41) % 1;
    if (u < 0.4) for (let j = 0; j < 3; j++) {
      const a = -PI / 2 + (j - 1) * 0.8 + i, d = 8 + u * 60;
      line(c, j % 2 ? gold : '#fffbe0', 3, x + cos(a) * d, y + sin(a) * d + 60 * u * u, x + cos(a) * (d + 11), y + sin(a) * (d + 11) + 60 * u * u);
    }
  });
}

// 1. The Sawjaw: a log hauler that started eating the trees itself.
function sawjawHull(g: Brush) {
  // Its last meal, chained on behind.
  for (const [x, y, w] of [[-146, -172, 104], [-150, -196, 96], [-132, -218, 82]]) {
    solid(g, paints.timber, `M${x} ${y - 13}H${x + w}V${y + 13}H${x}Z`, BOLD, 7);
    ring(g, '#f0c88a', x + 1, y, 9, 13, BOLD);
    oval(g, paints.timber[0], x + 1, y, 5, 8);
    oval(g, '#f0c88a', x + 1, y, 2, 4);
  }
  solid(g, paints.iron, 'M-158-162H-148V-232H-138V-152H-158ZM-52-156V-226H-42V-150H-52Z', BOLD, 5);
  g.setLineDash([7, 5]);
  line(g, plum, 7, -96, -232, -90, -156);
  line(g, paints.steel[0], 3.4, -96, -232, -90, -156);
  g.setLineDash([]);
  // Stacks.
  for (const x of [-22, 4]) {
    solid(g, paints.soot, `M${x}-150V-244H${x + 16}V-150Z`, BOLD, 6);
    solid(g, paints.rust, `M${x - 3}-190H${x + 19}V-164H${x - 3}Z`, BOLD, 5);
    solid(g, paints.iron, `M${x - 4}-240H${x + 20}V-250H${x - 4}Z`, BOLD, 4);
  }
  // Bed and engine house.
  solid(g, paints.rust, 'M-164-154H-20L18-172 52-168 74-124 70-62H-150L-164-90Z', BOLD, 12);
  cut(g, paints.rust[1], 'M-150-96H-34V-74H-146Z');
  for (let i = 0; i < 6; i++) line(g, plum, 4, -134 + i * 17, -94, -134 + i * 17, -78);
  cut(g, '#e8b44a', 'M-22-148H6V-104H-22Z', plum, 3);
  cut(g, plum, 'M-14-140L-8-126-14-126-4-112-6-122 0-122-6-140Z');
  cut(g, paints.mustard[1], 'M-128-150Q-112-140-116-128-104-124-108-114-126-118-130-134ZM30-94Q44-98 50-88 44-76 30-80Z');
  rivets(g, 2.4, -154, -144, -120, -144, -90, -144, -60, -144, 30, -160, 60, -110, 60, -74, -140, -70, -100, -70, -60, -70);
  line(g, plum, 3, -30, -150, -30, -66);
}
function sawjawHead(g: Brush, on: boolean) {
  // Upper jaw: bonnet, brow, two lamps, a row of rip teeth.
  cut(g, white, 'M52-116L62-92 72-112 84-90 94-112 106-90 116-114 128-92 138-116 150-96 158-120 168-104 172-126Z', plum, 3.6);
  solid(g, paints.mustard, 'M-8-118L-4-168 34-206 96-214 146-202 176-168 184-134 172-120 60-108 12-108Z', BOLD, 13);
  cut(g, paints.mustard[2], 'M44-200L94-207 136-197 122-190 92-196Z');
  cut(g, paints.rust[0], 'M0-150Q14-146 12-130 24-126 20-112L10-110-6-120ZM150-190Q146-176 160-172 172-160 176-164L168-178Z');
  // Grille down the snout.
  for (let i = 0; i < 4; i++) inked(g, '#4a2a26', `M${146 + i * 8}-${160 - i * 4}L${151 + i * 8}-${161 - i * 4} ${153 + i * 7}-128 ${148 + i * 7}-127Z`, 2.4);
  rivets(g, 2.4, 8, -160, 6, -128, 34, -122, 64, -120, 94, -124, 124, -128);
  // Lamps under an iron brow.
  lens(g, 124, -164, 12, on, BOLD);
  lens(g, 78, -160, 19, on, BOLD);
  solid(g, paints.iron, 'M40-196L104-178 150-190 152-176 104-160 38-180Z', BOLD, 6);
  rivets(g, 2.2, 50, -186, 76, -178, 128, -178);
}
function sawjawChin(g: Brush) {
  // Lower jaw, hinged at the origin: a dozer blade filed to points.
  cut(g, white, 'M40-6L50-30 62-8 74-32 86-8 98-32 110-8 122-32 134-8 146-30 154-8Z', plum, 3.6);
  solid(g, paints.iron, 'M-14-16L30-14 64-10 158-12 170 2 156 34 108 50 50 46 0 22-16 6Z', BOLD, 11);
  cut(g, paints.rust[0], 'M36 40Q48 28 64 34 74 24 90 36L92 48 50 46Z');
  g.save();
  g.clip(shape('M-14-16L30-14 64-10 158-12 170 2 156 34 108 50 50 46 0 22-16 6Z'));
  for (let i = 0; i < 4; i++) cut(g, '#e8b44a', `M${104 + i * 20} 0H${114 + i * 20}L${100 + i * 20} 60H${90 + i * 20}Z`);
  g.restore();
  g.lineWidth = BOLD;
  g.strokeStyle = plum;
  g.stroke(shape('M-14-16L30-14 64-10 158-12 170 2 156 34 108 50 50 46 0 22-16 6Z'));
  ball(g, paints.brass, 0, 0, 13, BOLD);
  rivets(g, 2.4, 30, 2, 60, 6, 40, 28);
}
function track(c: Brush, x: number, w: number, r: number, travel: number, far: boolean) {
  const y = -r - 5, belt = () => (c.beginPath(), c.roundRect(x, y - r, w, r * 2, r));
  belt();
  c.fillStyle = tone(far ? '#251d2a' : '#332a38');
  c.fill();
  c.lineWidth = 17;
  c.strokeStyle = tone(plum);
  c.stroke();
  c.lineWidth = 9.5;
  c.strokeStyle = tone(far ? '#30343f' : paints.soot[0]);
  c.stroke();
  if (far) return;
  c.save();
  c.lineCap = 'butt';
  c.setLineDash([8.6, 6]);
  c.lineDashOffset = -travel;
  c.lineWidth = 11;
  c.strokeStyle = tone(paints.iron[0]);
  belt();
  c.stroke();
  c.lineWidth = 3;
  c.lineDashOffset = -travel - 1;
  c.setLineDash([6, 8.6]);
  c.strokeStyle = tone(paints.iron[2]);
  c.beginPath();
  c.roundRect(x - 3, y - r - 3, w + 6, r * 2 + 6, r + 3);
  c.stroke();
  c.restore();
  const n = 5;
  for (let i = 0; i < n; i++) at(c, x + r + ((w - r * 2) * i) / (n - 1), y, travel / 22 + i, 1, 1, () =>
    print(c, 'roadwheel', -26, -26, 52, 52, (g) => wheel(g, 22, 5, paints.rust), 0.5));
}
function sawjaw(c: Brush, a: GunActor, t: number) {
  const { pose } = a, dead = down(pose), on = !dead;
  const open = ease('jaw', pose === 'warn' ? 1 : pose === 'attack' ? 0.62 : pose === 'hurt' ? 0.5 : dead ? 0.8 : 0.16, t, 12) +
    (pose === 'attack' ? 0.38 * sin(t * 17) : pose === 'idle' ? 0.035 * sin(t * 2.4) : 0);
  const shake = pose === 'warn' ? 1.8 * sin(t * 53) : pose === 'hurt' ? 3 * sin(t * 40) : 0;
  const rock = dead ? 0 : 1.6 * sin(t * 7.4), sag = ease('jawsag', dead ? 1 : 0, t, 5);
  for (const l of loose.values()) if (l.kind === 'sawarm' && t >= l.t && t - l.t < 0.12 && abs(l.x - a.x - a.w / 2) < 380) {
    // The arm it swings: from a shoulder behind the head, elbow up, as long as it needs to be.
    const sx = -20 * a.face, sy = -80, x = l.x - a.x - a.w / 2, y = l.y - a.y - a.h, d = hypot(x - sx, y - sy), bone = max(44, d * (d < 150 ? 0.6 : 0.53));
    const [ex, ey] = knee(sx, sy, x, y, bone, bone, x > sx ? 1 : -1);
    for (const [w, ink] of [[13, plum], [9.4, paints.iron[0]], [2, paints.iron[2]]] as const) line(c, tone(ink), w, sx, sy, ex, ey, x, y);
    for (const [u, v] of [[sx, sy], [ex, ey]]) (oval(c, tone(plum), u, v, 8.4), oval(c, tone(paints.brass[0]), u, v, 6), oval(c, tone(plum), u, v, 2));
  }
  struts(c, a, t, a.y + a.h, () => [16 * a.face, -76]);
  c.scale(a.face * 0.5, 0.5);
  if (on) for (const x of [-14, 12]) puff(c, x, -254, t, x * 0.1, pose === 'idle' ? 0.7 : 1, pose === 'idle' ? '#d9cbb8' : '#8d7674', 1.7);
  track(c, -120, 210, 27, a.x * a.face * 2, true);
  c.save();
  c.translate(shake, rock + sag * 8);
  c.rotate(sag * 0.05);
  print(c, 'sawjawhull', -172, -256, 256, 204, sawjawHull, 0.5);
  // The gullet, and what does the chewing.
  at(c, 22, -106, 0, 1, 1, () => {
    const gape = open * 0.42, lift = open * 0.5;
    c.fillStyle = '#2a0f1c';
    c.beginPath();
    c.moveTo(-14, -8);
    c.lineTo(cos(lift) * 134, -sin(lift) * 134 - 12);
    c.quadraticCurveTo(86, 0, cos(gape) * 128, sin(gape) * 128);
    c.closePath();
    c.fill();
    if (on && open > 0.3) halo(c, danger, 78, 14, 66);
    const spin = dead ? 0.4 : t * (pose === 'idle' ? 9 : 26);
    at(c, 102 + open * 12, 4 + open * 2, spin, 1, 1, () => print(c, 'gullet2', -36, -36, 72, 72, (g) => saw(g, 32, 12, BOLD), 0.5));
    at(c, 50 + open * 12, 4 + open * 2, -spin * 1.2, 1, 1, () => print(c, 'gullet1', -46, -46, 92, 92, (g) => saw(g, 41, 14, BOLD), 0.5));
    at(c, 0, 8, gape, 1, 1, () => print(c, 'sawjawchin', -22, -38, 200, 96, sawjawChin, 0.5));
    at(c, 0, 0, -lift, 1, 1, () => {
      c.translate(-22, 106);
      print(c, `sawjawhead${on}`, -16, -222, 210, 138, (g) => sawjawHead(g, on), 0.5);
      if (on && pose !== 'idle') faint(c, 0.6, () => (aura(c, 78, -160, 46, 0.44), aura(c, 124, -164, 31, 0.44)));
    });
  });
  if (pose === 'hurt' || dead) wreck(c, [[40, -190], [-60, -150], [120, -150]], t, dead ? 1 : 0.5);
  c.restore();
  track(c, -152, 214, 30, dead ? 0 : a.x * a.face * 2, false);
}
// Its arm: a jib of old bridge iron with a blade on the end. Reaches back to the hauler if there is one.
function sawarm(c: Brush, a: GunActor, t: number, raise: number) {
  const turned = a.aim === undefined ? 0 : raise;
  const px = a.x + a.w / 2 - 24 * a.face * cos(turned), py = a.y + a.h / 2 - 24 * sin(turned);
  hang('sawarm', px, py, t);
  c.translate(0, -a.h / 2);
  c.scale(a.face * 0.5, 0.5);
  c.rotate(turned);
  const quick = a.pose === 'attack' || a.pose === 'warn', dead = down(a.pose);
  c.translate(quick ? sin(t * 60) * 1.6 : 0, 0);
  print(c, 'jib', -68, -30, 116, 60, (g) => {
    solid(g, paints.rust, 'M-60-15L30-9V9L-60 15Z', BOLD, 7);
    for (let i = 0; i < 4; i++) cut(g, '#4a2230', `M${-44 + i * 20}-7L${-32 + i * 20} 0 ${-44 + i * 20} 7Z`);
    solid(g, paints.brass, 'M-20-20H18V-11H-20Z', BOLD, 4);
    line(g, plum, 7, 18, -15, 34, -12);
    line(g, paints.steel[2], 3, 18, -15, 34, -12);
    ball(g, paints.iron, -52, 0, 14, BOLD);
  }, 0.5);
  if (quick && !hot) for (const k of [0, 1]) faint(c, 0.5, () => {
    c.beginPath();
    c.arc(36, 0, 34, t * 30 + k * PI, t * 30 + k * PI + 1.2);
    c.lineWidth = 5;
    c.strokeStyle = scald;
    c.stroke();
  });
  at(c, 36, 0, dead ? 0.3 : t * (quick ? 32 : 13), 1, 1, () => print(c, 'armblade', -34, -34, 68, 68, (g) => saw(g, 30, 13, BOLD), 0.5));
  solidGuard(c);
}
function solidGuard(c: Brush) {
  print(c, 'guard', 0, -38, 48, 34, (g) => solid(g, paints.mustard, 'M6-10Q8-32 36-34L38-22Q24-20 20-8Z', BOLD, 5), 0.5);
}

// 2. The Stilt: a harbour crane that walked inland.
function lattice(g: Brush, x0: number, y0: number, x1: number, y1: number, w: number, n: number, [body, shade, light]: Paint) {
  const a = atan2(y1 - y0, x1 - x0), long = hypot(x1 - x0, y1 - y0);
  at(g, x0, y0, a, 1, 1, () => {
    for (const [ink, extra] of [[plum, BOLD * 1.9], [body, 0]] as const) {
      const out: number[] = [];
      for (let i = 0; i <= n; i++) out.push((long * i) / n, i % 2 ? w : -w);
      line(g, extra ? ink : shade, 5 + extra, ...out);
      line(g, ink, 7 + extra, 0, -w, long, -w * 0.8);
      line(g, ink, 7 + extra, 0, w, long, w * 0.8);
    }
    line(g, light, 2.4, 4, -w - 1.6, long - 4, -w * 0.8 - 1.6);
  });
}
const JIB = 284, SWING = 420; // how high the long jib runs above its feet, and how far out
function crane(c: Brush, a: GunActor, t: number) {
  const { pose } = a, dead = down(pose), on = !dead, sag = ease('cranesag', dead ? 1 : 0, t, 4);
  const mood = pose === 'warn' ? 1 : pose === 'attack' ? 0.8 : 0, phase = (a.x * a.face) / 26;
  let grab: Loose | undefined;
  for (const l of loose.values()) if (l.kind === 'hook' && t >= l.t && t - l.t < 0.12 && abs(l.x - a.x - a.w / 2) < SWING) grab = l;
  struts(c, a, t, a.y + a.h, (l) => (l.kind === 'cannon' ? [8 * a.face, -100] : [22 * a.face, -128]));
  const moving = abs(a.vx) > 1, sway = dead ? 0 : 3 * sin(t * 1.7) + (moving ? 4 * sin(phase * 2) : 0) + (pose === 'warn' || pose === 'hurt' ? 2.4 * sin(t * 47) : 0);
  c.scale(a.face * 0.5, 0.5);
  const hipY = -196 + sag * 46;
  const leg = (side: number, far: boolean) => {
    const f = phase + (side > 0 ? 0 : PI) + (far ? PI / 2 : 0);
    const fx = side * (92 - (far ? 26 : 0)) + (moving ? cos(f) * 26 : 0), fy = moving ? -max(0, -sin(f)) * 30 : 0;
    const x = side * 34 + sway * 0.6, [kx, ky] = knee(x, hipY, fx, fy - 20, 104, 104, side > 0 ? 1 : -1);
    const tone: Paint = far ? ['#7a3d30', '#53282c', '#a8603f'] : paints.rust;
    const bone = (x0: number, y0: number, x1: number, y1: number, tag: string) => at(c, x0, y0, atan2(y1 - y0, x1 - x0), hypot(x1 - x0, y1 - y0) / 104, 1, () =>
      print(c, `stilt${far}${tag}`, -10, -22, 124, 44, (g) => lattice(g, 0, 0, 104, 0, 11, 7, tone), 0.5));
    bone(x, hipY, kx, ky, '');
    bone(kx, ky, fx, fy - 20, '');
    at(c, kx, ky, 0, 1, 1, () => print(c, `stiltknee${far}`, -20, -20, 40, 40, (g) => ball(g, far ? paints.soot : paints.brass, 0, 0, 14, BOLD), 0.5));
    at(c, fx, fy, 0, 1, 1, () => print(c, `stiltfoot${far}`, -40, -34, 80, 40, (g) => {
      solid(g, far ? paints.soot : paints.iron, 'M-34 0L-28-16-10-26H10L28-16 34 0Z', BOLD, 7);
      if (!far) for (const u of [-22, -4, 14]) cut(g, gold, `M${u}-6L${u + 9}-6 ${u + 5} 0 ${u - 4} 0Z`);
    }, 0.5));
  };
  leg(-1, true);
  leg(1, true);
  c.save();
  c.translate(sway, sag * 60);
  c.rotate(sag * 0.1);
  // Boom, stays and the wheel the cable runs over.
  if (grab) {
    // With its hook out it is a tower crane: mast, one long jib over the whole fight, and a
    // trolley where the game hangs its cable.
    print(c, 'mast', -52, -680, 150, 420, (g) => {
      lattice(g, 24, -266, 24, -JIB * 2 - 10, 15, 11, paints.mustard);
      solid(g, paints.rust, `M4-${JIB * 2 - 16}H44V-${JIB * 2 + 18}L30-${JIB * 2 + 84}H18L4-${JIB * 2 + 18}Z`, BOLD, 7);
      solid(g, paints.brass, `M12-${JIB * 2 + 78}H36V-${JIB * 2 + 90}H12Z`, BOLD, 4);
    }, 0.5);
    for (const [x, y] of [[-128, 12], [250, 16], [520, 16]]) line(c, tone(plum), 5, 24, -JIB * 2 - 82, x, -JIB * 2 - y);
    print(c, 'jibrun', -160, -JIB * 2 - 26, 990, 92, (g) => {
      lattice(g, 0, -JIB * 2, 808, -JIB * 2, 13, 44, paints.mustard);
      lattice(g, 40, -JIB * 2, -130, -JIB * 2, 11, 9, paints.mustard);
      solid(g, paints.soot, `M-150-${JIB * 2 + 14}H-86V-${JIB * 2 - 44}H-138L-150-${JIB * 2 - 32}Z`, BOLD, 9);
      solid(g, paints.iron, `M802-${JIB * 2 + 18}H822V-${JIB * 2 - 18}H802Z`, BOLD, 5);
    }, 0.5);
    at(c, (grab.x - a.x - a.w / 2) * 2 * a.face - sway, -JIB * 2, 0, 1, 1, () => print(c, 'trolley', -40, -26, 80, 56, (g) => {
      solid(g, paints.iron, 'M-32-22H32V10L18 24H-18L-32 10Z', BOLD, 8);
      for (const u of [-18, 18]) ball(g, paints.brass, u, -12, 8, 3.4);
    }, 0.5));
  }
  print(c, `boom${!grab}`, -122, -392, 262, 214, (g) => {
    if (!grab) {
      lattice(g, -30, -262, -46, -348, 8, 6, paints.iron);
      line(g, plum, 5, -46, -350, 116, -374);
      line(g, plum, 5, -46, -350, -104, -262);
      lattice(g, 14, -258, 114, -370, 13, 9, paints.mustard);
      ball(g, paints.iron, 118, -374, 15, BOLD);
      oval(g, plum, 118, -374, 4);
    }
    solid(g, paints.soot, 'M-116-268H-56V-206H-108L-116-216Z', BOLD, 9);
    g.save();
    g.clip(shape('M-116-268H-56V-206H-108L-116-216Z'));
    for (let i = 0; i < 5; i++) cut(g, gold, `M${-124 + i * 22}-228H${-113 + i * 22}L${-124 + i * 22}-204H${-135 + i * 22}Z`);
    g.restore();
    g.lineWidth = BOLD;
    g.strokeStyle = plum;
    g.stroke(shape('M-116-268H-56V-206H-108L-116-216Z'));
  }, 0.5);
  print(c, `cab${on}`, -82, -322, 188, 146, (g) => {
    solid(g, paints.iron, 'M-70-184L-60-208H60L70-184Z', BOLD, 7);
    for (let i = 0; i < 6; i++) line(g, plum, 4, -46 + i * 18, -202, -48 + i * 19, -188);
    solid(g, paints.verdigris, 'M-62-208L-66-274-46-298H34L72-276 88-238 76-208Z', BOLD, 13);
    cut(g, paints.rust[0], 'M-64-262Q-48-258-50-244-38-238-46-226L-62-222ZM6-210Q14-222 30-218 40-222 46-210Z');
    // Cab glass is a face, whichever way you look at it.
    inked(g, '#2a1626', 'M4-280H36L64-264 74-236H4Z', BOLD);
    lens(g, 26, -254, 15, on, BOLD);
    lens(g, 58, -248, 9.6, on, BOLD);
    solid(g, paints.mustard, 'M-2-292L42-276 74-268 76-258 40-264-4-278Z', BOLD, 5);
    cut(g, white, 'M20-230L28-216 36-230 44-216 52-230 60-216 68-230 76-218 80-232 78-236H20Z', plum, 3);
    line(g, plum, 3.4, -30, -294, -30, -210);
    rivets(g, 2.3, -54, -264, -54, -222, -40, -288, -38, -222, -18, -286, -18, -222);
    // Ladder nobody climbs now.
    for (let i = 0; i < 4; i++) line(g, paints.brass[0], 3, -58, -254 + i * 10, -42, -254 + i * 10);
    solid(g, paints.brass, 'M-20-298V-306H0V-298Z', BOLD, 3);
  }, 0.5);
  // Siren.
  const wink = on && (mood || sin(t * 4) > 0.6);
  oval(c, plum, -10, -309, 11);
  oval(c, wink ? danger : ember, -10, -309, 7.4);
  if (wink) {
    halo(c, danger, -10, -309, 40);
    oval(c, '#ffffff', -11, -311, 3);
  }
  if (mood) (aura(c, 26, -254, 50), aura(c, 58, -248, 32));
  if (pose === 'hurt' || dead) wreck(c, [[-30, -270], [40, -290], [70, -330]], t, dead ? 1 : 0.5);
  c.restore();
  leg(-1, false);
  leg(1, false);
}
function hook(c: Brush, a: GunActor, t: number) {
  hang('hook', a.x + a.w / 2, a.y, t); // the game draws its cable
  c.scale(a.face * 0.5, 0.5);
  c.translate(0, -90);
  c.rotate(0.06 * sin(t * 2.6));
  if (a.pose === 'attack' || a.pose === 'warn') halo(c, danger, 0, 52, 62 + 8 * sin(t * 20));
  print(c, 'hook', -48, -14, 96, 118, (g) => {
    // Block, swivel, and a hook ground to a point.
    solid(g, paints.iron, 'M-7 28H7V48H-7Z', BOLD, 4);
    solid(g, paints.rust, 'M-9 44H11C13 54 34 52 36 72 36 92 18 100 0 100-20 100-38 88-40 64L-31 52-22 66C-20 78-10 83 0 83 10 83 18 78 17 71 15 62-7 64-9 44Z', BOLD, 8);
    line(g, paints.rust[2], 3, -34, 70, -26, 86, -8, 94);
    solid(g, paints.mustard, 'M-24-8H24L28 12 18 32H-18L-28 12Z', BOLD, 8);
    g.save();
    g.clip(shape('M-24-8H24L28 12 18 32H-18L-28 12Z'));
    for (let i = -2; i < 3; i++) cut(g, plum, `M${i * 22}-10H${i * 22 + 10}L${i * 22 - 8} 34H${i * 22 - 18}Z`);
    g.restore();
    g.lineWidth = BOLD;
    g.strokeStyle = plum;
    g.stroke(shape('M-24-8H24L28 12 18 32H-18L-28 12Z'));
    ball(g, paints.steel, 0, 12, 9, 3.4);
  }, 0.5);
}

// 3. The Night Mail: an armoured engine with a grin.
function engineHull(g: Brush, on: boolean) {
  // Cab at the back, coal behind it.
  cut(g, '#2b2430', 'M-222-120Q-212-138-200-134-190-146-178-138-168-146-160-132V-110H-222Z', plum, BOLD);
  solid(g, paints.soot, 'M-224-124H-160V-52H-224Z', BOLD, 9);
  solid(g, paints.rust, 'M-166-190H-88V-52H-166Z', BOLD, 12);
  solid(g, paints.soot, 'M-178-204Q-128-216-76-204V-190H-178Z', BOLD, 6);
  inked(g, '#2a1220', 'M-152-176H-104V-150H-152Z', BOLD);
  if (on) (cut(g, ember, 'M-148-168H-108V-156H-148Z'), cut(g, danger, 'M-146-166L-130-160-146-156ZM-110-166L-126-160-110-156Z'));
  // Boiler, bands, plates.
  solid(g, paints.verdigris, 'M-90-160H112Q132-158 132-134V-66H-90Z', BOLD, 17);
  for (const x of [-60, -8, 44, 92]) (solid(g, paints.brass, `M${x}-163H${x + 10}V-64H${x}Z`, 3, 3));
  for (const x of [-46, 6, 58]) {
    solid(g, paints.iron, `M${x}-140H${x + 34}V-84L${x + 17}-74 ${x}-84Z`, BOLD, 8);
    rivets(g, 2.3, x + 7, -132, x + 27, -132, x + 7, -92, x + 27, -92);
  }
  cut(g, paints.rust[0], 'M20-162Q24-148 36-150 46-142 44-160ZM-84-80Q-70-90-62-76L-66-68H-88Z');
  // Funnel, dome, whistle, spikes.
  solid(g, paints.soot, 'M84-160L78-206H118L112-160Z', BOLD, 8);
  solid(g, paints.brass, 'M70-206Q98-222 126-206L122-196H74Z', BOLD, 5);
  solid(g, paints.brass, 'M20-160Q20-184 42-184T64-160Z', BOLD, 7);
  solid(g, paints.iron, 'M-72-160L-64-180H-28L-20-160Z', BOLD, 6);
  for (const x of [-4, 8]) cut(g, paints.steel[0], `M${x}-160L${x + 5}-178 ${x + 10}-160Z`, plum, 3);
  // Running board.
  solid(g, paints.rust, 'M-170-68H150V-54H-170Z', BOLD, 5);
  // Smokebox: jaws, one great lamp, a brow.
  solid(g, paints.soot, 'M128-164Q150-162 168-142 184-120 182-92 178-70 160-60H128Z', BOLD, 11);
  inked(g, '#2a0f1c', 'M134-108Q160-110 183-104 182-80 164-66H134Z', BOLD);
  if (on) cut(g, ember, 'M140-96Q160-98 176-94 172-80 160-74H140Z');
  cut(g, white, 'M134-109L142-92 150-109 158-93 166-108 174-93 184-106ZM134-66L143-82 151-66 159-82 167-67 172-80 178-74 164-62H134Z', plum, 3);
  lens(g, 148, -136, 17, on, BOLD);
  solid(g, paints.mustard, 'M122-166L166-152 176-140 158-144 122-152Z', BOLD, 5);
  // Ram: a cowcatcher filed to teeth.
  solid(g, paints.iron, 'M118-54H164L224-8 220 0H128Z', BOLD, 9);
  for (let i = 0; i < 5; i++) cut(g, white, `M${138 + i * 17}-4L${150 + i * 15}-${40 - i * 7} ${154 + i * 16}-4Z`, plum, 3);
}
function engine(c: Brush, a: GunActor, t: number) {
  const { pose } = a, dead = down(pose), on = !dead, sag = ease('enginesag', dead ? 1 : 0, t, 5);
  const roll = (a.x * a.face * 2) / 36, busy = pose === 'attack' || pose === 'warn';
  const jolt = dead ? 0 : (abs(a.vx) > 1 || busy ? 1.6 : 0.6) * sin(t * 21);
  struts(c, a, t, a.y + a.h, (l) => (l.kind === 'cannon' ? [l.x - a.x - a.w / 2, -70] : [70 * a.face, -56]));
  c.scale(a.face * 0.5, 0.5);
  if (on) puff(c, 98, -216, t * 1.3, 0.2, 1, busy ? '#8d7674' : '#d9cbb8', 2.5);
  c.save();
  c.translate(pose === 'warn' ? 1.5 * sin(t * 50) : 0, jolt + sag * 10);
  c.rotate(sag * -0.03);
  print(c, `engine${on}`, -228, -228, 458, 232, (g) => engineHull(g, on), 0.5);
  if (busy) aura(c, 148, -136, 66, 0.3);
  if (pose === 'hurt' || dead) wreck(c, [[30, -160], [-120, -190], [120, -150]], t, dead ? 1 : 0.5);
  c.restore();
  // Wheels, and the rod that drives them.
  const hubs = [-148, -72, 4];
  for (const x of hubs) at(c, x, -37, dead ? 0.6 : roll, 1, 1, () => print(c, 'driver', -42, -42, 84, 84, (g) => {
    wheel(g, 37, 8, paints.rust);
    cut(g, paints.soot[0], 'M-30 12A32 32 0 0 0 30 12L20 8A22 22 0 0 1-20 8Z', plum, 2.4);
  }, 0.5));
  for (const x of [66, 108]) at(c, x, -21, roll * 1.7, 1, 1, () => print(c, 'pony', -26, -26, 52, 52, (g) => wheel(g, 21, 6, paints.iron), 0.5));
  const rx = cos(dead ? 0.6 : roll) * 19, ry = sin(dead ? 0.6 : roll) * 19;
  line(c, tone(plum), 15, hubs[0] + rx, -37 + ry, hubs[2] + rx, -37 + ry);
  line(c, tone(paints.steel[0]), 8, hubs[0] + rx, -37 + ry, hubs[2] + rx, -37 + ry);
  line(c, tone(paints.steel[2]), 2.4, hubs[0] + rx, -39 + ry, hubs[2] + rx, -39 + ry);
  line(c, tone(plum), 13, hubs[2] + rx, -37 + ry, 84, -46);
  line(c, tone(paints.steel[1]), 6, hubs[2] + rx, -37 + ry, 84, -46);
  for (const x of hubs) (oval(c, tone(plum), x + rx, -37 + ry, 9), oval(c, tone(gold), x + rx, -37 + ry, 5.6));
  at(c, 86, -48, 0, 1, 1, () => print(c, 'piston', -10, -20, 52, 38, (g) => solid(g, paints.iron, 'M-4-14H34V12H-4Z', BOLD, 7), 0.5));
  if (on && !hot) {
    // Steam from the cylinders, in time with the rod.
    const u = loop(roll / PI, 1);
    faint(c, 0.8 * (1 - u), () => (ring(c, '#f4e8d4', 118 + u * 46, -30 - u * 12, 8 + 15 * u, 7 + 12 * u, 3), oval(c, '#f4e8d4', 104 + u * 26, -26, 7 + 9 * u)));
  }
}

function cannon(c: Brush, a: GunActor, t: number) {
  const to = a.aim ?? (a.face > 0 ? 0 : PI), side = cos(to) < 0 ? -1 : 1, dead = down(a.pose);
  hang('cannon', a.x + a.w / 2, a.y + a.h, t);
  c.translate(0, -a.h / 2);
  c.scale(0.25, 0.25);
  print(c, 'mount', -72, -4, 144, 88, (g) => {
    solid(g, paints.soot, 'M-46 80L-34 24H34L46 80Z', KEY, 8);
    solid(g, paints.iron, 'M-62 80V64H62V80Z', KEY, 5);
    rivets(g, 3, -48, 72, 0, 72, 48, 72, -22, 44, 22, 44);
  }, 0.25);
  const local = atan2(sin(to), cos(to) * side), kick = a.firing ? 11 : 0;
  at(c, 0, 4, 0, side, 1, () => {
    at(c, 0, 0, dead ? 0.7 : local, 1, 1, () => {
      print(c, 'gunbarrel', -6, -40, 128, 80, (g) => {
        solid(g, paints.soot, 'M4-20H84V20H4Z', KEY, 9);
        solid(g, paints.rust, 'M34-26H58V26H34Z', KEY, 7);
        solid(g, paints.iron, 'M80-28L108-23V23L80 28Z', KEY, 8);
        cut(g, '#2a0f1c', 'M98-14H109V14H98Z');
      }, 0.25);
      if (a.pose === 'warn') halo(c, danger, 108, 0, 46 + 10 * sin(t * 24));
      if (a.firing) foeFlare(c, 112 + kick, 0, t);
    });
    print(c, 'gunball', -52, -58, 104, 114, (g) => {
      ball(g, paints.rust, 0, 0, 46);
      solid(g, paints.iron, 'M-44-16Q-38-48 0-50 38-48 44-16 30-6 0-6T-44-16Z', KEY, 8);
      rivets(g, 3, -26, -24, 0, -30, 26, -24, -28, 24, 0, 34, 28, 24);
    }, 0.25);
    if (!dead) at(c, cos(local) * 16, sin(local) * 16 + 2, 0, 1, 1, () => print(c, 'guneye', -28, -28, 56, 56, (g) => lens(g, 0, 0, 15), 0.25));
  });
}

// 4. The heart of the foundry. It beats.
const heart = 'M0 62C-20 44-62 22-62-14-62-40-40-52-22-50-10-49-3-40 0-32 4-42 14-52 30-51 50-48 63-34 61-10 58 24 20 44 0 62Z';
function coreShell(g: Brush, on: boolean) {
  // Arteries, up and out of the picture.
  for (const [d, w, p] of [['M-84-250C-112-300-60-330-70-374', 40, paints.rust], ['M70-262C60-310 116-322 100-374', 44, paints.verdigris], ['M-8-290C-20-330 22-346 10-374', 34, paints.brass]] as const) {
    const s = shape(d);
    for (const [k, ink] of [[w + BOLD * 2, plum], [w, p[1]], [w * 0.72, p[0]]] as const) {
      g.lineWidth = k;
      g.strokeStyle = ink;
      g.stroke(s);
    }
    g.save();
    g.translate(-w * 0.24, 0);
    g.lineWidth = w * 0.13;
    g.strokeStyle = p[2];
    g.stroke(s);
    g.restore();
  }
  for (const [x, y, w, p] of [[-70, -384, 29, paints.rust], [100, -384, 31, paints.verdigris], [10, -384, 26, paints.brass]] as const) {
    solid(g, p, `M${x - w} ${y + 16}L${x - w - 6} ${y - 8}H${x + w + 6}L${x + w} ${y + 16}Z`, BOLD, 6);
    oval(g, '#2a0f1c', x, y - 8, w + 3, 6);
  }
  for (const [x, y, a, w] of [[-84, -256, -0.3, 30], [72, -266, 0.2, 32], [-8, -292, 0, 25]]) at(g, x, y, a, 1, 1, () => (solid(g, paints.iron, `M${-w}-8H${w}V10H${-w}Z`, BOLD, 5), rivets(g, 2.3, -w + 8, 1, 0, 1, w - 8, 1)));
  // Feet that have grown into the floor.
  solid(g, paints.soot, 'M-120-70L-156 0H-84L-70-40ZM120-70L156 0H84L70-40Z', BOLD, 9);
  solid(g, paints.iron, 'M-66-34L-78 0H78L66-34Z', BOLD, 8);
  ball(g, paints.soot, 0, -160, 142, BOLD + 1);
  // Bolted outer ring, gold and plum around the bottom.
  g.save();
  g.beginPath();
  g.arc(0, -160, 139, 0, TAU);
  g.arc(0, -160, 106, 0, TAU, true);
  g.clip();
  for (let i = 0; i < 40; i++) at(g, 0, -160, 0.42 + i * 0.1, 1, 1, () => i < 23 && cut(g, i % 2 ? gold : plum, 'M100-7L144-1V13L100 7Z'));
  g.restore();
  g.lineWidth = BOLD;
  g.strokeStyle = plum;
  for (const r of [139, 106]) (g.beginPath(), g.arc(0, -160, r, 0, TAU), g.stroke());
  for (let i = 0; i < 14; i++) {
    const a = PI * 1.02 + (i / 13) * PI * 0.96;
    ball(g, paints.brass, cos(a) * 123, -160 + sin(a) * 123, 8, 3);
  }
  // Its brow: two slits that never blink.
  solid(g, paints.iron, 'M-96-256L-20-240 0-226 20-240 96-256 104-216 40-206 0-196-40-206-104-216Z', BOLD, 10);
  for (const s of [-1, 1]) at(g, 0, 0, 0, s, 1, () => {
    inked(g, '#2a0f1c', 'M24-230L84-242 80-220 36-214Z', BOLD);
    if (on) (cut(g, danger, 'M34-227L78-237 75-223 40-218Z'), cut(g, scald, 'M46-226L70-232 68-225 48-221Z'));
  });
  rivets(g, 2.6, -88, -226, 88, -226, -14, -222, 14, -222, 0, -208);
  // Gauges.
  for (const s of [-1, 1]) at(g, s * 146, -166, 0, 1, 1, () => (ring(g, paints.brass[0], 0, 0, 21, 21, BOLD), oval(g, paper, 0, 0, 15), cut(g, danger, 'M0-15A15 15 0 0 1 14 5L0 0Z'), line(g, plum, 3, 0, 0, 7, -9)));
}
function rib(g: Brush) {
  g.lineCap = 'round';
  for (const [w, ink] of [[25, plum], [17, paints.iron[0]]] as const) {
    g.lineWidth = w;
    g.strokeStyle = ink;
    g.stroke(shape('M0-6Q-62-22-92 12'));
  }
  g.lineWidth = 3.4;
  g.strokeStyle = paints.iron[2];
  g.stroke(shape('M-6-12Q-58-24-86 4'));
  ball(g, paints.brass, -92, 12, 13, BOLD);
  cut(g, white, 'M2-14L20-3 0 6Z', plum, 3);
}
// Three iron piles and the pipes that feed it, down to wherever the floor is.
function plinth(g: Brush, h: number) {
  for (const [x, w, p] of [[-34, 11, paints.rust], [33, 12, paints.verdigris]] as const) {
    solid(g, p, `M${x - w / 2}-14H${x + w / 2}V${h}H${x - w / 2}Z`, 2, 3);
    solid(g, paints.iron, `M${x - w / 2 - 2} ${h * 0.5 - 3}H${x + w / 2 + 2}V${h * 0.5 + 3}H${x - w / 2 - 2}Z`, 2, 2);
  }
  solid(g, paints.soot, `M-15-12H15L20 ${h}H-20Z`, 2, 5);
  for (const s of [-1, 1]) {
    solid(g, paints.iron, `M${s * 46}-10H${s * 74}L${s * 72} ${h - 6}H${s * 54}Z`, 2, 5);
    solid(g, paints.soot, `M${s * 44} ${h}L${s * 50} ${h - 9}H${s * 78}L${s * 84} ${h}Z`, 2, 3);
    rivets(g, 1.3, s * 60, 2, s * 61, h * 0.45, s * 62, h - 14);
  }
  // Hazard band across the front.
  const y = min(h * 0.42, 24);
  solid(g, paints.mustard, `M-70 ${y}H70V${y + 13}H-70Z`, 2, 2);
  g.save();
  g.beginPath();
  g.rect(-69, y + 1, 138, 11);
  g.clip();
  for (let i = -6; i < 7; i++) cut(g, plum, `M${i * 13} ${y - 1}H${i * 13 + 6.5}L${i * 13 - 0.5} ${y + 14}H${i * 13 - 7}Z`);
  g.restore();
}
function core(c: Brush, a: GunActor, t: number) {
  const { pose } = a, dead = down(pose), on = !dead;
  // The ribs part when it can be hurt, if there is a glowing spot to say so.
  let bare: boolean | undefined;
  for (const l of loose.values()) if (l.kind === 'weakpoint' && fresh(l, a, t)) bare = l.open;
  const open = ease('ribs', dead ? 0.86 : bare !== undefined ? (bare ? 1 : 0.1) : pose === 'idle' ? 0.12 : pose === 'warn' ? 0.62 : 1, t, 8);
  // Lub-dub, quicker as it is hurt.
  const rate = pose === 'idle' ? 1.1 : pose === 'warn' ? 2 : 2.6, u = (t * rate) % 1;
  const beat = dead ? 0 : max(0, sin(min(1, u * 5) * PI)) * 0.1 + max(0, sin(clamp(u * 5 - 1.3) * PI)) * 0.07;
  const shake = pose === 'warn' ? 1.4 * sin(t * 49) : pose === 'hurt' ? 3.4 * sin(t * 43) : 0;
  // It stands on the ground however high the game holds it.
  const foot = a.y + a.h, drop = floorUnder(a.x + a.w / 2, foot - 2) - foot;
  if (drop > 3 && drop < 130) {
    const h = round(drop);
    c.save();
    c.translate(0, a.h / 2);
    print(c, `plinth${h}`, -90, -20, 180, h + 24, (g) => plinth(g, h));
    c.restore();
  }
  struts(c, a, t, a.y + a.h / 2, (l) => [sign(l.x - a.x - a.w / 2) * 44, l.kind === 'cannon' ? (l.y - a.y - a.h / 2) * 0.62 : 2]);
  c.translate(shake * 0.5, 0);
  c.scale(0.5, 0.5);
  c.translate(0, 160);
  if (on && !hot) halo(c, danger, 0, -150, 210 + beat * 380);
  if (on) for (const [x, k] of [[-70, 0.1], [10, 0.5], [100, 0.8]]) puff(c, x, -394, t * (pose === 'idle' ? 0.8 : 1.4), k, 1, pose === 'idle' ? '#b9a69c' : '#ff9a3c', 2);
  print(c, `core${on}`, -176, -402, 352, 408, (g) => coreShell(g, on), 0.5);
  // The chamber.
  c.save();
  c.beginPath();
  c.arc(0, -136, 74, 0, TAU);
  c.fillStyle = '#25101d';
  c.fill();
  c.lineWidth = BOLD;
  c.strokeStyle = plum;
  c.stroke();
  c.clip();
  if (on) {
    faint(c, 0.6 + beat * 3, () => halo(c, '#ff7a2c', 0, -128, 104));
    for (let i = 0; i < 5; i++) {
      const v = (t * 0.7 + i / 5) % 1;
      faint(c, 1 - v, () => oval(c, i % 2 ? gold : '#ff8a3a', 44 * sin(i * 2.4 + t), -70 - v * 130, 5 * (1 - v)));
    }
  }
  at(c, 0, -134, 0, 0.98 + beat, 0.98 + beat, () => {
    print(c, `heart${on}`, -72, -64, 144, 136, (g) => {
      if (on) {
        cut(g, ember, heart, plum, BOLD + 1);
        at(g, -3, -3, 0, 0.88, 0.88, () => cut(g, danger, heart));
        // Cast iron outside, white heat showing through where it has split.
        cut(g, '#ff8a4a', 'M-52-22L-34-16-24-2-30 14-14 10-4 26-2 48 6 26 4 12 20 6 24-12 42-14 56-26 40-26 30-34 26-20 12-16 2 0-8-6-12-22-24-26-30-40-34-28Z');
        cut(g, '#fff0b8', 'M-44-21L-30-18-19-3-22 7-10 4 0 22 1 8 14 1 20-15 34-18 24-24 14-20 2-6-10-12-16-22-28-24Z');
        oval(g, '#ffffff', -40, -34, 8, 5);
      } else {
        // Out, at last. Something is growing in the crack.
        solid(g, ['#6a5f68', '#463d49', '#948a90'], heart, BOLD, 9);
        line(g, '#2a2030', 5, -6, -34, 4, -14, -8, 4, 6, 26, 0, 50);
      }
    }, 0.5);
    if (dead) {
      const s = ease('sprout', 1, t, 0.9);
      at(c, 2, -14, 0.06 * sin(t * 1.6), s, s, () => print(c, 'sprout', -36, -66, 72, 72, (g) => {
        g.beginPath();
        g.moveTo(0, 2);
        g.quadraticCurveTo(-5, -20, 1, -38);
        g.lineWidth = 9;
        g.strokeStyle = plum;
        g.stroke();
        g.lineWidth = 4.4;
        g.strokeStyle = '#7ec24e';
        g.stroke();
        inked(g, '#6fbf4a', 'M0-34C-6-52-22-56-32-50-28-36-14-30 0-34Z', 3.4);
        inked(g, '#b8e05c', 'M1-36C4-56 20-62 32-56 30-42 16-32 1-36Z', 3.4);
      }, 0.5));
    }
  });
  c.restore();
  // Ribs: three a side, folding back like fingers.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = -178 + i * 42, wide = 1 - 0.12 * abs(i - 1);
    at(c, s * 82 * wide, y + (i - 1) * open * 10, s * (i - 1) * 0.1, s * wide * (0.9 - open * 1.32), 1, () => {
      c.translate(-92, 0);
      c.scale(-1, 1);
      print(c, 'rib', -112, -34, 142, 66, rib, 0.5);
    });
  }
  if (on && !hot && pose !== 'idle') for (const s of [-1, 1]) faint(c, 0.55, () => halo(c, danger, s * 56, -228, 44));
  if (pose === 'hurt' || dead) wreck(c, [[-96, -230], [92, -240], [0, -290]], t, dead ? 1 : 0.6);
}

// The place to aim at. Open, it asks for it; shut, nothing gets in.
function weakpoint(c: Brush, a: GunActor, t: number) {
  const open = ease('iris', a.pose === 'shut' ? 0 : 1, t, 14), pulse = 0.5 + 0.5 * sin(t * 9);
  hang('weakpoint', a.x + a.w / 2, a.y + a.h / 2, t, a.pose !== 'shut');
  c.scale(0.25, 0.25);
  if (open > 0.3) halo(c, danger, 0, 0, 104 + 20 * pulse);
  print(c, 'socket', -70, -70, 140, 140, (g) => {
    for (let i = 0; i < 8; i++) at(g, 0, 0, (i / 8) * TAU, 1, 1, () => solid(g, paints.mustard, 'M44-12H62V12H44Z', KEY, 5));
    ball(g, paints.soot, 0, 0, 54);
    ring(g, paints.steel[1], 0, 0, 46, 46, 3);
    oval(g, '#2a0f1c', 0, 0, 41);
  }, 0.25);
  if (open > 0.05) at(c, 0, 0, 0, 0.55 + 0.45 * open, 0.55 + 0.45 * open, () => print(c, 'bulb', -42, -42, 84, 84, (g) => {
    ring(g, ember, 0, 0, 37, 37, KEY);
    oval(g, danger, -2, -2, 32);
    oval(g, '#ff8a9c', -3, -4, 23);
    oval(g, '#ffffff', -4, -5, 14);
    oval(g, '#ffffff', -17, -19, 6, 4.4);
  }, 0.25));
  if (open < 0.95) for (let i = 0; i < 6; i++) at(c, 0, 0, (i / 6) * TAU + open * 0.9, 1, 1, () => {
    c.translate(open * 44, 0);
    if (open < 0.9) print(c, 'iris', -10, -26, 58, 52, (g) => solid(g, paints.iron, 'M-3 0L30-22Q40-8 40 14L26 18Z', KEY, 6), 0.25);
  });
  if (open > 0.7 && !hot) for (let i = 0; i < 4; i++) at(c, 0, 0, PI / 4 + (i * PI) / 2, 1, 1, () => {
    // Four ticks closing in: shoot here.
    const r = 78 + 12 * pulse;
    poly(c, plum, r - 7, 0, r + 21, -17, r + 21, 17);
    poly(c, white, r, 0, r + 16, -10, r + 16, 10);
  });
}

function giant(c: Brush, a: GunActor, t: number, raise: number) {
  switch (a.kind) {
    case 'tipper': return tipper(c, a, t);
    case 'tipjaw': return tipjaw(c, a, t);
    case 'sawjaw': return sawjaw(c, a, t);
    case 'sawarm': return sawarm(c, a, t, raise);
    case 'crane': return crane(c, a, t);
    case 'hook': return hook(c, a, t);
    case 'engine': return engine(c, a, t);
    case 'cannon': return cannon(c, a, t);
    case 'core': return core(c, a, t);
    case 'weakpoint': return weakpoint(c, a, t);
  }
}

// ── Ground ──────────────────────────────────────────────────────────────────

interface Land {
  make: 'earth' | 'rock' | 'ballast' | 'iron' | 'slate';
  soil: string; dark: string; light: string; chip: string; // body, shade, fleck, stones
  lip: string; lipLight: string; lipDark: string; ink: string; // what you walk on
  deep: string; // far underground
  block: Paint; beam: Paint;
  water: string; waterDeep: string; foam: string;
}
const lands: Record<GunTheme, Land> = {
  sawmill: {
    make: 'earth', soil: '#87512f', dark: '#613427', light: '#ab7040', chip: '#e2b06a', lip: '#5aa347', lipLight: '#cbe465', lipDark: '#2f7043', ink: '#1f4430',
    deep: '#2f1b23', block: ['#c98a4a', '#8c5530', '#f5cb85'], beam: ['#b9743c', '#7b442b', '#f0b269'], water: '#2f8f94', waterDeep: '#1b5f74', foam: '#dffbe6',
  },
  gorge: {
    make: 'rock', soil: '#bb6843', dark: '#8d4636', light: '#dd915b', chip: '#f6c386', lip: '#86b348', lipLight: '#eae77a', lipDark: '#4c8145', ink: '#2c4527',
    deep: '#38202a', block: ['#dca46e', '#a86847', '#fbdba0'], beam: ['#a8683f', '#6e3f2d', '#e0a463'], water: '#22a0ad', waterDeep: '#136f8c', foam: '#eafff4',
  },
  railyard: {
    make: 'ballast', soil: '#58606a', dark: '#3b414f', light: '#7d858b', chip: '#aeb0a4', lip: '#a9bcbd', lipLight: '#f3f8ea', lipDark: '#617079', ink: '#22283a',
    deep: '#181e2c', block: ['#b3533a', '#76322f', '#ec8f5e'], beam: ['#62808a', '#3a505f', '#a8c8c2'], water: '#2c5e6c', waterDeep: '#1b3f52', foam: '#a8ddd0',
  },
  foundry: {
    make: 'iron', soil: '#5c4550', dark: '#3f2c39', light: '#8a6a68', chip: '#c08a5e', lip: '#d08d45', lipLight: '#ffdf94', lipDark: '#8c5134', ink: '#2c1622',
    deep: '#1d111b', block: ['#76606a', '#4b3845', '#b39a94'], beam: ['#d39a3a', '#8f5726', '#ffe08a'], water: '#2f8a86', waterDeep: '#1a5661', foam: '#d8fff0',
  },
  storm: {
    make: 'slate', soil: '#486370', dark: '#30444f', light: '#6d8b90', chip: '#a3bdb6', lip: '#7fae8c', lipLight: '#def0bd', lipDark: '#447069', ink: '#182c36',
    deep: '#111b27', block: ['#6f8a8c', '#465c66', '#b0cdc4'], beam: ['#8d6a50', '#5b4139', '#c9a077'], water: '#2f6f7c', waterDeep: '#1c4759', foam: '#d3f3e4',
  },
};
const SPAN = 8 * TILE, PATCH = 4 * TILE; // the ground repeats every eight tiles by four

// A ragged patch: soft for earth, hard-edged for stone.
function patch(g: Brush, ink: string, w: number, h: number, seed: number, hard: boolean) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, k = 0.75 + 0.35 * grain(seed * 9 + i), b = ((i - 0.5) / 9) * TAU;
    if (hard || !i) g.lineTo(cos(a) * w * k, sin(a) * h * k);
    else g.quadraticCurveTo(cos(b) * w * k * 1.1, sin(b) * h * k * 1.2, cos(a) * w * k, sin(a) * h * k);
  }
  g.fill();
}
function cog(g: Brush, r: number, n: number, ink: string, bore: string) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < n; i++) for (const [u, k] of [[0, 0.84], [0.16, 1], [0.44, 1], [0.6, 0.84]]) g.lineTo(cos(((i + u) / n) * TAU) * r * k, sin(((i + u) / n) * TAU) * r * k);
  g.closePath();
  g.fill();
  oval(g, bore, 0, 0, r * 0.62);
  for (let i = 0; i < 5; i++) at(g, 0, 0, (i / 5) * TAU, 1, 1, () => poly(g, ink, -r * 0.09, 0, -r * 0.07, -r * 0.7, r * 0.07, -r * 0.7, r * 0.09, 0));
  oval(g, ink, 0, 0, r * 0.24);
  oval(g, bore, 0, 0, r * 0.1);
}

function soil(theme: GunTheme) {
  const key = 'soil';
  const ready = bricks.get(key);
  if (ready) return ready;
  const p = lands[theme], s = sheet(SPAN, PATCH, zoom), g = pen(s, s.width / SPAN);
  g.fillStyle = p.soil;
  g.fillRect(0, 0, SPAN, PATCH);
  const wrap = (x: number, y: number, draw: () => void) => {
    for (const u of [-SPAN, 0, SPAN]) for (const v of [-PATCH, 0, PATCH]) if (abs(x + u - 128) < 190 && abs(y + v - 64) < 126) at(g, x + u, y + v, 0, 1, 1, draw);
  };
  const r = (i: number) => grain(i + theme.length * 31);
  if (p.make === 'iron') {
    // Riveted plate, two tiles by two, some of it lit from underneath.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) at(g, i * 64, j * 64, 0, 1, 1, () => {
      const k = (i + j * 3) % 4;
      g.fillStyle = k === 1 ? mixInk(p.soil, p.dark, 0.35) : k === 2 ? mixInk(p.soil, p.light, 0.16) : p.soil;
      g.fillRect(0, 0, 64, 64);
      line(g, p.light, 1.4, 2, 62, 2, 2, 62, 2);
      line(g, p.dark, 2.4, 63, 0, 63, 63, 0, 63);
      for (const [x, y] of [[7, 7], [57, 7], [7, 57], [57, 57], [32, 7], [32, 57]]) (oval(g, p.dark, x + 0.6, y + 0.8, 2.3), oval(g, p.light, x, y, 1.7));
      if (k === 0) for (let u = 0; u < 4; u++) {
        g.fillStyle = '#2a1018';
        g.beginPath();
        g.roundRect(14, 17 + u * 8.4, 36, 5, 2.5);
        g.fill();
        g.fillStyle = u % 2 ? '#e8622a' : '#ff9a3c';
        g.beginPath();
        g.roundRect(16, 18.2 + u * 8.4, 32, 2.4, 1.2);
        g.fill();
      } else if (k === 1) {
        line(g, p.dark, 5, 12, 52, 52, 12);
        line(g, mixInk(p.soil, p.light, 0.3), 2, 11, 50, 50, 11);
      } else if (k === 2) {
        oval(g, p.dark, 32, 32, 15);
        oval(g, mixInk(p.soil, p.dark, 0.3), 32, 32, 12);
        cog(g, 11, 9, p.light, p.dark);
        at(g, 32, 32, 0, 1, 1, () => cog(g, 10, 9, p.chip, p.dark));
      } else for (let u = 0; u < 3; u++) line(g, p.dark, 1.2, 14 + u * 13, 40 + (u % 2) * 5, 24 + u * 13, 26 + (u % 2) * 5);
    });
  } else if (p.make === 'ballast') {
    for (let i = 0; i < 210; i++) wrap(r(i) * SPAN, r(i + 300) * PATCH, () => {
      const w = 3.6 + r(i + 600) * 4.4;
      g.rotate((r(i + 40) - 0.5) * 1.6);
      patch(g, p.dark, w * 1.2, w * 0.95, i, true);
      patch(g, [p.light, mixInk(p.soil, p.light, 0.4), mixInk(p.light, p.dark, 0.55), p.chip][i % 7 === 3 ? 3 : i % 3], w, w * 0.74, i, true);
    });
    // An old sleeper and a length of drain.
    wrap(70, 88, () => (cut(g, '#4a2f30', 'M-30-7H30V8H-30Z'), cut(g, '#7a4b3a', 'M-30-7H30V-3H-30Z'), line(g, '#4a2f30', 1, -20, 2, 10, 3)));
    wrap(196, 38, () => (oval(g, p.dark, 0, 0, 17), oval(g, p.light, -1, -1, 15), oval(g, '#1d2230', 0, 0, 10.5), line(g, p.chip, 1.6, -11, -8, -5, -13, 3, -13)));
  } else if (p.make === 'rock') {
    // Strata, each bed its own thickness, broken by joints.
    for (let i = 0; i < 9; i++) {
      const y = i * 14.4;
      g.fillStyle = [p.light, mixInk(p.soil, p.dark, 0.3), p.soil, mixInk(p.soil, p.chip, 0.3), p.dark][i % 5];
      g.beginPath();
      for (let x = 0; x <= SPAN; x += 8) g.lineTo(x, y + 3.2 * sin((x / SPAN) * TAU * 2 + i) + 1.6 * sin((x / SPAN) * TAU * 5 + i * 3));
      for (let x = SPAN; x >= 0; x -= 8) g.lineTo(x, y + 6 + (i % 3) * 3 + 2.6 * sin((x / SPAN) * TAU * 3 + i * 2));
      g.fill();
    }
    for (let i = 0; i < 26; i++) wrap(r(i) * SPAN, r(i + 40) * PATCH, () => line(g, p.dark, 1.5, 0, -7, 2 - r(i) * 4, 0, 3 - r(i + 9) * 5, 9));
    for (let i = 0; i < 30; i++) wrap(r(i + 80) * SPAN, r(i + 120) * PATCH, () => line(g, p.chip, 1.2, -5, 0, 4 + r(i) * 6, 0.6));
    // Something that swam here once.
    wrap(150, 78, () => {
      line(g, p.chip, 2.4, -24, 0, 14, 0);
      for (let i = 0; i < 6; i++) line(g, p.chip, 1.6, -18 + i * 5, -6 + abs(i - 3), -16 + i * 5, 0, -18 + i * 5, 6 - abs(i - 3));
      cut(g, p.chip, 'M12-7Q26-8 30 1 21 8 12 6ZM-23 0L-33-8-30 0-33 8Z');
      oval(g, p.dark, 21, -1, 1.6);
    });
  } else {
    const hard = p.make === 'slate';
    for (let i = 0; i < (hard ? 30 : 18); i++) wrap(r(i) * SPAN, r(i + 20) * PATCH, () => {
      if (hard) g.rotate(-0.26);
      patch(g, i % 3 === 0 ? p.dark : i % 3 === 1 ? mixInk(p.soil, p.light, 0.45) : mixInk(p.soil, p.dark, 0.4), 18 + r(i + 60) * 22, (hard ? 7 : 5) + r(i + 80) * 5, i, hard);
      if (hard && i % 3 === 1) line(g, p.light, 1.3, -16, -4, 10, -7);
    });
    for (let i = 0; i < 20; i++) wrap(r(i + 100) * SPAN, r(i + 130) * PATCH, () => {
      const w = 3 + r(i + 150) * 4.4;
      g.rotate((r(i + 170) - 0.5) * 1.2);
      patch(g, p.dark, w * 1.2, w * 0.9, i, hard);
      patch(g, i % 4 ? p.light : p.chip, w, w * 0.7, i, hard);
    });
    for (let i = 0; i < 46; i++) wrap(r(i + 200) * SPAN, r(i + 230) * PATCH, () => oval(g, i % 3 ? p.dark : p.light, 0, 0, 0.8 + r(i) * 0.7));
    if (hard) {
      // Cable and a lost cog in the slate.
      wrap(64, 40, () => (g.beginPath(), g.moveTo(-30, -8), g.bezierCurveTo(-10, 16, 8, -18, 34, 6), (g.lineWidth = 5), (g.strokeStyle = p.dark), g.stroke(), (g.lineWidth = 2), (g.strokeStyle = '#b8744a'), g.stroke()));
      wrap(190, 88, () => cog(g, 13, 9, '#8d6a50', p.dark));
    } else {
      // Sawn ends, tipped here and buried.
      for (const [x, y, k] of [[44, 40, 10], [61, 46, 8], [176, 92, 11]]) wrap(x, y, () => {
        oval(g, p.dark, 0.8, 1, k + 1.6);
        oval(g, '#8a5434', 0, 0, k);
        oval(g, p.chip, 0, 0, k * 0.8);
        for (const q of [0.55, 0.3]) (g.beginPath(), g.arc(0, 0, k * q, 0, TAU), (g.lineWidth = 1), (g.strokeStyle = '#b07a42'), g.stroke());
      });
      wrap(118, 100, () => {
        line(g, p.chip, 1.8, -20, -9, -9, -4, -2, -7, 8, 0, 20, -2);
        line(g, p.chip, 1.2, -9, -4, -6, 4, -10, 9);
        line(g, p.chip, 1.2, 8, 0, 11, 7);
      });
      wrap(226, 30, () => cog(g, 11, 9, '#5d4038', p.soil));
    }
  }
  bricks.set(key, s);
  return s;
}

function groundTile(g: Brush, theme: GunTheme, e: Edges, col: number, row: number) {
  const p = lands[theme], iron = p.make === 'iron';
  const T = e.up ? -1 : 0, B = e.down ? 33 : 32, L = e.left ? -1 : 0, R = e.right ? 33 : 32;
  const bend = iron ? 2.5 : p.make === 'rock' || p.make === 'slate' ? 4 : 7, k = (open: boolean) => (open ? bend : 0);
  g.save();
  g.beginPath();
  g.roundRect(L, T, R - L, B - T, [k(!e.up && !e.left), k(!e.up && !e.right), k(!e.down && !e.right), k(!e.down && !e.left)]);
  g.clip();
  const s = soil(theme);
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) g.drawImage(s, (u * 8 - col) * TILE, (v * 4 - row) * TILE, SPAN, PATCH);
  if (!e.right) iron ? line(g, p.dark, 5, 31, -1, 31, 33) : poly(g, p.dark, 33, -1, 27, -1, 25, 8, 28, 15, 25, 23, 28, 33, 33, 33);
  if (!e.down) iron ? line(g, p.dark, 5, -1, 31, 33, 31) : poly(g, p.dark, -1, 33, -1, 25, 6, 27, 13, 24, 21, 27, 27, 25, 33, 26, 33, 33);
  if (!e.left) line(g, p.light, 2.2, 2, e.up ? -2 : 8, 2, e.down ? 34 : 26);
  g.restore();
  g.lineWidth = 1.7;
  g.strokeStyle = plum;
  g.beginPath();
  if (!e.left) (g.moveTo(0, e.down ? 32.6 : 32 - bend), g.lineTo(0, e.up ? -0.6 : 6));
  if (!e.right) (g.moveTo(32, e.up ? -0.6 : 6), g.lineTo(32, e.down ? 32.6 : 32 - bend));
  if (!e.down) {
    g.moveTo(L, e.left ? 32 : 32 - bend);
    if (!e.left) g.quadraticCurveTo(0, 32, bend, 32);
    g.lineTo(e.right ? R : 32 - bend, 32);
    if (!e.right) g.quadraticCurveTo(32, 32, 32, 32 - bend);
  }
  g.stroke();
  if (!e.up) lips[p.make](g, p, e, col);
}

// What you run on is always the brightest edge in the picture.
const lips: Record<Land['make'], (g: Brush, p: Land, e: Edges, col: number) => void> = {
  earth: turf, rock: turf, slate: turf, ballast: rails, iron: tread,
};
function turf(g: Brush, p: Land, e: Edges, col: number) {
  const slate = p.make === 'slate', from = e.left ? -1 : -3.4, to = e.right ? 33 : 35.4;
  const n = (i: number, s: number) => grain(loop(col * 8 + i, 64) + s);
  const drop = (i: number) => (i % 2 ? 8 + n(i, 700) * 6 : 5 + n(i, 700) * 2);
  // Out in the storm every blade leans the same way.
  const rise = (i: number) => (i % 2 ? -1 : -2.4 - n(i, 900) * (slate ? 5 : 3.6)), bow = slate ? -3.4 : 0;
  const edge = (y: (i: number) => number, drift: number) => {
    if (!e.right) (g.lineTo(to, 3), g.quadraticCurveTo(to + 0.6, 9 + drift, 32, 9 + drift));
    else g.lineTo(to, y(8) + drift);
    for (let i = 7; i >= 1; i--) g.lineTo(i * 4 + (i % 2 ? 0.8 : 0), y(i) + drift);
    if (!e.left) (g.lineTo(0, 9 + drift), g.quadraticCurveTo(from - 0.6, 9 + drift, from, 3));
    else g.lineTo(from, y(0) + drift);
  };
  const crest = () => {
    g.moveTo(from, e.left ? rise(0) : 2.5);
    for (let i = e.left ? 0 : 1; i <= (e.right ? 8 : 7); i++) {
      g.lineTo(i * 4 - 1.7, -0.7);
      g.lineTo(i * 4 + (n(i, 40) - 0.5) * 3 + bow, rise(i));
      g.lineTo(i * 4 + 1.7, -0.7);
    }
    g.lineTo(to, e.right ? -0.7 : 2.5);
  };
  const strip = (ink: string, y: (i: number) => number, drift: number) => {
    g.beginPath();
    crest();
    edge(y, drift);
    g.closePath();
    g.fillStyle = ink;
    g.fill();
  };
  strip(p.dark, drop, 2.6);
  strip(p.lipDark, drop, 0);
  strip(p.lip, drop, -2.8);
  strip(p.lipLight, (i) => (i % 2 ? 3.4 : 1.6), 0);
  g.beginPath();
  crest();
  g.lineWidth = 1.5;
  g.strokeStyle = p.ink;
  g.stroke();
  g.beginPath();
  if (!e.left) (g.moveTo(from, 2.5), g.quadraticCurveTo(from - 0.4, 8, 0, 9));
  if (!e.right) (g.moveTo(to, 2.5), g.quadraticCurveTo(to + 0.4, 8, 32, 9));
  g.stroke();
  if (p.make === 'earth') for (let i = 0; i < 3; i++) if (n(i, 500) > 0.4) {
    // Shavings blown down from the mill.
    g.beginPath();
    g.arc(5 + i * 10 + n(i, 510) * 5, 4.6 + n(i, 520) * 3, 1.8, 2.4, 6.4);
    g.lineWidth = 1.3;
    g.strokeStyle = '#ffe1a0';
    g.stroke();
  }
}
// A live rail on tarred sleepers.
function rails(g: Brush, p: Land, e: Edges, col: number) {
  const from = e.left ? -1 : -3, to = e.right ? 33 : 35;
  for (const x of [3, 19]) {
    cut(g, '#7a4a38', `M${x - 1} 5H${x + 11}V12H${x - 1}Z`, plum, 1.5);
    line(g, '#a86a48', 1.3, x, 6.8, x + 10, 6.8);
    if (grain(loop(col, 8) + x) > 0.5) line(g, '#4c2c2c', 0.9, x + 2, 9.6, x + 8, 9.4);
  }
  g.fillStyle = p.lipDark;
  g.fillRect(from, 1.6, to - from, 3.8);
  g.fillStyle = p.lip;
  g.fillRect(from, -2.4, to - from, 4.2);
  g.fillStyle = p.lipLight;
  g.fillRect(from, -2.4, to - from, 1.7);
  line(g, p.ink, 1.5, from, -2.8, to, -2.8);
  line(g, p.ink, 1.1, from, 5.6, to, 5.6);
  line(g, p.ink, 0.9, from, 2, to, 2);
  for (const x of [8, 24]) (oval(g, p.ink, x, 5.4, 2), oval(g, p.lip, x - 0.3, 5, 1.1));
  if (!e.left) line(g, p.ink, 1.5, from, -2.8, from, 5.6);
  if (!e.right) line(g, p.ink, 1.5, to, -2.8, to, 5.6);
}
// Tread plate with a brass nosing; the open ends are striped, because that is where you fall off.
function tread(g: Brush, p: Land, e: Edges) {
  const from = e.left ? -1 : -2.6, to = e.right ? 33 : 34.6;
  g.fillStyle = p.lipDark;
  g.fillRect(from, -2, to - from, 11);
  g.fillStyle = p.lip;
  g.fillRect(from, -2, to - from, 8.2);
  for (let i = 0; i < 6; i++) line(g, p.lipDark, 1.4, i * 5.4 + 1.6 + (i % 2) * 0.8, 5, i * 5.4 + 4 + (i % 2) * 0.8, 2.8);
  if (!e.left || !e.right) {
    g.save();
    g.beginPath();
    if (!e.left) g.rect(from, 0, 14, 9);
    if (!e.right) g.rect(to - 14, 0, 14, 9);
    g.clip();
    for (let i = -1; i < 7; i++) poly(g, p.ink, i * 7, 10, i * 7 + 6, -1, i * 7 + 9.4, -1, i * 7 + 3.4, 10);
    g.restore();
  }
  g.fillStyle = p.lipLight;
  g.fillRect(from, -2, to - from, 2.2);
  g.lineWidth = 1.5;
  g.strokeStyle = p.ink;
  g.beginPath();
  g.moveTo(from, -2.6);
  g.lineTo(to, -2.6);
  if (!e.right) g.lineTo(to, 9);
  g.moveTo(to, 9);
  g.lineTo(from, 9);
  if (!e.left) g.lineTo(from, -2.6);
  g.stroke();
}

// Corners are cut only where a block stands free, so that a wall of them has no pinholes.
function crateBox(g: Brush, e: Edges, corner: number) {
  const k = (shut: boolean) => (shut ? 0 : corner), x = e.left ? 0 : 0.6, y = e.up ? 0 : 0.6;
  g.beginPath();
  g.roundRect(x, y, (e.right ? 32 : 31.4) - x, (e.down ? 32 : 31.4) - y, [k(e.up || e.left), k(e.up || e.right), k(e.down || e.right), k(e.down || e.left)]);
}
function blockTile(g: Brush, theme: GunTheme, e: Edges, v: number) {
  const p = lands[theme], [body, shade, light] = p.block, corner = theme === 'gorge' ? 4 : 2.5;
  crateBox(g, e, corner);
  g.fillStyle = body;
  g.fill();
  g.save();
  g.clip();
  if (theme === 'sawmill') {
    // Stacked sawn timber, ends out.
    g.fillStyle = shade;
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * 16, y = j * 16, turn = (i + j + v) % 2;
      g.fillStyle = turn ? body : mixInk(body, light, 0.35);
      g.fillRect(x + 0.8, y + 0.8, 14.4, 14.4);
      g.lineWidth = 1.1;
      g.strokeStyle = shade;
      for (const q of [2.6, 5.6, 8.6]) (g.beginPath(), g.arc(x + (turn ? 15 : 1), y + 15, q + 1, 0, TAU), g.stroke());
      line(g, light, 1.4, x + 1.6, y + 14, x + 1.6, y + 1.6, x + 14, y + 1.6);
    }
    line(g, plum, 1.3, 16, 0, 16, 32);
    line(g, plum, 1.3, 0, 16, 32, 16);
  } else if (theme === 'gorge') {
    poly(g, shade, 0, 32, 0, 27, 27, 27, 27, 0, 32, 0, 32, 32);
    line(g, light, 2.6, 2, 27, 2, 2, 27, 2);
    line(g, shade, 1.3, 7 + v * 4, 4, 10 + v * 3, 10, 6 + v * 4, 15);
    line(g, shade, 1.3, 25, 18, 19, 21, 18, 26);
    line(g, light, 1.2, 8, 22, 14, 21.4);
  } else if (theme === 'railyard') {
    // Freight box: corrugated, corner-cast, stencilled.
    for (let i = 0; i < 5; i++) {
      g.fillStyle = shade;
      g.fillRect(5 + i * 5, 5, 2.3, 22);
      g.fillStyle = light;
      g.fillRect(7.3 + i * 5, 5, 0.9, 22);
    }
    g.fillStyle = shade;
    g.fillRect(0, 26, 32, 6);
    g.fillStyle = light;
    g.fillRect(0, 0, 32, 2.6);
    line(g, plum, 1.2, 0, 4.6, 32, 4.6);
    line(g, plum, 1.2, 0, 27, 32, 27);
    if (v === 1) (oval(g, '#f6e0b4', 16, 16, 6.4), cut(g, shade, 'M16 11L20 18H18V21H14V18H12Z'));
    for (const x of [0, 27]) for (const y of [0, 27]) (g.fillStyle = plum, g.fillRect(x, y, 5, 5), g.fillStyle = '#8b98a0', g.fillRect(x + 1, y + 1, 3, 3));
  } else if (theme === 'foundry') {
    poly(g, shade, 0, 32, 32, 0, 32, 32);
    poly(g, light, 0, 0, 32, 0, 28, 4, 4, 4, 4, 28, 0, 32);
    g.fillStyle = body;
    g.fillRect(4, 4, 24, 24);
    line(g, shade, 3, 6, 26, 26, 6);
    line(g, light, 1.1, 5, 25, 25, 5);
    if (v === 2) (g.fillStyle = '#2a1018', g.fillRect(9, 12, 14, 8), g.fillStyle = '#ff9a3c', g.fillRect(10.4, 13.4, 11.2, 5.2), g.fillStyle = '#ffe08a', g.fillRect(12.4, 14.8, 7, 2.2));
    for (const x of [5, 27]) for (const y of [5, 27]) (oval(g, plum, x, y, 2), oval(g, light, x - 0.3, y - 0.4, 1.1));
  } else {
    // A bale of crushed scrap.
    const inks = ['#8d6a50', '#6f8a8c', '#53707a', '#a9836a', '#465c66'];
    for (let i = 0; i < 11; i++) at(g, 3 + grain(i + v * 20) * 26, 3 + ((i * 29) % 26), grain(i + v * 7) * 3, 1, 1, () => patch(g, inks[(i + v) % 5], 10, 5, i + v * 9, true));
    for (const y of [10, 21]) (line(g, plum, 3.4, 0, y, 32, y), line(g, '#c7d3c4', 1.2, 0, y - 0.4, 32, y - 0.4));
    poly(g, '#11223055', 0, 32, 32, 4, 32, 32);
    line(g, light, 1.6, 2, 26, 2, 2, 27, 2);
  }
  g.restore();
  crateBox(g, e, corner);
  g.lineWidth = 1.8;
  g.strokeStyle = plum;
  g.stroke();
  if (!e.up) {
    // The standing edge again, so that a block reads as somewhere to be.
    line(g, plum, 4.2, 2.4, 0.4, 29.6, 0.4);
    line(g, p.lipLight, 1.9, 2.6, 0.2, 29.4, 0.2);
  }
}

// Something to jump up through. The top is a clean bright line; the rest hangs below it.
function ledgeTile(g: Brush, theme: GunTheme, left: boolean, right: boolean, v: number) {
  const p = lands[theme], [body, shade, light] = p.beam, a = left ? -1 : 0.6, b = right ? 33 : 31.4;
  const slab = (d: string, ink: string) => cut(g, ink, d, plum, 1.6);
  if (theme === 'sawmill' || theme === 'gorge') {
    const rope = theme === 'gorge';
    // Planks laid across bearers.
    if (!left) slab('M4 8H11L9 17 5 14Z', shade);
    if (!right) slab('M21 8H28L27 14 23 17Z', shade);
    for (let i = 0; i < (rope ? 4 : 1); i++) {
      const w = rope ? (b - a) / 4 : b - a, x = a + i * w, y = rope ? [0, 0.9, 0.3, 0.7][i] : 0;
      cut(g, body, `M${x} ${y}H${x + w}V${9 + y}H${x}Z`, plum, 1.5);
      g.fillStyle = shade;
      g.fillRect(x + 0.8, 5.6 + y, w - 1.6, 2.8);
      g.fillStyle = light;
      g.fillRect(x + 0.6, 0.6 + y, w - 1.2, 1.9);
    }
    if (rope) for (const x of [6, 25]) (line(g, plum, 4, x, -0.6, x + 1, 9.6), line(g, '#f4dca6', 2, x, -0.4, x + 1, 9.4));
    else {
      line(g, shade, 1, 5 + v * 4, 3.6, 17 + v * 3, 4);
      for (const x of [6, 26]) (oval(g, plum, x, 4.6, 1.7), oval(g, '#c3cfc9', x - 0.3, 4.3, 0.9));
    }
  } else if (theme === 'foundry') {
    // Catwalk: brass nosing, open grating.
    for (let i = 0; i < 5; i++) line(g, plum, 1.5, a + 2 + i * 7, 4, a + 5 + i * 7, 11);
    slab(`M${a} 9.4H${b}V13H${a}Z`, shade);
    slab(`M${a} 0H${b}V4.6H${a}Z`, body);
    g.fillStyle = light;
    g.fillRect(a + (left ? 0 : 1), 0.6, b - a - (left ? 0 : 1) - (right ? 0 : 1), 1.7);
    if (!left) slab('M1 4H6V18L1 13Z', body);
    if (!right) slab('M26 4H31V13L26 18Z', body);
  } else {
    // Rolled girder.
    const worn = theme === 'storm';
    slab(`M${a} 3H${b}V11H${a}Z`, shade);
    for (let i = 0; i < 2; i++) cut(g, mixInk(shade, plum, 0.5), `M${3 + i * 16} 5H${13 + i * 16}L${8 + i * 16} 9.4Z`);
    slab(`M${a - (left ? 0 : 1.4)} 0H${b + (right ? 0 : 1.4)}V4H${a - (left ? 0 : 1.4)}Z`, body);
    slab(`M${a - (left ? 0 : 1.4)} 10H${b + (right ? 0 : 1.4)}V13.4H${a - (left ? 0 : 1.4)}Z`, body);
    g.fillStyle = light;
    g.fillRect(a, 0.6, b - a, 1.6);
    if (worn) (cut(g, p.lip, `M${6 + v * 5}-0.6Q${10 + v * 5}-3.4 ${17 + v * 5}-0.4L${14 + v * 5} 4 ${12 + v * 5} 2 ${9 + v * 5} 6Z`, p.ink, 1.1));
    for (const x of [4, 28]) (oval(g, plum, x, 7, 1.7), oval(g, light, x - 0.3, 6.7, 0.9));
  }
}

// Scrap with its points up, tipped in the colour that means "don't".
function spikeTile(g: Brush, theme: GunTheme, v: number) {
  const p = lands[theme], [body, shade, light] = theme === 'foundry' ? paints.iron : theme === 'gorge' ? paints.steel : paints.steel;
  for (const [x, h, lean] of [[5, 21 + v * 2, -2], [27, 22 - v, 2], [16, 28, v - 1]]) {
    cut(g, body, `M${x - 6} 33L${x + lean} ${32 - h} ${x + 6} 33Z`, plum, 1.7);
    cut(g, shade, `M${x + 0.6} 33L${x + lean} ${33.6 - h} ${x + 5} 33Z`);
    line(g, light, 1.2, x - 3.6, 30, x + lean - 0.4, 36.4 - h);
    cut(g, danger, `M${x + lean} ${32 - h}L${x + lean * 0.7 + 2.2} ${40 - h} ${x + lean * 0.7 - 2.2} ${40 - h}Z`, plum, 1.2);
  }
  cut(g, p.dark, 'M-0.5 33V28L5 26 10 29 16 27 22 29.4 28 26.6 32.5 28V33Z', plum, 1.4);
  line(g, p.light, 1, 4, 28.6, 9, 30.4);
}

// Small life along the edge. All of it low, dull and behind you.
function sprout(g: Brush, theme: GunTheme, v: number) {
  const p = lands[theme], blade = (x: number, h: number, lean: number, ink: string) => cut(g, ink, `M${x - 1.6} 1Q${x - 0.6} ${-h * 0.6} ${x + lean} ${-h} ${x + 1.6} ${-h * 0.5} ${x + 1.7} 1Z`, p.ink, 1);
  if (theme === 'railyard') {
    if (v === 0) (line(g, p.ink, 4.4, 0, 1, 0, -15), line(g, '#8b98a0', 2.2, 0, 1, 0, -15), cut(g, '#f3e3bd', 'M-6-22H6V-13H-6Z', p.ink, 1.3), line(g, '#b3533a', 1.8, -3.6, -15, 3.6, -20));
    else for (const [x, h, l] of [[-6, 10, -4], [-1, 15, 1], [4, 11, 4], [8, 7, 4]]) blade(x, h, l, v === 1 ? '#7d9a6a' : '#a3a45e');
  } else if (theme === 'foundry') {
    if (v === 0) (line(g, p.ink, 7, -7, 1, -7, -9, 6, -9, 6, 1), line(g, '#9a7a5a', 4, -7, 1, -7, -9, 6, -9, 6, 1), oval(g, p.ink, 0, -14, 5), oval(g, '#c8503a', 0, -14, 3.6), oval(g, p.ink, 0, -14, 1.2));
    else if (v === 1) for (const [x, y] of [[-6, -2], [1, -2], [7, -1.6], [-2.4, -6.6], [4, -6.4]]) (oval(g, p.ink, x, y, 4.2, 3.4), oval(g, '#a08078', x, y, 3, 2.3), oval(g, p.ink, x, y, 1));
    else (cut(g, '#8b6a5a', 'M-9 1L-6-7H7L10 1Z', p.ink, 1.3), line(g, '#c9a27e', 1.4, -4, -5, 5, -5));
  } else if (theme === 'storm') {
    for (const [x, h, l] of [[-7, 8, -9], [-3, 13, -13], [2, 16, -15], [6, 11, -11], [9, 7, -7]]) blade(x, v === 1 ? h * 0.7 : h, l * (v === 1 ? 0.7 : 1), x % 2 ? p.lip : p.lipDark);
    if (v === 2) (line(g, p.ink, 4.4, 4, 1, 1, -18), line(g, '#8d6a50', 2.4, 4, 1, 1, -18), cut(g, '#a9836a', 'M-9-20L10-16 9-9-10-13Z', p.ink, 1.3));
  } else if (v === 0) {
    // A stump, freshly cut.
    const cutTop = theme === 'gorge' ? '#e8b878' : '#f3cd8c';
    cut(g, '#8a5434', 'M-9 1L-7-9H7L10 1Z', p.ink, 1.4);
    oval(g, p.ink, 0, -9, 8, 3.4);
    oval(g, cutTop, 0, -9.2, 6.8, 2.5);
    oval(g, '#c98d52', 0, -9.2, 3.6, 1.2);
    blade(-9, 7, -3, p.lip);
    blade(9, 8, 3, p.lipDark);
  } else if (v === 1) for (const [x, h, l] of [[-7, 9, -5], [-3, 14, -2], [2, 16, 2], [6, 11, 5]]) blade(x, h, l, x % 2 ? p.lip : p.lipDark);
  else {
    for (const a of [-1, -0.45, 0.1, 0.6, 1.1]) at(g, 0, 1, a, 1, 1, () => {
      line(g, p.ink, 1.2, 0, 0, 0, -14);
      for (let i = 1; i < 6; i++) poly(g, a < 0.2 ? p.lip : p.lipDark, 0, -i * 2.4, -4 + i * 0.5, -i * 2.4 - 2.4, 0, -i * 2.4 - 1.8, 4 - i * 0.5, -i * 2.4 - 2.4);
    });
  }
}

// Tiles are remembered from the last frame: the contract reports only solid neighbours, and
// ledges and water care about the others.
const seen = new Map<number, { kind: GunTile; t: number }>();
const spot = (x: number, y: number) => round(x / TILE) * 4096 + round(y / TILE);
const kin = (kind: GunTile, x: number, y: number, t: number) => {
  const s = seen.get(spot(x, y));
  return !!s && s.kind === kind && abs(t - s.t) < 0.5;
};
// Whole device pixels, so that no hairline opens between tiles as the camera drifts.
const screen = { a: 1, e: 0, d: 1, f: 0 };
const snapX = (x: number) => (round(x * screen.a + screen.e) - screen.e) / screen.a;
const snapY = (y: number) => (round(y * screen.d + screen.f) - screen.f) / screen.d;

function signalArm(g: Brush, front: boolean) {
  const body = front ? 'M2 2H33V28H2L10 15Z' : 'M-1 2H24L29 7V23L24 28H-1Z';
  cut(g, plum, front ? 'M-3-1H33V31H-3L5 15Z' : 'M-1-1H25L32 6V24L25 31H-1Z');
  cut(g, '#d8432f', body);
  g.save();
  g.clip(shape(body));
  cut(g, '#ff7350', 'M-2 2H34V6H-2Z');
  cut(g, '#93262c', 'M-2 24H34V29H-2Z');
  if (front) cut(g, paper, 'M22 0H29L36 15 29 30H22L29 15Z');
  else cut(g, paper, 'M-1 0H6L13 15 6 30H-1L6 15Z');
  g.restore();
  if (front) lens(g, 17, 15, 6.4, true, 2.2);
  else rivets(g, 1.4, 17, 7, 24, 9, 17, 23, 24, 21);
}
function tile(c: Brush, theme: GunTheme, kind: GunTile, x: number, y: number, edges: Edges, t: number) {
  if (y >= sill) return; // below the foot of the stage the backdrop takes over
  const col = round(x / TILE), row = round(y / TILE), v = floor(grain(col * 7 + row * 13) * 3);
  const mask = +edges.up | (+edges.down << 1) | (+edges.left << 2) | (+edges.right << 3);
  if (!edges.up && kind !== 'spike' && kind !== 'water') tops.push(col, y);
  const px = snapX(x), py = snapY(y);
  const lay = (key: string, x0: number, y0: number, w: number, h: number, draw: (g: Brush) => void) => print(c, key, x0, y0, w, h, draw, 1, bricks);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.translate(px, py);
  const wet = kin('water', x - TILE, y, t) || kin('water', x + TILE, y, t);
  if (kind === 'water') water(c, theme, x, edges.up || kin('water', x, y - TILE, t), snapX(x + TILE) - px, snapY(y + TILE) - py, t, v);
  else if (wet && (kind === 'spike' || kind === 'ledge')) water(c, theme, x, kin('water', x - TILE, y - TILE, t) || kin('water', x + TILE, y - TILE, t), snapX(x + TILE) - px, snapY(y + TILE) - py, t, v);
  if (kind === 'ground') {
    const a = loop(col, 8), b = loop(row, 4);
    if (!edges.up && grain(col * 3 + 11) < 0.36) {
      c.save();
      c.translate(8 + grain(col) * 16, -1);
      if (theme !== 'foundry') c.transform(1, 0, (theme === 'storm' ? 0.16 : 0.06) * sin(t * (theme === 'storm' ? 7 : 1.7) + col * 1.3), 1, 0, 0);
      lay(`sprout${v}`, -20, -26, 40, 29, (g) => sprout(g, theme, v));
      c.restore();
    }
    lay(`${mask}|${a}|${b}`, -6, -10, 44, 48, (g) => groundTile(g, theme, edges, a, b));
    if (y + TILE >= sill - 1) lay(`sill${a}`, -1, 31, 34, 20, (g) => fringe(g, theme, a));
  } else if (kind === 'block' && (x !== col * TILE || y !== row * TILE)) {
    // Off the grid, so it is flying at her: a signal arm, hung from a gantry out of sight.
    if (!edges.right) for (const [w, ink] of [[9, plum], [5.4, paints.iron[0]], [1.3, paints.iron[2]]] as const) (c.fillStyle = ink, c.fillRect(17 - w / 2 - (w < 2 ? 1.4 : 0), -520, w, 526));
    lay(`arm${edges.left}`, -8, -4, 46, 40, (g) => signalArm(g, !edges.left));
  } else if (kind === 'block') lay(`block${mask}${v}`, -3, -3, 38, 38, (g) => blockTile(g, theme, edges, v));
  else if (kind === 'ledge') {
    const l = edges.left || kin('ledge', x - TILE, y, t), r = edges.right || kin('ledge', x + TILE, y, t);
    lay(`ledge${l}${r}${v}`, -4, -5, 40, 26, (g) => ledgeTile(g, theme, l, r, v));
  } else if (kind === 'spike') {
    // Points away from whatever it grows out of.
    const turn = edges.down ? 0 : edges.up ? PI : edges.left ? PI / 2 : edges.right ? -PI / 2 : 0;
    c.translate(16, 16);
    c.rotate(turn);
    c.translate(-16, -16);
    if (theme === 'sawmill') {
      // The mill's own blades, still running.
      c.save();
      c.beginPath();
      c.rect(-6, -10, 44, 40);
      c.clip();
      for (const [u, r, w] of [[7, 13, -9], [25, 13, 10]]) at(c, u, 25, t * w + col, 1, 1, () => lay('spikesaw', -17, -17, 34, 34, (g) => {
        saw(g, r, 11, 1.7);
        for (let i = 0; i < 11; i++) at(g, 0, 0, ((i + 0.72) / 11) * TAU, 1, 1, () => cut(g, danger, 'M13.4 0L9.6-1.8 10-3.6Z'));
      }));
      c.restore();
      lay('sawslot', -2, 22, 36, 12, (g) => (cut(g, '#4a2f2a', 'M0 26H32V33H0Z', plum, 1.5), line(g, '#b8713a', 1.4, 2, 28, 30, 28)));
    } else lay(`spike${v}`, -4, -4, 40, 40, (g) => spikeTile(g, theme, v));
  }
  c.restore();
  const key = spot(x, y), was = seen.get(key);
  if (was) ((was.kind = kind), (was.t = t));
  else seen.set(key, { kind, t });
}

// The bottom row crumbles, or is cut away, into the dark.
function fringe(g: Brush, theme: GunTheme, col: number) {
  const iron = lands[theme].make === 'iron';
  g.beginPath();
  g.moveTo(-1, 30);
  for (let i = 0; i <= 8; i++) g.lineTo(i * 4.25 - 1, iron ? 39 : i % 8 ? 36 + (i % 2) * 5 + 9 * grain(col * 8 + i + 300) : 38);
  g.lineTo(33, 30);
  g.closePath();
  g.clip();
  g.drawImage(soil(theme), -col * TILE, TILE, SPAN, PATCH);
  g.fillStyle = wash(g, 31, 47, lands[theme].dark + '22', lands[theme].deep + 'c0');
  g.fillRect(-1, 31, 34, 20);
}

function water(c: Brush, theme: GunTheme, x: number, wet: boolean, w: number, h: number, t: number, v: number) {
  const p = lands[theme], rough = theme === 'storm' ? 1.7 : theme === 'gorge' ? 1.3 : theme === 'sawmill' ? 1 : 0.6, was = c.globalAlpha;
  c.globalAlpha = was * 0.86;
  if (wet) {
    c.fillStyle = p.waterDeep;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = was * 0.34;
    const u = 6 * sin(t * 0.8 + x);
    line(c, p.foam, 1.2, 6 + u, 12 + v * 4, 14 + u, 11 + v * 4, 20 + u, 12.5 + v * 4);
    c.globalAlpha = was;
    return;
  }
  const swell = (i: number, k: number) => 3.6 + k + rough * (1.5 * sin(((x + i * 4) / 64) * TAU + t * 2.2) + 0.9 * sin(((x + i * 4) / 32) * TAU - t * 3.1));
  const wave = (k: number) => {
    c.beginPath();
    c.moveTo(0, swell(0, k));
    for (let i = 1; i <= 8; i++) c.lineTo((i * w) / 8, swell(i, k));
  };
  wave(0);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.closePath();
  c.fillStyle = p.waterDeep;
  c.fill();
  wave(0);
  for (let i = 8; i >= 0; i--) c.lineTo((i * w) / 8, swell(i, 7 + 2.5 * sin(i * 0.785 + x)));
  c.closePath();
  c.fillStyle = p.water;
  c.fill();
  c.globalAlpha = was;
  wave(0);
  c.lineWidth = 2.2;
  c.strokeStyle = p.foam;
  c.lineCap = 'butt';
  c.stroke();
  if (theme === 'gorge') {
    // White water, tearing past.
    for (let i = 0; i < 2; i++) {
      const u = loop(-t * 70 + i * 19 + x * 3, 40) - 4;
      if (u < w - 6 && u > 0) line(c, p.foam, 1.6, u, 9 + i * 8, u + 6, 9.6 + i * 8);
    }
  } else if (theme === 'foundry') {
    const u = loop(t * 0.7 + grain(x) * 3, 1);
    faint(c, 0.4 * (1 - u), () => oval(c, '#f1fff6', 16 + 7 * sin(u * 5 + x), -u * 30, 4 + 8 * u));
  } else if (theme === 'storm') {
    const u = loop(t * 1.9 + grain(x) * 3, 1);
    faint(c, 1 - u, () => (c.beginPath(), c.ellipse(6 + 20 * grain(x + floor(t * 1.9 + grain(x) * 3)), 6, 1 + 7 * u, 0.5 + 1.8 * u, 0, 0, TAU), (c.lineWidth = 1), (c.strokeStyle = p.foam), c.stroke()));
  }
}

// ── Scenery ─────────────────────────────────────────────────────────────────
// Heights are measured up from the foot of the stage, so -64 is the usual ground. Each scene is a
// stack of strips that repeat every WIDE units; farther ones slide more slowly in paler ink.
// `live` draws whatever moves in front of that strip, in the strip's own space.

const WIDE = 1024;
type Pin = (x: number, y: number, reach: number, draw: () => void) => void;
interface Layer {
  pace: number; // 0 fixed to the glass, 1 fixed to the ground
  tall: number;
  fine: number; // the most device pixels per unit worth keeping
  shift?: number; // how far along it starts, so that each stage opens on its landmark
  draw: (g: Brush) => void;
  live?: (c: Brush, t: number, pin: Pin) => void;
}
interface Scene { sky: string[]; layers: Layer[]; den: number } // den: where underground starts

// Something that may straddle the join, on both sides of it.
function put(g: Brush, x: number, y: number, reach: number, draw: () => void) {
  for (const u of [-WIDE, 0, WIDE]) if (x + u > -reach && x + u < WIDE + reach) at(g, x + u, y, 0, 1, 1, draw);
}
const roll = (seed: number, base: number, swell: number) => (x: number) => {
  const a = (x / WIDE) * TAU;
  return base - swell * (0.55 * sin(a + seed) + 0.3 * sin(a * 3 + seed * 2.3) + 0.15 * sin(a * 7 + seed * 4.1));
};
let footing = ''; // the ink the strip now being printed ends in
function hill(g: Brush, ink: string, top: (x: number) => number) {
  footing = ink;
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(-8, 60);
  for (let x = -8; x <= WIDE + 8; x += 8) g.lineTo(x, top(x));
  g.lineTo(WIDE + 8, 60);
  g.fill();
}
// Flecks of missing ink, only where something has been printed.
function fleck(g: Brush, ink: string, n: number, top: number, seed = 0) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const s = 0.5 + grain(i + seed) * 1.1;
    g.fillRect(grain(i * 3 + seed) * WIDE, top * grain(i * 5 + seed + 1), s * (1 + grain(i) * 2), s);
  }
  g.restore();
}
// Mist lies on whatever is printed so far, thickest at the bottom.
function haze(g: Brush, ink: string, top: number, bottom: number, strength = 'd8') {
  footing = mixInk(footing, ink, (clamp(-top / (bottom - top)) * parseInt(strength, 16)) / 255);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = wash(g, top, bottom, ink + '00', ink + strength);
  g.fillRect(-8, top, WIDE + 16, 60 - top);
  g.restore();
}
function peak(g: Brush, x: number, y: number, w: number, h: number, seed: number, rock: string, lit: string) {
  put(g, x, y, w * 1.2, () => {
    const L: number[] = [], R: number[] = [], S: number[] = [], n = 7;
    for (let i = 0; i <= n; i++) {
      const u = i / n, j = (k: number) => (i && i < n ? (grain(seed + i * 5 + k) - 0.5) * 0.13 : 0);
      L.push(-w * (u ** 1.12 + j(0)), -h + h * u);
      R.push(w * (u ** 1.05 + j(1)) * 1.06, -h + h * (u + j(4) * 0.4));
      S.push(w * (i ? (i % 2 ? 0.16 : -0.02) * (0.4 + u) + 0.05 * u : 0), -h + h * u * 1.02);
    }
    const back = (p: number[]) => {
      const out: number[] = [];
      for (let i = p.length - 2; i >= 0; i -= 2) out.push(p[i], p[i + 1]);
      return out;
    };
    poly(g, rock, ...L, ...back(R));
    poly(g, lit, ...L, ...back(S));
    for (let i = 2; i < n; i++) {
      const a = mix(L[i * 2], S[i * 2], 0.2 + 0.5 * grain(seed + i)), b = L[i * 2 + 1];
      poly(g, rock, a, b, a - w * 0.05, b + h * 0.13, a - w * 0.14, b + h * 0.24, a - w * 0.02, b + h * 0.15);
      const q = mix(S[i * 2], R[i * 2], 0.35 + 0.4 * grain(seed + i + 9));
      poly(g, lit, q, b - h * 0.03, q + w * 0.12, b + h * 0.16, q + w * 0.04, b + h * 0.1);
    }
  });
}
// `bow` leans the whole tree over, for bad weather.
function fir(g: Brush, x: number, y: number, h: number, ink: string, lit: string, seed: number, bow = 0) {
  const w = h * (0.2 + grain(seed) * 0.05), n = h > 90 ? 8 : h > 46 ? 6 : 4;
  put(g, x, y, w * 2 + abs(bow) * h, () => {
    if (bow) g.transform(1, 0, -bow, 1, 0, 0);
    g.fillStyle = ink;
    g.fillRect(-h * 0.018, -h * 0.2, h * 0.036, h * 0.24);
    const side = (s: number) => {
      const out: number[] = [];
      for (let i = 1; i <= n; i++) {
        const u = i / n, reach = s * w * u ** 0.86 * (0.86 + 0.28 * grain(seed + i * 3 + (s > 0 ? 50 : 0))), v = -h + h * 0.92 * u;
        out.push(reach, v + h * 0.012, reach * 0.52, v - h * 0.012);
      }
      return out;
    };
    const l = side(-1), r = side(1), back: number[] = [];
    for (let i = r.length - 2; i >= 0; i -= 2) back.push(r[i], r[i + 1]);
    poly(g, ink, 0, -h, ...l, 0, -h * 0.05, ...back);
    if (!lit) return;
    for (let i = 0; i < n; i++) {
      const a = l[i * 4], b = l[i * 4 + 1], up = -h + h * 0.92 * (i / n);
      poly(g, lit, a, b, a * 0.4, mix(up, b, 0.12), a * 0.18, mix(up, b, 0.5), a * 0.42, b - h * 0.035);
    }
  });
}
function verge(g: Brush, top: (x: number) => number, ink: string, step: number, tall: number, seed: number, bow = 0) {
  g.fillStyle = ink;
  for (let i = 0; i < WIDE / step; i++) {
    const x = i * step + grain(seed + i) * step, h = tall * (0.4 + 0.6 * grain(seed + i + 90)), lean = (grain(seed + i + 40) - 0.5) * h * 0.7 - bow * h;
    put(g, x, top(x) + 2, tall * (1 + abs(bow)), () => {
      g.beginPath();
      g.moveTo(-1.7, 2);
      g.quadraticCurveTo(-0.6, -h * 0.6, lean, -h);
      g.quadraticCurveTo(1.4, -h * 0.5, 1.7, 2);
      g.fill();
    });
  }
}
function bush(g: Brush, x: number, y: number, r: number, ink: string, lit: string, seed: number) {
  put(g, x, y, r * 1.6, () => {
    for (let i = 0; i < 7; i++) oval(g, ink, (i - 3) * r * 0.36, -r * (0.3 + 0.3 * grain(seed + i)), r * (0.42 + 0.2 * grain(seed + i + 9)));
    for (let i = 0; i < 4; i++) {
      const u = (i - 2.2) * r * 0.4, v = -r * (0.62 + 0.24 * grain(seed + i + 20)), s = r * 0.2;
      oval(g, lit, u, v, s * 1.2, s);
      oval(g, ink, u + s * 0.4, v + s * 0.6, s * 1.1, s * 0.8);
    }
  });
}
function stump(g: Brush, x: number, y: number, s: number, bark: string, dark: string, cutInk: string) {
  put(g, x, y, 30 * s, () => {
    g.scale(s, s);
    cut(g, bark, 'M-20 4Q-13-2-12-17H12Q13-3 22 4Z');
    cut(g, dark, 'M4-17H12Q13-3 22 4H8Z');
    oval(g, cutInk, 0, -17, 12, 4.4);
    oval(g, bark, 0, -17, 7, 2.4);
    oval(g, cutInk, 0, -17, 4.4, 1.4);
  });
}
// Timber ends stacked in a pyramid.
function woodpile(g: Brush, x: number, y: number, r: number, rows: number, bark: string, face1: string, ringInk: string) {
  put(g, x, y, r * rows * 2, () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < rows - j; i++) {
      const u = (i - (rows - j - 1) / 2) * r * 2, v = -r - j * r * 1.74;
      oval(g, bark, u, v, r);
      oval(g, face1, u - r * 0.05, v - r * 0.05, r * 0.8);
      oval(g, ringInk, u, v, r * 0.5);
      oval(g, face1, u, v, r * 0.32);
    }
  });
}
// A brick stack, banded at the lip.
function stack(g: Brush, x: number, foot: number, h: number, w: number, body: string, dark: string, lit: string, band: string) {
  put(g, x, foot, w * 2, () => {
    poly(g, body, -w * 0.62, 10, -w * 0.42, -h, w * 0.42, -h, w * 0.62, 10);
    poly(g, dark, w * 0.1, 10, w * 0.08, -h, w * 0.42, -h, w * 0.62, 10);
    poly(g, lit, -w * 0.62, 10, -w * 0.42, -h, -w * 0.26, -h, -w * 0.4, 10);
    for (const u of [0, 1]) poly(g, band, -w * 0.47, -h + 7 + u * 20, w * 0.47, -h + 7 + u * 20, w * 0.48, -h + 16 + u * 20, -w * 0.48, -h + 16 + u * 20);
    g.fillStyle = body;
    g.fillRect(-w * 0.54, -h - 5, w * 1.08, 8);
    g.fillStyle = dark;
    g.fillRect(w * 0.08, -h - 5, w * 0.46, 8);
  });
}
// Braced timber legs under something long.
function trestle(g: Brush, x0: number, x1: number, deck: (x: number) => number, foot: (x: number) => number, ink: string, lit: string, step = 34) {
  const n = round((x1 - x0) / step);
  for (let i = 0; i <= n; i++) {
    const x = mix(x0, x1, i / n), y = deck(x), b = foot(x);
    put(g, x, 0, step * 2, () => {
      line(g, ink, 4, 0, y, -6, b + 8);
      line(g, ink, 4, 0, y, 7, b + 8);
      for (let v = y + 26; v < b - 6; v += 30) line(g, ink, 2.6, -8, v, 9, v);
      if (i < n) {
        const y1 = deck(x + step), far = min(b, y + 62);
        line(g, ink, 2, 2, y + 4, step - 2, far);
        line(g, ink, 2, step - 2, y1 + 4, 2, far);
      }
    });
  }
  put(g, 0, 0, WIDE, () => {
    line(g, ink, 9, x0 - 6, deck(x0), x1 + 6, deck(x1));
    line(g, lit, 2.6, x0 - 6, deck(x0) - 3.4, x1 + 6, deck(x1) - 3.4);
  });
}
// Falling water: a sheet, with brighter threads that run down it.
function falls(c: Brush, w: number, h: number, t: number, ink: string, foam: string) {
  c.fillStyle = ink;
  c.fillRect(-w / 2, 0, w, h);
  c.save();
  c.lineCap = 'butt';
  c.strokeStyle = foam;
  for (let i = 0; i < 5; i++) {
    c.lineWidth = w * (0.05 + 0.07 * grain(i + w));
    c.setLineDash([22 + i * 7, 12 + i * 4]);
    c.lineDashOffset = -t * (150 + i * 23);
    const x = (-0.42 + i * 0.21) * w;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 6; i++) {
    const u = loop(t * 1.1 + i / 6, 1);
    faint(c, 0.7 * (1 - u), () => oval(c, foam, (grain(i + 5) - 0.5) * w * (1.2 + u * 1.6), h - 2 - u * 20, w * 0.14 + w * 0.22 * u));
  }
}
// Smoke from a chimney far away: flat, soft-edged discs in the colour of the hour.
function plume(c: Brush, t: number, ink: string, s: number, lean: number) {
  c.fillStyle = ink;
  for (let i = 0; i < 8; i++) {
    const u = loop(t * 0.075 + i / 8, 1), r = s * (0.32 + 1.5 * u);
    faint(c, 0.62 * min(1, (1 - u) * 1.5), () => oval(c, ink, lean * s * 5.4 * u ** 1.4 + 3 * sin(t + i * 2), -s * 6.4 * u, r, r * 0.86));
  }
}

const scenes: Record<GunTheme, () => Scene> = {
  // First light. The mill has been running all night with nobody in it.
  sawmill: () => ({
    sky: ['#145062', '#2f8a8c', '#8fc9a8', '#ffe0a0', '#ffb066'],
    den: 0,
    layers: [
      {
        pace: 0.06, tall: 390, fine: 1.75, shift: 250,
        draw(g) {
          for (const [x, w, h, s] of [[80, 170, 236, 3], [330, 190, 188, 11], [610, 200, 266, 23], [880, 180, 214, 37]]) peak(g, x, -84, w, h, s, '#4f979a', '#86c3ae');
          const top = roll(2.1, -124, 24);
          for (let i = 0; i < 64; i++) {
            const x = i * 16 + grain(i + 1) * 9;
            fir(g, x, top(x) + 8, 30 + grain(i + 20) * 34, '#4b8f8d', '', i);
          }
          hill(g, '#4b8f8d', top);
          haze(g, '#ffcf92', -270, -90, 'd0');
          fleck(g, '#ffffff3c', 700, -390, 5);
        },
        // Out along the ridge, something with too many legs is felling trees.
        live(c, t, pin) {
          pin(520 + ((t * 5) % 300), -96, 90, () => walker(c, t, '#5f9d95', '#7fb8a4'));
        },
      },
      {
        pace: 0.14, tall: 350, fine: 2, shift: 330,
        draw(g) {
          const top = roll(1.3, -112, 18), body = '#8a5a4c', dark = '#64413f', lit = '#c08460', roof = '#4e4650', pane = '#ffe08a';
          for (let i = 0; i < 44; i++) {
            const x = (i < 20 ? grain(i + 7) * 250 : 760 + grain(i + 7) * 260);
            fir(g, x, top(x) + 8, 58 + grain(i + 60) * 62, i % 3 ? '#3f8478' : '#4a917e', '#6fb086', i * 13);
          }
          hill(g, '#5aa084', top);
          for (const [x, h, w] of [[402, 214, 24], [438, 178, 20], [700, 236, 26]]) stack(g, x, -100, h, w, '#a56a55', '#7a4a47', '#d59a72', '#ffe8c0');
          // Saw-tooth sheds.
          put(g, 0, -100, WIDE, () => {
            cut(g, body, 'M370 20V-74H690V20Z');
            cut(g, dark, 'M620 20V-74H690V20Z');
            for (let i = 0; i < 5; i++) {
              const x = 370 + i * 64;
              poly(g, roof, x, -74, x + 46, -118, x + 64, -74);
              poly(g, pane, x + 47.6, -112, x + 62, -78, x + 50, -78);
              poly(g, '#7d6a68', x, -74, x + 46, -118, x + 49, -118, x + 7, -74);
            }
            for (let i = 0; i < 7; i++) {
              g.fillStyle = i % 3 === 1 ? dark : pane;
              g.fillRect(384 + i * 34, -56, 16, 20);
              g.fillStyle = lit;
              g.fillRect(382 + i * 34, -34, 20, 2.4);
            }
            for (let i = 0; i < 16; i++) line(g, dark, 1, 374 + i * 20, -70, 374 + i * 20, 10);
            g.fillStyle = dark;
            g.fillRect(560, -30, 44, 50);
          });
          // The flume that feeds it.
          trestle(g, 196, 372, (x) => mix(-104, -182, (x - 196) / 176), top, '#6a4640', '#d59a72');
          haze(g, '#ffc888', -200, -60, 'a0');
          fleck(g, '#ffffff30', 800, -350, 9);
        },
        live(c, t, pin) {
          pin(402, -318, 260, () => plume(c, t, '#fff0cf', 19, 0.8));
          pin(700, -340, 260, () => plume(c, t + 4, '#ffe6bd', 22, 0.8));
          // Logs going up, one every few seconds, for as long as there are trees.
          for (let i = 0; i < 3; i++) {
            const u = loop(t * 0.07 + i / 3, 1), x = mix(200, 366, u);
            pin(x, mix(-104, -182, u) - 9, 30, () => (c.rotate(-0.417), line(c, '#7a4a3c', 10, -14, 0, 14, 0), line(c, '#d99a60', 2.6, -13, -3, 13, -3), oval(c, '#f3cd8c', -15, 0, 3, 4.8)));
          }
          // The band wheel on the gable.
          pin(655, -204, 50, () => (c.rotate(t * 0.9), print(c, 'bandwheel', -32, -32, 64, 64, (g) => (oval(g, '#5a3d3f', 0, 0, 30), oval(g, '#c58a62', 0, 0, 26), oval(g, '#8a5a4c', 0, 0, 21), [0, 1, 2, 3, 4, 5].forEach((i) => at(g, 0, 0, (i * TAU) / 6, 1, 1, () => line(g, '#c58a62', 4, 0, 0, 0, -22))), oval(g, '#5a3d3f', 0, 0, 5)), 1, bricks)));
        },
      },
      {
        pace: 0.3, tall: 340, fine: 2.5, shift: 300,
        draw(g) {
          const back = roll(5.2, -86, 18), top = roll(0.4, -60, 13);
          for (let i = 0; i < 26; i++) {
            const x = i < 13 ? 10 + grain(i + 7) * 270 : 720 + grain(i + 7) * 280, h = 120 + grain(i + 60) * 130;
            fir(g, x, back(x) + 14, h, i % 3 ? '#2f7a6d' : '#3b8874', '#66ac80', i * 13);
          }
          hill(g, '#58a07c', back);
          for (const [x, s] of [[330, 1.3], [392, 1], [462, 1.5], [560, 1.1], [612, 1.4], [690, 1]]) stump(g, x, back(x) + 5, s, '#8a6650', '#6b4f48', '#f3d49a');
          woodpile(g, 520, back(520) + 6, 13, 4, '#76523f', '#efc588', '#c08a58');
          hill(g, '#4c9474', top);
          for (let i = 0; i < 7; i++) stump(g, 60 + i * 148, top(60 + i * 148) + 4, 0.9 + grain(i) * 0.5, '#6f5a49', '#55483f', '#e9c98f');
          verge(g, top, '#448a6d', 7, 15, 40);
          haze(g, '#ffdca0', -130, 30, '88');
          fleck(g, '#ffffff2a', 900, -340, 21);
        },
      },
      {
        pace: 0.55, tall: 130, fine: 2.5,
        draw(g) {
          const top = roll(2.2, -58, 8);
          for (let i = 0; i < 15; i++) if (i % 4 !== 1) bush(g, i * 68 + grain(i + 3) * 40, top(i * 68) + 2, 21 + grain(i + 70) * 13, '#3f8468', '#66aa72', i * 5);
          for (const [x, s] of [[118, 1.6], [420, 1.3], [745, 1.8]]) stump(g, x, top(x) + 5, s, '#5d4c40', '#463b37', '#dcb67c');
          hill(g, '#397c63', top);
          verge(g, top, '#367860', 5, 19, 80);
          fleck(g, '#d5ee9248', 500, -130, 31);
        },
      },
    ],
  }),
  // Noon in the gorge: red rock, white water, and a trestle with something crossing it.
  gorge: () => ({
    sky: ['#1786a4', '#4bbcc0', '#a8e2cc', '#e8f3cd', '#fdf0c0'],
    den: 540,
    layers: [
      {
        pace: 0.06, tall: 400, fine: 1.75,
        draw(g) {
          for (const [x, w, h, s] of [[60, 86, 210, 1], [250, 60, 262, 2], [470, 110, 180, 3], [700, 72, 286, 4], [910, 96, 226, 5]]) mesa(g, x, -70, w, h, s, '#e3a27c', '#f8cc9e', '#cd8370');
          hill(g, '#dfa07e', roll(1.7, -112, 20));
          haze(g, '#eef6d2', -300, -90, 'd8');
          fleck(g, '#ffffff44', 700, -400, 5);
        },
      },
      {
        pace: 0.14, tall: 400, fine: 2, shift: 70,
        draw(g) {
          for (const [x, w, h, s] of [[70, 150, 292, 11], [226, 70, 214, 12], [520, 58, 150, 13], [830, 130, 318, 14], [985, 90, 240, 15]]) mesa(g, x, -60, w, h, s, '#cf7a55', '#f0a874', '#a65647');
          const top = roll(2.8, -96, 14);
          hill(g, '#b96a50', top);
          trestle(g, 214, 712, () => -228, top, '#7d4a40', '#e0a070', 33);
          for (let i = 0; i < 30; i++) {
            const x = grain(i + 300) * WIDE;
            fir(g, x, top(x) + 6, 24 + grain(i) * 30, '#5a9a7c', '#8dc48a', i);
          }
          haze(g, '#e6f3cf', -190, -50, '9c');
          fleck(g, '#ffffff34', 800, -400, 9);
        },
        live(c, t, pin) {
          pin(120, -330, 60, () => falls(c, 30, 244, t, '#bfeae0', '#ffffff'));
          pin(866, -356, 60, () => falls(c, 38, 268, t + 2, '#bfeae0', '#ffffff'));
          // The ore train, five tubs long, one way only.
          const x = 150 + loop(t * 34, 900);
          if (x < 780) for (let i = 0; i < 5; i++) if (x - i * 25 > 206 && x - i * 25 < 722) pin(x - i * 25, -233, 30, () => tub(c, i));
        },
      },
      {
        pace: 0.3, tall: 370, fine: 2.5, shift: 120,
        draw(g) {
          for (const [x, w, h, s] of [[40, 90, 196, 21], [330, 54, 118, 22], [640, 104, 246, 23], [860, 60, 150, 24]]) {
            mesa(g, x, -44, w, h, s, '#b8623f', '#e08a56', '#8a4639');
            for (let i = 0; i < 5; i++) fir(g, x + (i - 2) * w * 0.3, -44 - h + 3, 34 + grain(s + i) * 30, '#3f8a72', '#74b67e', s + i);
          }
          const top = roll(4.1, -62, 12);
          // The outfall. It has never once stopped.
          put(g, 742, -150, 90, () => {
            cut(g, '#7a4a42', 'M-60-24H8V24H-60Z');
            cut(g, '#a86a50', 'M-60-24H8V-14H-60Z');
            cut(g, '#5a3638', 'M-72-34H-52V34H-72Z');
            cut(g, '#a86a50', 'M-72-34H-66V34H-72Z');
            for (const y of [-26, 0, 26]) oval(g, '#c98a62', -59, y, 2.6);
            cut(g, '#5a3638', 'M2-30H18V30H2Z');
            cut(g, '#c98a62', 'M2-30H7V30H2Z');
          });
          for (let i = 0; i < 16; i++) bush(g, grain(i + 500) * WIDE, top(grain(i + 500) * WIDE) + 4, 16 + grain(i + 520) * 13, '#4f9a7a', '#86c48a', i * 7);
          hill(g, '#66a67e', top);
          verge(g, top, '#5b9c77', 7, 15, 60);
          haze(g, '#eef3c4', -140, 30, '80');
          fleck(g, '#ffffff2c', 900, -370, 21);
        },
        live(c, t, pin) {
          pin(764, -140, 60, () => falls(c, 26, 82, t * 1.1, '#a9e2dc', '#ffffff'));
        },
      },
      {
        pace: 0.55, tall: 120, fine: 2.5,
        draw(g) {
          const top = roll(0.9, -56, 7);
          for (let i = 0; i < 11; i++) put(g, i * 94 + grain(i) * 40, top(i * 94) + 8, 60, () => {
            const s = 20 + grain(i + 5) * 16;
            patch(g, '#8f5546', s, s * 0.74, i * 3, true);
            at(g, -s * 0.14, -s * 0.16, 0, 0.76, 0.7, () => patch(g, '#c07a58', s, s * 0.74, i * 3, true));
          });
          hill(g, '#4c9070', top);
          verge(g, top, '#478a6b', 5, 24, 80);
          fleck(g, '#ecf0a048', 500, -120, 31);
        },
      },
    ],
  }),
  // The yard at the blue end of dusk, every lamp lit for nobody.
  railyard: () => ({
    sky: ['#0b2136', '#13445a', '#2f7f82', '#d9a868', '#ffc87c'],
    den: 300,
    layers: [
      {
        pace: 0.05, tall: 330, fine: 1.75,
        draw(g) {
          for (const [x, w, h, s] of [[140, 210, 170, 7], [470, 190, 132, 17], [800, 230, 186, 27]]) peak(g, x, -88, w, h, s, '#35767a', '#4b8f88');
          // Hills of scrap, and the jibs that pile it.
          for (const [x, w, h] of [[300, 90, 92], [640, 120, 116], [980, 80, 84]]) put(g, x, -96, w * 1.5, () => {
            cut(g, '#35767a', `M${-w} 10Q${-w * 0.5} ${-h * 0.5} 0 ${-h * 0.92}T${w} 10Z`);
            for (let i = 0; i < 34; i++) at(g, (grain(i + x) - 0.5) * 1.5 * w * (1 - i / 36), -(i / 34) * h, grain(i + 7) * 3, 1, 1, () => patch(g, i % 3 ? '#35767a' : '#478a86', 15, 7, i, true));
            line(g, '#35767a', 4, w * 0.4, 0, w * 0.4, -h - 40, -w * 0.5, -h - 74);
            line(g, '#35767a', 1.6, -w * 0.5, -h - 74, -w * 0.5, -h - 30);
          });
          hill(g, '#3a7c7e', roll(1.9, -112, 16));
          haze(g, '#ffc07c', -230, -90, 'c8');
          fleck(g, '#fff0c830', 700, -330, 5);
        },
      },
      {
        pace: 0.13, tall: 350, fine: 2,
        draw(g) {
          const top = roll(0.8, -104, 8), body = '#2f5f6c', dark = '#214753', lit = '#5a9490', pane = '#ffd276';
          hill(g, '#33666f', top);
          // Roundhouse.
          put(g, 230, -98, 190, () => {
            cut(g, body, 'M-150 10V-62Q0-98 150-62V10Z');
            cut(g, dark, 'M90 10V-74L150-62V10Z');
            cut(g, '#254c58', 'M-162-58Q0-104 162-58L150-74Q0-116-150-74Z');
            cut(g, lit, 'M-150-74Q0-116 150-74L148-77Q0-120-148-77Z');
            for (let i = 0; i < 6; i++) {
              const x = -118 + i * 44;
              glow(g, x, -14, 34, '#ffb85c66');
              cut(g, dark, `M${x - 15} 10V-30Q${x}-52 ${x + 15}-30V10Z`);
              cut(g, i % 4 === 2 ? '#2a4c58' : pane, `M${x - 11.5} 10V-28Q${x}-46 ${x + 11.5}-28V10Z`);
              line(g, dark, 2, x, -40, x, 10);
              line(g, dark, 2, x - 12, -16, x + 12, -16);
            }
          });
          // Water tower and coal drop.
          put(g, 520, -98, 70, () => {
            for (const x of [-26, -9, 9, 26]) line(g, dark, 5, x * 0.8, -96, x, 10);
            for (const y of [-64, -30]) line(g, dark, 3, -24, y, 24, y);
            line(g, dark, 2.4, -24, -30, 24, -64);
            cut(g, body, 'M-36-96V-146H36V-96Q0-86-36-96Z');
            cut(g, dark, 'M10-91V-146H36V-96Q24-92 10-91Z');
            cut(g, lit, 'M-36-96V-146H-29V-95Z');
            cut(g, dark, 'M-42-146L0-172 42-146Z');
            for (const y of [-134, -112]) line(g, dark, 2, -36, y, 36, y);
          });
          put(g, 800, -98, 100, () => {
            cut(g, body, 'M-44 10V-150H36V-176L56-162V10Z');
            cut(g, dark, 'M20 10V-150H36V-176L56-162V10Z');
            cut(g, lit, 'M-44 10V-150H-37V10Z');
            cut(g, dark, 'M-52-148H44V-160H-52Z');
            for (const [x, y] of [[-26, -130], [-4, -130], [-26, -96], [-4, -62]]) (glow(g, x + 6, y + 8, 18, '#ffb85c66'), cut(g, pane, `M${x} ${y}h12v16h-12z`));
            line(g, dark, 6, -44, -110, -112, 6);
            for (let i = 0; i < 6; i++) line(g, dark, 2.4, -54 - i * 10, -92 + i * 17, -54 - i * 10, 8);
          });
          // Poles marching off, wires sagging between.
          for (const x of [40, 296, 552, 808]) put(g, x, -92, 300, () => {
            line(g, dark, 5, 0, 10, 0, -150);
            for (const y of [-142, -126]) line(g, dark, 3.4, -18, y, 18, y);
            for (const dy of [-144, -128]) for (const dx of [-16, 16]) (g.beginPath(), g.moveTo(dx, dy), g.quadraticCurveTo(dx + 128, dy + 40, dx + 256, dy), (g.lineWidth = 1), (g.strokeStyle = dark), g.stroke());
          });
          haze(g, '#f2a865', -170, -40, '90');
          fleck(g, '#ffe8b82c', 800, -350, 9);
        },
        // The night goods, lit from inside, with nobody at the windows.
        live(c, t, pin) {
          const x = loop(t * 95, 1900) - 420;
          for (let i = 0; i < 7; i++) if (x - i * 62 > -40 && x - i * 62 < WIDE + 40) pin(x - i * 62, -86, 50, () => print(c, `goods${i ? i % 3 : 9}`, -36, -44, 72, 50, (g) => goods(g, i), 1, bricks));
          if (x < WIDE) pin(x + 14, -124, 200, () => plume(c, t * 5, '#f4d6a8', 9, -1.6));
        },
      },
      {
        pace: 0.3, tall: 290, fine: 2.5,
        draw(g) {
          const top = roll(3.3, -66, 5);
          for (const [x, kind] of [[60, 0], [200, 1], [560, 2], [702, 0], [842, 1]] as const) put(g, x, -64, 90, () => wagon(g, kind));
          hill(g, '#33616b', top);
          for (const x of [330, 470, 960]) put(g, x, -62, 160, () => {
            // Yard lamp, and the cone it throws.
            g.fillStyle = wash(g, -168, 0, '#ffdf9a8c', '#ffdf9a00');
            g.beginPath();
            g.moveTo(-8, -168);
            g.lineTo(8, -168);
            g.lineTo(58, 8);
            g.lineTo(-58, 8);
            g.fill();
            line(g, '#1d3f4b', 5, 0, 8, 0, -176);
            line(g, '#4b8286', 1.6, -1.6, 4, -1.6, -174);
            cut(g, '#1d3f4b', 'M-15-166L-6-182H6L15-166Z');
            glow(g, 0, -163, 34, '#ffe29acc');
            oval(g, '#fff6d0', 0, -164, 8, 4.4);
          });
          put(g, 400, -62, 60, () => {
            // Signal at danger. It would be.
            line(g, '#1d3f4b', 6, 0, 8, 0, -196);
            line(g, '#1d3f4b', 2.4, 10, 8, 10, -176);
            for (let i = 0; i < 9; i++) line(g, '#1d3f4b', 2, 0, -8 - i * 19, 10, -8 - i * 19);
            cut(g, '#b3533a', 'M0-190H46V-176H0Z');
            cut(g, '#f6e0b4', 'M32-190H39V-176H32Z');
            cut(g, '#1d3f4b', 'M-13-194H6V-164H-13Z');
          });
          verge(g, top, '#2e5b66', 8, 11, 60);
          haze(g, '#e39a5c', -120, 30, '78');
          fleck(g, '#ffe8b828', 900, -290, 21);
        },
        live(c, t, pin) {
          pin(396, -241, 40, () => (halo(c, '#ff8a3c', 0, 0, 20 + 3 * sin(t * 3)), oval(c, '#ffb066', 0, 0, 5), oval(c, '#fff1cf', -1, -1, 2)));
        },
      },
      {
        pace: 0.55, tall: 110, fine: 2.5,
        draw(g) {
          const top = roll(1.4, -56, 4);
          for (const x of [150, 610]) put(g, x, top(x) + 4, 60, () => {
            for (const u of [-24, 24]) (oval(g, '#21434f', u, -17, 18), oval(g, '#38646c', u, -17, 14), oval(g, '#21434f', u, -17, 9), oval(g, '#5a8a8a', u, -17, 4));
            line(g, '#21434f', 6, -24, -17, 24, -17);
          });
          for (const x of [380, 860]) put(g, x, top(x) + 4, 60, () => {
            for (let i = 0; i < 4; i++) (g.fillStyle = i % 2 ? '#3b626a' : '#2a4f5a', g.fillRect(-46 + i * 3, -7 - i * 7, 92 - i * 6, 6));
          });
          hill(g, '#28505c', top);
          verge(g, top, '#26505a', 6, 20, 80);
          haze(g, '#d98f58', -90, 40, '50');
          fleck(g, '#ffe0a030', 500, -110, 31);
        },
      },
    ],
  }),
  // Inside the works. Nobody has fed this fire in years, and it has not gone out.
  foundry: () => ({
    sky: ['#1a0f1b', '#351623', '#6d2324', '#b8431f', '#f08030'],
    den: 250,
    layers: [
      {
        pace: 0.07, tall: 440, fine: 1.75,
        draw(g) {
          footing = '#a8432a';
          g.fillStyle = wash(g, -440, 0, '#2a121e', '#5a2025', '#94392a');
          g.fillRect(-8, -440, WIDE + 16, 500);
          // Cathedral windows, and the pour going on behind them.
          for (let i = 0; i < 8; i++) put(g, 64 + i * 128, 0, 80, () => {
            glow(g, 0, -190, 128, '#ff8a3440');
            cut(g, '#ffb44e', 'M-32-90V-268Q0-316 32-268V-90Z');
            cut(g, '#ff8a34', 'M-32-90V-170Q-6-196 8-160 20-190 32-176V-90Z');
            cut(g, '#ffe7a0', 'M-24-222Q-20-262 0-280 8-250-8-226-16-206-24-222Z');
            for (const x of [-32, -11, 11, 32]) line(g, '#4a1a24', 4.4, x, -88, x, -268 - (abs(x) < 20 ? 30 : 0));
            for (const y of [-130, -170, -210, -250]) line(g, '#4a1a24', 3, -32, y, 32, y);
            cut(g, '#4a1a24', 'M-40-84V-92H40V-84Z');
          });
          for (let i = 0; i < 8; i++) put(g, i * 128, 0, 40, () => {
            cut(g, '#5a2228', 'M-13 10V-440H13V10Z');
            cut(g, '#7f3430', 'M-13 10V-440H-7V10Z');
            for (let k = 0; k < 9; k++) oval(g, '#3f1822', 5, -30 - k * 46, 2.4);
          });
          // Roof trusses.
          for (let i = 0; i < 16; i++) put(g, i * 64, -352, 80, () => (line(g, '#3a1521', 6, 0, 0, 64, 0), line(g, '#3a1521', 6, 0, -44, 64, -44), line(g, '#3a1521', 4, 0, 0, 32, -44, 64, 0)));
          haze(g, '#ff9a44', -240, -40, '88');
          fleck(g, '#ffd08a34', 700, -440, 5);
        },
      },
      {
        pace: 0.16, tall: 440, fine: 2,
        draw(g) {
          const top = roll(1.1, -92, 6), body = '#6a2a2c', dark = '#4a1c26', lit = '#a14c36';
          footing = '#5d2529';
          for (const [x, s] of [[150, 1], [560, 1.24], [880, 0.92]]) put(g, x, -84, 170 * s, () => {
            // Blast furnace: a pot-bellied thing with its mouth open.
            g.scale(s, s);
            for (const [d, w] of [['M-56-150Q-120-160-116-210V-360', 26], ['M50-176Q104-190 98-250V-360', 22]] as const) for (const [k, ink] of [[w, dark], [w * 0.7, body], [w * 0.2, lit]] as const) (g.lineWidth = k, g.strokeStyle = ink, g.stroke(shape(d)));
            cut(g, body, 'M-54 14L-70-60Q-78-110-52-150L-34-214H34L52-150Q78-110 70-60L54 14Z');
            cut(g, dark, 'M14 14L20-214H34L52-150Q78-110 70-60L54 14Z');
            cut(g, lit, 'M-54 14L-70-60Q-78-110-52-150L-34-214H-25L-42-148Q-66-108-58-60L-44 14Z');
            for (const [y, w] of [[-60, 72], [-112, 70], [-152, 54], [-206, 38]]) (cut(g, dark, `M${-w} ${y}H${w}V${y + 8}H${-w}Z`), cut(g, lit, `M${-w} ${y}H${w * 0.3}V${y + 2.4}H${-w}Z`));
            glow(g, 0, -18, 78, '#ff8a2c99');
            cut(g, '#3a121c', 'M-30 14V-24Q0-60 30-24V14Z');
            cut(g, '#ff8a2c', 'M-24 14V-20Q0-50 24-20V14Z');
            cut(g, '#ffd566', 'M-15 14V-10Q0-32 15-10V14Z');
            cut(g, '#fff6cc', 'M-7 14V2Q0-10 7 2V14Z');
          });
          for (const x of [330, 730]) put(g, x, 0, 50, () => (cut(g, dark, 'M-15 10V-440H15V10Z'), cut(g, lit, 'M-15 10V-440H-9V10Z'), line(g, body, 4, -12, -100, 12, -140, -12, -180, 12, -220, -12, -260, 12, -300)));
          hill(g, '#5d2529', top);
          haze(g, '#ff7e30', -190, -30, '80');
          fleck(g, '#ffd08a2c', 800, -440, 9);
        },
        live(c, t, pin) {
          // Trains of wheels that drive nothing any more.
          for (const [x, y, r, w, n] of [[330, -252, 56, 0.24, 16], [404, -204, 33, -0.41, 10], [730, -268, 46, -0.3, 14]])
            pin(x, y, 70, () => (c.rotate(t * w), print(c, `farcog${r}`, -r - 2, -r - 2, r * 2 + 4, r * 2 + 4, (g) => (cog(g, r, n, '#8a3c30', '#4a1c26'), (g.globalCompositeOperation = 'source-atop'), oval(g, '#c2603a55', -r * 0.3, -r * 0.4, r * 0.8)), 1, bricks)));
          // A ladle tips, slowly, over a mould that is always full.
          pin(404, -330, 90, () => {
            const u = loop(t * 0.11, 1), tip = clamp(sin(u * PI) * 1.6 - 0.3);
            line(c, '#3a1521', 3.4, 0, -120, 0, 0);
            if (tip > 0.45) {
              const k = clamp((tip - 0.45) * 3), a = tip * 0.9, lx = cos(a) * 33 + 3, ly = sin(a) * 33;
              halo(c, '#ff9a34', 36, 96, 96 * k);
              for (const [w, ink] of [[13, '#ff7a1f'], [8, '#ffc23c'], [3.4, '#fff6cc']] as const) line(c, ink, w * k, lx, ly, lx + 5, ly + 14, lx + 6, 228);
            }
            c.rotate(tip * 0.9);
            print(c, 'ladle', -38, -14, 82, 66, (g) => {
              cut(g, '#4a1c26', 'M-32 0H32L26 40Q0 52-26 40Z');
              cut(g, '#8a3c30', 'M-32 0H-22L-18 42Q-24 42-26 40Z');
              cut(g, '#ff9a34', 'M-28-2H36L30 5H-28Z');
              cut(g, '#fff0b0', 'M-16-1H30L27 2H-16Z');
              cut(g, '#3a1521', 'M-36-6H-28V6H-36ZM28 6H34V12H28Z');
            }, 1, bricks);
          });
        },
      },
      {
        pace: 0.32, tall: 440, fine: 2.5,
        draw(g) {
          const top = roll(3.3, -66, 5), ink = '#481c28', lit = '#8c3c34', dark = '#33131f';
          footing = '#562330';
          for (const x of [90, 610]) put(g, x, 0, 60, () => {
            cut(g, ink, 'M-22 10V-440H22V10Z');
            cut(g, dark, 'M8 10V-440H22V10Z');
            cut(g, lit, 'M-22 10V-440H-15V10Z');
            for (let k = 0; k < 11; k++) for (const u of [-9, 12]) (oval(g, dark, u + 1, -20 - k * 38, 3.4), oval(g, lit, u, -21 - k * 38, 2.6));
          });
          // Catwalk.
          put(g, 0, -232, WIDE, () => {
            for (const [a, b] of [[90, 610]]) {
              g.fillStyle = ink;
              g.fillRect(a, 0, b - a, 9);
              g.fillStyle = '#b8583c';
              g.fillRect(a, 0, b - a, 2.4);
              for (let x = a; x <= b; x += 26) line(g, ink, 2.6, x, 0, x, -30);
              line(g, ink, 3.4, a, -30, b, -30);
              line(g, ink, 2, a, -15, b, -15);
              for (let x = a + 13; x < b; x += 52) line(g, dark, 3, x, 9, x + 13, 26, x + 26, 9);
            }
          });
          // Pipe run with a wheel valve.
          for (const [y, w] of [[-122, 16], [-98, 9]]) put(g, 0, y, WIDE, () => {
            g.fillStyle = ink;
            g.fillRect(630, -w / 2, 460, w);
            g.fillStyle = lit;
            g.fillRect(630, -w / 2, 460, w * 0.24);
            for (let x = 660; x < 1090; x += 92) (g.fillStyle = dark, g.fillRect(x, -w / 2 - 3, 9, w + 6));
          });
          put(g, 800, -122, 40, () => (line(g, dark, 5, 0, 0, 0, -20), oval(g, dark, 0, -24, 17, 17), oval(g, '#c2603a', 0, -24, 14, 14), oval(g, ink, 0, -24, 9.6, 9.6), line(g, '#c2603a', 4, -12, -24, 12, -24), line(g, '#c2603a', 4, 0, -36, 0, -12)));
          hill(g, '#562330', top);
          for (let i = 0; i < 9; i++) put(g, 330 + (i % 5) * 27 + (i > 4 ? 14 : 0), -64 - (i > 4 ? 15 : 0), 20, () => (cut(g, '#c24a20', 'M-13 2L-10-11H10L13 2Z'), cut(g, '#ffb03e', 'M-10-11H10L11-7H-11Z')));
          haze(g, '#ff6e2a', -150, 40, '70');
          fleck(g, '#ffd08a28', 900, -440, 21);
        },
        live(c, t, pin) {
          // Chains over the bay, never quite still.
          for (const [x, h, k] of [[230, 128, 0], [470, 170, 1], [940, 150, 2]]) pin(x, -440, 60, () => {
            c.rotate(0.05 * sin(t * 0.9 + k * 2));
            c.save();
            c.lineCap = 'butt';
            c.setLineDash([7, 4]);
            line(c, '#33131f', 5, 0, 0, 0, h);
            c.restore();
            c.lineWidth = 6;
            c.strokeStyle = '#33131f';
            c.beginPath();
            c.arc(0, h + 11, 10, -PI / 2, PI * 0.86);
            c.stroke();
          });
        },
      },
      {
        pace: 0.55, tall: 110, fine: 2.5,
        draw(g) {
          const top = roll(1.4, -56, 3);
          for (const [x, s] of [[130, 1], [520, 1.2], [850, 1]]) put(g, x, top(x) + 4, 70, () => {
            g.scale(s, s);
            cut(g, '#3d1824', 'M-40-34H26Q44-32 48-22 28-16 14-14L18 4H-20L-14-14Q-34-18-40-34Z');
            cut(g, '#8c3c34', 'M-40-34H26Q34-33 38-30H-38Z');
          });
          for (const x of [320, 690]) put(g, x, top(x) + 4, 60, () => (cog(g, 28, 11, '#3d1824', '#562330'), cut(g, '#3d1824', 'M22 4V-26H56V4Z'), cut(g, '#8c3c34', 'M22-26H56V-22H22Z')));
          hill(g, '#451b27', top);
          haze(g, '#ff6e2a', -80, 60, '58');
          fleck(g, '#ffd08a30', 500, -110, 31);
        },
      },
    ],
  }),
  // The top of the ridge, the worst of the weather, and the thing that started it.
  storm: () => ({
    sky: ['#0c1b28', '#1a3a47', '#3a6d6c', '#8faa88', '#e0cf86'],
    den: 760,
    layers: [
      {
        pace: 0.05, tall: 430, fine: 1.75, shift: 430,
        draw(g) {
          for (const [x, w, h, s] of [[90, 190, 214, 7], [350, 170, 160, 17], [900, 220, 236, 27]]) peak(g, x, -84, w, h, s, '#3b6a70', '#5c9088');
          const top = roll(2.4, -110, 18);
          hill(g, '#40717a', top);
          haze(g, '#b9c48e', -240, -90, 'b8');
          citadel(g, 620, -92);
          haze(g, '#b9c48e', -170, -70, '78');
          fleck(g, '#ffffff2c', 700, -430, 5);
        },
        live(c, t, pin) {
          pin(620, -321, 520, () => {
            // The works lamp, sweeping for her.
            for (const [w, s] of [[0.31, 1], [-0.23, 2]]) at(c, 0, 0, PI / 2 + 0.95 * sin(t * w + s), 1, 1, () => {
              c.fillStyle = '#ffd9a0';
              faint(c, 0.17, () => poly(c, '#ffe7b4', 0, -4, 470, -52, 470, 52, 0, 4));
              faint(c, 0.17, () => poly(c, '#ffe7b4', 0, -2, 470, -24, 470, 24, 0, 2));
            });
            halo(c, '#ffb24e', 0, 0, 40 + 5 * sin(t * 2.4));
            oval(c, '#ffc46a', 0, 0, 9);
            oval(c, '#fff3d0', 0, 0, 5);
            for (const y of [-5, 0, 5]) line(c, '#33565e', 1.6, -10, y, 10, y);
          });
          pin(592, -318, 240, () => plume(c, t * 2, '#4c6a68', 20, -1.6));
        },
      },
      {
        pace: 0.15, tall: 340, fine: 2, shift: 120,
        draw(g) {
          const top = roll(0.8, -98, 22), ink = '#2f5a61', lit = '#4f8580';
          for (let i = 0; i < 34; i++) {
            const x = grain(i + 7) * WIDE, h = 52 + grain(i + 60) * 74;
            if (i % 3) fir(g, x, top(x) + 8, h, ink, lit, i * 13, 0.2 + 0.1 * grain(i));
            else put(g, x, top(x) + 6, h, () => {
              // Snags.
              line(g, ink, 5, 0, 4, -h * 0.1, -h * 0.5, -h * 0.26, -h);
              line(g, ink, 2.6, -h * 0.1, -h * 0.5, -h * 0.34, -h * 0.66);
              line(g, ink, 2.6, -h * 0.17, -h * 0.72, h * 0.03, -h * 0.9);
            });
          }
          hill(g, '#386770', top);
          for (const [x, h, a] of [[250, 210, 0], [560, 190, 0.05], [870, 220, -0.03]]) put(g, x, top(x) + 6, 340, () => {
            g.rotate(a);
            line(g, '#27505a', 4, -24, 6, -5, -h);
            line(g, '#27505a', 4, 24, 6, 5, -h);
            for (let k = 0; k < 6; k++) {
              const u = k / 6, v = (k + 1) / 6, wa = mix(24, 5, u), wb = mix(24, 5, v);
              line(g, '#27505a', 2, -wa, -h * u, wb, -h * v);
              line(g, '#27505a', 2, wa, -h * u, -wb, -h * v);
            }
            for (const y of [h * 0.94, h * 0.76]) line(g, '#27505a', 4, -34, -y, 34, -y);
            for (const s of [-34, 34]) (g.beginPath(), g.moveTo(s, -h * 0.94), g.quadraticCurveTo(s + 150, -h * 0.6, s + 312, -h * 0.96), (g.lineWidth = 1.3), (g.strokeStyle = '#27505a'), g.stroke());
          });
          haze(g, '#a9bd90', -170, -30, '8c');
          fleck(g, '#ffffff28', 800, -340, 9);
        },
      },
      {
        pace: 0.3, tall: 300, fine: 2.5, shift: 300,
        draw(g) {
          const top = roll(4.4, -62, 13), ink = '#2a545c', lit = '#4d847c';
          for (let i = 0; i < 17; i++) {
            const x = i < 9 ? grain(i + 17) * 300 : 640 + grain(i + 17) * 330;
            fir(g, x, top(x) + 10, 110 + grain(i + 60) * 110, i % 2 ? ink : '#31606a', lit, i * 17, 0.24 + 0.08 * grain(i));
          }
          // One of theirs, and what she did to it.
          put(g, 470, top(470) + 14, 160, () => {
            g.rotate(-0.13);
            cut(g, '#27474f', 'M-104 6L-92-58Q-70-96-20-98 44-98 66-58L78 6Z');
            cut(g, '#4d7a78', 'M-92-58Q-70-96-20-98 0-98 16-94-40-90-66-60-78-40-82 6H-104Z');
            for (const x of [-60, -26, 8]) line(g, '#1f3b44', 3, x, -90 + abs(x + 26) * 0.14, x - 6, 4);
            oval(g, '#1f3b44', 40, -48, 21);
            oval(g, '#5a8a86', 40, -48, 15);
            oval(g, '#1f3b44', 40, -48, 11);
            line(g, '#1f3b44', 9, -84, -40, -128, -58, -142, -18);
            for (const q of [-1, 1]) (g.beginPath(), g.arc(-144 + q * 7, 0, 13, q > 0 ? -1.9 : -1.2 - PI * 0.9, q > 0 ? 1.1 : -1.2), (g.lineWidth = 6), (g.strokeStyle = '#1f3b44'), g.stroke());
            for (const [x, h] of [[-20, 18], [-6, 26], [6, 16]]) cut(g, '#6fa67c', `M${x} -96q-3 ${-h * 0.6} -9 ${-h} q11 ${h * 0.3} 12 ${h}Z`);
          });
          hill(g, '#3b6a6c', top);
          verge(g, top, '#356366', 6, 20, 40, 0.9);
          haze(g, '#a3bd92', -120, 40, '70');
          fleck(g, '#ffffff26', 900, -300, 21);
        },
      },
      {
        pace: 0.55, tall: 120, fine: 2.5,
        draw(g) {
          const top = roll(2.2, -55, 6);
          for (let i = 0; i < 12; i++) put(g, i * 88 + grain(i) * 40, top(i * 88) + 8, 60, () => {
            const s = 18 + grain(i + 5) * 17;
            g.rotate(-0.3);
            patch(g, '#264852', s, s * 0.7, i * 3, true);
            at(g, -s * 0.12, -s * 0.16, 0, 0.78, 0.66, () => patch(g, '#4a7a7a', s, s * 0.7, i * 3, true));
          });
          hill(g, '#2f5a5f', top);
          verge(g, top, '#2c565b', 4.4, 25, 80, 1);
          fleck(g, '#dff0bd38', 500, -120, 31);
        },
      },
    ],
  }),
};

// Flat-topped rock, bedded in bands.
function mesa(g: Brush, x: number, y: number, w: number, h: number, seed: number, body: string, lit: string, dark: string) {
  put(g, x, y, w * 1.5, () => {
    const L: number[] = [], R: number[] = [], n = 9;
    for (let i = 0; i <= n; i++) {
      const u = i / n, step = floor(u * 4) / 4;
      L.push(-w * (0.7 + 0.42 * step + 0.05 * (grain(seed + i) - 0.5)), -h * (1 - u));
      R.unshift(w * (0.68 + 0.44 * step + 0.05 * (grain(seed + i + 30) - 0.5)), -h * (1 - u));
    }
    const turn: number[] = [];
    for (let i = 0; i < R.length; i += 2) turn.push(R[i], R[i + 1]);
    poly(g, body, ...L, 0, 80, ...turn);
    g.save();
    g.clip();
    // Sunny side, shaded side, beds across both.
    poly(g, lit, -w * 1.5, -h, -w * 0.18, -h, -w * 0.34, -h * 0.6, -w * 0.2, -h * 0.3, -w * 0.4, 80, -w * 1.5, 80);
    poly(g, dark, w * 1.5, -h, w * 0.3, -h, w * 0.42, -h * 0.7, w * 0.26, -h * 0.4, w * 0.5, 80, w * 1.5, 80);
    for (let i = 1; i < 9; i++) {
      const v = -h * (1 - i / 9) + (grain(seed + i + 60) - 0.5) * 8;
      g.globalAlpha = 0.5;
      line(g, i % 3 ? dark : lit, i % 3 ? 2 : 3.6, -w * 1.2, v, -w * 0.3, v + 3, w * 0.3, v - 2, w * 1.2, v + 2);
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) {
      const u = (grain(seed + i + 80) - 0.5) * w * 1.5, v = -h * grain(seed + i + 90);
      line(g, dark, 2, u, v, u + 3, v + h * 0.12, u - 2, v + h * 0.2);
    }
    g.restore();
    line(g, lit, 4, L[0] + 2, -h + 1, w * 0.3, -h + 1);
  });
}
// Three-legged feller, seen miles off through the haze.
function walker(c: Brush, t: number, ink: string, lit: string) {
  const bob = 3 * abs(sin(t * 0.8));
  for (let i = 0; i < 3; i++) {
    const f = t * 0.8 + (i * TAU) / 3, x = -26 + i * 26 + 13 * cos(f), y = 34 - max(0, -sin(f)) * 13, kx = (x - 8 + i * 8) / 1.5 + (i - 1) * 24;
    line(c, ink, 6, -8 + i * 8, -92 - bob, kx, -48 - bob * 0.6, x, y);
    line(c, ink, 9, x - 5, y, x + 6, y);
  }
  at(c, 0, -bob, 0, 1, 1, () => {
    print(c, 'walker', -62, -138, 124, 60, (g) => {
      cut(g, ink, 'M-30-90L-36-116-22-132H18L36-116 30-90Z');
      cut(g, lit, 'M-30-90L-36-116-22-132H-10L-24-114-18-90Z');
      cut(g, ink, 'M-24-132H-16V-138H-24ZM-10-132H-3V-136H-10Z');
      line(g, ink, 5, 26, -108, 48, -118, 54, -98);
    }, 1, bricks);
    at(c, 54, -96, t * 2.4, 1, 1, () => cog(c, 13, 9, ink, lit));
    oval(c, '#ffd9a0', 21, -112, 7);
    oval(c, '#ffb45c', 21, -112, 4.4);
  });
}
function tub(c: Brush, i: number) {
  print(c, i ? 'tub' : 'mule', -14, -24, 28, 28, (g) => {
    if (i) (cut(g, '#d9b06a', 'M-9-12Q0-20 9-12Z'), cut(g, '#7d4a40', 'M-11-13H11L8 0H-8Z'), cut(g, '#c9805a', 'M-11-13H11L10.4-10H-10.4Z'));
    else (cut(g, '#5a3638', 'M-11 0V-10H2V-20H11V0Z'), cut(g, '#ffd98a', 'M4-17H9V-11H4Z'), cut(g, '#5a3638', 'M-8-10V-18H-4V-10Z'));
    for (const x of [-6, 6]) (oval(g, '#5a3638', x, 0, 3.6), oval(g, '#e0a070', x, 0, 1.4));
  }, 1, bricks);
}
function goods(g: Brush, i: number) {
  const ink = '#1f434f', lit = '#4f8784', pane = '#ffe09a';
  if (!i) {
    cut(g, ink, 'M-30-6V-34H-8V-26H14V-36H20V-26Q30-26 30-12V-6Z');
    cut(g, pane, 'M-26-30H-14V-20H-26Z');
    cut(g, lit, 'M-8-26H26V-23H-8Z');
    cut(g, '#ffe7b4', 'M30-20L36-24V-10L30-14Z');
  } else {
    const h = [30, 20, 34][i % 3];
    cut(g, ink, `M-28-6V${-h}H28V-6Z`);
    cut(g, lit, `M-28 ${-h}H28V${-h + 3}H-28Z`);
    if (i % 3 !== 1) for (let k = 0; k < 4; k++) cut(g, pane, `M${-23 + k * 12.4} ${-h + 7}h7.6v8h-7.6z`);
    else for (let k = 0; k < 5; k++) oval(g, ink, -22 + k * 11, -h, 8, 6);
    line(g, ink, 3, 28, -9, 34, -9);
  }
  for (const x of [-19, -8, 8, 19]) (oval(g, ink, x, -3, 5), oval(g, lit, x, -3, 2));
}
function wagon(g: Brush, kind: 0 | 1 | 2) {
  const wall = ['#8a5048', '#3a7478', '#4d5f68'][kind], lit = ['#c07a5c', '#66a49c', '#86a09c'][kind], dark = ['#633c40', '#28545c', '#36464f'][kind];
  line(g, '#1d3f4b', 5, -72, -16, 72, -16);
  for (const x of [-46, -26, 26, 46]) (oval(g, '#1d3f4b', x, -8, 10), oval(g, '#5a8a8a', x, -8, 4.4));
  if (kind === 2) {
    // Tank car.
    cut(g, wall, 'M-58-22Q-68-22-68-42T-58-62H58Q68-62 68-42T58-22Z');
    cut(g, lit, 'M-60-56Q0-62 60-56L58-50Q0-54-58-50Z');
    cut(g, dark, 'M-64-32Q0-26 64-32L58-22H-58Z');
    cut(g, wall, 'M-12-62V-72H12V-62Z');
    for (const x of [-34, 34]) line(g, dark, 3, x, -62, x, -22);
    line(g, dark, 2, -58, -70, -14, -70);
  } else {
    cut(g, wall, 'M-66-20V-84H66V-20Z');
    cut(g, lit, 'M-70-88H70V-81H-70Z');
    cut(g, dark, 'M-66-20V-28H66V-20Z');
    for (let i = 0; i < 9; i++) line(g, dark, 1.4, -58 + i * 14.5, -80, -58 + i * 14.5, -29);
    cut(g, dark, 'M-19-80H19V-26H-19Z');
    cut(g, wall, 'M-15-76H15V-30H-15Z');
    line(g, dark, 3, -14, -74, 14, -32);
    if (kind === 1) cut(g, '#f0dcae', 'M34-68L44-50H39L48-38H37V-32H31V-38H20L29-50H24Z');
    else for (const y of [-62, -54, -46]) line(g, '#e6c49a', 3, 28, y, 28 + 22 - (y + 62), y);
  }
}
// Where they come from: a tower of boilers and hoppers with one lamp at the top.
function citadel(g: Brush, x: number, y: number) {
  const ink = '#33565e', dark = '#26444d', lit = '#6a9288', fire = '#ffae52';
  put(g, x, y, 200, () => {
    g.scale(0.78, 0.78);
    cut(g, ink, 'M-120 20L-96-70-70-78-66-150-44-158-40-226-24-236-22-284H22L26-232 46-222 50-140 74-130 82-60 112-48 128 20Z');
    cut(g, dark, 'M20 20L24-60 12-140 18-230 10-284H22L26-232 46-222 50-140 74-130 82-60 112-48 128 20Z');
    cut(g, lit, 'M-120 20L-96-70-70-78-66-150-44-158-40-226-24-236-22-284H-14L-16-230-30-220-34-150-54-142-58-68-84-60-104 20Z');
    // Head and its socket.
    cut(g, ink, 'M-34-280L-26-316H26L34-280Z');
    cut(g, dark, 'M8-316H26L34-280H8Z');
    oval(g, dark, 0, -294, 17, 17);
    for (const [u, h] of [[-36, 40], [-52, 26]]) (cut(g, ink, `M${u - 6} -220V${-250 - h}H${u + 6}V-220Z`), cut(g, dark, `M${u - 9} ${-250 - h}h18v6h-18z`));
    // Jibs, ducts, wheels stuck in its sides.
    line(g, ink, 6, 44, -200, 108, -246);
    line(g, ink, 2, 108, -246, 108, -186);
    cut(g, ink, 'M102-188H114L110-176H106Z');
    at(g, -84, -96, 0.2, 1, 1, () => cog(g, 25, 11, ink, dark));
    at(g, 78, -116, 0.4, 1, 1, () => cog(g, 19, 9, ink, dark));
    for (const [d, w] of [['M52-60Q86-76 84-150', 9], ['M-46-90Q-92-130-86-180', 8]] as const) (g.lineWidth = w, g.strokeStyle = ink, g.stroke(shape(d)));
    for (const [u, v, w, h] of [[-18, -254, 7, 11], [4, -254, 7, 11], [-30, -196, 9, 14], [-8, -196, 9, 14], [18, -196, 8, 14], [-44, -120, 10, 16], [-18, -120, 10, 16], [10, -120, 10, 16], [-70, -44, 12, 18], [-34, -44, 12, 18], [4, -44, 12, 18], [46, -44, 12, 18]]) (glow(g, u + w / 2, v + h / 2, w * 2, fire + '66'), cut(g, fire, `M${u} ${v}h${w}v${h}h${-w}z`));
    for (const v of [-232, -152, -74]) line(g, dark, 3, -66 + (v + 74) * -0.2, v, 60 + (v + 74) * 0.18, v + 6);
  });
}

// ── Underneath ──────────────────────────────────────────────────────────────
// Thumbs rest here on a phone, so it is quiet and dark. Badgers dig: this is hers, all of it,
// and it runs round whatever the machines left buried. Only the foundry has other plumbing.

const DEEP = 340;
function under(g: Brush, theme: GunTheme) {
  const p = lands[theme], black = '#0a0a12', top = mixInk(p.dark, p.deep, 0.6), low = mixInk(p.deep, black, 0.45);
  g.fillStyle = wash(g, 0, DEEP, top, p.deep, low);
  g.fillRect(0, 0, WIDE, DEEP);
  const seam = mixInk(p.dark, p.deep, 0.35), pale = mixInk(p.soil, p.deep, 0.46), hard = p.make !== 'earth';
  for (let i = 0; i < 26; i++) put(g, grain(i + 1000) * WIDE, 14 + grain(i + 1040) * (DEEP - 40), 110, () => faint(g, 0.5, () => patch(g, i % 2 ? seam : low, 34 + grain(i + 1060) * 58, 5 + grain(i + 1080) * 8, i, hard)));
  for (let i = 0; i < 40; i++) put(g, grain(i + 1100) * WIDE, 8 + grain(i + 1150) * (DEEP - 20), 20, () => {
    const s = 2.5 + grain(i + 1200) * 6;
    g.rotate(grain(i) - 0.5);
    patch(g, low, s * 1.2, s * 0.9, i, hard);
    patch(g, i % 3 ? seam : pale, s, s * 0.7, i, hard);
  });
  const rust = mixInk('#a85a38', p.deep, 0.5), rustDark = mixInk('#6b3a34', p.deep, 0.5), rustLight = mixInk('#d98a52', p.deep, 0.44);
  const lamp = '#ffc765', linen = mixInk('#f7e6c4', p.deep, 0.18), wood = mixInk('#a9673a', p.deep, 0.2), woodDark = mixInk('#6a3d2c', p.deep, 0.3), woodLight = mixInk('#dc9c58', p.deep, 0.22);
  const green = mixInk('#1f8d70', p.deep, 0.2), red = mixInk('#d4523a', p.deep, 0.16), rim = mixInk(p.deep, black, 0.34);
  const pipe = (ink: string, dark: string, light: string, w: number, d: string) => {
    const s = shape(d);
    for (const [k, i] of [[w + 5, rim], [w, dark], [w * 0.68, ink], [w * 0.16, light]] as const) (g.lineWidth = k, g.strokeStyle = i, g.stroke(s));
  };
  if (theme === 'foundry') {
    // Ducts, pistons, and a channel of metal still on the move.
    pipe(rust, rustDark, rustLight, 34, 'M-20 64H240Q276 64 276 100V200Q276 236 312 236H640');
    pipe(mixInk('#7d6470', p.deep, 0.3), mixInk('#4b3845', p.deep, 0.4), mixInk('#b39a94', p.deep, 0.3), 24, 'M1044 64H880Q846 64 846 98V250Q846 284 812 284H-20');
    pipe(rust, rustDark, rustLight, 16, 'M430-10V150Q430 176 456 176H700Q726 176 726 150V-10');
    for (const [x, y] of [[120, 64], [276, 150], [420, 236], [560, 236], [940, 64], [846, 180], [600, 284], [200, 284], [560, 176]]) {
      const up = [276, 846].includes(x);
      g.fillStyle = rim;
      up ? g.fillRect(x - 24, y - 7, 48, 14) : g.fillRect(x - 7, y - 24, 14, 48);
      g.fillStyle = rustDark;
      up ? g.fillRect(x - 21, y - 4, 42, 8) : g.fillRect(x - 4, y - 21, 8, 42);
    }
    put(g, 566, 104, 90, () => {
      glow(g, 0, 0, 110, '#ff8a2c55');
      oval(g, rim, 0, 0, 54);
      oval(g, rustDark, 0, 0, 48);
      oval(g, '#7a2418', 0, 0, 37);
      oval(g, '#e8622a', 0, 3, 32, 30);
      oval(g, '#ffb03e', -2, 9, 22, 18);
      for (let i = -2; i < 3; i++) line(g, rim, 5, i * 14, -36, i * 14, 36);
    });
    for (const [x, y, r] of [[92, 170, 46], [160, 210, 28], [980, 190, 52], [700, 250, 26]]) put(g, x, y, r + 8, () => (cog(g, r + 3, 12, rim, rim), cog(g, r, 12, rustDark, p.deep)));
    for (const [x, y] of [[360, 100], [772, 196]]) put(g, x, y, 40, () => (oval(g, rim, 0, 0, 21), oval(g, linen, 0, 0, 17), line(g, red, 3, 0, 0, 9, -10), oval(g, rim, 0, 0, 3), [0, 1, 2, 3, 4].forEach((i) => at(g, 0, 0, -1.3 + i * 0.65, 1, 1, () => line(g, rim, 1.6, 0, -15, 0, -11)))));
  } else {
    // Old iron, gone to rust in the dark.
    put(g, 470, 262, 110, () => {
      g.rotate(-0.2);
      cut(g, rim, 'M-96 32V-28Q-96-38-84-38H70Q92-34 94 0T70 38H-84Q-96 38-96 32Z');
      cut(g, rustDark, 'M-91 28V-26Q-90-33-82-33H68Q88-28 89 0T68 33H-82Q-90 33-91 28Z');
      cut(g, rust, 'M-91 6V-26Q-90-33-82-33H68Q84-28 88-8 0 6-91 6Z');
      for (const x of [-60, -18, 24]) line(g, rustDark, 4, x, -33, x, 33);
      oval(g, rim, 76, 0, 9, 22);
      cut(g, rim, 'M-44-36V-58H-26V-36Z');
    });
    for (const [x, y, r, n] of [[250, 250, 40, 13], [300, 206, 22, 9], [900, 268, 34, 12]]) put(g, x, y, r + 8, () => (cog(g, r + 3, n, rim, rim), at(g, 0, 0, 0.2, 1, 1, () => cog(g, r, n, rustDark, p.deep))));
    if (theme === 'railyard') pipe(rust, rustDark, rustLight, 26, 'M-20 292H150Q184 292 184 262V240');
    // Roots.
    for (const [x, h, s] of [[52, 120, 1], [250, 84, -1], [452, 128, 1], [668, 96, -1], [842, 126, 1], [1002, 70, -1]]) put(g, x, 0, 80, () => {
      for (const [dx, k, w] of [[0, 1, 7], [16 * s, 0.62, 4], [-14 * s, 0.5, 3.4]]) (g.beginPath(), g.moveTo(dx * 0.4, -4), g.bezierCurveTo(dx, h * k * 0.3, dx + 24 * s, h * k * 0.5, dx + 8 * s, h * k), (g.lineWidth = w), (g.strokeStyle = pale), g.stroke());
    });
    const den = mixInk(mixInk(p.soil, '#d98a45', 0.42), p.deep, 0.34), denLow = mixInk(den, p.deep, 0.46);
    for (const [a, b, u, v] of [[126, 122, 372, 128], [372, 128, 640, 120], [640, 120, 846, 176], [846, 176, 1150, 122]]) for (const off of [0, -WIDE]) for (const [w, ink] of [[36, rim], [28, denLow]] as const) {
      g.beginPath();
      g.moveTo(a + off, b + 16);
      g.bezierCurveTo(mix(a, u, 0.4) + off, b + 40, mix(a, u, 0.6) + off, v + 30, u + off, v + 16);
      g.lineWidth = w;
      g.strokeStyle = ink;
      g.stroke();
    }
    const room = (x: number, y: number, w: number, h: number, seed: number, draw: () => void) => put(g, x, y, w + 30, () => {
      const trace = (fat: number) => {
        g.beginPath();
        g.moveTo(-w - fat, h + fat);
        g.bezierCurveTo(-w * 1.12 - fat, -h * 0.4, -w * 0.7, -h - fat - grain(seed) * 8, -w * 0.1, -h - fat);
        g.bezierCurveTo(w * 0.6, -h * 1.1 - fat, w * 1.14 + fat, -h * 0.4, w + fat, h + fat);
        g.quadraticCurveTo(0, h + 7 + fat, -w - fat, h + fat);
        g.closePath();
      };
      trace(6);
      g.fillStyle = rim;
      g.fill();
      trace(0);
      g.fillStyle = den;
      g.fill();
      g.save();
      g.clip();
      for (let i = 0; i < 12; i++) line(g, denLow, 1.6, -w + grain(seed + i) * w * 2, -h + grain(seed + i + 30) * h * 1.5, -w + grain(seed + i) * w * 2 + 9, -h + grain(seed + i + 30) * h * 1.5 + 4);
      g.fillStyle = denLow;
      g.beginPath();
      g.ellipse(0, h + 5, w * 1.2, 13, 0, 0, TAU);
      g.fill();
      draw();
      g.restore();
    });
    const lantern = (x: number, y: number) => {
      line(g, rim, 1.4, x, y - 24, x, y);
      glow(g, x, y + 7, 54, lamp + '66');
      cut(g, woodDark, `M${x - 6} ${y}L${x} ${y - 5} ${x + 6} ${y}ZM${x - 6} ${y + 14}H${x + 6}V${y + 16.5}H${x - 6}Z`);
      cut(g, lamp, `M${x - 4.6} ${y}H${x + 4.6}L${x + 6} ${y + 14}H${x - 6}Z`);
      cut(g, '#fff4c4', `M${x - 2} ${y + 3}H${x + 2}L${x + 2.6} ${y + 11}H${x - 2.6}Z`);
    };
    // Her bunk. The cub is supposed to be asleep.
    room(126, 116, 82, 42, 3, () => {
      lantern(28, -26);
      cut(g, woodDark, 'M-68 44V4H-62V28H18V12H24V44H18V36H-62V44Z');
      cut(g, linen, 'M-62 28V15Q-52 9-40 15V28Z');
      cut(g, linen, 'M-54 18Q-54 0-38-1-22 0-19 13-24 20-32 20Z');
      cut(g, '#241c28', 'M-50 6Q-38 1-20 12-34 14-50 12Z');
      oval(g, '#241c28', -50, 1, 4.6);
      oval(g, '#241c28', -18, 14, 3);
      line(g, linen, 1.6, -36, 8, -32, 10, -28, 8.6);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) cut(g, [red, linen, green, lamp][(i + j * 2) % 4], `M${-34 + i * 10} ${16 + j * 10}h10v10h-10z`);
      // Hat on its peg.
      line(g, woodDark, 3, 54, -20, 60, -20);
      cut(g, woodLight, 'M36-10Q56-18 78-10L76-6Q56-12 38-6ZM46-13Q46-30 57-31 68-30 68-13Z');
      cut(g, red, 'M46-16Q57-20 68-16V-12Q57-16 46-12Z');
      cut(g, woodDark, 'M46 44V24H68V44H63V29H51V44Z');
      cut(g, linen, 'M52 24V17H60V24Z');
    });
    // Seeds: one of everything, for afterwards.
    room(372, 122, 78, 40, 13, () => {
      glow(g, 0, 0, 70, '#8ff2d255');
      for (const [y, n] of [[-12, 5], [12, 6], [36, 6]] as const) {
        g.fillStyle = woodDark;
        g.fillRect(-62, y + 2, 124, 4);
        for (let i = 0; i < n; i++) {
          const x = -52 + i * 20 + (y === -12 ? 8 : 0);
          cut(g, mixInk('#2f8f80', p.deep, 0.2), `M${x - 6} ${y + 2}V${y - 12}Q${x - 6} ${y - 15} ${x - 3} ${y - 15}H${x + 3}Q${x + 6} ${y - 15} ${x + 6} ${y - 12}V${y + 2}Z`);
          cut(g, [lamp, linen, '#8ff2d2', woodLight][(i + n) % 4], `M${x - 4} ${y}V${y - 6}Q${x} ${y - 9 - (i % 2) * 2} ${x + 4} ${y - 6}V${y}Z`);
          g.fillStyle = wood;
          g.fillRect(x - 4, y - 18, 8, 4);
          if ((i * 7 + n) % 5 === 0) (line(g, '#a8d860', 1.6, x, y - 6, x, y - 13), oval(g, '#a8d860', x - 2, y - 13, 2.6, 1.6), oval(g, '#a8d860', x + 2.4, y - 12, 2.6, 1.6));
        }
      }
    });
    // Know your enemy: a beetle in pieces and the plans on the wall.
    room(640, 114, 84, 42, 23, () => {
      lantern(-6, -30);
      cut(g, mixInk('#2f6f86', p.deep, 0.14), 'M-70-22H-26V8H-70Z');
      line(g, linen, 1.4, -62, 0, -58, -12, -44, -14, -36, -4, -62, 0);
      line(g, linen, 1.2, -56, 0, -58, 5);
      line(g, linen, 1.2, -42, 0, -40, 5);
      oval(g, linen, -42, -6, 2);
      cut(g, woodLight, 'M-60 18H66V24H-60Z');
      cut(g, woodDark, 'M-54 24H-48V46H-54ZM54 24H60V46H54Z');
      cut(g, mixInk('#dc9f2f', p.deep, 0.16), 'M-6 18Q-8-2 14-3 36-2 36 18Z');
      cut(g, mixInk('#a05c22', p.deep, 0.2), 'M20-2Q36 2 36 18H26Z');
      oval(g, rim, 24, 8, 6);
      line(g, rim, 3, 4, -3, -2, -14, 8, -20);
      line(g, linen, 2.4, 44, 17, 56, 6);
      cut(g, red, 'M54 2L62 6 58 12 50 9Z');
      cog(g, 6, 7, rustLight, denLow);
      at(g, -34, 13, 0, 1, 1, () => cog(g, 5, 7, linen, denLow));
      at(g, -22, 14, 0, 1, 1, () => cog(g, 4, 6, lamp, denLow));
    });
    // Kettle on, map out.
    room(846, 170, 78, 40, 33, () => {
      cut(g, rim, 'M26 42V2Q42-14 58 2V42Z');
      cut(g, pale, 'M18 42V-4H24V42ZM60 42V-4H66V42ZM16-10H68V-2H16Z');
      glow(g, 42, 28, 46, '#ff9a3c77');
      cut(g, '#ff8a32', 'M30 38Q28 22 38 12 39 20 43 18 44 10 48 8 47 20 54 26 56 34 53 38Z');
      cut(g, '#ffe08a', 'M36 38Q34 28 41 22 44 28 48 27 50 34 47 38Z');
      cut(g, rim, 'M32 12Q30 0 42-1T52 12Z');
      line(g, rim, 3, 52, 6, 59, 0);
      cut(g, linen, 'M-66-24L-46-28-26-23-8-27V4L-26 8-46 3-66 7Z');
      line(g, green, 2.4, -58, -8, -46, -14, -36, -4, -22, -12, -14, -8);
      cut(g, red, 'M-18-14L-10-6M0 0ZM-20-18L-12-10-14-8-22-16ZM-12-18L-10-16-20-6-22-8Z');
      cut(g, red, 'M-56 40V12Q-54-2-42-2T-28 12V22H-10Q-4 22-4 30V40H-10V36H-50V40Z');
      cut(g, woodLight, 'M-30 21H-9Q-4 22-4 28H-30Z');
    });
  }
  g.save();
  for (let i = 0; i < 700; i++) {
    g.fillStyle = i % 2 ? '#ffffff0f' : '#00000026';
    g.fillRect(grain(i + 2000) * WIDE, grain(i + 2900) * DEEP, 1 + grain(i) * 2, 1);
  }
  g.restore();
  g.fillStyle = wash(g, 0, DEEP, p.deep + '66', p.deep + '22', low + '55', low + 'ee');
  g.fillRect(0, 0, WIDE, DEEP);
}

// ── Air ─────────────────────────────────────────────────────────────────────

interface Sun { x: number; up: number; r: number; ink: string; ring: string; rays: string }
const suns: Partial<Record<GunTheme, Sun>> = {
  sawmill: { x: 0.66, up: 112, r: 42, ink: '#fff6d0', ring: '#fff0b8', rays: '#fff0b0' },
  gorge: { x: 0.3, up: 238, r: 27, ink: '#fffdf0', ring: '#fff9d8', rays: '#ffffff' },
  railyard: { x: 0.7, up: 228, r: 20, ink: '#fdf3d6', ring: '#bfe0cf', rays: '' },
};
const clouds: Partial<Record<GunTheme, readonly [lit: string, dim: string, strength: number, drift: number]>> = {
  sawmill: ['#fff3cf', '#f7b684', 0.86, 5], gorge: ['#ffffff', '#cdeadb', 0.95, 4], railyard: ['#e0a578', '#6f7f80', 0.55, 3], storm: ['#4e7675', '#2c4d57', 0.9, 26],
};
const heaps = [
  ['M-86 10Q-88-4-68-6-64-24-44-22-34-46-8-40 6-58 30-46 48-46 50-28 74-32 76-12 92-10 88 10Z', 'M-86 10Q-86 0-66 2-48-6-30 1-6-10 18 0 42-8 58 2 78-4 88 10Z'],
  ['M-60 9Q-60-6-42-7-34-26-12-20 2-34 20-20 42-22 44-4 60-4 58 9Z', 'M-60 9Q-56 1-40 3-20-6-4 2 16-5 32 3 50-2 58 9Z'],
  ['M-112 8Q-84-4-52-4-34-18-6-12 18-22 44-9 78-10 112 6 60 14 0 12-60 14-112 8Z', 'M-112 8Q-70 3-40 4-14 0 12 3 50-1 112 6 60 14 0 12-60 14-112 8Z'],
];

function sky(c: Brush, theme: GunTheme, view: View, inks: string[], horizon: number, k: number) {
  const { t } = view, span = max(0, horizon - view.y);
  c.fillStyle = wash(c, view.y, horizon, ...inks);
  c.fillRect(view.x, view.y, view.w, span + 200);
  if (theme === 'railyard') for (let i = 0; i < 44; i++) {
    const x = view.x + loop(grain(i + 3000) * 900 - view.x * 0.015, view.w), y = view.y + grain(i + 3100) ** 1.5 * span * 0.56, s = 0.5 + grain(i + 3200) * 0.9;
    if (i % 11) faint(c, 0.55 + 0.35 * sin(t * 1.4 + i), () => ((c.fillStyle = '#fff8ea'), c.fillRect(x, y, s * 1.4, s * 1.4)));
    else glint(c, x, y, 3.4 + sin(t * 2 + i));
  }
  const sun = suns[theme];
  if (sun) {
    const x = view.x + view.w * sun.x - min(view.x * 0.01, view.w * 0.16), y = horizon - sun.up * k, r = sun.r * k;
    if (sun.rays) {
      // A poster sunburst, turning too slowly to notice.
      const far = hypot(view.w, view.h);
      c.fillStyle = sun.rays;
      c.beginPath();
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * TAU + t * 0.012, w = 0.075 + 0.05 * (i % 2);
        c.moveTo(x, y);
        c.lineTo(x + cos(a) * far, y + sin(a) * far);
        c.lineTo(x + cos(a + w) * far, y + sin(a + w) * far);
      }
      faint(c, theme === 'sawmill' ? 0.17 : 0.12, () => c.fill());
    }
    halo(c, sun.ring, x, y, r * 4.4);
    for (const [q, a] of [[3.6, 0.12], [2.6, 0.17], [1.8, 0.26], [1.34, 0.4]]) faint(c, a, () => oval(c, sun.ring, x, y, r * q + sin(t * 0.7 + q) * 1.4));
    oval(c, sun.ink, x, y, r);
    if (theme === 'railyard') faint(c, 0.3, () => (oval(c, '#9fb9ac', x - r * 0.3, y - r * 0.25, r * 0.24), oval(c, '#9fb9ac', x + r * 0.34, y + r * 0.2, r * 0.3), oval(c, '#9fb9ac', x - r * 0.14, y + r * 0.5, r * 0.16)));
  }
  const air = clouds[theme];
  if (!air) return;
  const [lit, dim, strength, drift] = air, room = max(90, span - 120 * k), storm = theme === 'storm', n = clamp(round(room / (storm ? 34 : 60)), 3, storm ? 13 : 9), wide = view.w + 420;
  for (let i = 0; i < n; i++) {
    const kind = storm || theme === 'railyard' ? 2 - (i % 4 === 1 ? 2 : 0) : i % 3, near = 1 - (i + 0.5) / n;
    const s = (storm ? 1.1 + 1.5 * near : 0.6 + grain(i + 41) * 0.7) * (0.7 + 0.3 * k), far = 0.015 + grain(i + 43) * 0.03;
    const x = view.x - 210 + loop(grain(i + 47) * 1700 - t * drift * (0.5 + grain(i + 53)) - view.x * far, wide);
    const y = view.y + (storm ? 4 : 28) + ((i + 0.3 + 0.5 * grain(i + 59)) / n) * room;
    at(c, x, y, 0, i % 2 ? -s : s, s, () => faint(c, strength, () => print(c, `heap${kind}`, -116, -56, 232, 72, (g) => (cut(g, lit, heaps[kind][0]), cut(g, dim, heaps[kind][1])), 1, bricks)));
  }
}

// One long jagged stroke every several seconds, with a soft bloom rather than a strobe.
function lightning(c: Brush, view: View, horizon: number) {
  const beat = 6.5, n = floor(view.t / beat), u = view.t - n * beat - 1.5 * grain(n + 7);
  if (u < 0 || u > 0.9) return;
  const k = (1 - u / 0.9) ** 2, x = view.x + view.w * (0.12 + 0.76 * grain(n + 3));
  faint(c, 0.2 * k, () => ((c.fillStyle = '#eaf5d8'), c.fillRect(view.x, view.y, view.w, horizon - view.y + 120)));
  if (u > 0.42) return;
  const pts: number[] = [], fork: number[] = [], tall = horizon - view.y;
  for (let i = 0; i <= 9; i++) {
    const a = x + (grain(n * 13 + i) - 0.5) * 66 + (i % 2 ? 12 : -12), b = view.y + (tall * i) / 9;
    pts.push(a, b);
    if (i >= 4 && i < 8) fork.push(a + (i - 4) * 26 * (grain(n) > 0.5 ? 1 : -1), b + (i - 4) * 5);
  }
  faint(c, min(1, k * 1.6), () => {
    line(c, '#d6efc655', 13, ...pts);
    line(c, '#f4fbe0', 4.4, ...pts);
    line(c, '#f4fbe0', 2.2, ...fork);
  });
}
function rain(c: Brush, view: View, near: boolean) {
  const n = round((view.w * view.h) / (near ? 5200 : 3400)), long = near ? 25 : 14, fall = near ? 980 : 640, pull = near ? 0.8 : 0.35;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const id = i + (near ? 700 : 0), v = fall * (0.85 + 0.3 * grain(id + 5));
    const x = view.x - 20 + loop(grain(id) * 4000 - view.t * v * 0.42 - view.x * pull, view.w + 60), y = view.y - 30 + loop(grain(id + 90) * 3000 + view.t * v - view.y * pull, view.h + 60);
    if (y > sill - 30) continue;
    c.moveTo(x, y);
    c.lineTo(x - long * 0.42, y + long);
  }
  c.lineWidth = near ? 1.4 : 0.9;
  c.strokeStyle = near ? '#e2f2dc88' : '#cfe6d466';
  c.stroke();
}
// Whatever the air is carrying. Small, dull and slow: nobody should mistake it for a shot.
function motes(c: Brush, theme: GunTheme, whole: View, near: boolean) {
  const view = { ...whole, h: min(whole.h, sill - 50 - whole.y) };
  if (view.h < 40) return;
  if (theme === 'storm') return rain(c, view, near);
  const { t } = view, n = round(((view.w * view.h) / 384 / 384) * (near ? 7 : 9));
  for (let i = 0; i < n; i++) {
    const id = i + (near ? 500 : 0), a = grain(id + 61), b = grain(id + 67), e = grain(id + 71), pull = near ? 0.75 : 0.4;
    const place = (vx: number, vy: number) => [view.x - 20 + loop(a * 3000 + vx * t - view.x * pull, view.w + 40), view.y - 20 + loop(b * 3000 + vy * t - view.y * pull, view.h + 40)];
    if (theme === 'sawmill') {
      // Shavings and dust off the saws.
      const [x, y] = place(-16 - 14 * e, 13 + 12 * e);
      if (i % 3) faint(c, 0.6, () => oval(c, '#fff0c4', x, y, 0.8 + e));
      else at(c, x, y, t * (1 + e) + i, 1, 0.4 + 0.6 * abs(sin(t * 2 + i)), () => (c.beginPath(), c.arc(0, 0, 3, 0.4, 4.4), (c.lineWidth = 1.4), (c.strokeStyle = '#ffe2a6'), c.stroke()));
    } else if (theme === 'gorge') {
      const [x, y] = place(8 * sin(i), -5 - 6 * e);
      faint(c, 0.32 + 0.2 * sin(t + i), () => oval(c, '#ffffff', x, y, 0.8 + 1.4 * e));
    } else if (theme === 'railyard') {
      const [x, y] = place(-10 - 8 * e, -8 - 6 * e);
      faint(c, 0.4 + 0.3 * sin(t * 2 + i), () => oval(c, '#ffdca0', x, y, 0.6 + 0.8 * e));
    } else {
      const [x, y] = place(9 + 9 * e, -30 - 34 * e);
      faint(c, 0.5 + 0.45 * sin(t * 6 + i), () => oval(c, i % 3 ? '#ff9a3a' : '#ffe3a0', x + 6 * sin(t * 2 + i), y, 0.8 + 0.9 * e));
    }
  }
}
function birds(c: Brush, theme: GunTheme, view: View, horizon: number) {
  if (theme === 'foundry' || theme === 'storm') return;
  const ink = { sawmill: '#2f6f73', gorge: '#4a8c90', railyard: '#24505e' }[theme];
  // They are leaving.
  const x = view.x + view.w + 80 - loop(view.t * 17 + view.x * 0.05 + 220, view.w + 260), y = horizon - 160 - (horizon - view.y) * 0.22;
  for (let i = 0; i < 6; i++) {
    const beat = sin(view.t * 6 + i * 1.3);
    at(c, x + i * 17 + (i % 2) * 6, y + (i % 2 ? 11 : 0) + i * 3 + 3 * sin(view.t + i), -0.06, -0.55, 0.42 + 0.34 * beat, () => cut(c, ink, 'M-19-6Q-8-9 0 1 8-9 19-6 8-4 2 4L0 7-2 4Q-8-4-19-6Z'));
  }
}

// ── Backdrop ────────────────────────────────────────────────────────────────

interface Set { theme: GunTheme; zoom: number; k: number; sky: string[]; den: number; strips: (Layer & { foot: string; sheet: HTMLCanvasElement })[]; under: HTMLCanvasElement }
let stage: Set | null = null; // one at a time: these are big

function build(theme: GunTheme, k: number): Set {
  if (stage && stage.theme === theme && stage.zoom === zoom && stage.k === k) return stage;
  stage = null;
  bricks.clear();
  seen.clear();
  const plan = scenes[theme]();
  const strips = plan.layers.map((layer) => {
    const s = min(layer.fine, zoom * k), p = sheet(WIDE, layer.tall, s), g = p.getContext('2d')!;
    g.scale(p.width / WIDE, p.height / layer.tall);
    g.translate(0, layer.tall);
    g.lineJoin = g.lineCap = 'round';
    layer.draw(g);
    return { ...layer, foot: footing, sheet: p };
  });
  const s = min(zoom, 2), below = sheet(WIDE, DEEP, s), g = below.getContext('2d')!;
  g.scale(below.width / WIDE, below.height / DEEP);
  g.lineJoin = g.lineCap = 'round';
  under(g, theme);
  return (stage = { theme, zoom, k, sky: plan.sky, den: plan.den, strips, under: below });
}
// Lays a repeating sheet across the view on whole device pixels.
function lay(c: Brush, p: HTMLCanvasElement, view: View, from: number, top: number, w: number, h: number) {
  const y0 = snapY(top), y1 = snapY(top + h);
  for (let x = from + floor((view.x - from) / w) * w; x < view.x + view.w; x += w) {
    const x0 = snapX(x);
    c.drawImage(p, x0, y0, snapX(x + w) - x0, y1 - y0);
  }
}

function backdrop(c: Brush, theme: GunTheme, view: View, levelHeight: number) {
  cast.clear();
  tops.length = 0;
  const m = c.getTransform(), fine = clamp(ceil(hypot(m.a, m.b) * 2) / 2, 1, 4);
  if (fine !== zoom) {
    zoom = fine;
    prints.clear();
  }
  if (sill !== levelHeight) seen.clear();
  sill = levelHeight;
  screen.a = m.a || 1;
  screen.d = m.d || 1;
  screen.e = m.e;
  screen.f = m.f;
  c.save();
  // On the train the game runs the country past faster than the camera: `view.x` races ahead of
  // the place on screen. Put the picture back in front of her.
  const lag = -m.e / screen.a - view.x;
  if (abs(lag) > view.w) {
    c.translate(lag, 0);
    screen.e += lag * screen.a;
  }
  const tall = view.h > view.w, k = tall ? 1.3 : max(1, round((view.h / 400) * 20) / 20);
  const set = build(theme, k), indoors = theme === 'foundry', p = lands[theme];
  // How far the camera has climbed above its resting height. Distant things climb with it.
  const rise = max(0, (tall ? view.h * 0.36 : 0) - (view.y + view.h - sill)), horizon = sill - 96 * k - rise * 0.94;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  sky(c, theme, view, set.sky, horizon, k);
  if (theme === 'storm') lightning(c, view, horizon);
  set.strips.forEach((s, i) => {
    const h = s.tall * k, wide = WIDE * k, from = view.x * (1 - s.pace) - (s.shift ?? 0) * k;
    // The hall has a roof, however high she climbs in it.
    const bottom = indoors ? min(sill, max(sill - rise * (1 - s.pace), view.y + h - 30)) : min(sill, sill - rise * (1 - s.pace));
    lay(c, s.sheet, view, from, bottom - h, wide, h);
    if (indoors && bottom - h > view.y) for (let x = from + floor((view.x - from) / wide) * wide; x < view.x + view.w; x += wide) {
      // Pillars and pipes go on up into the dark: the top row of the print, drawn out.
      const x0 = snapX(x), y1 = snapY(bottom - h) + 0.5;
      c.drawImage(s.sheet, 0, 1, s.sheet.width, 1, x0, view.y - 1, snapX(x + wide) - x0, y1 - view.y + 1);
    }
    // Climb far enough and there is another storey of it below.
    if (indoors) for (let y = bottom + h - 2; y - h < min(sill, view.y + view.h); y += h - 2) lay(c, s.sheet, view, from - wide * 0.37, y - h, wide, h);
    else if (bottom < sill) {
      c.fillStyle = s.foot;
      c.fillRect(view.x, snapY(bottom) - 0.5, view.w, sill - bottom + 1);
    }
    s.live?.(c, view.t, (x, y, reach, draw) => {
      for (let u = from + floor((view.x - from) / wide) * wide - wide; u < view.x + view.w + reach * k; u += wide) {
        const px = u + x * k;
        if (px > view.x - reach * k && px < view.x + view.w + reach * k) at(c, px, bottom + y * k, 0, k, k, draw);
      }
    });
    if (i === 0) birds(c, theme, view, horizon);
    if (i === set.strips.length - 2) motes(c, theme, view, false);
  });
  // Light runs out at the bottom of a drop.
  const deep = mixInk(p.dark, p.deep, 0.6);
  c.fillStyle = wash(c, sill - 74, sill, deep + '00', deep + '99', deep);
  c.fillRect(view.x, sill - 74, view.w, 75);
  const below = view.y + view.h - sill;
  if (below > 0) {
    lay(c, set.under, view, -set.den, sill, WIDE, DEEP);
    if (below > DEEP) {
      c.fillStyle = mixInk(p.deep, '#0a0a12', 0.45);
      c.fillRect(view.x, sill + DEEP - 1, view.w, below - DEEP + 2);
    }
  }
  motes(c, theme, view, true);
  c.restore();
  c.restore();
  screen.e = m.e;
}

export const art: GunArt = { backdrop, tile, actor };
