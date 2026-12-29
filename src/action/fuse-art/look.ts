// One palette for each of the eight yards. The ground, the walls, the crates, the land around
// the yard, the little pictures on the cards and the signs all read from here, so a yard is one
// place everywhere.
import { YARDS } from '../fuse-yards';
import type { Ink } from '../kit';
import { hash } from '../glow-art/look';
export { arc, at, curve, hash, strand } from '../glow-art/look';
export { stamp } from '../glow-art/stage';

export type Place = 'cider' | 'meadow' | 'cellar' | 'bog' | 'pond' | 'nursery' | 'kiln' | 'tower';
export type Look = {
  id: Place;
  /** Two tones of open ground, and the small marks on it. */
  floor: readonly [string, string];
  mark: string;
  /** The yard's own '~' ground: its body, its light and its edge. */
  pool?: readonly [string, string, string];
  /** Blocks inside the yard: outline, front, top, lit edge. */
  block: readonly [string, string, string, string];
  /** The wall around it: outline, front, top, lit edge. */
  rim: readonly [string, string, string, string];
  /** Wood of the crates: outline, front, frame, boards. */
  crate: readonly [string, string, string, string];
  /** What the last half minute's light is made of; everything still is multiplied by it. */
  dusk: string;
  /** Land around the yard, near and far, and the shade at the edge of the screen as r,g,b. */
  land: readonly [string, string];
  veil: string;
};
const wood = ['#4b2320', '#8e4a2b', '#e09a55', '#bb6c39'] as const;
const looks: Record<Place, Omit<Look, 'id'>> = {
  cider: {
    floor: ['#bcd474', '#cbe089'], mark: '#8fae55',
    block: ['#1c3236', '#506c6b', '#8fafa6', '#cfe3c6'], rim: ['#10302c', '#7d4727', '#2a6b48', '#8ccb68'], crate: wood,
    dusk: '#e0a27c', land: ['#a4bd68', '#b3cb78'], veil: '10,34,32',
  },
  meadow: {
    floor: ['#e8cb62', '#f1dc80'], mark: '#c59f3e',
    block: ['#4a3a30', '#a28e74', '#dfd3b4', '#fbf4dc'], rim: ['#463217', '#8a5a2c', '#a3b04a', '#e6e492'], crate: ['#4b2320', '#93502c', '#eaa65c', '#c5763d'],
    dusk: '#dd9a86', land: ['#d5b950', '#e2c963'], veil: '58,36,20',
  },
  cellar: {
    floor: ['#a78e88', '#b39b93'], mark: '#86706d',
    block: ['#34181c', '#87392f', '#c96a4e', '#f2a27c'], rim: ['#26131a', '#4c2a26', '#6a3f30', '#a9714a'], crate: ['#41231c', '#8c5a2f', '#eabf73', '#c98f4c'],
    dusk: '#c98a78', land: ['#4e3535', '#5a3e3b'], veil: '20,8,14',
  },
  bog: {
    floor: ['#93b06b', '#a1bd78'], mark: '#6f8f52', pool: ['#76503a', '#a27a55', '#43291f'],
    block: ['#182d2b', '#3f5c4b', '#79986a', '#c3d98a'], rim: ['#0f2b30', '#1f4a4a', '#2f6a5e', '#7fb58a'], crate: ['#3b2320', '#77492f', '#c99a5c', '#a06a40'],
    dusk: '#c79a8c', land: ['#4f7d62', '#5b8a69'], veil: '6,30,34',
  },
  pond: {
    floor: ['#dbe8f1', '#eaf3f7'], mark: '#b4cddd', pool: ['#7ecbea', '#d3f4fd', '#4596c2'],
    block: ['#213d5a', '#5f86a6', '#fbfeff', '#ffffff'], rim: ['#1f3f5c', '#8db8d2', '#f2f8fb', '#ffffff'], crate: ['#43262a', '#8a4b37', '#dd9a62', '#b96d45'],
    dusk: '#c9a6bd', land: ['#cfe1ec', '#dfecf3'], veil: '26,58,92',
  },
  nursery: {
    floor: ['#a5734a', '#ae7c52'], mark: '#875a38',
    block: ['#3f2019', '#a4512f', '#6b4530', '#e88a55'], rim: ['#22433c', '#c9bb98', '#f6efd9', '#ffffff'], crate: ['#4a2c1b', '#9c6c38', '#f2cf87', '#d5a75f'],
    dusk: '#d79a86', land: ['#8fbd74', '#9ecb82'], veil: '18,48,34',
  },
  kiln: {
    floor: ['#8b7c81', '#96878c'], mark: '#6a5d63',
    block: ['#190f14', '#34242b', '#5a454d', '#93747a'], rim: ['#170e12', '#33211f', '#4d332c', '#8f5f45'], crate: ['#33191a', '#7d3d28', '#d98d50', '#ae6038'],
    dusk: '#cf8f86', land: ['#4a3b40', '#55454a'], veil: '16,6,10',
  },
  tower: {
    floor: ['#b8b2d8', '#c5c0e2'], mark: '#9a92c2',
    block: ['#221a44', '#4b4182', '#8377bd', '#c5bbec'], rim: ['#1d1740', '#3e3570', '#645a9e', '#a79bd8'], crate: ['#3c2130', '#86482f', '#e0a05a', '#b96f3f'],
    dusk: '#cb8fae', land: ['#262154', '#322b66'], veil: '12,8,36',
  },
};
export const look: Look[] = YARDS.map((y) => ({ id: y.id as Place, ...looks[y.id as Place] }));

