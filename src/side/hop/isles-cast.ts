// Who lives on the Saltwind Isles. As in art.ts, creatures are drawn four times life size,
// feet at the origin, facing right; the engine has already moved there and dimmed a blink.
import type { Actor } from '../art';
import { type Brush, cut, line, oval, poly } from '../../runner/ink';
import { at, clamp, faint, glint, gold, halo, inked, limb, mix, paper, plum, print, quarter, ring } from './press';

const { abs, atan2, cos, floor, max, min, PI, round, sin } = Math;
const TAU = PI * 2;

// How long this one has held its pose. Things that stay put are told apart by where they are.
const holds = new Map<string, { pose: string; since: number; seen: number }>();
function held(a: Actor, t: number) {
  const key = `${a.kind}${round(a.x)}`;
  let h = holds.get(key);
  if (!h || t < h.seen || t - h.seen > 0.5) {
    if (holds.size > 60) holds.clear();
    holds.set(key, (h = { pose: a.pose, since: -9, seen: t }));
  } else if (h.pose !== a.pose) Object.assign(h, { pose: a.pose, since: t });
  h.seen = t;
  return t - h.since;
}

// ── Snapshell ───────────────────────────────────────────────────────────────
// Shut, a plump striped cushion. Open, nothing but teeth. `open` runs 0 to 1.
function clam(c: Brush, open: number, breath: number) {
  const lift = open * 54;
  if (open > 0.02) {
    inked(c, '#5c1030', `M-54-20L-50 ${round(-34 - lift)}Q0 ${round(-54 - lift)} 50 ${round(-34 - lift)}L54-20Q0-2-54-20Z`);
    // Tongue, and the pearl it is guarding.
    at(c, 0, -20, 0, 1, clamp(open * 1.2), () => {
      cut(c, '#e2486a', 'M-38 4Q-34-22-8-20 0-14 8-20 34-22 38 4Q0 14-38 4Z');
      cut(c, '#ff8a94', 'M-30-2Q-26-16-9-14L-2-10Q-16-8-30-2Z');
    });
    at(c, 0, -34 - lift, 0, 1, clamp(open * 1.3), () => {
      for (let i = 0; i < 6; i++) cut(c, '#fffbea', `M${-46 + i * 16} ${-4 - (i % 5 ? 4 : 0)}h15L${-38.5 + i * 16} ${i % 2 ? 22 : 17}Z`, plum, 3.6);
    });
  }
  // Lower valve.
  inked(c, '#c43f5c', 'M-64-26C-64-4-44 3-26 3H26C44 3 64-4 64-26Q32-14 0-14T-64-26Z');
  for (const u of [-42, -21, 0, 21, 42]) line(c, '#ffd9b8', 5, u, -14 + abs(u) * -0.12, u * 0.72, -2);
  if (open > 0.02) at(c, 0, -18, 0, 1, clamp(open * 1.3), () => {
    for (let i = 0; i < 5; i++) cut(c, '#fffbea', `M${-40 + i * 16} ${i % 4 ? 5 : 1}h15L${-32.5 + i * 16} ${i % 2 ? -14 : -20}Z`, plum, 3.6);
  });
  else line(c, plum, 5, -58, -23, -30, -16, 0, -14, 30, -16, 58, -23);
  // Upper valve: ribs fan out from the hinge to a scalloped rim.
  at(c, 0, -lift + breath * -2, 0, 1 + breath * 0.02, 1 + breath * 0.035 - open * 0.1, () => {
    inked(c, '#ee5f66', 'M-66-26C-70-62-38-90-12-90Q0-96 12-90C38-90 70-62 66-26Q56-15 46-24 36-10 24-20 12-6 0-18-12-6-24-20-36-10-46-24-56-15-66-26Z');
    cut(c, '#b8395c', 'M66-26C70-62 38-90 12-90 40-76 50-52 46-24 56-15 66-26 66-26ZM-66-26Q-66-32-65-36-54-26-46-32-36-20-24-28-12-14 0-26 12-14 24-28 36-20 46-32 58-28 65-38L66-26Q56-15 46-24 36-10 24-20 12-6 0-18-12-6-24-20-36-10-46-24-56-15-66-26Z');
    for (const [u, v] of [[-46, -34], [-24, -31], [0, -28], [24, -31], [46, -34]]) line(c, '#ffe0be', u ? 7 : 8, u * 0.16, -84, u * 0.7, -66 + abs(u) * 0.1, u, v);
    line(c, '#ffa59a', 5, -56, -46, -46, -66, -30, -78);
    inked(c, '#ffe0be', 'M-15-86Q-14-98 0-99 14-98 15-86 0-80-15-86Z', 5);
  });
  // Eyes: dozing on the rim, or wide awake above it.
  for (const s of [-1, 1]) {
    const x = s * 20, y = open > 0.3 ? -88 - lift : -26;
    if (open > 0.3) {
      limb(c, '#f7a08c', 5, x * 0.8, y + 12, x, y);
      ring(c, '#fffdf0', x, y - 6, 11, 11, 5);
      oval(c, plum, x + 2, y - 4, 5, 6);
      line(c, plum, 6, x - s * 14, y - 13, x + s * 9, y - 21);
    } else {
      ring(c, '#fffdf0', x, y - 1, 9, 8, 4.4);
      cut(c, '#ee5f66', `M${x - 9} ${y - 1}Q${x - 8} ${y - 10} ${x} ${y - 10}T${x + 9} ${y - 1}Z`);
      line(c, plum, 4, x - 9, y - 1, x + 9, y - 1);
      oval(c, plum, x + 1, y + 2.4, 3, 2.4);
    }
  }
}

