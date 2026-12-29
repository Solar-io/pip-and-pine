// What people carry, plant and run from: prizes, firepots, the marks of a coming blast and the
// fire itself. Pictures are drawn once and stamped, so a full yard stays cheap.
import type { Kind } from '../fuse-model';
import { x, y } from '../grid';
import { box, gleam, gold, ivory, line, oval, type Ink } from '../kit';
import { arc, at, facet, form, halo, hash, stamp, strand, team } from './look';

const INK = '#24152c';

// --- Firepots ----------------------------------------------------------------------------------
/** A round iron pot with a collar and its owner's sash. */
function pot(c: Ink, tone: readonly string[], hot: boolean) {
  oval(c, 0, 1, 14.4, 13.8, hot ? '#7a1f1c' : '#33283f', INK, 1.8);
  oval(c, 0, 4, 12.4, 9.6, hot ? '#a32a1e' : '#40334f');
  // The sash, bowed around the belly.
  c.save();
  c.beginPath();
  c.ellipse(0, 1, 13.5, 12.9, 0, 0, Math.PI * 2);
  c.clip();
  strand(c, INK, 9, -16, -1, -8, 6, 8, 6, 16, -1);
  strand(c, hot ? '#ffcf5a' : tone[1], 6.4, -16, -1, -8, 6, 8, 6, 16, -1);
  strand(c, hot ? '#fff3b8' : tone[2], 1.6, -14, -2.6, -8, 3, 8, 3, 14, -2.6);
  c.restore();
  form(c, hot ? '#5c1c1e' : '#4d4060', INK, 1.6, -7.6, -9.4, -7.6, -13.4, -5, -14.8, 0, -14.8, 5, -14.8, 7.6, -13.4, 7.6, -9.4, 4, -7.6, -4, -7.6, -7.6, -9.4);
  oval(c, 0, -12.8, 5, 2, INK);
  strand(c, '#ffffffb8', 2.4, -9.6, -3, -10.4, -6, -8.6, -8.6, -6.6, -9.4);
}
/**
 * One firepot. `left` is the part of the wick still to burn and `hot` says it is about to go.
 * `turn` spins a rolling pot and `lift` is how high a thrown one is flying, 0 to 1.
 */
export function firepot(c: Ink, a: number, b: number, owner: number, left: number, hot: boolean, t: number, turn = 0, lift = 0) {
  const beat = hot && t ? 1 + 0.09 * Math.sin(t * 22) : t ? 1 + 0.025 * Math.sin(t * 7 + a) : 1,
    size = beat * (1 + lift * 0.42);
  if (!lift) {
    // The wick is also a clock on the ground around the pot.
    arc(c, '#24152cb0', 6.4, a, b + 1, 18, 0, Math.PI * 2);
    arc(c, hot ? '#ff4a2a' : gold, 3.6, a, b + 1, 18, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, left) * Math.PI * 2);
  }
  c.save();
  c.translate(a, b);
  if (turn) c.rotate(turn);
  stamp(c, `fuse:pot:${owner}:${hot}`, 0, 0, 18, (pen) => pot(pen, team[owner], hot), size);
  if (!turn) {
    const h = 3 + 6 * left;
    c.scale(size, size);
    strand(c, INK, 4, 0, -13, 1, -13 - h * 0.8, 5, -13 - h, 8, -12 - h * 0.7);
    strand(c, '#e9cf9a', 2, 0, -13, 1, -13 - h * 0.8, 5, -13 - h, 8, -12 - h * 0.7);
    c.translate(8, -12 - h * 0.7);
    const flick = t ? 1 + 0.25 * Math.sin(t * 31 + a) : 1;
    stamp(c, 'fuse:spark', 0, 0, 13, (pen) => {
      halo(pen, 12, '255,190,70', 0.9);
      gleam(pen, 0, 0, 9, '#ff8a2c');
      gleam(pen, 0, 0, 6.4, '#ffe27a');
      oval(pen, 0, 0, 2, 2, '#ffffff');
    }, flick * (hot ? 1.25 : 1));
  }
  c.restore();
}
/** Where a thrown pot left, where it will land and the way between. */
export function throwArc(c: Ink, from: readonly [number, number], to: readonly [number, number], owner: number) {
  const [a, b] = from,
    [u, v] = to;
  const steps = 9;
  for (let j = 1; j < steps; j++) {
    const k = j / steps;
    oval(c, a + (u - a) * k, b + (v - b) * k - 40 * Math.sin(k * Math.PI), 2.6, 2.6, team[owner][3], INK, 1.2);
  }
  arc(c, INK, 6, u, v, 14, 0, Math.PI * 2);
  arc(c, team[owner][2], 3, u, v, 14, 0, Math.PI * 2);
  line(c, team[owner][2], 3, u - 5, v, u + 5, v);
  line(c, team[owner][2], 3, u, v - 5, u, v + 5);
}
/** Dust thrown up behind a rolling pot. */
export function rollDust(c: Ink, a: number, b: number, dir: number, t: number) {
  const [dx, dy] = dir === -13 ? [0, -1] : dir === 13 ? [0, 1] : [dir, 0];
  for (let j = 0; j < 3; j++) {
    const k = 19 + j * 7 + ((t * 40) % 7);
    oval(c, a - dx * k + dy * (j - 1) * 5, b - dy * k + dx * (j - 1) * 5 + 4, 5 - j, 4 - j * 0.8, '#fff6e0c0');
  }
}

