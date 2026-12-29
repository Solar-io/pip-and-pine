// What the second acts brought: a gadget to a place, and at the end of three of them a machine
// that stays on the ground. (The winch and the pike fly, and are drawn with the rest in art.ts.)
// One rule for every machine, so that it only has to be learnt once: shut and red-lamped it is
// dangerous; sagging, with gold light pouring out of it, it is asking to be hit, and the gold is
// where to hit it.
import { type Brush, cut, glow, grain, line, oval, poly, wash } from '../../runner/ink';
import type { View } from '../art';
import type { RushActor } from './contract';
import {
  abs, cos, exp, floor, max, min, PI, round, sin, TAU, aqua, arc, at, brass, clamp, curl, danger, faint, foam, gear, glint, gold, halo, KEY, key,
  lamp, lampEye, mix, mixInk, plum, print, ring, rivets, solid, steel, wrap, type Paint,
} from './press';

const cream = '#fff1d2';

// Since when has it looked like this, and what did it look like before? Known by its place, so
// that it can snap, wobble and settle without the game having to say so.
const moods = new Map<string, { pose: string; was: string; t: number }>();
function held(id: string, pose: string, t: number) {
  let m = moods.get(id);
  if (!m || t < m.t) {
    if (moods.size > 120) moods.clear();
    moods.set(id, (m = { pose, was: '', t: -99 }));
  } else if (m.pose !== pose) {
    m.was = m.pose;
    m.pose = pose;
    m.t = t;
  }
  return { s: t - m.t, was: m.was };
}
// A spring let go of: 1 at the start, over and back, then still.
const boing = (s: number, rate = 24, damp = 8) => (s < 0 || s > 1.2 ? 0 : cos(s * rate) * exp(-s * damp));
// Two of these in a row above a thing say which way it sends you, or which way to come at it.
function chevrons(c: Brush, x: number, y: number, way: 1 | -1, t: number, ink = foam) {
  for (const i of [0, 1]) {
    const u = wrap(t * 1.1 + i * 0.5, 1);
    faint(c, sin(u * PI) * 1.2, () => at(c, x, y + way * u * 46, 0, 1, way, () => cut(c, ink, 'M-19-9L0 8 19-9V4L0 21-19 4Z', plum, 6)));
  }
}

// ── Clam ────────────────────────────────────────────────────────────────────
// Four times life size, foot at the origin. A clam who enjoys this.

const coral: Paint = ['#ff7a62', '#c93f4c', '#ffc3a2'], jelly: Paint = ['#4fdcd2', '#1b93a8', '#d9fff4'];
function clamBack(g: Brush) {
  solid(g, coral, 'M-80-26C-106-58-96-92-76-92-72-112-46-116-34-106-22-120 22-120 34-106 46-116 72-112 76-92 96-92 106-58 80-26 40-12-40-12-80-26Z', KEY, 8);
  cut(g, '#ffe6d4', 'M-66-30C-88-56-80-80-64-80-60-98-40-100-30-92-18-104 18-104 30-92 40-100 60-98 64-80 80-80 88-56 66-30Z');
  for (const x of [-62, -40, -20, 0, 20, 40, 62]) line(g, '#ffb9a4', 4, x * 0.4, -36, x, -92 + abs(x) * 0.34);
}
function clamPillow(g: Brush) {
  solid(g, jelly, 'M-70 6C-84-26-48-46 0-46 48-46 84-26 70 6 40 18-40 18-70 6Z', KEY, 9);
  cut(g, '#ffffffc8', 'M-50-18C-44-34-24-38-4-38-20-32-34-26-42-12Z');
  for (const [x, y, r] of [[26, -20, 5], [40, -8, 3.4], [12, -8, 3]]) oval(g, '#d9fff4', x, y, r);
}
function clamFront(g: Brush, glad: boolean) {
  solid(g, coral, 'M-94-46C-84-58-68-46-60-50-50-60-34-48-28-52-16-62 16-62 28-52 34-48 50-60 60-50 68-46 84-58 94-46 98-20 72 1 42 2H-42C-72 1-98-20-94-46Z', KEY, 9);
  for (const x of [-78, -52, 52, 78]) line(g, coral[1], 4, x * 0.62, -8, x, -42);
  for (const x of [-22, 22]) {
    if (glad) {
      oval(g, plum, x, -28, 8.5, 11);
      oval(g, '#fffdf0', x + 2.6, -32, 3.6);
    } else line(g, plum, 5.5, x - 9, -34, x + (x < 0 ? 7 : -7) * 0.9, -27, x - 9 * (x < 0 ? 1 : -1), -20);
    oval(g, '#ffab8c', x * 1.9, -16, 8, 5);
  }
  if (glad) cut(g, '#8e1f2c', 'M-12-20Q0-14 12-20 11-5 0-5-11-5-12-20Z', plum, 3.6);
  else line(g, plum, 5, -8, -15, 0, -19, 8, -15);
}
function clamLid(g: Brush) {
  solid(g, coral, 'M-94-34C-104-68-74-90-46-86-20-100 20-100 46-86 74-90 104-68 94-34 60-24-60-24-94-34Z', KEY, 10);
  for (const x of [-64, -34, 0, 34, 64]) line(g, coral[1], 4, x * 1.1, -36, x * 0.7, -84 + abs(x) * 0.1);
}
function clam(c: Brush, a: RushActor, t: number) {
  const { s, was } = held(`clam${round(a.x)}`, a.pose, t), shut = a.pose === 'shut';
  cut(c, '#3b1c2638', 'M-104 3Q0-14 104 3Z');
  if (shut) {
    // It has just had the best moment of its day.
    const k = boing(s, 30, 9);
    at(c, 0, 0, 0, 1 + 0.16 * k, 1 - 0.3 * k, () => {
      print(c, 'clamF0', -104, -70, 208, 80, (g) => clamFront(g, false), 0.25);
      at(c, 0, -14, 0, 1, 1, () => print(c, 'clamL', -108, -106, 216, 90, clamLid, 0.25));
    });
    const u = clamp(s / 0.3);
    for (let i = 0; i < 9; i++) {
      const v = (i - 4) / 4, x = v * (44 + 120 * u), y = -88 - (150 + 130 * grain(i + 3)) * u + 190 * u * u, r = (9 + 7 * grain(i)) * (1 - u * 0.7);
      oval(c, plum, x, y, r + 4);
      oval(c, i % 2 ? foam : aqua, x, y, r);
    }
    return;
  }
  const k = was === 'shut' ? boing(s, 20, 6) : 0, breath = 0.035 * sin(t * 3 + a.x);
  at(c, 0, -20, 0, 1, 1 - 0.55 * k, () => at(c, 0, 20, 0, 1, 1, () => print(c, 'clamB', -110, -124, 220, 124, clamBack, 0.25)));
  at(c, 0, -46, 0, 1 - breath + 0.12 * k, 1 + breath * 2 - 0.5 * k, () => print(c, 'clamP', -84, -54, 168, 78, clamPillow, 0.25));
  print(c, 'clamF1', -104, -70, 208, 80, (g) => clamFront(g, true), 0.25);
  chevrons(c, 0, -128, -1, t);
}

// ── Lily ────────────────────────────────────────────────────────────────────
// The rain has the springs up, and each pad rides on one. When the spring chokes, down it goes.