// Out over a pit a snapshell has only an old mooring post to sit on. Scenery, so no key line.
export function post(c: Brush, x: number, foot: number, deep: number) {
  poly(c, '#5f4132', x - 6, foot, x + 6, foot, x + 5, deep, x - 5, deep);
  poly(c, '#8a6248', x - 6, foot, x - 1, foot, x - 1.4, deep, x - 5, deep);
  line(c, '#4a3128', 1, x + 1.5, foot + 14, x + 1, foot + 34);
  for (const y of [foot + 7, foot + 10]) line(c, '#c2a273', 1.8, x - 6.4, y, x + 6.4, y + 0.8);
  poly(c, '#4a3128', x - 11, foot - 1, x + 11, foot - 1, x + 9, foot + 3, x - 9, foot + 3);
}

// ── Gannet ──────────────────────────────────────────────────────────────────
function gannetWing(c: Brush, a: number, far: boolean) {
  at(c, far ? 6 : -4, -54, a, 1, 1, () => {
    inked(c, far ? '#c3cfd8' : '#fffaf0', 'M-14 8C-14-20-34-46-62-62L-58-72-84-82-74-66-92-62-76-52-86-42-66-40C-50-20-34 10-6 14Z');
    cut(c, far ? '#2b2f4a' : '#363b5a', 'M-52-55L-58-72-84-82-74-66-92-62-76-52-86-42-66-40Q-60-48-52-55Z');
    if (far) return;
    cut(c, '#d2dbe2', 'M-6 14C-34 10-50-20-66-40L-58-46C-42-24-28 0-6 6Z');
    line(c, '#d2dbe2', 3, -26, -14, -44, -34);
    line(c, '#6f7799', 3, -64, -62, -76, -70);
  });
}
function gannetHead(c: Brush, eye: 'look' | 'dizzy' | 'keen') {
  // At the origin, bill along +x.
  inked(c, '#b4c8d6', 'M12-11L54 2 50 7 12 11Z', 5);
  cut(c, '#7f97ab', 'M14 3L52 3 50 7 12 11Z');
  line(c, plum, 3, 16, 2, 50, 3.6);
  inked(c, '#f9cf6a', 'M-26 14C-30-10-16-24 2-23 16-22 22-10 18 4 14 18-2 22-12 22Z');
  cut(c, '#e29a3c', 'M-26 14C-26 6-22 2-18 2-10 14 6 16 18 4 14 18-2 22-12 22Z');
  line(c, '#ffeeb0', 4, -18, -10, -8, -18, 2, -18);
  if (eye === 'dizzy') (line(c, plum, 4.4, 0, -11, 11, 0), line(c, plum, 4.4, 11, -11, 0, 0));
  else {
    ring(c, '#a9def2', 6, -5, 7.4, 7.4, 4);
    oval(c, plum, 7.4, -4.4, 3.2, 3.8);
    if (eye === 'keen') line(c, plum, 5, -3, -14, 14, -9);
  }
}
function gannet(c: Brush, step: number, pose: string) {
  const beat = sin(step * TAU);
  if (pose === 'walk' || pose === 'rise') {
    const up = pose === 'rise';
    at(c, 0, -beat * 4, up ? -0.4 : -0.06, 1, 1, () => {
      gannetWing(c, 0.34 + beat * 0.85, true);
      for (const u of [-14, -4]) {
        line(c, plum, 8, u, -26, u - 10, -12);
        line(c, '#4f7d7a', 3.6, u, -26, u - 10, -12);
        cut(c, '#4f7d7a', `M${u - 8}-14l-16 0 4 10 10 2 6-6Z`, plum, 3.4);
      }
      inked(c, '#363b5a', 'M-40-46L-76-40-64-32-78-22-42-26Z', 5);
      inked(c, '#fffaf0', 'M-50-38C-34-66 2-74 26-62 42-54 42-36 28-26 4-12-34-14-50-38Z');
      cut(c, '#d2dbe2', 'M-50-38C-30-22 10-22 38-44 40-36 36-30 28-26 4-12-34-14-50-38Z');
      at(c, 40, -62, up ? 0.1 : 0.3, 1, 1, () => gannetHead(c, up ? 'look' : 'keen'));
      gannetWing(c, 0.44 + beat * 1.05, false);
    });
    return;
  }
  const stuck = pose === 'stuck', w = stuck ? 0.13 * beat : 0;
  if (!stuck) for (const [x, l] of [[-26, 46], [0, 64], [26, 50]]) line(c, '#ffffffb0', 5, x, -158, x, -158 - l);
  // Nose down. Everything hangs from the head.
  at(c, 0, stuck ? -40 : -34, w * 0.3, 1, 1, () => {
    at(c, 0, -10, w, 1, 1, () => {
      if (stuck) for (const s of [-1, 1]) at(c, s * 7, -66, s * 0.5 + 0.55 * sin(step * TAU * 2 + s), 1, 1, () => {
        line(c, plum, 8, 0, 0, 0, -26);
        line(c, '#4f7d7a', 3.6, 0, 0, 0, -26);
        cut(c, '#4f7d7a', 'M-9-40Q0-46 9-40L3-24H-3Z', plum, 3.4);
      });
      inked(c, '#363b5a', stuck ? 'M-10-72L-24-104-6-94 0-112 8-94 22-102 10-72Z' : 'M-9-78L-13-114 0-102 13-114 9-78Z', 5);
      inked(c, '#fffaf0', 'M-22 4C-36-22-28-60-9-84H9C28-60 36-22 22 4Z');
      cut(c, '#d2dbe2', 'M22 4C36-22 28-60 9-84H2C14-54 16-20 6 4Z');
      for (const s of [-1, 1]) at(c, s * 20, -14, stuck ? s * (0.55 + 0.3 * beat) : s * 0.06, s, 1, () => {
        inked(c, '#fffaf0', 'M-8 6C-2-20 0-52-4-86L4-104 8-92 16-108 15-84C22-50 18-10 4 10Z', 5);
        cut(c, '#363b5a', 'M-4-80L4-104 8-92 16-108 15-78Z');
      });
    });
    at(c, 0, 4, PI / 2, 1, 1, () => gannetHead(c, stuck ? 'dizzy' : 'keen'));
  });
  if (!stuck) return;
  // Splinters standing up round the hole he has made.
  inked(c, '#c08a55', 'M-34 3L-30-12-20-4-14-18-5-5 4-16 11-4 20-14 25-3 34-9 34 3Z', 5);
  cut(c, '#f0c98a', 'M-30 1L-27-6-18-1-13-10-5 0 4-9 9 1Z');
}