// --- The coming blast ----------------------------------------------------------------------------
/** Ground that a pot will burn. It is quiet at first and shouts for the last two thirds of a second. */
export function threat(c: Ink, i: number, hot: boolean) {
  if (hot) {
    box(c, x(i) - 19, y(i) - 19, 38, 38, 7, '#ff2f1c94');
    box(c, x(i) - 15.5, y(i) - 15.5, 31, 31, 5, '#ff8a3c70');
  } else box(c, x(i) - 18, y(i) - 18, 36, 36, 8, '#ff7a2c40');
}
export function threatDot(c: Ink, i: number, hot: boolean) {
  stamp(c, `fuse:dot:${hot}`, x(i), y(i), 10, (pen) => {
    if (hot) {
      facet(pen, ivory, '#6e1230', 1.8, 0, -8, 8, 6, -8, 6);
      line(pen, '#c4231f', 2.6, 0, -2.6, 0, 1.4);
      oval(pen, 0, 4, 1.3, 1.3, '#c4231f');
    } else {
      oval(pen, 0, 0, 5.8, 5.8, '#ff7a2c', '#4c1a2a', 1.8);
      oval(pen, -1.4, -1.6, 2, 1.6, '#ffe3a6');
    }
  });
}

// --- Fire ------------------------------------------------------------------------------------------
function blaze(c: Ink, f: number) {
  // Tongues of one flame, from the outside in. Three frames are enough to make it lick.
  const tongue = (u: number, w: number, h: number, lean: number, tone: string) => form(c, tone, tone, 0, u - w, 13, u - w * 1.2, 2, u - w * 0.5 + lean * 0.4, -h * 0.5, u + lean, -h, u + w * 0.3 + lean * 0.6, -h * 0.4, u + w * 1.3, 0, u + w, 13);
  const lean = [-4, 3, 0][f]!,
    high = [2, -2, 4][f]!;
  tongue(-11, 9, 18 + high, -lean, '#d92a1c');
  tongue(11, 9, 17 - high, lean, '#d92a1c');
  tongue(0, 12, 26 - high, lean, '#e8391f');
  tongue(-10, 6.4, 11 + high, -lean, '#ff8426');
  tongue(10, 6.4, 10 - high, lean, '#ff8426');
  tongue(0, 9, 19 - high, lean, '#ff9a2e');
  tongue(-8, 3.8, 4 + high, -lean * 0.6, '#ffd24f');
  tongue(8, 3.8, 3 - high, lean * 0.6, '#ffd24f');
  tongue(0, 6, 12 - high, lean * 0.7, '#ffe27a');
  oval(c, 0, 9, 6, 4.4, '#fffbe0');
}
/** Fire standing on tile `i` with `life` seconds to go. */
export function fire(c: Ink, i: number, life: number, t: number) {
  const k = Math.min(1, life / 0.14);
  box(c, x(i) - 20, y(i) - 20, 40, 40, 5, k < 1 ? '#e8391f80' : '#e8391fd9');
  box(c, x(i) - 17.4, y(i) - 17.4, 34.8, 34.8, 7, k < 1 ? '#ff9a2e80' : '#ff8426e0');
  const f = t ? Math.floor(t * 13 + hash(i) * 9) % 3 : i % 3;
  c.save();
  c.translate(x(i), y(i) + 13);
  c.scale(1, 0.3 + 0.7 * k);
  stamp(c, `fuse:fire:${f}`, 0, -8, 30, (pen) => at(pen, 0, -3, 1, () => blaze(pen, f)));
  c.restore();
}
/** Splinters of a crate that has just gone, `k` running from 0 to 1. */
export function splinters(c: Ink, a: number, b: number, k: number, tones: readonly string[], seed: number) {
  c.globalAlpha = 1 - k * k;
  for (let j = 0; j < 7; j++) {
    const u = (j * 6.283) / 7 + hash(seed, j),
      r = (12 + 26 * hash(seed, j + 9)) * (1 - (1 - k) * (1 - k));
    at(c, a + Math.cos(u) * r, b + Math.sin(u) * r - 26 * Math.sin(k * Math.PI) * hash(seed, j + 20), 1, () => {
      box(c, -7, -2.6, 14, 5.2, 1.4, tones[0]);
      box(c, -6, -1.7, 12, 3.2, 1, tones[j % 2 ? 2 : 3]);
    }, u + k * 7 * (j % 2 ? 1 : -1));
  }
  c.globalAlpha = 1;
}
/** Someone going up in smoke. */
export function puff(c: Ink, a: number, b: number, k: number, tone: readonly string[]) {
  c.globalAlpha = 1 - k;
  for (let j = 0; j < 7; j++) {
    const u = j * 0.9,
      r = 8 + k * 17;
    oval(c, a + Math.cos(u) * r, b - 8 - k * 26 + Math.sin(u) * r * 0.7, 9 * (1 - k * 0.4), 8 * (1 - k * 0.4), j % 2 ? '#f6efe4' : '#c9bdc6', '#51424f', 1.2);
  }
  at(c, a, b - 14 - k * 44, 1 + k * 0.3, () => {
    form(c, tone[2], INK, 1.5, -10, -2, -5, -6, 5, -6, 10, -2, 6, 3, -6, 3, -10, -2);
    form(c, tone[2], INK, 1.4, 6, 0, 12, 2, 13, 8, 10, 12, 7, 11, 5, 6, 6, 0);
  }, k * 5);
  c.globalAlpha = 1;
}