const leaf: Paint = ['#45b83f', '#1f7a45', '#a8ea5c'], wilt: Paint = ['#c9b23c', '#8a6a34', '#f0e487'];
function padPrint(g: Brush, half: number, [body, dark, lit]: Paint, fresh: boolean) {
  // Underneath, a pink rim turned up like a pie dish.
  ring(g, fresh ? '#d9567a' : '#a8566a', 0, 15, half * 0.93, 25, KEY);
  for (let i = -7; i <= 7; i++) line(g, fresh ? '#a8325c' : '#7f3f52', 4, i * half * 0.115, 22, i * half * 0.12, 37 - abs(i) * 1.5);
  ring(g, dark, 0, 5, half, 25, KEY);
  oval(g, body, 0, 3, half - 11, 18);
  g.save();
  g.beginPath();
  g.ellipse(0, 3, half - 11, 18, 0, 0, TAU);
  g.clip();
  for (let i = 0; i < 16; i++) {
    const b = (i / 16) * TAU + 0.2;
    line(g, lit, 3, 0, 2, cos(b) * half, 3 + sin(b) * 19);
  }
  cut(g, dark, `M4 2L${round(half * 0.72)} 24H${round(half * 0.5)}Z`);
  cut(g, lit + 'aa', `M${-half}-20H${round(half * 0.2)}L${round(-half * 0.3)} 0Q${round(-half * 0.7)} 6 ${-half} 0Z`);
  g.restore();
  // Rain, sitting on it in beads.
  for (const [x, y, r] of [[-0.5, 5, 7], [0.36, -4, 5], [0.62, 6, 6], [-0.16, 11, 4.5]]) {
    oval(g, dark, x * half + 1.5, y + 2, r * 1.3, r * 0.8);
    oval(g, '#c9fff0', x * half, y, r * 1.2, r * 0.8);
    oval(g, '#ffffff', x * half - 2, y - 1.5, r * 0.4);
  }
}
function lotus(g: Brush, open: boolean) {
  for (const [r, k, p] of [[-1.15, 0.86, 1], [1.15, 0.86, 1], [-0.62, 1, 0], [0.62, 1, 0], [0, 1.08, 0]] as const)
    if (open || !p) at(g, 0, 0, r * (open ? 1 : 0.5), k, k, () => solid(g, p ? ['#ff7fa6', '#c93a6c', '#ffc2d4'] : ['#ffb0c8', '#e8658e', '#ffeaf0'], 'M0 4C-15-6-13-28 0-42 13-28 15-6 0 4Z', 5, 5));
  if (open) oval(g, gold, 0, -8, 8, 6);
}
function spout(c: Brush, k: number, t: number, wide: number) {
  if (k <= 0.03) return;
  const long = 360 * (0.35 + 0.65 * k), w = (v: number) => wide * (0.17 + 0.1 * (1 - v) ** 3) * (0.6 + 0.4 * k) * (1 + 0.14 * sin(v * 11 + t * 17));
  c.fillStyle = wash(c, 20, long, '#d9fff4', '#6fe0dcd0', '#3fb7c890', '#3fb7c800');
  c.beginPath();
  for (let i = 0; i <= 20; i++) c.lineTo(-w(i / 20), 20 + (i / 20) * long);
  for (let i = 20; i >= 0; i--) c.lineTo(w(i / 20 + 0.3), 20 + (i / 20) * long);
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = '#ffffffc0';
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const u = 1 - wrap(t * (1.5 + grain(i)) + grain(i + 4), 1), x = (grain(i + 8) - 0.5) * wide * 0.26, y = 30 + u * long * 0.75;
    c.moveTo(x, y);
    c.lineTo(x * 1.1, y + 34 * k);
  }
  c.stroke();
  // It mushrooms out under the pad.
  for (let i = 0; i < 9; i++) {
    const v = (i - 4) / 4;
    oval(c, i % 2 ? '#ffffff' : '#bff5ec', v * wide * 0.36 * (0.6 + 0.4 * k), 44 + 8 * sin(t * 13 + i * 2) + 16 * abs(v), (19 + 5 * sin(t * 9 + i)) * (0.5 + 0.5 * k));
  }
}
function lily(c: Brush, a: RushActor, t: number) {
  const { s, was } = held(`lily${round(a.x)},${round(a.y)}`, a.pose, t), wide = a.w * 4, half = wide / 2, age = a.age ?? 0;
  const pad = (faded: number) => {
    print(c, `lily${wide}`, -half - 6, -28, wide + 12, 76, (g) => padPrint(g, half, leaf, true), 0.25);
    if (faded > 0.02) faint(c, faded, () => print(c, `wilt${wide}`, -half - 6, -28, wide + 12, 76, (g) => padPrint(g, half, wilt, false), 0.25));
    at(c, -half + 40, -2, -0.24, 0.92, 0.92, () => print(c, `lotus${faded < 0.5}`, -52, -50, 104, 62, (g) => lotus(g, faded < 0.5), 0.25));
  };
  // The line he stands on is the top of the box.
  c.translate(0, -a.h * 4);
  if (a.pose === 'gone') {
    if (s < 0.6) {
      faint(c, 1 - s / 0.6, () => at(c, 0, 14 + 1500 * s * s, 0.5 * s, 1, 1, () => pad(1)));
      for (let i = 0; i < 10; i++) {
        const v = (i - 4.5) / 4.5, x = v * half * (0.7 + 0.6 * s), y = 10 - 260 * s * (1 - abs(v) * 0.4) + 760 * s * s;
        faint(c, 1.6 - s * 2.6, () => (oval(c, plum, x, y, 15 - 12 * s), oval(c, i % 2 ? foam : aqua, x, y, 11 - 10 * s)));
      }
      return;
    }
    // Where it was, and will be: a ring of ripples that quickens as the spring clears its throat.
    const back = clamp((s - 0.6) / 2.4);
    faint(c, 0.25 + 0.6 * back, () => {
      c.setLineDash([26, 20]);
      c.lineDashOffset = -t * 40;
      c.lineWidth = 5;
      c.strokeStyle = foam;
      c.beginPath();
      c.ellipse(0, 6, half * 0.94, 20, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const u = wrap(t * 1.3 + i / 4, 1);
        arc(c, foam, 4, (grain(i + 2) - 0.5) * half, 90 - u * 90, 5 + 9 * u * back, 0, TAU);
      }
    });
    if (back > 0.55) faint(c, back - 0.3, () => spout(c, (back - 0.55) * 0.8, t, wide));
    return;
  }
  const sinking = a.pose === 'sinking', pop = was === 'gone' ? boing(s, 16, 6) : 0;
  spout(c, sinking ? (1 - age) * (0.75 + 0.25 * sin(t * 47)) : 1, t + a.x, wide);
  // Taking his weight it only dips; it does not leave his feet until it leaves for good.
  const dip = sinking ? 5 + 11 * age : 2.5 * sin(t * 2.1 + a.x);
  at(c, sinking ? 5 * age * sin(t * 58) : 0, dip + 40 * pop, sinking ? 0.022 * age * sin(t * 31) : 0.006 * sin(t * 1.7 + a.x), 1 - 0.3 * abs(pop), 1, () => pad(sinking ? clamp(age * 1.3) : 0));
  if (sinking) for (let i = 0; i < 6; i++) {
    const u = wrap(t * 2.2 + i / 6, 1);
    faint(c, age * 1.6 * (1 - u), () => oval(c, foam, ((i + 0.5) / 6 - 0.5) * wide * 0.9, 34 + u * 110, 6 - 2 * u, 9 - 3 * u));
  }
}

// ── Wind and moonlight ──────────────────────────────────────────────────────
// Whole boxes of air, drawn life size and with no key line: nothing in them can be touched, and
// everything in them moves the way he is about to.

// The light in the box, feathered at the sides so that it has no corners. Printed small and
// stretched: there is nothing in it but a blur.
function veil(c: Brush, name: string, x: number, y: number, w: number, h: number, ...inks: string[]) {
  const over = min(26, w * 0.07);
  at(c, x - over, y, 0, (w + over * 2) / 64, h / 64, () => print(c, name, 0, 0, 64, 64, (g) => {
    g.fillStyle = wash(g, 0, 64, ...inks);
    g.fillRect(0, 0, 64, 64);
    g.globalCompositeOperation = 'destination-in';
    const side = g.createLinearGradient(0, 0, 64, 0);
    for (const [u, k] of [[0, 0], [0.04, 0.3], [0.09, 0.72], [0.16, 1], [0.84, 1], [0.91, 0.72], [0.96, 0.3], [1, 0]]) side.addColorStop(u, `rgba(0,0,0,${k})`);
    g.fillStyle = side;
    g.fillRect(0, 0, 64, 64);
  }));
}
function wind(c: Brush, { x, y, w, h }: RushActor, t: number, eye: View) {
  veil(c, 'windveil', x, y - 40, w, h + 40, '#fffbe600', '#fffbe680', '#fff3cc66', '#ffe9b026', '#ffe9b000', '#ffe9b000');
  const run = h + 130, seen = (v: number, reach: number) => v > eye.y - reach && v < eye.y + eye.h + reach;
  // Straight up, fast and thin.
  c.lineWidth = 1.7;
  c.strokeStyle = '#ffffffa8';
  c.beginPath();
  for (let i = 0, n = round(w / 15); i < n; i++) {
    const u = wrap(t * (1 + 0.5 * grain(i)) + grain(i + 5), 1), v = y + h - u * h, long = 26 + 34 * grain(i + 9);
    if (!seen(v, 80) || u < 0.08) continue;
    const s = x + ((i + grain(i + 3)) / n) * w;
    c.moveTo(s, v);
    c.lineTo(s, max(y - 20, v - long));
  }
  c.stroke();
  // The house mark, let go of at the bottom and winding up as it climbs.
  for (let i = 0, n = max(4, round(w / 31)); i < n; i++) {
    const near = i % 3 !== 1, u = wrap(t * (near ? 0.62 : 0.44) + grain(i * 3 + 1), 1), v = y + h + 60 - u * run, k = (near ? 1 : 0.66) * (0.85 + 0.4 * grain(i + 6));
    if (!seen(v, 130)) continue;
    const lane = x + ((i + 0.5) / n) * w + 9 * sin(t * 2 + i * 2);
    faint(c, (near ? 1 : 0.6) * min(1, sin(u * PI) * 1.7), () => at(c, lane, v, 0.06 * sin(t * 3 + i), i % 2 ? k : -k, k, () => print(c, 'gust', -12, -128, 58, 132, (g) => curl(g, wash(g, -100, -6, '#fffdf2', '#fffdf2c0', '#fffdf200'), 96, 13, 5, 1, 1.35), 1.2)));
  }
  // Leaves, going the wrong way.
  for (let i = 0, n = max(3, round(w / 46)); i < n; i++) {
    const u = wrap(t * (0.4 + 0.24 * grain(i + 20)) + grain(i + 24), 1), v = y + h - u * h;
    if (!seen(v, 20)) continue;
    const s = x + w * (0.5 + 0.42 * sin(t * (1.6 + grain(i)) + i * 2.4));
    faint(c, min(1, sin(u * PI) * 2), () => at(c, s, v, t * 5 + i, 1.5, 0.5 + abs(sin(t * 4 + i)), () => cut(c, ['#ffb52a', '#ff6f4a', '#fff0c4', '#d9f06a'][i % 4], 'M0-5C5-3 5 3 0 6-5 3-5-3 0-5Z')));
  }
}