// ── Jellylight ──────────────────────────────────────────────────────────────
function jelly(c: Brush, step: number) {
  const beat = sin(step * TAU), wide = 1 + 0.08 * beat, tall = 1 - 0.09 * beat;
  // Four trailing stings, each with a spark at the end of it.
  for (const [i, x] of [-30, -11, 11, 30].entries()) {
    const tip = i % 3 ? 16 : 2, wave = (v: number) => x * (1 + 0.05 * v) + (3 + v * 2.2) * sin(step * TAU - v * 1.1 + i);
    const pts: number[] = [];
    for (let v = 0; v <= 6; v++) pts.push(wave(v), mix(-54, tip, v / 6));
    line(c, plum, 12, ...pts);
    line(c, i % 3 ? '#f6a6d8' : '#c98af0', 5.6, ...pts);
    const [u, v] = [pts[12], pts[13]];
    if ((floor(step * 8) + i) % 3 === 0) cut(c, '#fff6b0', `M${u - 9} ${v - 9}L${u + 3} ${v - 5} ${u} ${v} ${u + 10} ${v + 8} ${u - 3} ${v + 5} ${u} ${v}Z`, plum, 2.6);
  }
  at(c, 0, -52, 0, wide, tall, () => {
    inked(c, '#8a57c8', 'M-46 0C-40 14-32 0-24 8-16 16-8 2 0 10 8 2 16 16 24 8 32 0 40 14 46 0V-12H-46Z');
    inked(c, '#b981ee', 'M-50-4C-56-40-30-62 0-62 30-62 56-40 50-4 30 6-30 6-50-4Z');
    cut(c, '#8a57c8', 'M50-4C56-40 30-62 0-62 28-52 38-28 32 1 40 0 46-2 50-4Z');
    cut(c, '#e7c4ff', 'M-42-20C-42-42-24-55-6-56-20-46-30-34-32-16-34-8-42-10-42-20Z');
    // The light it is named for.
    for (const [x, y, r] of [[-9, -40, 8], [9, -40, 8], [0, -48, 7]]) oval(c, '#ffd9f2', x, y, r);
    oval(c, '#fffbe2', 0, -42, 6);
    for (const x of [-13, 15]) (oval(c, plum, x, -16, 5.4, 7), oval(c, '#fffdf0', x + 1.6, -19, 2));
    line(c, plum, 4, -21, -27, -8, -23);
    line(c, plum, 4, 23, -27, 10, -23);
    line(c, plum, 3.6, -5, -5, 1, -8, 7, -5);
  });
}