// --- Prizes ----------------------------------------------------------------------------------------
/** Field and rim of each prize's token. Shape says what it is; colour says it again. */
export const tokens: Record<Kind, readonly [string, string]> = {
  guard: ['#17a2a6', '#0b5a66'],
  reach: ['#ef5a2a', '#8f2416'],
  kick: ['#2f78e0', '#173f8f'],
  toss: ['#9350d6', '#4e2388'],
  pots: ['#4aa53f', '#1f5c2b'],
  speed: ['#ffc53a', '#97560f'],
};
/** The picture on a token, within about ten units of the middle. */
export function emblem(c: Ink, kind: Kind) {
  if (kind === 'guard') {
    form(c, ivory, INK, 1.7, -8.6, -7.4, -5, -7.4, -2.4, -8.6, 0, -10.6, 2.4, -8.6, 5, -7.4, 8.6, -7.4, 9, 1, 6, 7, 0, 10.4, -6, 7, -9, 1, -8.6, -7.4);
    form(c, '#2fc4c2', INK, 0, 0, -8, 2, -6.4, 4, -5.6, 6.4, -5.4, 6.4, 1, 4, 5, 0, 7.8, 0, 3, 0, -3, 0, -8);
  } else if (kind === 'reach') {
    // Fire that runs farther in all four directions.
    for (let j = 0; j < 4; j++) at(c, 0, 0, 1, () => facet(c, ivory, INK, 1.6, -2.4, -3, -2.4, -6.6, -5.4, -6.6, 0, -12, 5.4, -6.6, 2.4, -6.6, 2.4, -3), (j * Math.PI) / 2);
    oval(c, 0, 0, 4.6, 4.6, '#ffd24f', INK, 1.5);
  } else if (kind === 'kick') {
    line(c, ivory, 2, -11, 1, -7.6, 1);
    line(c, ivory, 2, -12, 5, -7.6, 5);
    form(c, '#fff1d0', INK, 1.7, -4.6, -10, -2, -10.6, 2, -10.6, 4, -10, 4, -6, 3, -3, 5, -1, 9, 0, 11, 2, 11, 6, 11, 8, 10, 8.6, 8, 8.6, 3, 8.6, -2, 8.6, -5, 8.6, -6, 4, -4, -4, -4.6, -10);
    form(c, '#b5652f', INK, 0, -5.6, 6, 0, 5.4, 6, 5.4, 10.4, 5.6, 10.6, 8, 9.6, 8.6, 8, 8.6, 3, 8.6, -2, 8.6, -5, 8.6, -5.6, 8, -5.6, 7, -5.6, 6);
    line(c, '#b5652f', 1.6, 0, -4, 3.4, -5);
    line(c, '#b5652f', 1.6, 0, -0.6, 4, -2);
  } else if (kind === 'toss') {
    strand(c, INK, 5.4, -8, 0, -7, -12, 5, -12, 7.4, -1);
    strand(c, ivory, 2.8, -8, 0, -7, -12, 5, -12, 7.4, -1);
    facet(c, ivory, INK, 1.5, 2.6, -1.6, 12, -3, 8, 5);
    oval(c, -6.4, 4.6, 5.4, 5.2, '#33283f', INK, 1.4);
    line(c, '#ffd24f', 2, -10.4, 5.6, -2.4, 5.6);
    oval(c, -8.2, 2.6, 1.3, 1, '#ffffff');
  } else if (kind === 'pots') {
    oval(c, -2, 1.6, 7.8, 7.4, '#33283f', INK, 1.5);
    box(c, -5.6, -8, 7.2, 4, 1.4, '#5a4c70');
    strand(c, '#ffd24f', 2.2, -8.8, 2, -5, 5, 1, 5, 4.8, 2);
    strand(c, '#ffffff', 1.6, -7, -0.6, -6.6, -3, -5.4, -4, -4, -4.4);
    oval(c, 6.2, 5.4, 6.2, 6.2, ivory, INK, 1.5);
    line(c, '#2c7a35', 2.8, 2.8, 5.4, 9.6, 5.4);
    line(c, '#2c7a35', 2.8, 6.2, 2, 6.2, 8.8);
  } else facet(c, ivory, INK, 1.8, 3.4, -11, -7.4, 2, -1.2, 2, -3.6, 11, 7.6, -3, 1.4, -3);
}
export function token(c: Ink, kind: Kind, a: number, b: number, size = 1) {
  stamp(c, `fuse:token:${kind}`, a, b, 21, (pen) => {
    const [field, rim] = tokens[kind];
    oval(pen, 0, 2.6, 17.4, 17, '#1a0f2059');
    oval(pen, 0, 0, 17.2, 17.2, ivory, INK, 1.8);
    oval(pen, 0, 0, 14.2, 14.2, rim);
    oval(pen, 0, 0.8, 13.2, 12.8, field);
    at(pen, 0, 0, 1.02, () => emblem(pen, kind));
  }, size, 4);
}
/** A prize lying in the yard. */
export function prize(c: Ink, kind: Kind, i: number, t: number) {
  const bob = t ? Math.sin(t * 3.2 + i) : 0;
  c.save();
  c.translate(x(i), y(i));
  stamp(c, 'fuse:glow', 0, 0, 24, (pen) => halo(pen, 24, '255,246,196', 0.95), t ? 1 + 0.08 * bob : 1, 2);
  token(c, kind, 0, bob * 1.6 - 1, 1);
  if (t && (t * 0.6 + i * 0.37) % 1 < 0.18) gleam(c, 9, -10, 7, '#ffffff');
  c.restore();
}

// --- Bell stripes --------------------------------------------------------------------------------------
export function stripe(c: Ink, i: number, soon: number) {
  box(c, x(i) - 19, y(i) - 19, 38, 38, 5, soon < 0.7 ? '#ff2f1ca8' : '#dc191980');
  for (const d of [-1, 0, 1]) line(c, gold, 3.4, x(i) + d * 11 - 6, y(i) + 13, x(i) + d * 11 + 6, y(i) - 13);
}