function jellyfish(g: Brush) {
  glow(g, 0, -4, 25, '#aefff066');
  cut(g, '#d8fff2d8', 'M-19 0C-23-27 23-27 19 0L15 6 11 1 8 5 4 0 0 5-4 0-8 5-11 1-15 6-19 0Z');
  cut(g, '#ffffffb8', 'M-13-6C-12-18-2-20 5-19-3-15-7-10-8-4Z');
  oval(g, '#ffdf8a', 0, -7, 5, 4);
  for (const v of [-9, 9]) oval(g, '#8fe8dc', v, -5, 2.6, 2);
}
function crescent(g: Brush) {
  glow(g, 0, 0, 62, '#fff3b488');
  cut(g, '#ffe9a0', 'M8-28C-14-32-31-16-30 4-29 23-9 34 12 28-4 24-13 12-12-2-11-15-3-24 8-28Z');
  cut(g, '#fffbe2', 'M4-28C-14-28-28-14-28 3-27 14-20 23-12 27-22 14-23-10 4-28Z');
  // Fast asleep.
  g.lineWidth = 2;
  g.strokeStyle = '#a8702c';
  g.beginPath();
  g.arc(-18, -1, 4.6, 0.3, PI - 0.3);
  g.stroke();
  g.beginPath();
  g.arc(-13, 12, 3, 0.2, 1.9);
  g.stroke();
  oval(g, '#ffb98a', -21, 8, 3.4, 2.4);
}
function moon(c: Brush, { x, y, w, h }: RushActor, t: number, eye: View) {
  const cx = x + w / 2, top = y + 34, seen = (u: number, v: number, reach: number) => u > eye.x - reach && u < eye.x + eye.w + reach && v > eye.y - reach && v < eye.y + eye.h + reach;
  // The light fills the box to its edges, and stands in shafts from the lamp.
  veil(c, 'moonveil', x, y - 24, w, h + 24, '#8dfbe000', '#a6ffe070', '#8dfbe066', '#7ff5de58', '#6ff0dc30', '#6ff0dc00');
  c.fillStyle = wash(c, top, y + h, '#fff0a0c0', '#fff0a054', '#e8ffd000');
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const s = (i + 0.5) / 6 - 0.5 + 0.03 * sin(t * 0.5 + i * 1.7), half = 0.034 + 0.026 * grain(i + 2);
    c.moveTo(cx + (s - half * 0.4) * w * 0.12, top);
    c.lineTo(cx + (s + half * 0.4) * w * 0.12, top);
    c.lineTo(cx + (s + half) * w * 1.02, y + h);
    c.lineTo(cx + (s - half) * w * 1.02, y + h);
  }
  c.fill();
  // Its two edges: beads of light on their way up, so it is plain where floating starts and ends.
  for (const edge of [x + 3, x + w - 3]) {
    c.fillStyle = wash(c, y, y + h, '#fffbe200', '#fffbe2a0', '#c9fff080', '#c9fff000');
    c.fillRect(edge - 0.8, y, 1.6, h);
    for (let i = 0; i < 12; i++) {
      const u = wrap(i / 12 + t * 0.055, 1), v = y + h - u * h;
      if (seen(edge, v, 10)) faint(c, min(1, sin(u * PI) * 1.8), () => (i % 3 ? oval(c, '#fffbe2', edge, v, 2.1) : glint(c, edge, v, 7 + sin(t * 3 + i), '#fffbe2')));
    }
  }
  // Rings going out from nothing in particular, as they do in still water.
  for (let i = 0; i < 3; i++) {
    const u = wrap(t * 0.17 + i / 3, 1), k = floor(t * 0.17 + i / 3) * 3 + i, u0 = x + w * (0.2 + 0.6 * grain(k)), v0 = y + h * (0.3 + 0.35 * grain(k + 50)), r = 16 + u * 62;
    if (u0 - r > x && u0 + r < x + w && seen(u0, v0, r)) faint(c, sin(u * PI) * 0.4, () => arc(c, '#eafff4', 1.6, u0, v0, r, 0, TAU));
  }
  // Pebbles that have forgotten to fall.
  for (let i = 0, n = round(w / 62); i < n; i++) {
    const u = x + 26 + ((i + 0.2 + 0.6 * grain(i + 30)) / n) * (w - 52), v = y + h * (0.3 + 0.42 * grain(i + 34)) + 11 * sin(t * 0.8 + i * 1.9), r = 4 + 5 * grain(i + 38);
    if (!seen(u, v, 20)) continue;
    at(c, u, v, t * (0.2 + 0.3 * grain(i)) * (i % 2 ? 1 : -1), r / 7, r / 7, () => {
      cut(c, '#2c5f86', 'M-8 2L-5-6 3-8 9-1 5 7-4 7Z');
      cut(c, '#bfeeff', 'M-8 2L-5-6 3-8 5-3-2 0-4 7Z');
    });
    faint(c, 0.35, () => oval(c, '#eafff4', u, v + r + 9 + 2 * sin(t * 0.8 + i * 1.9), r * 0.9, 1.2));
  }
  // Moon-jellies, who know how it is done.
  for (let i = 0, n = max(3, round(w / 150)); i < n; i++) {
    const u = wrap(t * 0.045 + grain(i + 60), 1), pulse = sin(t * 2.2 + i * 2), v = y + h * (0.92 - 0.8 * u) - 5 * pulse, s = 0.75 + 0.5 * grain(i + 64);
    const lane = x + 34 + ((i + 0.5) / n) * (w - 68) + 20 * sin(t * 0.4 + i * 2);
    if (!seen(lane, v, 60)) continue;
    faint(c, min(1, sin(u * PI) * 2) * 0.95, () => at(c, lane, v, 0.14 * sin(t * 0.7 + i), s, s, () => {
      c.lineWidth = 1.7;
      c.strokeStyle = '#d8fff2b0';
      c.beginPath();
      for (const q of [-11, -4, 4, 11]) {
        c.moveTo(q, 2);
        c.bezierCurveTo(q + 5 * sin(t * 2.2 + q), 14, q - 5 * sin(t * 2.2 + q + 1), 24, q * 0.7 + 3 * sin(t * 2.2 + q + 2), 34 - 4 * pulse);
      }
      c.stroke();
      at(c, 0, 0, 0, 1 + 0.1 * pulse, 1 - 0.12 * pulse, () => print(c, 'jelly', -26, -30, 52, 52, jellyfish, 1.2));
    }));
  }
  if (!seen(cx, top, 80)) return;
  // The lamp itself, hung like the thing over a cradle.
  at(c, cx, top + 4 * sin(t * 0.9), 0.1 * sin(t * 0.6), 1, 1, () => {
    halo(c, '#fff3b4', 0, 0, 96);
    print(c, 'crescent', -64, -64, 128, 128, crescent, 1.2);
    for (const [u, drop, s] of [[-6, 50, 0], [13, 40, 1.4], [27, 24, 2.6]]) {
      const sway = 2.5 * sin(t * 1.2 + s);
      line(c, '#fff3b4aa', 1.2, u < 20 ? u - 2 : 10, u < 20 ? 27 : -26, u + sway, drop);
      glint(c, u + sway, drop + 5, 8, '#fff6c4');
    }
  });
}

// ── Stamper ─────────────────────────────────────────────────────────────────
// Four times life size, foot of the box at the origin. It dozes, it wakes with a rattle, it
// drops: and the ground plate shows where, all the time.