// ── Blowhole ────────────────────────────────────────────────────────────────
// World units: the foot is the floor, and the water climbs most of the way up its box.
function spout(c: Brush, a: Actor, t: number) {
  const age = held(a, t), on = a.pose === 'on', warn = a.pose === 'warn', seed = a.x * 0.1;
  const tall = a.h * 0.84 * (on ? min(1, 0.25 + age / 0.13) : a.pose === 'off' ? max(0, 1 - age / 0.22) : 0);
  const shake = warn ? 0.7 * sin(t * 42) : 0;
  c.translate(shake, 0);
  cut(c, '#6d6178', 'M-21 3Q-22-6-13-8 0-11 13-8 22-6 21 3Z', plum, 1.7);
  oval(c, '#20304a', 0, -6.6, 12, 3.1);
  if (tall > 3) {
    const n = 10, side = (s: number, k: number) => {
      const out: number[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        out.push(s * (10.4 - 1.6 * u + 1.5 * sin(u * 9 - t * 26 + s + seed)) * k, -5 - (tall - 5) * u);
      }
      return out;
    };
    const L = side(-1, 1), R = side(1, 1);
    const back: number[] = [];
    for (let i = R.length - 2; i >= 0; i -= 2) back.push(R[i], R[i + 1]);
    c.beginPath();
    for (let i = 0; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]);
    for (let i = 0; i < back.length; i += 2) c.lineTo(back[i], back[i + 1]);
    c.closePath();
    c.fillStyle = '#7fd6e4';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = plum;
    c.stroke();
    c.fill();
    // Streaks racing upward.
    for (let i = 0; i < 9; i++) {
      const u = (i / 9 + t * 1.9 + seed) % 1, x = -7 + ((i * 5.3) % 14), y = -6 - (tall - 8) * u;
      line(c, i % 3 ? '#e9fffb' : '#3fa3bd', i % 3 ? 2.2 : 1.6, x, y, x, min(-5, y + 13));
    }
    line(c, '#ffffff', 2, -6.6, -8, -6.4, -tall * 0.55);
    // The crown, turning over on itself.
    at(c, 0, -tall, 0, clamp(tall / 60, 0.3, 1), clamp(tall / 60, 0.3, 1), () => {
      const puffs = [[-17, 3, 7.4], [17, 3, 7.4], [-10, -4, 8.4], [10, -4, 8.4], [0, -8, 9]].map(([x, y, r], i) => [x + sin(t * 17 + i * 2) * 1.2, y + sin(t * 21 + i * 1.3) * 1.6, r + sin(t * 19 + i) * 0.8]);
      for (const [x, y, r] of puffs) oval(c, plum, x, y, r + 1.5);
      for (const [x, y, r] of puffs) oval(c, '#aeeaf0', x, y, r);
      for (const [x, y, r] of puffs) oval(c, '#f4fffb', x - 0.8, y - 1.8, r * 0.7);
      cut(c, '#7fd6e4', 'M-9.4 14V3Q0-3 9.4 3V14Z');
      for (const x of [-5, 1, 6]) line(c, '#e9fffb', 2, x, 1 + abs(x) * 0.3, x, 10);
    });
    for (let i = 0; i < 8; i++) {
      const u = (t * 1.5 + i * 0.37) % 1, s = i % 2 ? 1 : -1, x = s * (12 + u * (16 + (i % 3) * 5)), y = -tall - 8 - 26 * sin(u * PI) * (0.6 + (i % 3) * 0.24) + u * 30;
      oval(c, plum, x, y, 2.8 - u);
      oval(c, '#e9fffb', x, y, 1.9 - u);
    }
  }
  if (warn) {
    // Bubbling up: get off, or get ready.
    const swell = 0.55 + 0.45 * clamp(age / 0.5);
    at(c, 0, -6, 0, 1, swell * (1 + 0.12 * sin(t * 24)), () => cut(c, '#aeeaf0', 'M-11 0Q-9-9 0-9T11 0Q0 4-11 0Z', plum, 1.5));
    for (let i = 0; i < 6; i++) {
      const u = (t * 1.6 + i / 6) % 1, x = -9 + ((i * 7.7) % 18) + 2 * sin(t * 6 + i), y = -9 - u * 32, r = (1.6 + (i % 3) * 0.9) * (1 - u * 0.4);
      oval(c, plum, x, y, r + 1.1);
      oval(c, '#d9fbf6', x, y, r);
      oval(c, '#ffffff', x - r * 0.3, y - r * 0.4, r * 0.35);
    }
  } else if (!on && tall < 3) {
    const u = (t * 0.45 + seed) % 1;
    if (u < 0.5) faint(c, 1 - u * 2, () => (oval(c, '#d9fbf6', -3 + 5 * sin(seed), -8 - u * 14, 1.5), oval(c, '#ffffff', -3.4 + 5 * sin(seed), -8.5 - u * 14, 0.5)));
  }
  // The near lip goes over the water.
  cut(c, '#857894', 'M-21 3Q-22-5-14-7-12-3.6 0-3.4T14-7Q22-5 21 3Z', plum, 1.7);
  cut(c, '#b1a5bd', 'M-19 0Q-19-4-14.6-5.4-12-2.6-4-2L-8 0.6Z');
  oval(c, '#5d5268', 9, 0, 2.6, 1.2);
}

// ── Rotten plank ────────────────────────────────────────────────────────────
function plankHalf(c: Brush, left: boolean) {
  cut(c, '#8d8a72', left ? 'M-15.4-9.6H0L-2.4-6.4 1.4-4 -1 0H-14.4L-15.4-3.6-13.6-5.4Z' : 'M15.4-9.6H0L-2.4-6.4 1.4-4-1 0H9L10.6-2.6 15.4-1.4Z', plum, 1.6);
  cut(c, '#c1bd98', left ? 'M-14.4-8.8H-1L-2.6-6.8H-13.4Z' : 'M14.4-8.8H0.6L-0.8-6.8H14.4Z');
  line(c, '#5f5c4c', 0.9, left ? -12 : 4, -4.6, left ? -4 : 12, -4.2);
  line(c, '#5f5c4c', 0.8, left ? -9 : 3, -2, left ? -5 : 7, -1.8);
}
function plank(c: Brush) {
  // Rope at the ends, and not much of it.
  for (const s of [-1, 1]) (line(c, plum, 3.2, s * 12.4, -9.8, s * 12, 2), line(c, '#b7a57c', 1.5, s * 12.4, -9.8, s * 12, 2));
  plankHalf(c, true);
  plankHalf(c, false);
  line(c, plum, 1.5, 0, -9.6, -2.4, -6.4, 1.4, -4, -1, 0);
  for (const s of [-1, 1]) (line(c, plum, 3.2, s * 12.4, -10, s * 12.2, -0.4), line(c, '#d9c79a', 1.6, s * 12.4, -10, s * 12.2, -0.4));
  // Moss, and one nail that has given up.
  cut(c, '#6d8246', 'M2-10Q4-12.4 7-11 9-12.2 10.4-9.6L8.4-7.4 6.4-8.8 4.4-6.8Z', plum, 1);
  line(c, plum, 2, -6, -9, -7.4, -13);
  line(c, '#c4b6a4', 0.8, -6, -9, -7.4, -13);
}

