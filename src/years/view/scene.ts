// Paints the whole world for a lens. Order: sky, hills, ground, road, then everything standing, far to near.
import type { Piece, Road, Space, Stop } from '../types';
import { flat, lay, type Lens, lens, type View } from './camera';
import { CREAM, drawHead, DRIVERS, drawWagon, EDGE, type Load } from './folk';
import { ICONS } from './icons';
import { type Brush, clamp, cut, glow, grain, line, mix, oval, poly, wash } from './ink';
import * as Land from './land';
import { board, type Drawing, LANDMARKS } from './land';
import { along, HALF, KINDS, type Leg, LEGS, PLAZA, riverAt, SKYLINE, type Spot } from './road';
import { blend, type Light, lightAt, seasonAt } from './seasons';
import { numeral, WEDGE } from './wheel';

const { bush, fence, flowers, hay, hive, lamp, orchardTree, pine, poplar, pumpkins, rock, scarecrow, sheep, snowman, sunflower } =
  Land;

export interface Thing {
  x: number;
  z: number;
  draw: Drawing;
  tall: number;
  size: number;
  seed: number;
  words: string;
}
export interface World {
  spots: Spot[];
  land: Thing[];
}
export interface Cart extends Load {
  kind: Piece;
  x: number;
  z: number;
  left?: boolean;
  lift?: number;
  now?: boolean;
  nudge?: number; // sideways on the whole road, so pins that share a space both show
}
const NAMES: Record<number, [number, number]> = {
  1: [-5.7, 4.72],
  12: [-4.2, 1.05],
  51: [4.3, 15.35],
  60: [3.9, 18.55],
  86: [3.8, 25.05],
  93: [3.5, 28.15],
};