const rust: Paint = ['#5d7486', '#33425a', '#b4ccd2'];
function stripes(g: Brush, x: number, y: number, w: number, h: number, hot: boolean) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = hot ? danger : gold;
  g.fillRect(x, y, w, h);
  for (let u = x - h; u < x + w + h; u += h * 1.7) poly(g, hot ? '#fff3d6' : plum, u, y + h, u + h * 0.8, y + h, u + h * 1.8, y, u + h, y);
  g.restore();
}
function stampFrame(g: Brush) {
  // Behind everything, and only in outline: he goes through it.
  for (const x of [-112, 112]) {
    line(g, '#12303a', 17, x, 0, x, -548);
    line(g, '#2f5f68', 9, x, 0, x, -548);
    line(g, '#4f8a8c', 2.6, x - 2.5, -8, x - 2.5, -548);
    for (const y of [-150, -300, -450]) oval(g, '#12303a', x, y, 11, 8), oval(g, '#4f8a8c', x - 1, y - 1, 6, 4);
  }
  line(g, '#12303a', 26, -126, -556, 126, -556);
  line(g, '#2f5f68', 17, -126, -556, 126, -556);
  line(g, '#4f8a8c', 3, -124, -562, 124, -562);
}
function stampBase(g: Brush, hot: boolean) {
  cut(g, plum, 'M-108 4L-98-19H98L108 4Z');
  stripes(g, -93, -14, 186, 13, hot);
  line(g, '#ffffff8c', 2.4, -92, -13.500, 92, -13.500);
}
function stampBarrel(g: Brush) {
  // Two pipes with the curl in them, a drum, and a dial.
  for (const d of [-1, 1]) at(g, d * 54, -506, 0, 1, 1, () => (curl(g, plum, 34, 15, 23, d, 1), curl(g, brass[0], 34, 15, 14, d, 1)));
  solid(g, brass, 'M-66-536H66L74-508V-420L62-396H-62L-74-420V-508Z', KEY, 9);
  for (const y of [-516, -414]) line(g, brass[1], 4, -70, y, 70, y);
  rivets(g, 3.4, -56, -526, -20, -526, 20, -526, 56, -526, -52, -405, -18, -405, 18, -405, 52, -405);
  ring(g, cream, 0, -464, 35, 35, KEY);
  g.lineWidth = 9;
  for (const [from, to, ink] of [[PI * 0.8, PI * 1.35, '#4fae5c'], [PI * 1.35, PI * 1.75, gold], [PI * 1.75, PI * 2.2, danger]] as const) {
    g.strokeStyle = ink;
    g.lineCap = 'butt';
    g.beginPath();
    g.arc(0, -464, 25, from, to);
    g.stroke();
  }
  g.lineCap = 'round';
}
function stampHead(g: Brush, mood: 'doze' | 'warn' | 'down') {
  // The bottom of it is at the origin.
  solid(g, steel, 'M-34-142H34V-118H-34Z', 5, 5);
  solid(g, rust, 'M-64-126H64L88-98V-34H-88V-98Z', KEY, 9);
  cut(g, plum, 'M-97-42H97V0H-97Z');
  stripes(g, -91, -36, 182, 30, mood !== 'doze');
  rivets(g, 3.6, -74, -92, 74, -92, -74, -54, 74, -54);
  for (const d of [-1, 1]) {
    const x = d * 30, y = -88;
    if (mood === 'doze') {
      ring(g, '#d9cf9a', x, y, 17, 17, 5);
      cut(g, rust[0], `M${x - 18} ${y + 3}Q${x - 18} ${y - 18} ${x} ${y - 18} ${x + 18} ${y - 18} ${x + 18} ${y + 3}Z`, plum, 5);
      line(g, plum, 4, x - 8, y + 9, x + 8, y + 9);
    } else {
      ring(g, mood === 'warn' ? '#fff2b0' : lamp, x, y, 18, 18, 5);
      oval(g, plum, x, y + (mood === 'warn' ? 6 : 3), mood === 'warn' ? 5 : 7, mood === 'warn' ? 6 : 9);
      line(g, plum, 9, x - d * 20, y - 7, x + d * 15, y - 22);
    }
  }
  if (mood === 'doze') cut(g, plum, 'M-11-60Q0-68 11-60 8-50 0-50-8-50-11-60Z');
  else {
    cut(g, '#fffdf0', mood === 'warn' ? 'M-34-68H34V-50H-34Z' : 'M-42-72H42L36-48H-36Z', plum, 5);
    for (const x of [-20, -7, 7, 20]) line(g, plum, 3.6, x, mood === 'warn' ? -68 : -72, x, mood === 'warn' ? -50 : -48);
    line(g, plum, 3.6, -34, -59, 34, -59);
  }
}
const FALL = 217; // from rest to the plate
function stamper(c: Brush, a: RushActor, t: number) {
  const { pose, age = 0 } = a, warn = pose === 'warn', down = pose === 'down';
  const HIT = 0.13, hit = down ? age - HIT : -1, jolt = down ? boing(hit * 0.5, 40, 14) : 0;
  const drop = down ? 24 + (FALL - 24) * clamp(age / HIT) ** 2 : warn ? 24 * clamp(age * 3) : FALL * (1 - clamp(age / 0.26)) ** 1.6;
  print(c, 'stampF', -136, -574, 272, 578, stampFrame, 0.25);
  if (warn || down) {
    // Red light on the spot, brighter as it comes.
    const k = warn ? 0.35 + 0.5 * age : 0.5 * (1 - age);
    faint(c, k, () => {
      c.fillStyle = wash(c, -360 + drop, -6, danger + '30', danger + 'b0');
      c.beginPath();
      c.moveTo(-74, -360 + drop + 130);
      c.lineTo(74, -360 + drop + 130);
      c.lineTo(94, -8);
      c.lineTo(-94, -8);
      c.fill();
    });
  }
  const hot = warn ? sin(t * 40) > -0.2 : down;
  print(c, `stampB${hot}`, -112, -24, 224, 32, (g) => stampBase(g, hot), 0.25);
  const shake = warn ? 4.5 * sin(t * 73) * (0.4 + 0.6 * age) : 0;
  // Rod, then barrel over the top of it.
  const head = -360 + drop + 136;
  line(c, plum, 36, 0, -420, shake, head - 134);
  line(c, steel[1], 25, 0, -420, shake, head - 134);
  line(c, steel[2], 7, -6, -420, shake - 6, head - 134);
  at(c, warn ? shake * 0.4 : 0, -4 * jolt, 0, 1, 1, () => {
    print(c, 'stampD', -108, -566, 216, 178, stampBarrel, 0.25);
    const level = warn ? mix(-0.6, 0.9, clamp(age * 1.6)) + 0.08 * sin(t * 60) : down ? mix(0.9, -1.9, age) : mix(-2, -0.8, age);
    line(c, plum, 7, 0, -464, sin(level) * 25, -464 - cos(level) * 25);
    oval(c, plum, 0, -464, 7);
    ring(c, warn ? (sin(t * 26) > 0 ? danger : '#ffd0c4') : down ? danger : '#4fae5c', 0, -552, 14, 12, 5);
    if (warn || down) halo(c, danger, 0, -552, 62);
  });
  if (warn) for (let i = 0; i < 8; i++) {
    const u = wrap(t * 3 + i / 4, 1), d = i < 4 ? -1 : 1;
    faint(c, 0.9 * (1 - u), () => oval(c, '#ffffff', d * (86 + u * 84), -470 - u * 24 + (i % 2) * 14, 8 + 18 * u, 7 + 13 * u));
  }
  at(c, shake, head, 0, 1 + 0.13 * max(0, jolt), 1 - 0.16 * max(0, jolt), () => {
    const mood = warn ? 'warn' : down ? 'down' : 'doze';
    print(c, `stampH${mood}`, -104, -148, 208, 154, (g) => stampHead(g, mood), 0.25);
  });
  if (hit >= 0 && hit < 0.75) {
    const u = hit / 0.75, e = 1 - (1 - u) ** 3;
    for (const d of [-1, 1]) {
      for (let i = 0; i < 5; i++) faint(c, 1.5 * (1 - u), () => oval(c, i % 2 ? '#ffffff' : '#e9d9bd', d * (96 + (40 + 32 * i) * e), -12 - 16 * i * u * (i % 2 ? 1.6 : 0.6), (24 - 2.5 * i) * (0.5 + 0.7 * e), (20 - 2 * i) * (0.5 + 0.6 * e)));
      faint(c, 1.6 * (1 - u * 1.4), () => {
        for (const [y, s] of [[-26, 1], [-54, 0.8], [-82, 0.55]]) line(c, '#fff6d0', 8, d * (112 + 30 * e), y, d * (112 + (30 + 70 * s) * e + 24), y * 1.35);
      });
    }
  }
  // Snoring.
  if (pose === 'up' && age > 0.34) for (const i of [0, 1]) {
    const u = wrap(t * 0.6 + i / 2, 1), r = 7 + 7 * u;
    faint(c, sin(u * PI) * 1.2, () => at(c, 98 + 22 * u + 6 * sin(u * 8), head - 128 - u * 60, 0, r / 10, r / 10, () => (line(c, plum, 11, -8, -9, 8, -9, -8, 9, 8, 9), line(c, cream, 5, -8, -9, 8, -9, -8, 9, 8, 9))));
  }
}

// ── The machines that keep to the ground ────────────────────────────────────
// Half life size, feet at the origin, facing right. All three wear the brass key.