// ── Something for the bag ───────────────────────────────────────────────────
function parcel(c: Brush) {
  inked(c, '#d79d5f', 'M-42-26L-34-34H36L44-26V32Q44 38 38 38H-36Q-42 38-42 32Z');
  cut(c, '#f3cb90', 'M-39-25L-32-31H34L41-25Z');
  cut(c, '#a8703f', 'M26-22H41V32Q41 35 38 35H26Z');
  line(c, '#b98250', 3, -32, -8, -24, 6, -34, 18);
  line(c, '#b98250', 3, 14, 26, 22, 14);
  for (const [w, ink] of [[13, plum], [6, '#fff3d6']] as const) (line(c, ink, w, -6, -33, -6, 36), line(c, ink, w, -40, 8, 42, 8));
  for (let i = 0; i < 6; i++) (line(c, '#e0402f', 4, -8, -26 + i * 11, -4, -22 + i * 11), line(c, '#e0402f', 4, -36 + i * 14, 6, -32 + i * 14, 10));
  // Bow.
  inked(c, '#fff3d6', 'M-6-32Q-30-58-36-44-38-32-6-30Q24-32 24-44 18-58-6-32Z', 5);
  cut(c, '#e0402f', 'M-28-46Q-20-42-14-36L-20-34Q-28-36-32-41ZM14-46Q8-42 3-36L9-34Q16-36 20-41Z');
  ring(c, '#fff3d6', -6, -32, 7, 6, 4.4);
  // Address label, tied on, for "the courier's bag".
  at(c, 24, 18, 0.24, 1, 1, () => {
    line(c, plum, 4, -30, -10, -14, -4);
    inked(c, paper, 'M-16-8L-8-14H22V10H-8L-16 2Z', 4.4);
    oval(c, plum, -9, -3, 2.4);
    cut(c, '#9a4f2a', 'M-2-7H16V-2Q7 4-2-2Z');
    cut(c, '#cf7f3a', 'M-1 0Q7 5 15 0V6H-1Z');
  });
}