/** Player colours: dark, body, bright and a pale tint. Then the three rivals'. */
export const team = [
  ['#0d3f8a', '#1f6fe0', '#5cb4ff', '#d8edff'],
  ['#8f1d1d', '#e03a32', '#ff8a6b', '#ffe3d8'],
  ['#4b1f7d', '#8542cf', '#c493ff', '#efe2ff'],
  ['#0d5a34', '#20954f', '#7fdc8c', '#e0f8dc'],
] as const;

/** Soft light built from faint discs, each a little smaller and a little stronger than the last.
 *  It is only ever drawn into a stamp or a sheet, so a frame never pays for the discs. */
export function halo(c: Ink, r: number, rgb: string, strength: number) {
  const n = 14;
  for (let i = 1; i <= n; i++) {
    c.fillStyle = `rgba(${rgb},${((3.2 * strength * i) / (n * (n + 1))).toFixed(4)})`;
    c.beginPath();
    c.arc(0, 0, r * (1 - (i - 1) / n), 0, 7);
    c.fill();
  }
}
/** A closed shape of curves with an even ink outline: start point, then six numbers for each curve. */
export function form(c: Ink, fill: string, ink: string, w: number, x: number, y: number, ...p: number[]) {
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  c.closePath();
  if (w) {
    c.strokeStyle = ink;
    c.lineWidth = w * 2;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.fillStyle = fill;
  c.fill();
}
/** The same with straight edges. */
export function facet(c: Ink, fill: string, ink: string, w: number, ...p: number[]) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  if (w) {
    c.strokeStyle = ink;
    c.lineWidth = w * 2;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.fillStyle = fill;
  c.fill();
}
/** A number from `from` to `to` that is always the same for the same tile and purpose. */
export const vary = (i: number, k: number, from: number, to: number) => from + hash(i, k) * (to - from);

const N = 13;
/** One soft outline around every tile that is `on`: outer corners rounded, inner corners filled in. */
export function mass(c: Ink, on: (i: number) => boolean, inset: number, r: number, dy = 0, cup = 7) {
  c.beginPath();
  for (let i = 0; i < 169; i++) {
    const u = i % N,
      v = Math.floor(i / N),
      x = u * 40,
      y = v * 40 + dy;
    const is = (a: number, b: number) => u + a >= 0 && u + a < N && v + b >= 0 && v + b < N && on(i + a + b * N);
    const [up, right, down, left] = [is(0, -1), is(1, 0), is(0, 1), is(-1, 0)];
    if (on(i)) {
      const a = x + (left ? -0.4 : inset),
        b = y + (up ? -0.4 : inset);
      c.roundRect(a, b, x + 40 + (right ? 0.4 : -inset) - a, y + 40 + (down ? 0.4 : -inset) - b, [
        up || left ? 0 : r, up || right ? 0 : r, down || right ? 0 : r, down || left ? 0 : r,
      ]);
      continue;
    }
    if (!cup) continue;
    for (const [near, a, b, sx, sy] of [
      [up && left && is(-1, -1), 0, 0, 1, 1], [up && right && is(1, -1), 40, 0, -1, 1],
      [down && left && is(-1, 1), 0, 40, 1, -1], [down && right && is(1, 1), 40, 40, -1, -1],
    ] as const) {
      if (!near) continue;
      const p = x + a - sx * inset,
        q = y + b - sy * inset;
      c.moveTo(p, q);
      c.lineTo(p + sx * cup, q);
      c.quadraticCurveTo(p, q, p, q + sy * cup);
      c.closePath();
    }
  }
}