const EDGE = 3.6, HALF = 0.55; // a little over their boxes, like everybody else
const bar = (c: Brush, ink: string, wide: number, ...points: number[]) => (line(c, plum, wide + 6.5, ...points), line(c, ink, wide, ...points));
type Mood = 'cross' | 'wild' | 'tired' | 'out';
function optic(c: Brush, x: number, y: number, r: number, mood: Mood, lid: string, look = 0.25) {
  lampEye(c, x, y, r, mood === 'tired' ? 'mild' : mood, look);
  if (mood !== 'tired') return;
  c.fillStyle = lid;
  c.beginPath();
  c.arc(x, y, r + 1, PI * 0.96, PI * 2.04);
  c.fill();
  c.lineWidth = EDGE;
  c.strokeStyle = plum;
  c.stroke();
  line(c, plum, EDGE, x - r - 1, y + 1.5, x + r + 1, y + 1.5);
}
// Both of a pair, `d` being the side. A cross pair frowns in at the middle.
const eye2 = (c: Brush, x: number, y: number, d: number, r: number, mood: Mood, lid: string, look = 0.3) => at(c, x, y, 0, -d, 1, () => optic(c, 0, 0, r, mood, lid, look * -d));
function puffing(c: Brush, x: number, y: number, t: number, rate: number, ink: string, size = 1, drift = 0) {
  for (let i = 0; i < 5; i++) {
    const u = wrap(t * rate + i / 5, 1);
    faint(c, sin(u * PI) * 0.85, () => oval(c, ink, x + drift * u * 60 + 7 * sin(i * 3 + u * 4), y - u * 62, (5 + 15 * u) * size, (4.5 + 12 * u) * size));
  }
}
function dizzy(c: Brush, x: number, y: number, rx: number, t: number) {
  for (let i = 0; i < 4; i++) glint(c, x + cos(t * 5 + i * 1.57) * rx, y + sin(t * 5 + i * 1.57) * rx * 0.24, 12, gold);
}
// Beads of sweat off either side: worn out, and no harm to anyone.
function panting(c: Brush, x: number, y: number, t: number) {
  for (let i = 0; i < 4; i++) {
    const u = wrap(t * 1.5 + i / 4, 1), d = i % 2 ? 1 : -1;
    faint(c, 1.3 * (1 - u), () => at(c, d * (x + 26 * u), y - 24 * u + 60 * u * u, d * 0.5, 1, 1, () => cut(c, '#c4f6ff', 'M0-9C5-2 6 6 0 7-6 6-5-2 0-9Z', plum, 2.8)));
  }
}
// The gold light, and which way to come at it.
function beckon(c: Brush, x: number, y: number, r: number, t: number) {
  halo(c, '#ffe27a', x, y, r + 8 * sin(t * 7));
  faint(c, 0.5 + 0.35 * sin(t * 7), () => {
    for (let i = 0; i < 8; i++) {
      const b = (i / 8) * TAU + t * 0.5;
      line(c, '#fff3b8', 4, x + cos(b) * r * 0.62, y + sin(b) * r * 0.62, x + cos(b) * r * 0.86, y + sin(b) * r * 0.86);
    }
  });
}
function hoard(g: Brush, wide: number, rows: number) {
  for (let row = 0; row < rows; row++) for (let i = 0, n = floor(wide / 11) - row; i < n; i++) {
    const x = (i - (n - 1) / 2) * 11, y = -row * 8;
    ring(g, '#fff3e6', x, y, 6.2, 6.2, 2);
    oval(g, '#ffb9a8', x + 1.3, y + 1.8, 3.4);
    oval(g, '#ffffff', x - 1.2, y - 1.2, 2.6);
  }
}
// A spring that has come out of something it should not have.
function sprung(c: Brush, x: number, y: number, a: number, long: number) {
  at(c, x, y, a, 1, 1, () => {
    const n = 6;
    for (const [w, ink] of [[8, plum], [3.6, steel[0]]] as const) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.beginPath();
      c.moveTo(0, 0);
      for (let i = 1; i <= n; i++) c.lineTo(i % 2 ? 9 : -9, (-long * i) / n);
      c.stroke();
    }
  });
}

// Snapper. A tin crab the size of a rowing boat, seen from the front, because that is how a crab
// comes at you: sideways. The lid on its back is where it keeps the pearls.
const lacquer: Paint = ['#f2503c', '#a8283c', '#ff9c7a'], navy: Paint = ['#2f5f8c', '#1a3560', '#7fb8d6'];
function snapBody(g: Brush) {
  solid(g, lacquer, 'M-84-32C-94-76-58-104 0-104 58-104 94-76 84-32 60-14-60-14-84-32Z', EDGE, 10);
  // Two cream bands over the shell, and a barnacle or two.
  for (const d of [-1, 1]) {
    cut(g, cream, d < 0 ? 'M-46-98C-66-80-70-56-66-36L-52-33C-56-56-50-80-34-101Z' : 'M46-98C66-80 70-56 66-36L52-33C56-56 50-80 34-101Z', plum, 2.4);
    for (const [x, y, r] of [[78, -52, 5], [73, -66, 3.6]]) ring(g, '#d9e4d8', d * x, y, r, r, 2.2), oval(g, plum, d * x, y, r * 0.35);
  }
  // Keel of brass, riveted.
  solid(g, brass, 'M-86-34Q0-14 86-34L74-14Q0 2-74-14Z', EDGE, 6);
  rivets(g, 2.4, -66, -20, -44, -14, -22, -11, 0, -10, 22, -11, 44, -14, 66, -20);
}
// A portcullis when it means it; when it is done for the day, just a hole to breathe through.
function snapMouth(g: Brush, slack: boolean) {
  if (slack) {
    cut(g, '#5a1626', 'M-26-58Q0-66 26-58 32-32 0-30-32-32-26-58Z', plum, EDGE);
    cut(g, '#ff7a8c', 'M-20-38Q0-50 20-38 14-31 0-31-14-31-20-38Z');
    for (const x of [-13, 0, 13]) cut(g, '#fffdf0', `M${x - 5} -59h10l-5 8Z`, plum, 2);
    return;
  }
  cut(g, '#5a1626', 'M-46-34C-44-60-24-70 0-70 24-70 44-60 46-34 24-45-24-45-46-34Z', plum, EDGE);
  for (const x of [-30, -15, 0, 15, 30]) cut(g, '#fffdf0', `M${x - 6} ${-68 + x * x * 0.011}h12l-6 15Z`, plum, 2);
  for (const x of [-34, -22, -7.5, 7.5, 22, 34]) cut(g, '#fffdf0', `M${x - 5.5} ${-43 + abs(x) * 0.17}h11l-5.500-11Z`, plum, 2);
}
const snapLid = (g: Brush) => {
  solid(g, navy, 'M-38 0C-34-22 34-22 38 0 24 8-24 8-38 0Z', EDGE, 6);
  cut(g, cream, 'M-13-12L-4-13 0-19 4-13 13-12 6-7 8 0 0-3-8 0-6-7Z', plum, 2.2);
  rivets(g, 2, -27, -3, 27, -3);
};
const clawTop = (g: Brush) => (solid(g, lacquer, 'M-14 8C-24-26 6-54 46-48 62-44 68-32 64-22L54-27 48-15 39-25 31-13 24-20C18-14 17-4 17 8Z', EDGE, 7), cut(g, cream, 'M58-42Q68-34 64-22L54-27Z', plum, 2.4));
const clawLow = (g: Brush) => solid(g, lacquer, 'M-13-4C4-10 18-7 32-7L41-15 48-5 61-12C67 1 52 24 24 25 0 25-17 11-13-4Z', EDGE, 6);
function snapper(c: Brush, a: RushActor, t: number) {
  const { pose, age = 9 } = a, open = pose === 'idle', warn = pose === 'warn', charge = pose === 'charge', hurt = pose === 'hurt', dead = pose === 'dead';
  const u = (a.spin ?? 0) * 3.4, spring = hurt ? boing(age, 22, 5) : 0, sink = dead ? clamp(age * 2) : 0;
  const low = open ? 13 + 2.4 * sin(t * 5) : warn ? -10 : dead ? 16 * sink : charge ? -3 + 3 * abs(sin(u)) : hurt ? -14 * spring : 0;
  cut(c, '#3b1c2640', 'M-126 3Q0-14 126 3Z');
  if (dead || hurt) puffing(c, 0, -110, t, 0.9, '#4a3a4c', 1.2);
  if (warn || charge) for (const d of [-1, 1]) puffing(c, d * 74, -128, t + d, 1.5, '#fffdf2', 0.8, d * 0.4);
  c.save();
  if (warn) c.translate(2.4 * sin(t * 67), 0);
  if (charge) c.rotate(0.07);
  if (hurt) c.rotate(-0.16 * spring);
  if (dead) c.rotate(0.13 * sink + 0.015 * sin(t * 30)), c.translate(0, 6 * sink);
  key(c, -8, -98 + low, open ? 0.5 : 0.24, 1.25, dead ? 0.5 : t * (open ? 1.2 : warn ? 15 : charge ? 11 : 4));
  // Chimneys, each ending the way everything here does.
  for (const d of [-1, 1]) at(c, d * 60, -74 + low, 0, 1, 1, () => print(c, `snapPipe${d}`, -44, -62, 88, 68, (g) => (curl(g, plum, 34, 12, 18, d, 1), curl(g, brass[0], 34, 12, 11, d, 1), at(g, -1.5 * d, -1, 0, 1, 1, () => curl(g, brass[2], 34, 12, 2.6, d, 1))), HALF));
  // Six legs. At rest they go out from under it.
  for (const d of [-1, 1]) for (const i of [2, 1, 0]) {
    const f = u + i * 2.1 + (d > 0 ? PI : 0), step = charge ? 13 : warn ? 3 : 0, q = charge ? f : t * 30 + i;
    const splay = open ? 22 : dead ? 30 : 0, fx = d * (62 + i * 21 + splay) + cos(q) * step, fy = -max(0, -sin(q)) * step - (dead ? 26 * sink * (i === 1 ? 1 : 0.4) : 0);
    bar(c, i === 1 ? navy[0] : navy[1], 8, d * (40 + i * 12), -26 + low, d * (66 + i * 20 + splay * 0.6), (open ? -30 : -46) + i * 5 + low * 0.5, fx, fy - 3);
  }
  // The far reach of each arm, then the body over the shoulders.
  const arms = [-1, 1].map((d) => {
    const lead = d > 0, jaw = open ? 0.34 + 0.05 * sin(t * 5) : warn ? 0.2 + 0.34 * abs(sin(t * 13 + d)) : charge ? 0.1 + 0.3 * abs(sin(t * 19 + d)) : hurt ? 0.6 : 0.3;
    const [x, y, turn] = open ? [106, -30, 0.3] : warn ? [121, -92 + 6 * sin(t * 13 + d), -0.92] : charge ? (lead ? [100, -52, -0.12] : [92, -70, -0.7]) : hurt ? [118, -92 - 12 * spring, -1.1] : dead ? [110, -28, 0.36] : [100, -60, -0.4];
    return { d, x: x * d, y: y + (open || dead ? 0 : low), turn, jaw };
  });
  for (const { d, x, y } of arms) bar(c, navy[0], 11, d * 62, -52 + low, d * 94, mix(-52 + low, y, 0.35) + (y < -80 ? 12 : -8), x - d * 6, y);
  at(c, 0, low, 0, 1, 1, () => {
    print(c, 'snapBody', -96, -110, 192, 116, snapBody, HALF);
    print(c, `snapMouth${open || dead}`, -52, -76, 104, 50, (g) => snapMouth(g, open || dead), HALF);
    if (open || hurt || dead) {
      // Lid up. That is what all this has been about.
      oval(c, plum, 0, -100, 38, 13);
      oval(c, '#ffd75a', 0, -100, 33, 9);
      if (open) beckon(c, 0, -112, 66, t);
      at(c, 0, -100, 0, 1, 1, () => print(c, 'hoardS', -36, -32, 72, 44, (g) => hoard(g, 56, 3), HALF));
      const wag = open ? 0.06 * sin(t * 5) : 0.3 * spring;
      at(c, -36, -103, -1.85 + wag - (dead ? 0.5 * sink : 0), 1, 1, () => at(c, 38, 0, 0, 1, 1, () => print(c, 'snapLid', -44, -26, 88, 38, snapLid, HALF)));
    } else at(c, 0, -99 - (warn ? 5 * abs(sin(t * 20)) : 0), warn ? 0.05 * sin(t * 40) : 0, 1, 1, () => print(c, 'snapLid', -44, -26, 88, 38, snapLid, HALF));
    if (hurt) sprung(c, 12, -104, 0.4 + 0.5 * spring, 40 + 26 * spring);
  });
  // Eyes on stalks say the rest.
  const mood: Mood = hurt || dead ? 'out' : open ? 'tired' : warn ? 'wild' : 'cross';
  for (const d of [-1, 1]) {
    const x = d * (open ? 58 : dead ? 62 : 47) + (charge ? 6 : 0), y = (open ? -112 : dead ? -92 : warn ? -146 : -134) + low + (open ? 2 * sin(t * 5 + d) : 0);
    bar(c, navy[0], 7, d * 38, -88 + low, d * (open ? 54 : 44), (y - 88 + low) / 2, x, y + 8);
    eye2(c, x, y, d, 15, mood, lacquer[0], mood === 'tired' ? 0.1 : 0.3);
  }
  for (const { d, x, y, turn, jaw } of arms) at(c, x, y, 0, d, 1, () => at(c, 0, 0, turn, 0.92, 0.92, () => {
    at(c, 0, 0, jaw * 0.7, 1, 1, () => print(c, 'clawLow', -22, -22, 92, 54, clawLow, HALF));
    at(c, 0, 0, -jaw, 1, 1, () => print(c, 'clawTop', -28, -58, 100, 72, clawTop, HALF));
    ring(c, brass[0], 0, 0, 8, 8, EDGE);
  }));
  if (open) panting(c, 86, -96, t);
  if (charge) for (let i = 0; i < 6; i++) {
    const v = wrap(t * 3 + i / 6, 1);
    faint(c, 1 - v, () => oval(c, i % 2 ? '#ffffff' : '#f0dcc0', -96 - v * 70, -6 - v * 26 * grain(i + 2), 7 + 12 * v));
  }
  if (hurt || dead) dizzy(c, 0, -170 + low, 58, t);
  c.restore();
}