// ── Old Longshanks ──────────────────────────────────────────────────────────
const slate = '#7d97b8', sky = '#b9cde0', dusk = '#506488', quill = '#2c3454', down = '#f8f4e8', horn = '#f4aa3c';
interface Stance {
  body: [number, number, number]; // where the body sits, and how far he leans forward
  head: [number, number, number]; // the back of the skull, and which way the bill points
  bend: [number, number, number, number]; // two pulls on the neck
  wing: 'shut' | 'half' | 'beat';
}
function shank(c: Brush, hx: number, hy: number, fx: number, fy: number, far: boolean, toes = 0) {
  // The knee goes the other way.
  const kx = (hx + fx) / 2 - 20, ky = (hy + fy) / 2 + 6, ink = far ? '#a56c3a' : '#dd9f56';
  line(c, plum, 17, hx, hy, kx, ky, fx, fy - 6);
  line(c, ink, 7, hx, hy, kx, ky, fx, fy - 6);
  ring(c, ink, kx, ky, 8, 8, 5);
  at(c, fx, fy, toes, 1, 1, () => {
    for (const [u, v] of [[34, 1], [24, -7], [-20, 1]]) (line(c, plum, 14, 0, -6, u * 0.6, -5, u, v - 3), line(c, ink, 5.6, 0, -6, u * 0.6, -5, u, v - 3));
  });
}
function pinion(c: Brush, a: number, far: boolean, reach = 1) {
  // An open wing, root at the origin, held straight up when `a` is 0.
  at(c, 0, 0, a, reach, reach, () => {
    inked(c, far ? dusk : slate, 'M-22 10C-44-34-54-88-40-142L-22-126-18-170 0-134 10-172 22-130 38-158 40-114 60-126 48-72C52-34 36 2 16 14Z', 7);
    cut(c, quill, 'M-41-116Q-44-130-40-142L-22-126-18-170 0-134 10-172 22-130 38-158 40-114 60-126 52-92Q34-104 18-96 0-108-14-98-28-110-41-116Z');
    if (far) return;
    cut(c, sky, 'M-18 6C-36-30-42-66-36-96-28-92-22-88-18-84-20-50-10-18 0 4Z');
    for (const [x, y, u, v] of [[0, -92, 4, -52], [20, -90, 18, -50], [38, -84, 30, -46]]) line(c, dusk, 5, x, y, u, v);
  });
}
const curve = (p: number[], u: number) => {
  const q = 1 - u, [a, b, d, e] = [q ** 3, 3 * q * q * u, 3 * q * u * u, u ** 3];
  return [a * p[0] + b * p[2] + d * p[4] + e * p[6], a * p[1] + b * p[3] + d * p[5] + e * p[7]];
};
function heron(c: Brush, a: Actor, phase: number, t: number) {
  const { pose } = a;
  const stuck = pose === 'stuck', hurt = pose === 'hurt', wound = pose === 'paw', leap = pose === 'jump', walk = pose === 'walk';
  const aloft = pose === 'fly' || pose === 'perch';
  const breath = sin(t * 2.1), bob = walk ? abs(sin(phase)) * 7 : 0, beat = sin(t * (pose === 'fly' ? 11 : 7.5));
  // He leaps along his own bill: up, over, and down.
  const aim = leap ? clamp(atan2(a.vy, max(120, abs(a.vx))), -0.7, 1.05) : 0;
  const s: Stance = stuck
    ? { body: [-26, -112, 0.66 + 0.05 * sin(t * 16)], head: [66, -50, 1.36], bend: [70, -96, 76, -96], wing: 'half' }
    : aloft
      ? { body: [-10, -84 - beat * 7, pose === 'fly' ? 0.1 : -0.22], head: [72, pose === 'fly' ? -128 : -134, pose === 'fly' ? 0.12 : 0.6], bend: [112, -66, 18, -112], wing: 'beat' }
      : leap
        ? { body: [-12, -172, 0.2], head: [104, -222, 0.1], bend: [68, -206, 84, -222], wing: 'half' }
        : wound
          ? { body: [-4, -146, -0.24], head: [-20, -236 + 2 * sin(t * 30), 0.12], bend: [118, -176, -62, -170], wing: 'half' }
          : hurt
            ? { body: [-8, -168, -0.4], head: [2, -276, -0.62 + 0.06 * sin(t * 24)], bend: [70, -220, -28, -236], wing: 'half' }
            : { body: [-8, -170 - bob, -0.06], head: [36 + (walk ? 9 * sin(phase * 2) : 0), -284 - bob + breath * 2, 0.08], bend: [112, -226 - bob, -44, -250 - bob], wing: 'shut' };
  const [bx, by, lean] = s.body;
  c.save();
  if (leap) (c.translate(0, -160), c.rotate(aim * 0.8), c.translate(0, 160));

  // Legs, longest part of him.
  const hip = by + 26;
  if (stuck) (shank(c, bx + 6, hip + 6, -78, 0, true), shank(c, bx + 22, hip + 10, 8, 0, false));
  else if (aloft) (shank(c, bx - 16, hip, -104 - beat * 5, hip + (pose === 'fly' ? 8 : 40), true, 1), shank(c, bx - 6, hip + 6, -90 + beat * 5, hip + (pose === 'fly' ? 20 : 54), false, 1));
  else if (leap) (shank(c, bx - 20, hip, -128, hip + 26, true, 1), shank(c, bx - 10, hip + 6, -108, hip + 44, false, 1));
  else {
    const stride = (k: number) => (walk ? [cos(phase + k) * 34, -max(0, -sin(phase + k)) * 26] : wound ? [k ? -34 : 30, 0] : hurt ? [k ? -30 : 40, k ? 0 : -14] : [k ? -16 : 14, 0]);
    const [ax, ay] = stride(PI), [nx, ny] = stride(0);
    shank(c, bx - 6, hip, ax, ay, true);
    shank(c, bx + 10, hip + 4, nx, ny, false);
  }

  const root: [number, number] = [bx + 14 * cos(lean) + 16 * sin(lean), by - 22 + 10 * sin(lean)];
  if (s.wing === 'beat') at(c, root[0] + 10, root[1], 0, 1, 1, () => pinion(c, -0.5 + beat * 1.05, true));
  else if (s.wing === 'half') at(c, root[0] + 8, root[1], 0, 1, 1, () => pinion(c, wound ? -1.0 + 0.05 * sin(t * 20) : leap ? -1.35 : hurt ? 0.1 : -0.75 + 0.3 * sin(t * 13), true, 0.8));

  // Body, tail and the shaggy breast.
  at(c, bx, by, lean, 1, 1, () => {
    inked(c, quill, 'M-58-10L-112 34-90 32-98 52-70 40-66 54-34 28Z', 6);
    inked(c, slate, 'M-72 8C-60-30-14-52 28-46 58-40 68-14 54 10 38 36-10 44-40 32-58 26-72 18-72 8Z', 7);
    cut(c, dusk, 'M-72 8C-40 26 20 24 60-12 60-2 58 4 54 10 38 36-10 44-40 32-58 26-72 18-72 8Z');
    inked(c, down, 'M34-44C62-40 74-14 62 8L58 34 48 22 40 44 32 26 20 40 18 20C34 8 38-14 34-44Z', 5);
    for (const [x, y] of [[48, -20], [54, -4], [44, 8]]) line(c, quill, 4.4, x, y, x + 1, y + 11);
    if (s.wing !== 'shut') return;
    // The folded wing, like an old overcoat.
    inked(c, slate, 'M34-34C18-52-30-46-58-18L-108 30-84 28-88 44-60 34-50 42-26 26C6 20 36 0 34-34Z', 6);
    cut(c, sky, 'M28-34C10-46-28-38-50-16-30-18-10-12 6-14 20-16 28-24 28-34Z');
    cut(c, quill, 'M-58-2L-108 30-84 28-88 44-60 34-50 42-26 26Q-30 8-58-2Z');
    for (const [x, y, u, v] of [[-34, -4, -58, 14], [-14, 0, -34, 20], [6, -4, -10, 14]]) line(c, dusk, 4.6, x, y, u, v);
  });

  // Neck: a string of beads, thick to thin, white down the front.
  const [hx, hy, tilt] = s.head;
  const base = [bx + 40 * cos(lean) + 26 * sin(lean), by - 26 * cos(lean) + 40 * sin(lean)];
  const p = [base[0], base[1], ...s.bend, hx, hy];
  const beads = Array.from({ length: 23 }, (_, i) => [...curve(p, i / 22), mix(23, 13, clamp(i / 14))]);
  for (const [x, y, r] of beads) oval(c, plum, x, y, r + 5);
  for (const [x, y, r] of beads) oval(c, slate, x, y, r);
  for (let i = 2; i < 23; i++) {
    const [x, y, r] = beads[i], [u, v] = beads[i - 1], l = Math.hypot(x - u, y - v) || 1;
    oval(c, down, x - ((y - v) / l) * r * 0.42, y + ((x - u) / l) * r * 0.42, r * 0.56);
    if (i % 3 === 0 && i < 20) oval(c, quill, x - ((y - v) / l) * r * 0.62, y + ((x - u) / l) * r * 0.62, 2.6);
  }

  // The lamp he took. It lights him from below, which he rather likes.
  const swing = 0.14 * sin(t * 2.4) + (walk ? 0.12 * sin(phase) : 0) - (leap ? aim * 0.8 + 0.5 : 0) + (stuck ? 0.24 * sin(t * 15) : 0);
  const hang = stuck ? [base[0] - 4, base[1] + 14] : [base[0] + 12, base[1] + 6];
  halo(c, '#ffc95a', hang[0] - sin(swing) * 50, hang[1] + 50, 96 + 6 * sin(t * 5));
  at(c, hang[0], hang[1], swing, stuck ? 0.72 : 1, stuck ? 0.72 : 1, () => {
    line(c, plum, 7, -8, -8, 0, 26);
    line(c, plum, 7, 10, -14, 0, 26);
    line(c, '#e0a13c', 2.8, -8, -8, 0, 26);
    line(c, '#e0a13c', 2.8, 10, -14, 0, 26);
    inked(c, '#ffe18a', 'M-14 40H14L18 68H-18Z', 5);
    cut(c, '#fffbe2', 'M-5 66Q-12 54 0 42 12 54 5 66Z');
    line(c, '#b8651d', 3.4, 0, 40, 0, 68);
    inked(c, '#d79a3c', 'M-19 42L-8 26H8L19 42Z', 5);
    inked(c, '#d79a3c', 'M-22 67H22V77H-22Z', 5);
  });

  // Head: long, narrow and offended.
  at(c, hx, hy, tilt, 1, 1, () => {
    const rear = wound || hurt || leap ? 0.5 : stuck ? -0.7 : 0.1 * sin(t * 1.7);
    for (const [k, l] of [[0, 1], [0.28, 0.82]]) at(c, -10, -10, rear + k, l, 1, () => inked(c, quill, 'M4-5Q-36-20-78-6-40-4 4 9Z', 5));
    inked(c, horn, 'M22-14Q70-8 112 6 66 14 20 14Z', 6);
    cut(c, '#cf7426', 'M22 2L110 6Q66 14 20 14Z');
    line(c, plum, 4, 24, 1, 104, 5.4);
    line(c, '#ffe0a0', 3.6, 34, -8, 66, -3);
    inked(c, down, 'M-24 6C-28-14-10-27 10-25 26-23 34-12 30 4 26 18 6 22-8 20-18 18-23 14-24 6Z', 6);
    cut(c, quill, 'M-25-2C-22-20-6-27 10-25 20-24 26-19 29-13 14-18 2-14-6-6-12-2-20-1-25-2Z');
    cut(c, '#dfe3e2', 'M-24 6Q-6 16 28 8 22 20 6 21-8 21-18 18-23 14-24 6Z');
    if (stuck || hurt) (line(c, plum, 5, 4, -11, 17, 2), line(c, plum, 5, 17, -11, 4, 2));
    else {
      // One eye, one lens out of the great lamp.
      ring(c, '#ffd23e', 11, -5, 9, 9, 4);
      oval(c, plum, 13, -4.6, 4, 5);
      oval(c, '#fffdf0', 10, -8, 2);
      line(c, plum, 6.4, -3, wound || leap ? -20 : -16, 23, wound || leap ? -10 : -14);
      c.beginPath();
      c.arc(11, -5, 15, 0, TAU);
      c.lineWidth = 7;
      c.strokeStyle = plum;
      c.stroke();
      c.lineWidth = 3;
      c.strokeStyle = gold;
      c.stroke();
      line(c, '#fffbe2', 3, 3, -11, 8, -16);
    }
  });

  // The near wing, if it is open, goes over everything.
  if (s.wing === 'beat') at(c, root[0] - 12, root[1], 0, 1, 1, () => pinion(c, -0.36 + beat * 1.2, false, 1.08));
  else if (s.wing === 'half') at(c, root[0] - 14, root[1] + 2, 0, 1, 1, () => pinion(c, wound ? -1.25 + 0.05 * sin(t * 20) : leap ? -1.6 : hurt ? -1.25 : -1.1 + 0.34 * sin(t * 13 + 1), false, 0.92));

  if (stuck) inked(c, '#c9a27a', 'M44 4L50-14 60-4 66-20 76-4 88-18 92-4 104-12 106 4Z', 5);
  if (stuck || hurt) for (let i = 0; i < 4; i++) {
    const w = t * 4 + (i * TAU) / 4;
    glint(c, (stuck ? 40 : 6) + cos(w) * 58, (stuck ? -128 : -322) + sin(w) * 14, 13, gold);
  }
  if (hurt) for (let i = 0; i < 5; i++) {
    const u = (t * 1.1 + i / 5) % 1;
    faint(c, 1 - u, () => at(c, -60 + i * 34 + 12 * sin(u * 9 + i), -210 - 60 * sin(u * 2.4) + u * 120, u * 5 + i, 0.5, 0.5, () => plume(c)));
  }
  c.restore();
}