/** Everything that stands on the land. The same every time: only its place decides what grows. */
export function plant(spaces: readonly Space[], roads: readonly Road[], spots: Spot[]): Thing[] {
  const list: Thing[] = [];
  const add = (x: number, z: number, draw: Drawing, tall: number, size = 1, seed = 1, words = '') =>
    list.push({ x, z, draw, tall, size, seed, words });
  const mark = (id: keyof typeof LANDMARKS, x: number, z: number, size: number, tall: number) =>
    add(x, z, LANDMARKS[id], tall, size);
  const at = (stop: Stop, dx: number, dz: number): [number, number] => {
    const p = spots[spaces.findIndex((s) => s.stop === stop)];
    return [p.x + dx, p.z + dz];
  };
  const post = (text: string, x: number, z: number, size = 0.72) => add(x, z, (c, L) => board(c, L, text), 0.8, size, 1, text);
  const sign = (stop: Stop, dx: number, dz: number, size = 0.72) =>
    post(spaces.find((s) => s.stop === stop)!.label, ...at(stop, dx, dz), size);
  mark('school', ...at('graduation', 0.2, 1.42), 0.78, 1.5);
  sign('graduation', 1.75, 0.5);
  mark('chapel', ...at('wedding', -0.7, 1), 0.76, 1.6);
  sign('wedding', 1.5, 0.86);
  mark('homes', ...at('house', -0.2, 1.02), 0.9, 1.1);
  sign('house', -2.1, 0.84);
  mark('lodge', ...at('retire', 2.1, 0.7), 0.88, 2);
  sign('retire', -0.9, 0.95, 0.76);
  for (const road of roads) post(road.name, ...NAMES[road.to]);
  mark('barn', -9.8, 5.2, 1, 1.5);
  mark('mill', 9.8, 9.2, 1.15, 1.9);
  mark('mill', -9.9, 13.2, 1.05, 1.8);
  mark('barn', 9.6, 18.4, 1.05, 1.5);
  mark('homes', -9.8, 23.4, 1, 1.2);
  mark('homes', 9.6, 26.6, 1, 1.2);
  mark('mill', -0.6, 12.65, 0.62, 1.05);
  const taken = list.map((p) => [p.x, p.z, 1.35]);
  const lanes = Object.values(LEGS).flatMap((L) => L.path.filter((_, i) => i % 5 === 0));
  // Nothing tall may stand just in front of the road and hide a wagon.
  const clear = (x: number, z: number, tall: number, wide: number) =>
    lanes.every((p) => {
      const dx = Math.abs(p.x - x),
        dz = p.z - z;
      return Math.hypot(dx, dz) > 0.94 + wide * 0.3 && !(dx < wide + 0.75 && dz > 0 && dz < tall * 1.32 + 0.62);
    });
  let n = 0;
  for (let z = -3.4; z < SKYLINE - 0.3; z += 0.62)
    for (let i = -23; i <= 23; i++) {
      n++;
      const x = i * 0.66 + (grain(n) - 0.5) * 0.6,
        y = z + (grain(n * 3) - 0.5) * 0.5,
        r = grain(n * 7),
        s = seasonAt(y);
      if (x > 0.5 && x < 6 && y > 28.3 && y < 31) continue; // the yard where wagons park
      if (Math.abs(y - riverAt(x)) < 0.62 || taken.some(([a, b, d]) => Math.hypot(a - x, b - y) < d)) continue;
      const outside = Math.abs(x) > 8.5,
        pick = grain(n * 11);
      let draw: Drawing | null = null,
        tall = 0,
        size = 1,
        gap = 0;
      if (r < (outside ? 0.42 : 0.5)) {
        const k = outside ? pick : pick * 0.72;
        size = 0.82 + grain(n * 5) * 0.34;
        draw = k < 0.56 ? orchardTree : k < 0.72 ? poplar : pine;
        tall = k < 0.56 ? 1.6 : 1.9;
        tall *= size;
        gap = 0.95;
        if (!clear(x, y, tall, 0.55 * size)) {
          size *= 0.62;
          tall *= 0.62;
          if (!clear(x, y, tall, 0.4)) draw = null;
        }
      }
      if (!draw) {
        const small: Drawing[] =
          s < 0.5
            ? [flowers, flowers, sheep, bush, flowers, fence]
            : s < 1.5
              ? [sunflower, flowers, hive, bush, sunflower, fence]
              : s < 2.3
                ? [hay, pumpkins, flowers, scarecrow, pumpkins, bush]
                : [snowman, bush, flowers, bush, fence, rock];
        if (r > 0.86) continue;
        draw = small[Math.floor(pick * 6)];
        size = 0.8 + grain(n * 9) * 0.25;
        tall = draw === scarecrow ? 1.1 : draw === sunflower ? 0.8 : draw === snowman ? 0.8 : 0.5;
        gap = 0.62;
        if (!clear(x, y, tall * size, 0.35)) {
          draw = flowers;
          tall = 0.25;
          size = 0.8;
          if (!clear(x, y, tall, 0.3)) continue;
        }
      }
      add(x, y, draw, tall, size, n);
      taken.push([x, y, gap]);
    }
  // Lamp posts line the far side of the road from autumn on.
  for (const leg of ['family', 'night', 'autumn', 'meadow', 'ridge', 'winter'] as const)
    for (let s = 1.5; s < LEGS[leg].path[LEGS[leg].path.length - 1].s - 2; s += 3.1) {
      const p = along(LEGS[leg].path, s),
        sgn = p.dx >= 0 ? 1 : -1,
        x = p.x - p.dz * sgn * 0.98,
        z = p.z + p.dx * sgn * 0.98;
      if (Math.abs(p.dx) > 0.7 && !taken.some(([a, b, d]) => d > 1 && Math.hypot(a - x, b - z) < 1.1)) add(x, z, lamp, 0.95, 0.9);
    }
  return list;
}
// Crop fields: a tilted rectangle with rows, drawn on the ground.
const FIELDS: [number, number, number, number, number][] = [
  [-11, 1.5, 3.2, 2.4, 0.3],
  [10.9, 2.6, 2.6, 2.2, -0.25],
  [-1.2, 1.85, 2.5, 0.72, 0.03],
  [-11, 8.4, 2.8, 2, -0.2],
  [11, 6, 2.6, 1.8, 0.2],
  [1.4, 5.35, 2, 0.6, 0.04],
  [-3.2, 5.25, 2.2, 0.6, -0.03],
  [10.8, 13.2, 2.6, 2.4, -0.16],
  [-10.6, 17.4, 2.2, 2.2, 0.22],
  [3, 12.7, 1.9, 0.55, 0.03],
  [-3.6, 12.7, 1.8, 0.55, -0.04],
  [2.2, 15.9, 1.9, 0.5, 0.03],
  [-1.8, 15.95, 1.7, 0.5, -0.02],
  [1.2, 19.2, 2.4, 0.62, 0.02],
  [-3.4, 19.15, 1.7, 0.6, 0.03],
  [10.6, 21.6, 2.4, 2, 0.2],
  [2.6, 22.45, 1.9, 0.5, -0.03],
  [-3.2, 22.7, 2.2, 0.6, 0.04],
  [-10.6, 27.4, 2.6, 2, -0.15],
  [1.4, 25.55, 1.9, 0.45, 0.02],
  [-1.4, 28.8, 2.6, 0.6, -0.03],
  [10.6, 30.4, 2.6, 1.8, 0.16],
  [-0.6, -2.4, 5, 1, 0.04],
  [-9.6, 21, 1.4, 1.2, 0],
  [10, 16, 1.8, 1.1, 0],
];