// Croaker. Painted like the small bright frogs one does not pick up. Its throat is a concertina,
// its legs are bed springs, and on top of its head there is a bell to ring.
const flame: Paint = ['#ff9030', '#c94f2c', '#ffd78a'];
function toadBody(g: Brush) {
  solid(g, flame, 'M-70-10C-94-50-78-100-40-106-20-112 20-112 40-106 78-100 94-50 70-10 40 6-40 6-70-10Z', EDGE, 10);
  for (const [x, y, rx, ry] of [[-60, -76, 10, 8], [62, -78, 9, 8], [-74, -52, 6, 7], [72, -50, 8, 9], [-20, -94, 8, 5], [22, -95, 7, 5], [-52, -96, 5, 4], [2, -84, 5, 4]]) oval(g, navy[1], x, y, rx, ry), oval(g, navy[0], x - 1.4, y - 1.4, rx * 0.66, ry * 0.62);
  cut(g, cream, 'M-54-44Q0-30 54-44 60-18 34-2 0 3-34-2-60-18-54-44Z', plum, 2.4);
  for (const x of [-30, -10, 10, 30]) line(g, '#d9b48e', 2.6, x * 1.1, -22, x, -5);
}
const toadFoot = (g: Brush) => {
  solid(g, navy, 'M-18 1C-24-18-6-24 8-18L30-15Q38-15 36-9L30-7 40-6Q46-3 40 1Z', EDGE, 5);
  for (const [x, y] of [[33, -12], [38, -3]]) oval(g, flame[0], x, y, 3.4, 2.8);
};
const bell = (g: Brush, up: boolean) => {
  solid(g, navy, 'M-30 5Q-30-5 0-6 30-5 30 5 0 11-30 5Z', EDGE, 4);
  if (!up) return solid(g, steel, 'M-23 0Q0-13 23 0 0 6-23 0Z', EDGE, 4);
  solid(g, ['#ffc83d', '#d97f28', '#fff6b8'], 'M-26-3C-26-32 26-32 26-3 14 3-14 3-26-3Z', EDGE, 7);
  ring(g, '#fff6c8', 0, -29, 6, 5, 3);
};
const him = { aloft: false, landed: -9 };
function croaker(c: Brush, a: RushActor, t: number) {
  const { pose, age = 9 } = a, open = pose === 'idle', warn = pose === 'warn', charge = pose === 'charge', hurt = pose === 'hurt', dead = pose === 'dead';
  const aloft = charge && a.vy !== 0, rising = aloft && a.vy < 0;
  if (aloft) him.landed = t;
  him.aloft = aloft;
  const since = t - him.landed, land = !aloft && since >= 0 ? boing(since, 18, 5) : 0, ding = hurt ? boing(age, 26, 5) : 0, sink = dead ? clamp(age * 2) : 0;
  // How far the springs in its legs are let out.
  const reach = aloft ? (rising ? 46 : 30) : warn ? 4 + 5 * abs(sin(t * 9)) : open || dead ? 0 : 14;
  const seat = -10 - reach, puff = warn ? clamp(age * 1.4) * (0.72 + 0.28 * sin(t * 15)) : charge && !aloft ? clamp(1 - since * 2.4) : 0;
  if (!aloft) cut(c, '#3b1c2640', 'M-112 3Q0-13 112 3Z');
  if (dead || hurt) puffing(c, 0, -110, t, 0.9, '#4a3a4c', 1.2);
  if (warn) for (const d of [-1, 1]) puffing(c, d * 84, -84, t + d, 1.6, '#fffdf2', 0.6, d * 0.8);
  c.save();
  if (warn) c.translate(1.8 * sin(t * 61), 0);
  if (aloft) c.translate(0, 8), c.rotate(rising ? -0.14 : 0.12);
  if (dead) c.rotate(-0.16 * sink), c.translate(0, 5 * sink);
  c.scale(1 + 0.16 * land + 0.2 * ding + (open ? 0.05 : 0) + (warn ? 0.05 : 0), 1 - 0.24 * land - 0.3 * ding - (warn ? 0.07 : 0));
  key(c, 0, seat - 74, aloft ? 0.3 : 0.62, 1.2, dead ? 0.5 : t * (open ? 1.2 : warn ? 14 : 6));
  // Back legs.
  for (const d of [-1, 1]) {
    const hx = d * (open || dead ? 74 : 66), hy = seat - 16, fx = d * (open || dead ? 98 : aloft ? 58 : 74), fy = aloft ? (rising ? 8 : -2) : 0, n = 5;
    for (const [w, ink] of [[10, plum], [4.4, steel[0]]] as const) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.beginPath();
      c.moveTo(hx, hy);
      for (let i = 1; i <= n; i++) c.lineTo(mix(hx, fx - d * 6, i / n) + (i < n ? (i % 2 ? 13 : -13) : 0), mix(hy, fy - 10, i / n));
      c.stroke();
    }
    at(c, fx, fy, aloft ? d * 0.7 : 0, d, 1, () => print(c, 'toadFoot', -28, -28, 80, 36, toadFoot, HALF));
    at(c, hx, hy, 0, d, 1, () => print(c, 'toadHip', -34, -34, 68, 62, (g) => (solid(g, navy, 'M-26 4C-30-24 10-34 24-14 32 6 14 22-6 22-20 20-26 14-26 4Z', EDGE, 7), oval(g, flame[0], 4, -8, 6, 5), oval(g, flame[0], 12, 5, 4, 3.4)), HALF));
  }
  at(c, 0, seat, 0, 1, 1, () => {
    print(c, 'toadBody', -96, -116, 192, 126, toadBody, HALF);
    // Mouth, over the bib.
    const wide = aloft || hurt ? 1 : open ? 0.6 : warn ? 0.25 : 0;
    cut(c, '#8e1f2c', `M-60-58Q0-38 60-58 60 ${round(-44 + 18 * wide)} 0 ${round(-38 + 26 * wide)}-60 ${round(-44 + 18 * wide)}-60-58Z`, plum, EDGE);
    if (open || dead) {
      // Tongue, all the way down.
      const lick = 4 * sin(t * 5);
      for (const [w, ink] of [[25, plum], [18, '#ff7a8c']] as const) {
        c.lineWidth = w;
        c.strokeStyle = ink;
        c.beginPath();
        c.moveTo(10, -42);
        c.bezierCurveTo(30, -26, 40 + lick, -12, 46 + lick, 2);
        c.stroke();
      }
      line(c, '#d9506c', 3, 18, -34, 34, -20, 41 + lick, -4);
    }
    // The concertina.
    const rx = 36 + 30 * puff, ry = 13 + 26 * puff, cy = -22 + 5 * puff;
    if (puff > 0.06) {
      ring(c, mixInk('#ffe0b0', '#ff8a78', puff), 0, cy, rx, ry, EDGE);
      c.lineWidth = 2.6;
      c.strokeStyle = '#b8503ccc';
      c.beginPath();
      for (const k of [-0.72, -0.4, 0, 0.4, 0.72]) {
        const e = Math.sqrt(1 - k * k) * ry * 0.92;
        c.moveTo(k * rx, cy - e);
        c.quadraticCurveTo(k * rx * 1.24, cy, k * rx, cy + e);
      }
      c.stroke();
      oval(c, '#ffffffb0', -rx * 0.42, cy - ry * 0.48, rx * 0.2, ry * 0.18);
    }
    // Hands.
    for (const d of [-1, 1]) {
      const up = aloft ? 1 : 0;
      bar(c, navy[0], 9, d * 46, -24, d * (up ? 74 : 56), up ? -44 : -8, d * (up ? 88 : open ? 60 : 50), up ? -62 : -seat - 4);
      ring(c, navy[0], d * (up ? 90 : open ? 62 : 50), up ? -66 : -seat - 6, 8, 7, EDGE);
    }
    const mood: Mood = hurt || dead ? 'out' : open ? 'tired' : warn ? 'wild' : 'cross';
    for (const d of [-1, 1]) at(c, d * 42, -106 + (open ? 2 * sin(t * 4 + d) : 0), 0, 1, 1, () => {
      print(c, 'toadBrow', -30, -30, 60, 60, (g) => solid(g, flame, 'M-24 6C-28-32 28-32 24 6 12 18-12 18-24 6Z', EDGE, 7), HALF);
      eye2(c, 0, -5, d, 15.5, mood, flame[0]);
    });
    // And the bell.
    const rung = hurt && age < 0.5;
    if (open) beckon(c, 0, -126, 62, t);
    at(c, 0, -112 + (open ? -7 - 4 * sin(t * 7) : rung ? 5 : 0), open ? 0.05 * sin(t * 7) : 0, 1, rung ? 0.62 : 1, () => print(c, `bell${open || hurt}`, -36, -40, 72, 54, (g) => bell(g, open || hurt), HALF));
    if (open) chevrons(c, 0, -208, 1, t, gold);
    if (hurt) for (const d of [-1, 1]) for (const [r, k] of [[46, 1], [62, 0.7], [78, 0.45]]) faint(c, k * clamp(1.6 - age * 1.8), () => arc(c, '#fff3b8', 5, 0, -122, r + 26 * age, d > 0 ? -0.75 : PI - 0.35, d > 0 ? 0.35 : PI + 0.75));
  });
  if (open) panting(c, 80, -92, t);
  if (dead) sprung(c, -60, -20, -0.9, 52 + 6 * sin(t * 20)), sprung(c, 66, -16, 1.1, 44);
  if (hurt || dead) dizzy(c, 0, seat - 158, 54, t);
  if (aloft) for (let i = 0; i < 4; i++) faint(c, 0.75, () => line(c, foam, 4, -54 + i * 36, (rising ? 30 : -150) + 12 * grain(i + floor(t * 20)), -54 + i * 36, (rising ? 66 : -190) + 16 * grain(i + 5 + floor(t * 20))));
  c.restore();
}