// A shed feather, point first.
function plume(c: Brush) {
  inked(c, sky, 'M0 34C-16 18-22-10-14-38L-6-28-2-50C14-32 22 0 0 34Z', 5);
  cut(c, dusk, 'M0 34C22 0 14-32-2-50L-1 26Z');
  cut(c, quill, 'M-14-38L-6-28-2-50Q6-42 10-30L-2-22Z');
  line(c, down, 3.4, -1, -34, 0, 30);
  line(c, plum, 7, 0, 32, 0, 48);
  line(c, '#fff0c9', 3, 0, 32, 0, 46);
}

export function creature(c: Brush, a: Actor, t: number) {
  const { kind, pose, w, h } = a;
  // A cached frame of a cycle, `n` to the loop. Boxes are in world units.
  const frame = (tag: string, n: number, turn: number, x: number, y: number, bw: number, bh: number, draw: (g: Brush, u: number) => void) => {
    const i = ((floor(turn * n) % n) + n) % n;
    print(c, `${kind}${tag}|${i}`, x, y, bw, bh, quarter((g) => draw(g, i / n)));
  };
  switch (kind) {
    case 'clam': {
      const age = held(a, t), bite = pose === 'bite';
      // Opens with a jerk, shuts with a clap, and dozes in between.
      const open = round((bite ? min(1, age / 0.1) * (0.94 + 0.06 * sin(t * 16)) : max(0, 1 - age / 0.07)) * 8) / 8;
      if (!bite && age < 0.24) c.scale(1 + 0.12 * sin((age / 0.24) * PI), 1 - 0.14 * sin((age / 0.24) * PI));
      frame(`${open}`, 6, open ? 0 : t * 0.4 + a.x * 0.01, -20, -46, 40, 48, (g, u) => clam(g, open, open ? 0 : sin(u * TAU)));
      break;
    }
    case 'gannet':
      if (a.face < 0) c.scale(-1, 1);
      frame(pose, 12, t * (pose === 'stuck' ? 1.5 : pose === 'rise' ? 3.4 : 2.1) + a.w * 0.1, -34, -62, 68, 70, (g, u) => gannet(g, u, pose));
      break;
    case 'jelly':
      halo(c, '#e7a6ff', 0, -h * 0.66, 27 + 2 * sin(t * 2.4 + a.x));
      frame('', 16, t * 0.62 + a.x * 0.013, -18, -32, 36, 42, jelly);
      break;
    case 'spout':
      spout(c, a, t);
      break;
    case 'plank': {
      const age = held(a, t);
      if (pose === 'gone') {
        if (age < 0.6) for (const s of [-1, 1]) faint(c, 1 - age / 0.6, () => at(c, s * age * 12, 150 * age * age + 4 * age, s * age * 2.2, 1, 1, () => plankHalf(c, s < 0)));
        // Where it will be again, once somebody has seen to it.
        faint(c, 0.4 + 0.12 * sin(t * 4), () => {
          c.setLineDash([3, 3]);
          c.beginPath();
          c.roundRect(-14.6, -9.4, 29.2, 9, 2);
          c.lineWidth = 1.5;
          c.strokeStyle = paper;
          c.stroke();
          c.setLineDash([]);
        });
        break;
      }
      const shaking = pose === 'shaking';
      if (shaking) {
        c.translate(1.3 * sin(t * 62), 1 + 0.8 * sin(t * 49));
        for (let i = 0; i < 4; i++) {
          const u = (t * 2.4 + i / 4) % 1;
          faint(c, 1 - u, () => poly(c, i % 2 ? '#c1bd98' : '#8d8a72', -10 + i * 7, u * 20, -8 + i * 7, 2 + u * 20, -11 + i * 7, 4 + u * 20));
        }
        c.rotate(0.03 * sin(t * 55));
      }
      print(c, 'plank', -18, -16, 36, 24, plank);
      if (shaking) line(c, plum, 2.6, 0.6, -10, -2.6, -6.4, 1.8, -4, -1, 0.6);
      break;
    }
    case 'parcel':
      c.translate(0, -h / 2 + sin(t * 2.6 + a.x * 0.03) * 1.4);
      halo(c, '#ffe07a', 0, 0, 25 + sin(t * 3));
      at(c, 0, 0, 0.05 * sin(t * 1.9), 1, 1, () => print(c, 'parcel', -14, -16, 28, 30, quarter(parcel)));
      if ((t * 0.6) % 1 < 0.3) glint(c, -6 + ((t * 0.6) % 1) * 34, -8 + ((t * 0.6) % 1) * 26, 7 * sin((((t * 0.6) % 1) / 0.3) * PI));
      break;
    case 'heron':
      c.scale(a.face * 0.25, 0.25);
      heron(c, a, a.x * a.face * 0.09, t);
      break;
    case 'feather':
      c.translate(0, -h / 2);
      c.rotate(0.42 * sin(t * 3.4 + a.x * 0.2));
      print(c, 'feather', -7, -15, 14, 29, quarter(plume));
      break;
    case 'bubble': {
      const rx = w / 2 + 10 + 0.8 * sin(t * 3.1), ry = h / 2 + 8 + 0.8 * sin(t * 3.1 + 2);
      c.translate(0, -h / 2);
      oval(c, '#dffaf62e', 0, 0, rx, ry);
      const arc = (ink: string, width: number, k: number, from: number, to: number) => {
        c.beginPath();
        c.ellipse(0, 0, rx * k, ry * k, 0.12 * sin(t), from, to);
        c.lineWidth = width;
        c.strokeStyle = ink;
        c.stroke();
      };
      // A film of colour that slides round as it drains.
      arc(plum + '55', 3.4, 1, 0, TAU);
      arc('#f2fffb', 1.8, 1, 0, TAU);
      arc('#ff9fc8cc', 2.2, 0.91, 0.3 + t * 0.5, 1.6 + t * 0.5);
      arc('#8ff0d0cc', 2.2, 0.91, 1.7 + t * 0.5, 2.7 + t * 0.5);
      arc('#ffe58fcc', 2.2, 0.91, 2.8 + t * 0.5, 3.6 + t * 0.5);
      arc('#ffffff', 3, 0.8, PI * 1.12, PI * 1.4);
      oval(c, '#ffffff', rx * 0.42, ry * 0.62, 2, 1.5);
      break;
    }
  }
}