function sky(c: Brush, V: Lens, L: Light, t: number, map: boolean) {
  const { W, H } = V,
    end = V.P(0, SKYLINE).y;
  c.fillStyle = wash(c, end - (map ? H * 0.2 : H * 0.42), end + 4, ...L.sky);
  c.fillRect(0, 0, W, end + 6);
  const stars = clamp(L.s - 2.1);
  if (stars)
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = stars * (0.45 + 0.5 * Math.sin(t * 0.8 + i) ** 2);
      oval(c, i % 5 ? '#fffbe2' : '#a9f0ea', grain(i) * W, grain(i + 200) * end * 0.86, 0.7 + grain(i + 9) * 1.1);
    }
  if (stars && !map) {
    // northern lights
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = stars * 0.2;
      c.beginPath();
      for (let i = 0; i <= 20; i++) {
        const x = (i / 20) * W,
          y = end * (0.3 + k * 0.13) + Math.sin(i * 0.5 + k * 2 + t * 0.12) * end * 0.1;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      for (let i = 20; i >= 0; i--) c.lineTo((i / 20) * W, end * (0.05 + k * 0.1) + Math.sin(i * 0.4 + k + t * 0.1) * end * 0.06);
      c.closePath();
      c.fillStyle = wash(c, 0, end * 0.7, '#7cf0c800', k % 2 ? '#8fb6ff' : '#7cf0c8');
      c.fill();
    }
  }
  c.globalAlpha = 1;
  const sx = W * (0.5 + L.sunX * (map ? 1.15 : 0.92)),
    sy = end - (map ? H * 0.052 : H * L.sunY * 0.72 + H * 0.012),
    r = Math.min(W, H) * (map ? 0.028 : 0.05);
  glow(c, sx, sy, r * 6.5, L.halo + 'c8');
  glow(c, sx, sy, r * 2.6, L.sun + 'dd');
  oval(c, L.sun, sx, sy, r);
  if (L.night > 0.5) {
    oval(c, '#c4dcdc88', sx - r * 0.35, sy - r * 0.2, r * 0.24);
    oval(c, '#c4dcdc77', sx + r * 0.3, sy + r * 0.3, r * 0.32);
  }
  c.globalAlpha = map ? 0.5 : 0.92;
  for (let i = 0; i < 5; i++) {
    const m = (H / 700) * (0.55 + grain(i + 3) * 0.55),
      x = (((grain(i) * 1.4 + t * 0.0035 * (1 + grain(i))) % 1.4) - 0.2) * W,
      y = end * (0.2 + 0.56 * grain(i + 7));
    c.save();
    c.translate(x, y);
    c.scale(m * (i % 2 ? 1 : -1), m);
    cut(c, L.cloud + '8c', 'M-133 0-65-4Q-58-13-46-11-35-33-16-26 6-54 32-27 53-28 60-11L127-6 74-3-35 5Z');
    cut(c, L.cloud, 'M-104-2-50-6Q-44-14-32-13-22-30-8-24 9-46 30-25 46-24 50-9L96-4 30-1-60 2Z');
    c.restore();
  }
  c.globalAlpha = 1;
  return { sx, sy, end };
}
/** Peaks, then two ranges of hills, behind the last ridge. They slide a little as the wagon travels. */
function ranges(c: Brush, V: Lens, L: Light, base: number, map: boolean) {
  const { W, H } = V,
    m = map ? H / 1300 : H / 700,
    slide = V.view.x;
  const rock = blend(L.far, L.fog, 0.22),
    slope = blend(L.far, L.mid, 0.6),
    ice = blend(blend('#ffffff', L.sun, 0.5), L.fog, L.s > 2.4 ? 0.3 : 0.12),
    sun = L.sunX > 0 ? -1 : 1;
  for (let i = -1; i <= W / (210 * m) + 1; i++) {
    const x = (i * 210 + 60 + grain(i + 5) * 60) * m - slide * 5 * m,
      k = m * (0.72 + grain(i + 2) * 0.55);
    c.save();
    c.translate(x, base + 5);
    c.scale(k * sun, k);
    cut(c, rock, 'M-190 0-128-52-104-46-58-98-40-92 0-142 26-104 44-108 78-58 98-66 140-24 184 0Z');
    cut(
      c,
      slope,
      'M0-142 26-104 44-108 78-58 98-66 140-24 184 0H52L30-34 40-52 14-78 18-98ZM-58-98-40-92-46-60-28-40-44 0H-86L-70-44Z',
    );
    cut(c, ice, 'M0-142-40-92-58-98-86-66-66-72-54-60-42-78-26-66-10-92 4-76 8-98 26-88 18-112ZM44-108 34-90 48-94 56-80 66-78Z');
    c.restore();
  }
  c.fillStyle = wash(c, base - 74 * m, base, L.fog + '00', L.fog + '9c');
  c.fillRect(0, base - 74 * m, W, 78 * m);
  (
    [
      [blend(L.mid, L.fog, 0.24), 118, 56, 9],
      [blend(L.near, L.fog, 0.1), 74, 32, 15],
    ] as const
  ).forEach(([ink, wide, high, pull], k) => {
    const tall = high * m,
      top = (x: number) => {
        const u = (x / m + slide * pull + k * 300) / wide;
        return base + 3 - tall * (0.5 + 0.28 * Math.sin(u) + 0.22 * Math.sin(u * 2.3 + k));
      };
    c.beginPath();
    c.moveTo(0, base + 8);
    for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, top(x));
    c.lineTo(W + 8, base + 8);
    c.fillStyle = ink;
    c.fill();
    const step = (k ? 23 : 15) * m,
      off = (slide * pull * m) % step;
    for (let i = 0; i * step < W + step; i++) {
      const n = i + Math.floor((slide * pull * m) / step),
        x = i * step - off + grain(n) * step * 0.7,
        y = top(x) + 3 * m;
      if (!k) {
        if (grain(n * 3) > 0.35) {
          oval(c, blend(L.leafM, L.fog, 0.34), x, y + grain(n * 5) * 13 * m, 5 * m, 4.2 * m);
        }
        continue;
      }
      const h = (13 + grain(n) * 14) * m;
      c.fillStyle = blend(L.pineD, L.fog, 0.24);
      c.beginPath();
      c.moveTo(x - 5.5 * m, y);
      c.lineTo(x, y - h);
      c.lineTo(x + 5.5 * m, y);
      c.fill();
      if (L.lamp > 0.5 && n % 5 === 0) {
        poly(
          c,
          blend(L.pineD, L.fog, 0.1),
          x + 8 * m,
          y + 6 * m,
          x + 8 * m,
          y - 1 * m,
          x + 13 * m,
          y - 6 * m,
          x + 18 * m,
          y - 1 * m,
          x + 18 * m,
          y + 6 * m,
        );
        oval(c, '#ffd968', x + 13 * m, y + 1.5 * m, 1.9 * m);
      }
    }
  });
}
function ground(c: Brush, V: Lens, map: boolean) {
  const { W, H } = V,
    near = V.view.z - V.view.far * V.cos + (map ? -8 : 1.5);
  let y = H;
  // Horizontal slices, each in the light of its own place on the road.
  const slices = map ? 90 : 60;
  let last = { y: V.P(0, SKYLINE).y, z: SKYLINE };
  for (let i = 1; i <= slices; i++) {
    const z = map
      ? mix(SKYLINE, V.view.z - 24, i / slices)
      : SKYLINE - (SKYLINE - Math.max(near, V.view.z - 3)) * (1 - (1 - i / slices) ** 2);
    const q = V.P(0, z);
    if (q.d < 0.4) break;
    const L = lightAt(dayAt(z), V.haze(q.d)),
      top = last.y;
    y = q.y;
    c.fillStyle = blend(L.ground, L.dark, map ? 0.14 : 0.14 + 0.12 * Math.sin(z * 2.2));
    c.fillRect(0, top - 0.6, W, y - top + 1.6);
    last = { y, z };
    if (y > H) break;
  }
  if (y < H) {
    c.fillStyle = lightAt(dayAt(last.z)).ground;
    c.fillRect(0, y - 1, W, H - y + 2);
  }
  // Soft meadows, so no season ends in a straight line.
  for (let i = 0; i < 150; i++) {
    const z = SKYLINE - 0.7 - (i / 150) * (SKYLINE + 5),
      x = (grain(i * 3) - 0.5) * 34,
      q = V.P(x, z);
    if (q.d < V.near * 1.6) continue;
    const L = lightAt(dayAt(z + (grain(i) - 0.5) * 3.4), V.haze(q.d)),
      w = 1.3 + grain(i * 5) * 2.6;
    c.globalAlpha = 0.55;
    c.save();
    const o = V.P(x, z - 0.2);
    oval(c, i % 2 ? L.pale : L.dark, q.x, q.y, w * q.k, Math.max(1.5, Math.abs(o.y - q.y) * (1.6 + grain(i * 9) * 1.5)));
    c.restore();
  }
  c.globalAlpha = 1;
}
function fields(c: Brush, V: Lens) {
  for (const [x, z, w, d, turn] of FIELDS) {
    const q = V.P(x, z);
    if (q.d < V.near || q.y < -40) continue;
    const L = lightAt(dayAt(z), V.haze(q.d)),
      cos = Math.cos(turn),
      sin = Math.sin(turn),
      p = (u: number, v: number): [number, number] => [x + u * cos - v * sin, z + u * sin + v * cos];
    const f = flat(V, [p(-w - 0.08, -d - 0.1), p(w + 0.08, -d - 0.1), p(w + 0.08, d + 0.1), p(-w - 0.08, d + 0.1)]);
    if (f.length < 6) continue;
    poly(c, L.dark, ...f);
    const rows = Math.max(3, Math.round((d * 2) / 0.27));
    c.save();
    c.lineCap = 'round';
    for (let r = rows - 1; r >= 0; r--) {
      // each row is a dotted line of plants
      const v = -d + (2 * d * (r + 0.5)) / rows,
        a = V.P(...p(-w, v)),
        b = V.P(...p(w, v));
      if (a.d < V.near * 1.1 || b.d < V.near * 1.1) continue;
      const k = (a.k + b.k) / 2,
        ink = L.crop[L.s > 1.6 || L.s < 0.6 ? (r + Math.round(x + 40)) & 3 : Math.floor(r / 3) & 3];
      if (k > 30) {
        c.setLineDash([0, 0.17 * k]);
        line(c, blend(L.pineM, L.dark, 0.35), 0.15 * k, a.x, a.y, b.x, b.y);
        line(c, ink, 0.125 * k, a.x, a.y - 0.05 * k, b.x, b.y - 0.05 * k);
        c.setLineDash([]);
      } else line(c, ink, 0.15 * k, a.x, a.y, b.x, b.y);
    }
    c.restore();
  }
}
let here = 0; // the season at the camera, set by each paintScene
/** What lies behind you keeps up with your evening; what lies ahead waits in its own light. */
const dayAt = (z: number) => Math.max(seasonAt(z), here - 0.55);
const pad = (f: number[]) => (f.length > 5 ? f : [0, 0, 0, 0, 0, 0]);
function river(c: Brush, V: Lens, t: number) {
  const L = lightAt(dayAt(9), V.haze(V.P(0, 9).d)),
    edge = (w: number) => {
      const a: number[][] = [],
        b: number[][] = [];
      for (let x = -26; x <= 26; x += 0.8) {
        a.push([x, riverAt(x) + w]);
        b.unshift([x, riverAt(x) - w]);
      }
      return [...a, ...b];
    };
  if (V.P(0, 9.5).d < V.near) return;
  poly(c, L.pale, ...pad(flat(V, edge(0.46))));
  poly(c, L.water, ...pad(flat(V, edge(0.36))));
  for (let i = 0; i < 44; i++) {
    const x = ((i * 1.27 + t * 0.09) % 40) - 20,
      z = riverAt(x) + (grain(i) - 0.5) * 0.4,
      a = V.P(x, z),
      b = V.P(x + 0.34, riverAt(x + 0.34) + (grain(i) - 0.5) * 0.4);
    if (a.d > V.near) line(c, L.foam, Math.max(0.8, 0.02 * a.k), a.x, a.y, b.x, b.y);
  }
}
/** The edge of the road at arc length s. */
function rim(L: Leg, s: number, w: number): [number, number] {
  const p = along(L.path, s);
  return [p.x - p.dz * w, p.z + p.dx * w];
}
function strip(c: Brush, V: Lens, L: Leg, from: number, to: number, w: number, ink: string, h = 0, step = 0.31) {
  const n = Math.max(1, Math.round((to - from) / step)),
    a: number[][] = [],
    b: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const s = mix(from, to, i / n);
    a.push(rim(L, s, w));
    b.unshift(rim(L, s, -w));
  }
  const f = flat(V, [...a, ...b], h);
  if (f.length > 5) poly(c, ink, ...f);
}
function road(c: Brush, V: Lens, spots: Spot[], map: boolean, goal: number) {
  const seen = (p: { x: number; z: number }) => {
    const q = V.P(p.x, p.z);
    return q.d > V.near * 0.6 && q.y > -20 && q.y < V.H + 260 && Math.abs(q.x - V.W / 2) < V.W / 2 + 150 + q.k ? q : null;
  };
  const piece = (ink: (L: Light) => string, w: number, h: number) => {
    for (const L of Object.values(LEGS)) {
      const len = L.path[L.path.length - 1].s;
      for (let s = -0.06; s < len + 0.05; s += 1.24) {
        const m = along(L.path, clamp(s + 0.6, 0, len)),
          q = seen(m);
        if (q) strip(c, V, L, Math.max(0, s - 0.03), Math.min(len, s + 1.27), w, ink(lightAt(dayAt(m.z), V.haze(q.d))), h);
      }
    }
  };
  piece((L) => L.dark, HALF + 0.27, 0);
  piece((L) => blend(L.bank, L.shade, 0.25), HALF + 0.13, 0);
  piece((L) => L.bank, HALF + 0.12, 0.035);
  piece((L) => L.road, HALF + 0.1, 0.07);
  const disc = (p: Spot, r: number, h: number) => {
    const pts: number[][] = [];
    for (let i = 0; i < 26; i++) pts.push([p.x + Math.cos(i * 0.2417) * r, p.z + Math.sin(i * 0.2417) * r]);
    return flat(V, pts, h);
  };
  for (const p of spots) {
    const q = seen(p);
    if (!q) continue;
    if (!p.leg) {
      const L = lightAt(dayAt(p.z), V.haze(q.d) * 0.7),
        k = KINDS[p.look],
        ink = L.t(k.ink, true),
        ring = (r: number, h: number, fill: string) => {
          const f = disc(p, r, h);
          if (f.length > 5) poly(c, fill, ...f);
        };
      ring(PLAZA + 0.13, 0.035, L.bank);
      ring(PLAZA + 0.09, 0.07, L.road);
      if (p.id === goal) ring(PLAZA + 0.04, 0.074, '#f36533');
      ring(PLAZA - 0.03, 0.075, blend(ink, L.shade, 0.5));
      ring(PLAZA - 0.055, 0.076, ink);
      ring(PLAZA - 0.13, 0.077, blend(ink, '#ffffff', 0.5));
      ring(PLAZA - 0.17, 0.078, ink);
      if (q.k > 9 && q.d > V.near) {
        c.save();
        lay(c, V, p.x, p.z, 1.55, 0.08);
        c.lineJoin = c.lineCap = 'round';
        ICONS[k.icon](c);
        c.restore();
      }
      continue;
    }
    const G = p.leg,
      L = lightAt(dayAt(p.z), V.haze(q.d) * 0.7),
      k = KINDS[p.look],
      g = p.half - 0.035,
      ink = L.t(k.ink, true);
    strip(c, V, G, p.s - g, p.s + g, HALF, blend(ink, L.shade, 0.5), 0.07);
    strip(c, V, G, p.s - g + 0.02, p.s + g - 0.02, HALF - 0.025, ink, 0.075);
    if (q.k > 26) {
      strip(c, V, G, p.s - g + 0.05, p.s + g - 0.05, HALF - 0.07, blend(ink, '#ffffff', 0.32), 0.076);
      strip(c, V, G, p.s - g + 0.08, p.s + g - 0.08, HALF - 0.1, ink, 0.077);
    }
    if (p.look === 'stop') {
      const n = 6;
      for (let i = 0; i < n; i++)
        if (i % 2)
          for (const e of [-1, 1]) {
            const a = p.s - g + (2 * g * i) / n;
            const f = flat(
              V,
              [
                rim(G, a, e * HALF),
                rim(G, a + (2 * g) / n, e * HALF),
                rim(G, a + (2 * g) / n, e * (HALF - 0.13)),
                rim(G, a, e * (HALF - 0.13)),
              ],
              0.078,
            );
            if (f.length > 5) poly(c, L.t(CREAM, true), ...f);
          }
    }
    if (p.id === goal) {
      strip(c, V, G, p.s - g - 0.04, p.s - g + 0.09, HALF + 0.05, '#f36533', 0.08);
      strip(c, V, G, p.s + g - 0.09, p.s + g + 0.04, HALF + 0.05, '#f36533', 0.08);
      for (const e of [-1, 1]) {
        const n = 5,
          a: number[][] = [],
          b: number[][] = [];
        for (let i = 0; i <= n; i++) {
          const s = p.s - g + (2 * g * i) / n;
          a.push(rim(G, s, e * (HALF + 0.05)));
          b.unshift(rim(G, s, e * (HALF - 0.08)));
        }
        const f = flat(V, [...a, ...b], 0.08);
        if (f.length > 5) poly(c, '#f36533', ...f);
      }
    }
    if (q.k > 9 && q.d > V.near) {
      c.save();
      lay(c, V, p.x, p.z, map ? 1.5 : 1.28, 0.08);
      c.lineJoin = c.lineCap = 'round';
      if (L.haze) c.globalAlpha = 1 - L.haze * 0.8;
      ICONS[k.icon](c);
      c.restore();
    }
  }
  // The bridge over the river.
  const G = LEGS.summer,
    mid = G.path.find((p) => p.z > riverAt(p.x) && p.x < 0);
  if (!mid) return;
  const q = seen(mid);
  if (!q) return;
  const L = lightAt(dayAt(9), V.haze(q.d));
  // Posts and rails stand upright like everything else, so they read as a fence from any side.
  for (const e of [-1, 1]) {
    const posts: { x: number; y: number; k: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const [x, z] = rim(G, mid.s - 0.84 + i * 0.56, e * (HALF + 0.14)),
        f = V.P(x, z, 0.04);
      if (f.d > V.near) posts.push(f);
    }
    for (const [ink, w] of [
      [L.t(EDGE), 0.085],
      [L.t('#c9804a'), 0.05],
    ] as const) {
      for (const h of [0.15, 0.29])
        posts.forEach((f, i) => {
          const g = posts[i + 1];
          if (g) line(c, ink, w * f.k, f.x, f.y - h * f.k, g.x, g.y - h * g.k);
        });
      for (const f of posts) line(c, ink, (w + 0.015) * f.k, f.x, f.y, f.x, f.y - 0.36 * f.k);
    }
  }
}
function standing(c: Brush, V: Lens, land: Thing[], t: number, map: boolean, wagons: Cart[]) {
  type Seen = { q: ReturnType<Lens['P']>; p?: Thing; w?: Cart };
  const items: Seen[] = [];
  for (const p of land) {
    if (p.z < (V.view.after ?? -99) || (V.view.plain && p.words)) continue;
    const q = V.P(p.x, p.z);
    if (q.d < V.near * 1.2 || q.y < -10 || q.y - p.tall * q.k * 1.3 > V.H || Math.abs(q.x - V.W / 2) > V.W / 2 + q.k * 1.7)
      continue;
    items.push({ q, p });
  }
  for (const w of wagons) {
    const q = V.P(w.x, w.z, 0.08);
    if (q.d > V.near) items.push({ q, w });
  }
  items.sort((a, b) => b.q.d - a.q.d);
  // Shadows first, all on the ground, in the direction of the sun or moon.
  for (const { q, p, w } of items) {
    const { x, z } = (p ?? w)!,
      L = lightAt(dayAt(z), V.haze(q.d)),
      [sx, sz] = L.shadow,
      tall = p ? p.tall : 0.75,
      wide = p ? Math.min(0.62, 0.2 + p.tall * 0.24) * (p.draw === lamp ? 0.3 : 1) : 0.58;
    if (p && p.draw === fence) continue;
    const m = 0.5 * tall,
      a = V.P(x + sx * m, z + sz * m),
      b = V.P(x, z);
    c.globalAlpha = (map ? 0.22 : 0.3) * (1 - L.haze);
    const ang = Math.atan2(a.y - b.y, a.x - b.x),
      len = Math.hypot(a.x - b.x, a.y - b.y);
    oval(
      c,
      L.shade,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      len / 2 + wide * q.k,
      wide * q.k * 0.5,
      Math.abs(ang) > 1.6 ? ang + Math.PI : ang,
    );
  }
  c.globalAlpha = 1;
  for (const { q, p, w } of items) {
    c.save();
    if (p) {
      const L = lightAt(dayAt(p.z), V.haze(q.d)),
        m = (q.k * p.size) / 100;
      // What passes under the camera ducks below the frame instead of turning transparent.
      const up = map ? 1 : clamp((q.d - V.near * 1.2) / 0.9) * clamp(((V.H - q.y) / (p.tall * q.k) + 0.62) * 3);
      if (!up) {
        c.restore();
        continue;
      }
      c.translate(q.x, q.y + (1 - up) * p.tall * q.k * 1.3);
      c.scale(m, m);
      c.lineJoin = c.lineCap = 'round';
      if (p.draw === orchardTree && p.seed % 2) {
        c.scale(-1, 1);
        p.draw(c, { ...L, sunX: -L.sunX }, p.seed);
      } else p.draw(c, L, p.draw === LANDMARKS.mill || p.draw === LANDMARKS.lodge ? t : p.seed, t);
    } else if (w && map) pin(c, q, w, V.unit);
    else if (w) {
      const s = seasonAt(w.z),
        L = lightAt(s),
        m = (q.k * 1.12) / 100;
      c.translate(q.x, q.y - (w.lift || 0) * q.k);
      c.scale(m * (w.left ? -1 : 1), m);
      drawWagon(c, w.kind, { ...w, season: Math.round(s), lamp: L.lamp, t });
    }
    c.restore();
  }
}
/** On the whole road a wagon is its driver's head on a pin in the wagon's color. */
function pin(c: Brush, q: { x: number; y: number }, w: Cart, unit: number) {
  const r = clamp(unit * 0.66, 13, 24),
    y = q.y - r * 1.55;
  c.translate(q.x + (w.nudge || 0) * r, y);
  const k = DRIVERS[w.kind];
  c.beginPath();
  c.moveTo(-r * 0.5, r * 0.75);
  c.lineTo(0, r * 1.55);
  c.lineTo(r * 0.5, r * 0.75);
  c.fillStyle = EDGE;
  c.fill();
  oval(c, w.now ? '#f36533' : EDGE, 0, 0, r + (w.now ? 4 : 2));
  oval(c, CREAM, 0, 0, r + 0.6);
  oval(c, k.own, 0, 0, r - 1.4);
  c.scale(r / 24, r / 24);
  c.translate(-2, w.kind === 'rabbit' ? 5 : 2);
  if (w.kind === 'rabbit') c.scale(0.86, 0.86);
  drawHead(c, w.kind);
}
/** Air in front of the lens: sun shafts, petals, bees, leaves, snow. */
function weather(c: Brush, V: Lens, L: Light, sun: { sx: number; sy: number }, t: number) {
  const { W, H } = V,
    s = L.s;
  if (s < 2.2)
    for (let i = 0; i < 4; i++) {
      c.globalAlpha = 0.16;
      const x = sun.sx + (i - 1.5) * W * 0.05;
      poly(
        c,
        wash(c, sun.sy, H * 0.95, '#fff6cf', '#fff6cf00'),
        x - 5,
        sun.sy,
        x + 7,
        sun.sy,
        x + (i - 1.5) * W * 0.34 + W * 0.09 - L.sunX * W * 0.5,
        H,
        x + (i - 1.5) * W * 0.34 - W * 0.05 - L.sunX * W * 0.5,
        H,
      );
    }
  c.globalAlpha = 1;
  const n = Math.round((W * H) / 11000),
    move = t;
  for (let i = 0; i < n; i++) {
    const deep = 0.45 + grain(i + 40) * 0.9,
      x0 = grain(i) * (W + 80),
      y0 = grain(i + 90) * (H + 60),
      size = (H / 700) * deep;
    if (s > 2.15) {
      const y = ((y0 + move * 26 * deep) % (H + 60)) - 30,
        x = ((x0 + Math.sin(move * 0.5 + i) * 22 + move * 7) % (W + 80)) - 40;
      c.globalAlpha = 0.85 * clamp((s - 2.1) * 2);
      oval(c, '#ffffff', x, y, 2.9 * size);
    } else if (s > 0.6 && s < 1.5) {
      if (i % 3) continue;
      const x = x0 - 40 + Math.sin(move * 0.4 + i) * 24,
        y = y0 * 0.8 + Math.sin(move * 0.7 + i * 2) * 14;
      c.globalAlpha = 0.8;
      oval(c, '#fffbe0', x, y, 2.1 * size);
    } else {
      if (i % 2) continue;
      const y = ((y0 + move * 17 * deep) % (H + 60)) - 30,
        x = ((x0 + move * 13 * deep + Math.sin(move * 0.8 + i) * 18) % (W + 80)) - 40;
      c.save();
      c.globalAlpha = 0.92;
      c.translate(x, y);
      c.rotate(move * 0.6 * deep + i);
      c.scale(size, size);
      cut(
        c,
        s < 0.6 ? (i % 4 ? '#ffd9e0' : '#ffffff') : ['#f0862b', '#c9402a', '#ffc13d'][i % 3],
        s < 0.6 ? 'M0-6Q6-3 4 3 0 7-4 3-6-3 0-6Z' : 'M0-10 3-4 9-5 5 0 8 6 1 4-2 10-3 3-9 2-4-2-6-8Z',
      );
      c.restore();
    }
  }
  c.globalAlpha = 1;
}
export interface Extras {
  t?: number;
  target?: number; // the landing space
  ahead?: Spot[] | null; // the spaces a spin could reach
  count?: { n: number; left: number; x: number; z: number } | null; // the number over the wagon
  burst?: { x: number; z: number; part: number } | null; // petals thrown at the big moments
}
export function paintScene(
  c: Brush,
  W: number,
  H: number,
  view: View,
  world: World,
  wagons: Cart[],
  { t = 0, target = -1, ahead = null, count = null, burst = null }: Extras = {},
) {
  const V = lens(view, W, H),
    map = view.map > 0.5;
  here = map ? 0 : seasonAt(view.z);
  const L = lightAt(map ? 3 : here);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  const sun = sky(c, V, L, t, map);
  ranges(c, V, L, sun.end, map);
  ground(c, V, map);
  fields(c, V);
  river(c, V, t);
  if (!map) {
    c.fillStyle = wash(c, V.horizon - H * 0.03, V.horizon + H * 0.12, L.fog + '00', L.fog + 'b0', L.fog + '00');
    c.fillRect(0, V.horizon - H * 0.03, W, H * 0.15);
  }
  road(c, V, world.spots, map, target);
  standing(c, V, world.land, t, map, wagons);
  if (burst && !map) petals(c, V, L, burst);
  if (ahead)
    signs(
      c,
      V,
      ahead,
      wagons.find((w) => w.now),
    );
  if (!map) weather(c, V, L, sun, t);
  if (count) {
    // the spun number rides over the wagon and counts down to the landing
    const q = V.P(count.x, count.z, 1.66),
      r = clamp(q.k * 0.27, 17, 27),
      i = count.n - 1;
    poly(c, EDGE, q.x - r * 0.5, q.y + r * 0.7, q.x + r * 0.5, q.y + r * 0.7, q.x, q.y + r * 1.5);
    oval(c, EDGE, q.x, q.y, r + 3);
    oval(c, CREAM, q.x, q.y, r + 0.8);
    oval(c, WEDGE[i], q.x, q.y, r - 2);
    c.font = `800 ${r * 1.15}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = numeral(count.n);
    c.fillText(String(count.left), q.x, q.y + r * 0.07);
  }
  c.restore();
  return V;
}
const PETALS = ['#ffd9e0', '#ffffff', '#ffc53d', '#f36f7d', '#9fe0cf'];
function petals(c: Brush, V: Lens, L: Light, { x, z, part }: NonNullable<Extras['burst']>) {
  const q = V.P(x, z, 0.9);
  for (let i = 0; i < 46; i++) {
    const a = grain(i) * Math.PI * 2,
      far = 0.5 + grain(i + 60) * 1.5,
      u = 1 - (1 - part) ** 2;
    c.save();
    c.globalAlpha = clamp((1 - part) * 3);
    c.translate(
      q.x + Math.cos(a) * far * u * q.k,
      q.y - (Math.sin(a) * 0.5 + 0.9) * far * u * q.k * 0.8 + part * part * q.k * 1.5,
    );
    c.rotate(a + part * 7);
    c.scale(q.k / 52, q.k / 52);
    cut(c, L.t(PETALS[i % 5], true), 'M0-6Q6-3 4 3 0 7-4 3-6-3 0-6Z');
    c.restore();
  }
}
/** Before a spin: which number reaches which space. */
/** The numbers of the spaces ahead, beside the road. */
function signs(c: Brush, V: Lens, spaces: Spot[], wagon?: Cart) {
  const w = wagon && V.P(wagon.x, wagon.z);
  const behind = (q: { x: number; y: number }) =>
    !!w && Math.abs(q.x - w.x) < w.k * 0.72 && q.y < w.y + 4 && q.y > w.y - w.k * 1.1;
  const signs = spaces.map((p, i) => {
    const side = p.leg ? HALF * Math.abs(p.dx) + 0.1 : 0.84;
    let q = V.P(p.x, p.z - side, 0.09);
    // Behind the wagon the near side is hidden, so the number goes across the road, or else beside the wagon.
    if (behind(q)) q = V.P(p.x - (p.leg ? HALF * p.dz + 0.12 * Math.sign(p.dz) : 0), p.z + side, 0.09);
    const r = clamp(q.k * 0.165, 8.5, 18);
    const x = behind(q) ? w!.x + (q.x < w!.x ? -1 : 1) * (w!.k * 0.72 + r) : q.x;
    return { x, y: q.y, n: i + 1, r, seen: q.d >= V.near && q.y >= 20 };
  });
  // Where the road runs straight away, a farther number steps out from behind the nearer one.
  signs.forEach((sign, i) => {
    const near = signs[i - 1];
    if (!near?.seen) return;
    const [dx, dy] = [sign.x - near.x, sign.y - near.y];
    const [far, room] = [Math.hypot(dx, dy) || 1, (sign.r + near.r) * 0.94];
    if (far >= room) return;
    sign.x = near.x + (dx / far) * room;
    sign.y = near.y + (dy / far) * room;
  });
  for (const { x, y, n, r, seen } of signs.reverse()) {
    if (!seen) continue;
    oval(c, EDGE, x, y, r + 2);
    oval(c, CREAM, x, y, r + 0.4);
    oval(c, WEDGE[n - 1], x, y, r - 1.2);
    c.font = `800 ${r * 1.25}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = numeral(n);
    c.fillText(String(n), x, y + r * 0.06);
  }
}