// Grinder. A millstone that got tired of waiting for corn. The rim turns, the face does not.
const copper: Paint = ['#f08b3a', '#a8452f', '#ffd28a'], stoneware: Paint = ['#eadfc8', '#b09c92', '#fffdf4'];
function toothed(n: number, r: number, root: number) {
  let d = '';
  for (let i = 0; i < n; i++) for (const [u, q] of [[0.06, root], [0.2, r], [0.62, r], [0.76, root]]) {
    const b = ((i + u) / n) * TAU;
    d += `${d ? 'L' : 'M'}${(cos(b) * q).toFixed(1)} ${(sin(b) * q).toFixed(1)}`;
  }
  return d + 'Z';
}
function grindRim(g: Brush) {
  solid(g, copper, toothed(12, 82, 66), EDGE, 7);
  arc(g, copper[1], 6, 0, 0, 58, 0, TAU);
  // One tooth in three has been filed.
  for (let i = 0; i < 12; i += 3) at(g, 0, 0, ((i + 0.41) / 12) * TAU, 1, 1, () => cut(g, steel[0], 'M70-10L82-12V12L70 10Z', plum, 3));
  for (let i = 0; i < 12; i++) rivets(g, 2.8, cos((i / 12) * TAU + 0.7) * 58, sin((i / 12) * TAU + 0.7) * 58);
}
function grindFace(g: Brush, wild: boolean) {
  solid(g, stoneware, 'M-51 0A51 51 0 1 1 51 0 51 51 0 1 1-51 0Z', EDGE, 9);
  g.save();
  g.beginPath();
  g.arc(0, 0, 49, 0, TAU);
  g.clip();
  // Furrows, as a miller cuts them.
  for (let i = 0; i < 10; i++) at(g, 0, 0, (i / 10) * TAU, 1, 1, () => line(g, '#cdbba6', 3, 36, -3, 52, 7));
  g.restore();
  for (const x of [-36, 36]) oval(g, '#ffab8c', x, 10, 8, 5.5);
  if (wild) return;
  cut(g, '#fffdf0', 'M-33 12Q0 4 33 12 34 30 0 33-34 30-33 12Z', plum, EDGE);
  line(g, plum, 2.8, -33, 21, 0, 19, 33, 21);
  for (const x of [-20, -7, 7, 20]) line(g, plum, 2.8, x, 9, x, 31);
}
const stirred = { x: NaN, t: -9, way: 1 };
function grinder(c: Brush, a: RushActor, t: number) {
  const { pose, age = 9 } = a, open = pose === 'idle', warn = pose === 'warn', charge = pose === 'charge', hurt = pose === 'hurt', dead = pose === 'dead';
  const { x } = a;
  if (abs(x - stirred.x) > 0.05 && abs(x - stirred.x) < 30 && charge) stirred.t = t;
  stirred.x = x;
  const rolling = charge && t - stirred.t < 0.06, knock = hurt ? boing(age, 22, 5) : 0, sink = dead ? clamp(age * 2) : 0;
  const spin = (a.spin ?? 0) * a.face + (warn ? t * 13 : charge && !rolling ? t * 7 : open ? 0.12 * sin(t * 2.4) : 0);
  cut(c, '#3b1c2640', 'M-92 3Q0-12 92 3Z');
  if (dead || hurt) puffing(c, 0, -130, t, 0.9, '#4a3a4c', 1.2);
  if (warn || charge) puffing(c, -30, -150, t, 1.5, '#fffdf2', 0.8, -0.5);
  c.save();
  if (warn) c.translate(2.4 * sin(t * 67), -3 * abs(sin(t * 23)));
  if (hurt) c.translate(-14 * knock, 0), c.rotate(-0.2 * knock);
  if (open) c.rotate(0.03 * sin(t * 2.4));
  if (dead) c.rotate(0.2 * sink);
  c.translate(0, -73 + (open ? 3 : 0) + 6 * sink);
  key(c, -34, -58, -0.56, 1.25, dead ? 0.5 : t * (open ? 1.2 : warn ? 15 : charge ? 11 : 4));
  // The hopper it throws its cogs out of.
  at(c, 22, -70, 0.3, 1, 1, () => print(c, 'hopper', -28, -30, 56, 46, (g) => (solid(g, brass, 'M-22-24H22L12 8H-12Z', EDGE, 5), oval(g, plum, 0, -24, 18, 4)), HALF));
  if (warn && age < 1) for (let i = 0; i < 3; i++) {
    const u = age - 0.1 - i * 0.22;
    if (u > 0) at(c, 32 + (i - 0.4) * 60 * u, -92 - 760 * u, t * 9 + i, 0.8, 0.8, () => print(c, 'spark', -24, -24, 48, 48, (g) => gear(g, 0, 0, 20, 8, gold, plum), HALF));
  }
  if (rolling) for (let i = 0; i < 4; i++) faint(c, 0.8 - i * 0.16, () => arc(c, i % 2 ? '#fff6d0' : '#ffb45c', 7 - i, 0, 0, 92 + i * 7, PI * 0.72 + 0.07 * sin(t * 40 + i), PI * (1.24 - i * 0.05)));
  at(c, 0, 0, spin, 1, 1, () => print(c, 'grindRim', -86, -86, 172, 172, grindRim, HALF));
  // The light stays put while the rim goes round.
  arc(c, '#fffbe690', 5, 0, 0, 61, PI * 1.08, PI * 1.5);
  arc(c, '#4a102e4a', 10, 0, 0, 59, PI * 0.06, PI * 0.6);
  const agape = open || hurt || dead;
  print(c, `grindFace${agape}`, -58, -58, 116, 116, (g) => grindFace(g, agape), HALF);
  if (agape) {
    // Jaw dropped, and the takings in plain sight.
    const gape = 4 * sin(t * 5);
    cut(c, '#6a1a2a', 'M-36 6Q0-2 36 6 40 46 0 48-40 46-36 6Z', plum, EDGE);
    if (open) beckon(c, 0, 26, 76, t);
    cut(c, '#ffd75a', 'M-29 12Q0 5 29 12 32 40 0 42-32 40-29 12Z');
    at(c, 0, 36, 0, 0.92, 0.92, () => print(c, 'hoardG', -30, -26, 60, 36, (g) => hoard(g, 46, 3), HALF));
    for (const v of [-22, -7, 8, 23]) cut(c, '#fffdf0', `M${v - 7} ${6 - abs(v) * 0.02}h13l-6.500 9Z`, plum, 2.4);
    if (open) at(c, 16, 40, 0.3 + 0.03 * gape, 1, 1, () => cut(c, '#ff7a8c', 'M-13-6Q12-10 22 4 26 18 14 19 0 18-13 8Z', plum, EDGE));
  }
  const mood: Mood = hurt || dead ? 'out' : open ? 'tired' : warn ? 'wild' : 'cross';
  for (const d of [-1, 1]) eye2(c, 5 + d * 19, -16, d, 14.5, mood, stoneware[0], 0.34);
  c.translate(0, 73);
  if (open) panting(c, 78, -112, t);
  if (rolling) for (let i = 0; i < 9; i++) {
    const v = wrap(t * 4 + grain(i), 1);
    faint(c, 1.3 * (1 - v), () => line(c, i % 2 ? '#fff3b0' : '#ff9a45', 5 - 3 * v, -26 - v * 110, -4 - sin(v * PI * 0.7) * (20 + 50 * grain(i + 4)), -44 - v * 122, -6 - sin(v * PI * 0.7) * (24 + 56 * grain(i + 4))));
  }
  if (hurt) sprung(c, 40, -128, 0.7 + 0.5 * knock, 40 + 24 * knock);
  if (hurt || dead) dizzy(c, 0, -172, 56, t);
  c.restore();
}

// ── What they throw ─────────────────────────────────────────────────────────

const wavePrint = (g: Brush) => {
  cut(g, '#1f9cc4', 'M-66 2C-44-4-40-34-24-58-8-84 30-92 48-70 58-56 50-38 36-40 28-42 28-52 36-54 24-62 10-46 14-24 18-8 40 0 66 2Z', plum, KEY);
  cut(g, '#6fe4ec', 'M-46-2C-30-12-26-40-14-56 0-74 26-80 40-68 20-68 2-50 2-26 2-12 8-4 14-2Z');
  cut(g, foam, 'M-24-58C-8-84 30-92 48-70 54-62 52-52 48-46 46-60 30-72 12-66-2-62-14-54-24-58Z');
};
function bosspart(c: Brush, a: RushActor, t: number) {
  if (a.pose === 'wave') {
    // Leans the way it is going.
    const k = 0.07 * sin(t * 17);
    at(c, 0, 0, 0, (a.vx < 0 ? -1 : 1) * (1 + k), 1.04 - k, () => print(c, 'ripple', -72, -92, 144, 100, wavePrint, 0.25));
    for (let i = 0; i < 4; i++) {
      const u = wrap(t * 2.6 + i / 4, 1);
      faint(c, 1 - u, () => oval(c, foam, (a.vx < 0 ? 1 : -1) * (44 + u * 60), -8 - sin(u * PI) * 34, 8 - 5 * u));
    }
  } else if (a.pose === 'cog') {
    c.translate(0, -80);
    for (const [x, long] of [[-52, 70], [-18, 110], [18, 96], [52, 64]]) faint(c, 0.7, () => line(c, '#fff0c4', 7, x, -92, x, -92 - long - 14 * sin(t * 40 + x)));
    at(c, 0, 0, a.spin ?? t * 6, 1, 1, () => print(c, 'cogfall', -92, -92, 184, 184, (g) => {
      solid(g, ['#ffc23a', '#c96a28', '#fff2a6'], toothed(9, 84, 62), KEY, 9);
      ring(g, '#8f4a2a', 0, 0, 34, 34, KEY);
      ring(g, steel[0], 0, 0, 17, 17, KEY);
      for (let i = 0; i < 9; i++) rivets(g, 4, cos((i / 9) * TAU + 1) * 48, sin((i / 9) * TAU + 1) * 48);
    }, 0.25));
  } else {
    // Something is coming down here. It darkens and tightens until it does.
    const near = clamp(a.age ?? 0.5), rx = a.w * 2 * (1.12 - 0.22 * near), on = 0.62 + 0.38 * sin(t * (9 + 16 * near));
    c.translate(0, -a.h * 2);
    // A red light down the way it will fall, so it shows from across the deck.
    c.fillStyle = wash(c, -440, 0, danger + '00', danger + '38', danger + '8c');
    c.fillRect(-rx * 0.86, -440, rx * 1.72, 440);
    faint(c, 0.4 + 0.4 * near, () => oval(c, '#2a0d1c', 0, 0, rx, 22));
    faint(c, on, () => {
      c.lineWidth = 13;
      c.strokeStyle = foam;
      c.beginPath();
      c.ellipse(0, 0, rx, 24, 0, 0, TAU);
      c.stroke();
      c.lineWidth = 8;
      c.strokeStyle = danger;
      c.setLineDash([26, 15]);
      c.lineDashOffset = -t * 60;
      c.beginPath();
      c.ellipse(0, 0, rx, 24, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    });
    at(c, 0, -150, 0, 1.5, 1.5, () => chevrons(c, 0, 0, 1, t * (1 + near)));
  }
}

/** Draws it if it is one of these. Boxes of air want their corner; everything else its foot. */
export function second(c: Brush, a: RushActor, t: number, eye: View): boolean {
  if (a.kind === 'wind' || a.kind === 'moon') {
    (a.kind === 'wind' ? wind : moon)(c, a, t, eye);
    return true;
  }
  const machine = a.kind === 'snapper' ? snapper : a.kind === 'croaker' ? croaker : a.kind === 'grinder' ? grinder : undefined;
  const thing = a.kind === 'clam' ? clam : a.kind === 'lily' ? lily : a.kind === 'stamper' ? stamper : a.kind === 'bosspart' ? bosspart : undefined;
  if (!machine && !thing) return false;
  c.save();
  c.translate(a.x + a.w / 2, a.y + a.h);
  if (machine) c.scale(HALF * (a.face || 1), HALF), machine(c, a, t);
  else c.scale(0.25, 0.25), thing!(c, a, t);
  c.restore();
  return true;
}
