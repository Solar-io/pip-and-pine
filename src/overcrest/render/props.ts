// The things beside the road. Every prop faces +z (towards the driver) and stands on y = 0.
import type { PlaceId } from '../contract';
import { seeded, type V3 } from './math';
import { MAT, Mesh, WALL } from './mesh';
import type { Rect } from './signs';

export type Kit = Record<string, Mesh>;
type Draw = (m: Mesh) => void;
const TAU = Math.PI * 2;
const make = (draw: Draw) => {
  const m = new Mesh();
  draw(m);
  return m;
};
const board = (m: Mesh, r: Rect, x: number, y: number, z: number, w: number, h: number, glow = 0, back = true) => {
  m.ink('#ffffff', { mat: MAT.sign, glow }).quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], r);
  if (back) m.ink('#3a3f3e').quad([x + w / 2, y, z - 0.06], [x - w / 2, y, z - 0.06], [x - w / 2, y + h, z - 0.06], [x + w / 2, y + h, z - 0.06]);
};

// ---- Growing things ----
const blob = (m: Mesh, color: string, x: number, y: number, z: number, r: number, squash = 0.8, seed = 1, ao = 0.5, sway = 0.03) =>
  m.ink(color, { mat: MAT.leaf, tint: 1, sway }).ball(x, y, z, r, r * squash, r, { lump: 0.13, seed, ao });
const trunk = (m: Mesh, color: string, path: V3[], r0: number, r1: number, n = 6) => {
  m.ink(color, { mat: MAT.wood });
  path.slice(1).forEach((p, i) => {
    const a = r0 + ((r1 - r0) * i) / (path.length - 1), b = r0 + ((r1 - r0) * (i + 1)) / (path.length - 1);
    m.bar(path[i], p, a, n, b);
  });
};
/** A folded leaf arching out from `y`, `n` pieces long. */
const frond = (m: Mesh, turn: number, y: number, long: number, wide: number, lift: number, droop: number, n = 4, tatter = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (t: number, side: number, low = 0): V3 => {
    const r = long * t * (1 - 0.12 * t), w = wide * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * side;
    return [c * r - s * w, y + lift * t - droop * t * t - low * Math.abs(side), s * r + c * w];
  };
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, shade = 0.78 + 0.22 * b;
    const gap = tatter * (i % 2 ? 0.5 : 1);
    m.quad(at(a, 0), at(b, 0), at(b, 1 - gap * 0.3, wide * 0.35), at(a, 1, wide * 0.35), undefined, shade, shade);
    m.quad(at(b, 0), at(a, 0), at(a, -1, wide * 0.35), at(b, -1 + gap * 0.3, wide * 0.35), undefined, shade, shade);
  }
};
const palm = (seed: number, tall: number, leaf = '#5c8f3f', bark = '#a08058'): Draw => (m) => {
  const r = seeded(seed), lean = 0.5 + r() * 1.4;
  const path: V3[] = [0, 0.25, 0.5, 0.75, 1].map((t) => [lean * t * t, tall * t, 0]);
  trunk(m, bark, path, 0.24, 0.13);
  m.ink(leaf, { mat: MAT.leaf, tint: 1, sway: 0.16 });
  const n = 10;
  m.at(lean, tall, 0, () => {
    for (let i = 0; i < n; i++) frond(m, (i / n) * TAU + r() * 0.4, 0, 2.7 + r() * 0.7, 0.42, 1.1 - (i % 3) * 0.55, 2.0 + r() * 0.8, 5, 1);
  });
  m.ink('#a5602f').ball(lean + 0.2, tall - 0.18, 0.15, 0.2, 0.2, 0.2, { fine: false }).ball(lean - 0.16, tall - 0.2, -0.12, 0.2, 0.2, 0.2, { fine: false });
};
const tuft = (color: string, blades: number, tall: number, wide: number): Draw => (m) => {
  const r = seeded(blades * 31 + 7);
  m.ink(color, { mat: MAT.leaf, tint: 1 });
  for (let i = 0; i < blades; i++) {
    const a = r() * TAU, o = r() * wide * 0.4, h = tall * (0.6 + r() * 0.5), c = Math.cos(a), s = Math.sin(a);
    const x = c * o, z = s * o, bend = 0.22 + r() * 0.4;
    const n: V3 = [c * 0.3, 0.9, s * 0.3];
    const p = m.v([x - s * 0.07, 0, z + c * 0.07], n, 0, 0, 0.55, 0), q = m.v([x + s * 0.07, 0, z - c * 0.07], n, 1, 0, 0.55, 0);
    const t = m.v([x + c * bend * h, h, z + s * bend * h], n, 0.5, 1, 1.15, 0.1);
    m.tri(p, q, t);
  }
};
const bush = (color: string, seed: number, flowers?: string): Draw => (m) => {
  const r = seeded(seed);
  for (let i = 0; i < 3; i++) blob(m, color, (r() - 0.5) * 1.3, 0.4 + r() * 0.25, (r() - 0.5) * 0.9, 0.55 + r() * 0.35, 0.8, seed + i, 0.45, 0.015);
  if (!flowers) return;
  m.ink(flowers, { sway: 0.015 });
  for (let i = 0; i < 12; i++) {
    const a = r() * TAU, y = 0.5 + r() * 0.6;
    m.ball(Math.cos(a) * 0.85, y, Math.sin(a) * 0.75, 0.08, 0.08, 0.08, { fine: false, ao: 1 });
  }
};
const rock = (color: string, seed: number, mat: number = MAT.rock, squash = 0.7): Draw => (m) => {
  m.ink(color, { mat, tint: 1 }).ball(0, 0.35, 0, 1, squash, 0.85, { lump: 0.24, flat: true, seed, ao: 0.6 });
};

// ---- Shared furniture ----
const person = (coat: string, legs: string, skin: string, arms: boolean): Draw => (m) => {
  m.ink(legs, { sway: 0.01 }).box(-0.11, 0, 0, 0.16, 0.8, 0.2).box(0.11, 0, 0, 0.16, 0.8, 0.2);
  m.ink(coat, { tint: 1, sway: 0.035 }).box(0, 0.78, 0, 0.52, 0.66, 0.3, { taper: 0.8 });
  m.ink(skin, { sway: 0.045 }).ball(0, 1.62, 0, 0.17, 0.2, 0.17, { fine: false, ao: 0.9 });
  m.ink(legs, { sway: 0.045 }).ball(0, 1.72, -0.02, 0.18, 0.13, 0.19, { fine: false });
  m.ink(coat, { tint: 1, sway: arms ? 0.09 : 0.04 });
  if (arms) m.bar([-0.26, 1.34, 0], [-0.44, 1.98, 0.06], 0.07, 4).bar([0.26, 1.34, 0], [0.46, 1.94, 0.06], 0.07, 4);
  else m.bar([-0.28, 1.36, 0], [-0.33, 0.86, 0.05], 0.07, 4).bar([0.28, 1.36, 0], [0.33, 0.86, 0.05], 0.07, 4);
};
function shared(rect: Record<string, Rect>, id: PlaceId, sides: number[]): Kit {
  const kit: Kit = {};
  const post = id === 'glacier' ? '#8a5a3c' : id === 'mesa' ? '#8b5a38' : id === 'ember' ? '#6b4a34' : '#3f5257';
  kit.chevron = make((m) => {
    m.ink(post).box(-0.55, 0, -0.1, 0.12, 1.1, 0.12).box(0.55, 0, -0.1, 0.12, 1.1, 0.12);
    board(m, rect.chevron, 0, 0.55, 0, 1.5, 1.35, id === 'lantern' ? 0.3 : 0.05);
  });
  // The board that marks a side road, hung over its lane.
  sides.forEach((k, i) => {
    kit['cut' + i] = make((m) => {
      m.ink('#ec5a2c', { mat: MAT.metal }).box(k * 3.4, 0, -0.2, 0.42, 7, 0.42).box(k * -0.4, 6.3, -0.2, 8, 0.36, 0.36, { under: true });
      m.ink('#fff0cc').box(k * 3.4, 0, -0.2, 0.6, 0.5, 0.6);
      board(m, rect['cut' + i], k * -0.6, 4.7, 0.06, 7.2, 1.5, 0.35);
      m.ink('#ffbf43', { glow: 0.8 });
      for (let j = 0; j < 5; j++) m.ball(k * (-3.9 + j * 1.65), 6.86, -0.2, 0.17, 0.17, 0.17, { fine: false, ao: 1 });
    });
  });
  kit.nose = make((m) => {
    for (let i = 0; i < 4; i++) {
      m.ink(i % 2 ? '#fff0cc' : '#ec5a2c', { mat: MAT.metal });
      m.tube((i % 2) * 0.9 - 0.45, 0, -Math.floor(i / 2) * 0.9, 0.42, 1.05, 8);
    }
    board(m, rect.stop, 0, 1.1, 0.35, 1.7, 1.1, 0.25);
  });
  kit.tyres = make((m) => {
    for (let i = 0; i < 9; i++) m.ink(i % 3 === 1 ? '#e8dcc0' : '#2b2f30').lathe([[0.22, 0], [0.45, 0.02], [0.47, 0.13], [0.45, 0.24], [0.22, 0.26]], 9, { x: (Math.floor(i / 3) - 1) * 0.94, z: 0 });
    // Stacked three high.
    const n = m.size / 9;
    for (let i = 0; i < 9; i++) for (let k = 0; k < n; k++) m.pos[(i * n + k) * 3 + 1] += (i % 3) * 0.27;
  });
  kit.cone = make((m) => m.ink('#ec5a2c').lathe([[0.2, 0.06], [0.03, 0.72]], 8).ink('#fff0cc').lathe([[0.145, 0.3], [0.1, 0.46]], 8).ink('#2b2f30').box(0, 0, 0, 0.5, 0.07, 0.5));
  kit.ad = make((m) => m.ink(post, { mat: MAT.wood }).box(-1.9, 0, -0.2, 0.22, 2, 0.22).box(1.9, 0, -0.2, 0.22, 2, 0.22).box(0, 1.7, -0.16, 5.5, 3.8, 0.14));
  for (let i = 0; i < 6; i++) kit['ad' + i] = make((m) => (m.copy(kit.ad), board(m, rect['ad' + i], 0, 1.8, 0, 5.3, 3.55, id === 'lantern' ? 0.45 : 0.04, false)));
  delete kit.ad;
  kit.fan0 = make(person('#ffffff', '#3b4a4c', '#e3ab83', true));
  kit.fan1 = make(person('#ffffff', '#5a4638', '#a8714d', false));
  kit.fan2 = make(person('#ffffff', '#2f3f52', '#f0c7a0', true));
  kit.stand = make((m) => {
    for (let i = 0; i < 4; i++) m.ink(i % 2 ? '#e9dcbc' : '#c9b48a', { mat: MAT.wood }).box(0, 0, -i * 1.1, 12, 0.5 + i * 0.6, 1.1);
    m.ink('#4a5a58').box(-5.8, 0, -4, 0.16, 5.4, 0.16).box(5.8, 0, -4, 0.16, 5.4, 0.16).box(-5.8, 0, -0.4, 0.12, 4.6, 0.12).box(5.8, 0, -0.4, 0.12, 4.6, 0.12);
    m.ink('#ec5a2c', { mat: MAT.cloth, look: 1 }).quad([-6.4, 4.5, 0.6], [6.4, 4.5, 0.6], [6.4, 5.5, -4.6], [-6.4, 5.5, -4.6]);
    for (let i = 0; i < 12; i++) m.ink(i % 2 ? '#fff0cc' : '#ec5a2c', { mat: MAT.cloth, sway: 0.03 }).face([-6.4 + i * 1.067, 4.5, 0.6], [-5.87 + i * 1.067, 3.95, 0.62], [-5.33 + i * 1.067, 4.5, 0.6]);
  });
  kit.gate = make((m) => {
    // Spans a sixteen metre road; the instance stretches it to fit.
    for (const x of [-9.4, 9.4]) {
      m.ink('#12403a', { mat: MAT.metal }).box(x, 0, 0, 1.1, 8.6, 1.1);
      m.ink('#fff0cc').box(x, 0, 0, 1.6, 0.9, 1.6).box(x, 7.3, 0, 1.3, 0.25, 1.3);
      m.ink('#ffbf43', { glow: 0.5 }).ball(x, 9.1, 0, 0.5, 0.5, 0.5);
    }
    m.ink('#12403a', { mat: MAT.metal }).box(0, 6.1, -0.35, 18, 2.4, 0.5, { under: true });
  });
  kit.start = make((m) => {
    m.copy(kit.gate);
    board(m, rect.title, 0, 6.2, 0.02, 17.4, 2.2, 0.22, false);
    m.at(0, 0, -0.75, () => board(m, rect.title, 0, 6.2, 0, 17.4, 2.2, 0.22, false), Math.PI);
    // Countdown lamps, dark here: the view lights them.
    m.ink('#22302f').box(0, 5.35, 0, 4.4, 0.7, 0.4, { under: true });
    for (let i = 0; i < 4; i++) m.ink('#4a2a26').ball(-1.5 + i, 5.7, 0.2, 0.22, 0.22, 0.1, { fine: false, ao: 1 });
  });
  kit.end = make((m) => {
    m.copy(kit.gate);
    board(m, rect.finish, 0, 6.2, 0.02, 17.4, 2.2, 0.2, false);
    m.at(0, 0, -0.75, () => board(m, rect.finish, 0, 6.2, 0, 17.4, 2.2, 0.2, false), Math.PI);
  });
  kit.welcome = make((m) => {
    m.ink(post, { mat: MAT.wood }).box(-3.6, 0, 0, 0.35, 4.4, 0.35).box(3.6, 0, 0, 0.35, 4.4, 0.35);
    board(m, rect.place, 0, 2.7, 0.2, 7.6, 1.15, 0.1);
  });
  kit.flag = make((m) => {
    m.ink('#e9dcbc').bar([0, 0, 0], [0, 5.4, 0], 0.05, 5);
    m.ink('#ffffff', { mat: MAT.cloth, tint: 1 });
    const n = 5, at = (i: number, up: number): V3 => [0.05 + (i / n) * 1.9, 5.3 - 1.1 * (1 - up) - (i / n) * 0.18, Math.sin(i * 1.5) * 0.12];
    for (let i = 0; i < n; i++) {
      const p = [at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1)], s = [i, i + 1, i + 1, i].map((k) => (k / n) * 0.22);
      const v = p.map((q, k) => m.v(q, [0, 0, 1], 0, 0, 0.9 + 0.1 * (i % 2), s[k]));
      m.tri(v[0], v[1], v[2]);
      m.tri(v[0], v[2], v[3]);
    }
  });
  // Pennants on a line across the road, thirteen metres either side of the middle.
  kit.bunting = make((m) => {
    const inks = id === 'lantern' ? ['#ec5a2c', '#ffbf43'] : ['#ec5a2c', '#fff0cc', '#ffbf43', '#2b7f86', '#fff0cc'];
    const y = (t: number) => 7.2 + 1.5 * (2 * t - 1) ** 2;
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, x0 = -12 + a * 24, x1 = -12 + b * 24, mid = (x0 + x1) / 2;
      m.ink('#3b3a36', { sway: 0.05 }).quad([x0, y(a) - 0.02, 0], [x1, y(b) - 0.02, 0], [x1, y(b) + 0.02, 0], [x0, y(a) + 0.02, 0]);
      m.ink(inks[i % inks.length], { mat: MAT.cloth, sway: 0.07 }).face([mid - 0.27, y(a), 0], [mid, y(a) - 0.72, 0.05], [mid + 0.27, y(b), 0]);
    }
  });
  kit.bottle = make((m) => {
    m.ink('#39e0c4', { mat: MAT.glass, glow: 0.42 }).lathe([[0, 0], [0.36, 0.02], [0.4, 0.14], [0.4, 0.86], [0.3, 1.08], [0.15, 1.2]], 12);
    m.ink('#fff0cc', { glow: 0.1 }).lathe([[0.415, 0.34], [0.415, 0.7]], 12);
    m.ink('#ec5a2c', { glow: 0.2 }).lathe([[0.42, 0.44], [0.42, 0.6]], 12);
    m.ink('#ffbf43', { mat: MAT.metal, glow: 0.15 }).lathe([[0.17, 1.18], [0.17, 1.36], [0.08, 1.4], [0, 1.4]], 10);
    m.ink('#ffbf43').bar([-0.2, 1.42, 0], [0.2, 1.42, 0], 0.05, 5);
  });
  // Ramps climb towards -z and end at the lip, z = 0. One metre wide; the instance sets the width.
  const wood = id === 'glacier' ? '#b98d64' : id === 'ember' ? '#8b6a4a' : '#c08a55';
  const chev = (m: Mesh, y: (x: number, t: number) => number, long: number) => {
    // Chevrons laid just over the boards.
    for (let k = 0; k < 4; k++) {
      const t0 = 0.12 + k * 0.22, w = 0.1, z = (t: number) => long * (1 - t);
      m.ink(k % 2 ? '#fff0cc' : '#ec5a2c', { look: 9, glow: 0.16 });
      for (const s of [-1, 1]) {
        const p = (x: number, t: number): V3 => [x * s, y(x * s, t) + 0.035, z(t)], foot = (x: number) => t0 + 0.1 - x * 0.25;
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) {
            const x0 = i * 0.1, x1 = x0 + 0.1, u0 = (j * w) / 2, u1 = u0 + w / 2;
            const a = p(x1, foot(x1) + u0), b = p(x0, foot(x0) + u0), c = p(x0, foot(x0) + u1), d = p(x1, foot(x1) + u1);
            if (s > 0) m.quad(b, a, d, c);
            else m.quad(a, b, c, d);
          }
      }
    }
  };
  kit.jump = make((m) => {
    const L = 11, H = 1.55, y = (_: number, t: number) => H * t * (0.62 + 0.38 * t);
    m.ink(wood, { look: 9, mat: MAT.wood });
    for (let i = 0; i < 6; i++) {
      const a = i / 6, b = (i + 1) / 6;
      m.quad([-0.5, y(0, a), L * (1 - a)], [0.5, y(0, a), L * (1 - a)], [0.5, y(0, b), L * (1 - b)], [-0.5, y(0, b), L * (1 - b)], [0, a * L, 8, b * L]);
      for (const x of [-0.5, 0.5]) {
        m.ink('#ec5a2c', { look: 9 });
        const q: V3[] = [[x, 0, L * (1 - a)], [x, 0, L * (1 - b)], [x, y(0, b), L * (1 - b)], [x, y(0, a), L * (1 - a)]];
        if (x > 0) m.quad(q[0], q[1], q[2], q[3]);
        else m.quad(q[1], q[0], q[3], q[2]);
        m.ink(wood, { look: 9, mat: MAT.wood });
      }
    }
    m.ink('#5b3f2b', { look: 9, mat: MAT.wood }).quad([0.5, 0, 0], [-0.5, 0, 0], [-0.5, H, 0], [0.5, H, 0]);
    m.ink('#ffbf43', { look: 9, glow: 0.35 }).box(0, H - 0.05, 0.06, 1.01, 0.1, 0.14);
    chev(m, y, L);
  });
  // The kicker: flat towards the middle of the road, high at the edge (+x).
  kit.kicker = make((m) => {
    const L = 12, top = 2.5, low = 0.22;
    const y = (x: number, t: number) => (low + (top - low) * (x + 0.5) ** 1.4) * t * (0.45 + 0.55 * t);
    m.ink(wood, { look: 9, mat: MAT.wood });
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 8; k++) {
        const a = i / 12, b = (i + 1) / 12, p = k / 8 - 0.5, q = p + 0.125;
        m.quad([p, y(p, a), L * (1 - a)], [q, y(q, a), L * (1 - a)], [q, y(q, b), L * (1 - b)], [p, y(p, b), L * (1 - b)], [k * 0.7, a * L, k * 0.7 + 0.7, b * L]);
      }
    m.ink('#ec5a2c', { look: 9 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12, b = (i + 1) / 12;
      m.quad([0.5, 0, L * (1 - a)], [0.5, 0, L * (1 - b)], [0.5, y(0.5, b) + 0.16, L * (1 - b)], [0.5, y(0.5, a) + 0.16, L * (1 - a)]);
      m.quad([0.47, 0, L * (1 - b)], [0.47, 0, L * (1 - a)], [0.47, y(0.5, a) + 0.16, L * (1 - a)], [0.47, y(0.5, b) + 0.16, L * (1 - b)]);
    }
    m.ink('#5b3f2b', { look: 9, mat: MAT.wood });
    for (let k = 0; k < 4; k++) {
      const p = k / 4 - 0.5, q = p + 0.25;
      m.quad([q, 0, 0], [p, 0, 0], [p, y(p, 1), 0], [q, y(q, 1), 0]);
      m.ink('#ffbf43', { look: 9, glow: 0.35 }).quad([p, y(p, 1) - 0.1, 0.02], [q, y(q, 1) - 0.1, 0.02], [q, y(q, 1) + 0.04, 0.05], [p, y(p, 1) + 0.04, 0.05]).ink('#5b3f2b', { look: 9, mat: MAT.wood });
    }
    chev(m, y, L);
  });
  return kit;
}

// ---- Saltwind Harbor ----
function harbor(): Kit {
  const house = (w: number, floors: number, d: number, seed: number, roof: 'gable' | 'hip' | 'flat', shop: boolean): Draw => (m) => {
    const r = seeded(seed), h = floors * 3.05;
    m.ink('#ffffff', { mat: MAT.facade, look: WALL.harbor, tint: 1 }).box(0, 0, 0, w, h, d, { ao: 0.78, top: false });
    m.ink('#e9dcbc', { mat: MAT.stone }).box(0, 0, 0, w + 0.12, 0.55, d + 0.12);
    const tile = ['#c8552f', '#b9482a', '#d0683a'][seed % 3];
    if (roof === 'gable') {
      m.ink('#ffffff', { tint: 1 }).face([w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + 1.9, 0]).face([-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + 1.9, 0]);
      m.ink(tile, { mat: MAT.tiles }).gable(0, h, 0, w, d, 1.9, 0.45);
      m.ink('#8f3f25').box(0, h + 1.82, 0, w + 0.9, 0.16, 0.3);
    } else if (roof === 'hip') m.ink(tile, { mat: MAT.tiles }).hip(0, h, 0, w, d, 2.3, 0.5, 0.35);
    else {
      m.ink('#ffffff', { tint: 1 }).box(0, h, d / 2 - 0.12, w, 0.9, 0.24).box(0, h, -d / 2 + 0.12, w, 0.9, 0.24).box(w / 2 - 0.12, h, 0, 0.24, 0.9, d).box(-w / 2 + 0.12, h, 0, 0.24, 0.9, d);
      m.ink('#cfa06c').quad([-w / 2, h + 0.1, d / 2], [w / 2, h + 0.1, d / 2], [w / 2, h + 0.1, -d / 2], [-w / 2, h + 0.1, -d / 2]);
      // Washing on the roof.
      for (let i = 0; i < 4; i++) m.ink(['#fff6e0', '#e8856a', '#8fc7c2', '#f4cf73'][i], { mat: MAT.cloth, sway: 0.08 }).quad([-w / 2 + 1 + i * 1.1, h + 1, 0], [-w / 2 + 1.8 + i * 1.1, h + 1, 0], [-w / 2 + 1.8 + i * 1.1, h + 1.9, 0], [-w / 2 + 1 + i * 1.1, h + 1.9, 0]);
    }
    m.ink('#f3e6c8').box(0, h - 0.24, d / 2 + 0.05, w + 0.3, 0.26, 0.24);
    m.ink('#d9c6a0').box(w * 0.3, h + 0.8, -d * 0.2, 0.7, 1.7, 0.7).ink('#b9482a').box(w * 0.3, h + 2.5, -d * 0.2, 0.9, 0.18, 0.9);
    // Door, step, awning.
    const z = d / 2, x = (r() - 0.5) * w * 0.4;
    if (shop) {
      m.ink('#ffffff', { mat: MAT.facade, look: WALL.shop }).quad([-w / 2 + 0.3, 0.35, z + 0.06], [w / 2 - 0.3, 0.35, z + 0.06], [w / 2 - 0.3, 2.75, z + 0.06], [-w / 2 + 0.3, 2.75, z + 0.06], [0, 0.35, w - 0.6, 2.75]);
      m.ink(['#d9482b', '#2f8a83', '#e0a02f', '#3f6f9c'][seed % 4], { mat: MAT.cloth, look: 1 }).quad([-w / 2 + 0.2, 2.55, z + 1.7], [w / 2 - 0.2, 2.55, z + 1.7], [w / 2 - 0.2, 3.25, z + 0.05], [-w / 2 + 0.2, 3.25, z + 0.05]);
      m.quad([-w / 2 + 0.2, 2.25, z + 1.72], [w / 2 - 0.2, 2.25, z + 1.72], [w / 2 - 0.2, 2.56, z + 1.72], [-w / 2 + 0.2, 2.56, z + 1.72]);
      for (let i = 0; i < 3; i++) {
        m.ink('#9a6a3f', { mat: MAT.wood }).box(-w / 2 + 1.1 + i * 1.5, 0, z + 1.1, 1.2, 0.6, 0.8);
        m.ink(['#e8862f', '#b8352c', '#8aa63a'][(i + seed) % 3]).ball(-w / 2 + 1.1 + i * 1.5, 0.62, z + 1.1, 0.55, 0.24, 0.35, { fine: false });
      }
    } else {
      m.ink('#2c5b5c', { mat: MAT.wood }).box(x, 0.3, z, 1.15, 2.2, 0.16).ink('#f3e6c8').box(x, 2.5, z + 0.1, 1.5, 0.2, 0.4).box(x, 0, z + 0.3, 1.6, 0.3, 0.7);
      m.ink('#b8683f').tube(x + 1.1, 0, z + 0.45, 0.24, 0.5, 7, 0.3);
      blob(m, '#5e8a42', x + 1.1, 0.8, z + 0.45, 0.42, 0.9, seed);
    }
    // A balcony or two.
    for (let f = 1; f < floors; f++) {
      if (r() < 0.45) continue;
      const bx = (r() - 0.5) * (w - 3.4), y = f * 3.05 + 0.35;
      m.ink('#e9dcbc').box(bx, y - 0.16, z + 0.5, 2.7, 0.16, 1, { under: true });
      m.ink('#35484a');
      for (let i = 0; i <= 8; i++) m.box(bx - 1.3 + i * 0.325, y, z + 0.95, 0.045, 0.85, 0.045, { top: false });
      m.box(bx, y + 0.82, z + 0.95, 2.7, 0.07, 0.08);
      m.box(bx - 1.32, y + 0.82, z + 0.5, 0.06, 0.07, 0.95).box(bx + 1.32, y + 0.82, z + 0.5, 0.06, 0.07, 0.95);
    }
  };
  const boat = (hull: string, sail: boolean): Draw => (m) => {
    const ring = (y: number, w: number, l: number): V3[] => [[0, y + 0.35, -l], [w * 0.72, y + 0.12, -l * 0.5], [w, y, 0.1 * l], [w * 0.86, y, l * 0.8], [-w * 0.86, y, l * 0.8], [-w, y, 0.1 * l], [-w * 0.72, y + 0.12, -l * 0.5]];
    const lo = ring(-0.35, 0.85, 2.9), hi = ring(0.75, 1.35, 3.5), rim = ring(0.92, 1.4, 3.6);
    m.ink(hull, { tint: 1 });
    for (let i = 0; i < 7; i++) m.quad(lo[(i + 1) % 7], lo[i], hi[i], hi[(i + 1) % 7]);
    m.ink('#fff3da');
    for (let i = 0; i < 7; i++) m.quad(hi[(i + 1) % 7], hi[i], rim[i], rim[(i + 1) % 7]);
    m.ink('#a9764a', { mat: MAT.wood });
    for (let i = 1; i < 6; i++) m.face([hi[0][0], 0.7, hi[0][2] + 0.1], [hi[i + 1 > 6 ? 0 : i + 1][0] * 0.95, 0.7, hi[i + 1 > 6 ? 0 : i + 1][2]], [hi[i][0] * 0.95, 0.7, hi[i][2]]);
    if (sail) {
      m.ink('#8b6a48').bar([0, 0.7, -0.4], [0, 7.6, -0.4], 0.07, 5).bar([0, 1.5, -0.3], [0, 1.5, 2.9], 0.05, 4);
      m.ink('#fff6e2', { mat: MAT.cloth, sway: 0.05 }).face([0.05, 1.6, -0.35], [0.25, 1.6, 2.8], [0.02, 7.3, -0.35]);
      m.ink('#e8622d', { mat: MAT.cloth, sway: 0.05 }).face([0.02, 6.6, -0.5], [-0.1, 1.2, -3.2], [0.12, 1.4, -0.55]);
    } else {
      m.ink('#fff3da').box(0, 0.7, 1.1, 1.5, 1.35, 1.6).ink('#2c5b5c').box(0, 2.05, 1.1, 1.8, 0.14, 1.9).ink('#7fb4b8', { mat: MAT.glass }).box(0, 1.3, 1.1, 1.54, 0.5, 1.64);
      m.ink('#8b6a48').bar([0, 0.7, -0.8], [0, 4, -0.8], 0.06, 4).bar([0, 3.6, -0.8], [0, 1.3, -3], 0.03, 3);
      m.ink('#e8622d').ball(1.35, 0.5, -0.2, 0.22, 0.28, 0.22, { fine: false }).ball(1.35, 0.5, 0.9, 0.22, 0.28, 0.22, { fine: false });
    }
  };
  return {
    house0: make(house(8.2, 3, 8, 11, 'gable', true)),
    house1: make(house(7, 4, 8, 22, 'hip', false)),
    house2: make(house(10.4, 3, 9, 33, 'hip', true)),
    house3: make(house(6.6, 3, 7.5, 44, 'flat', false)),
    house4: make(house(8.6, 2, 7.5, 57, 'gable', true)),
    lighthouse: make((m) => {
      m.ink('#a89a80', { mat: MAT.rock }).ball(0, -1, 0, 11, 5, 9, { lump: 0.18, flat: true, seed: 5 });
      const y0 = 3.4;
      for (let i = 0; i < 6; i++) {
        const a = 2.9 - i * 0.2;
        m.ink(i % 2 ? '#d9482b' : '#fff6e2').lathe([[a, y0 + i * 3.1], [a - 0.2, y0 + i * 3.1 + 3.1]], 16, { ao: 0.92 });
      }
      const t = y0 + 18.6;
      m.ink('#2c4b4e').lathe([[1.7, t - 0.3], [2.6, t], [2.6, t + 0.25], [1.3, t + 0.3]], 16);
      for (let i = 0; i < 12; i++) m.bar([Math.cos((i / 12) * TAU) * 2.5, t + 0.2, Math.sin((i / 12) * TAU) * 2.5], [Math.cos((i / 12) * TAU) * 2.5, t + 1.2, Math.sin((i / 12) * TAU) * 2.5], 0.05, 3);
      m.lathe([[2.55, t + 1.15], [2.55, t + 1.26]], 16);
      m.ink('#ffe9a8', { glow: 0.95 }).lathe([[1.15, t + 0.3], [1.15, t + 2.5]], 10);
      m.ink('#d9482b').lathe([[1.7, t + 2.4], [1.3, t + 3.2], [0.2, t + 4.1], [0, t + 4.9]], 12);
      m.ink('#fff6e2', { mat: MAT.facade, look: WALL.harbor, tint: 1 }).box(6, 2.4, 2, 5, 3.1, 4.4).ink('#c8552f', { mat: MAT.tiles }).gable(6, 5.5, 2, 5, 4.4, 1.6);
    }),
    pine: make((m) => {
      trunk(m, '#9a6a48', [[0, 0, 0], [0.25, 2.6, 0.1], [0.1, 5.2, 0], [0.5, 7.4, 0.1]], 0.32, 0.15);
      m.ink('#9a6a48', { mat: MAT.wood }).bar([0.1, 5, 0], [-1.7, 7, 0.4], 0.12, 5).bar([0.2, 5.6, 0], [1.9, 7.2, -0.5], 0.11, 5);
      for (const [x, y, z, r, s] of [[0.4, 8.2, 0, 2.4, 0.42], [-1.9, 7.5, 0.5, 1.7, 0.42], [2.1, 7.6, -0.6, 1.7, 0.4], [0.1, 7.5, 1.6, 1.5, 0.4], [0.3, 7.6, -1.7, 1.6, 0.4]]) blob(m, '#4f8a4a', x, y, z, r, s, x * 9 + 3, 0.42, 0.04);
    }),
    cypress: make((m) => {
      trunk(m, '#7a5a40', [[0, 0, 0], [0, 1.2, 0]], 0.18, 0.16);
      m.ink('#3f7048', { mat: MAT.leaf, tint: 1, sway: 0.03 }).lathe([[0.5, 0.7], [0.95, 1.8], [0.98, 3.4], [0.72, 5.6], [0.34, 7.4], [0, 8.6]], 9, { ao: 0.5 });
    }),
    palm0: make(palm(3, 7.2, '#6c9a48')),
    palm1: make(palm(8, 8.8, '#5f9148')),
    bush: make(bush('#5f8f45', 3, '#e8567a')),
    tuft: make(tuft('#9aa850', 9, 0.6, 1.3)),
    rock: make(rock('#c0a983', 4)),
    lamp: make((m) => {
      m.ink('#2c4b4e', { mat: MAT.metal }).lathe([[0.24, 0], [0.2, 0.5], [0.08, 0.7], [0.07, 4.3], [0.1, 4.4]], 7);
      m.bar([-0.6, 4.4, 0], [0.6, 4.4, 0], 0.05, 4);
      for (const x of [-0.6, 0.6]) m.ink('#fff4d0', { glow: 0.12 }).ball(x, 4.72, 0, 0.24, 0.27, 0.24).ink('#2c4b4e').tube(x, 4.96, 0, 0.18, 0.16, 6, 0.03);
      m.ink('#e8567a', { mat: MAT.leaf }).ball(0, 3.5, 0.1, 0.42, 0.26, 0.42, { lump: 0.2, seed: 2 }).ink('#5f8f45', { mat: MAT.leaf }).ball(0, 3.3, 0.1, 0.36, 0.2, 0.36, { lump: 0.2, seed: 4 });
    }),
    bollard: make((m) => m.ink('#fff3da').lathe([[0.17, 0], [0.15, 0.75], [0, 0.85]], 8).ink('#d9482b').lathe([[0.165, 0.45], [0.16, 0.62]], 8)),
    bench: make((m) => m.ink('#b0764a', { mat: MAT.wood }).box(0, 0.42, 0, 1.9, 0.08, 0.5).box(0, 0.62, -0.26, 1.9, 0.42, 0.07).ink('#35484a').box(-0.8, 0, 0, 0.08, 0.44, 0.45).box(0.8, 0, 0, 0.08, 0.44, 0.45)),
    crates: make((m) => {
      const tones = ['#b98650', '#a97443', '#c79a63'];
      [[0, 0, 0], [1.05, 0, 0.1], [0.45, 1, 0], [-0.95, 0, 0.3], [0.2, 0, 1.05]].forEach(([x, y, z], i) => m.ink(tones[i % 3], { mat: MAT.wood }).box(x, y, z, 1, 1, 1));
      m.ink('#4f8a92').tube(2.1, 0, 0.3, 0.42, 1.1, 9).ink('#e8622d').tube(2.1, 0.4, 0.3, 0.44, 0.2, 9);
      m.ink('#8fa9a4', { mat: MAT.metal }).ball(0.2, 1.12, 1.05, 0.44, 0.16, 0.36, { fine: false });
    }),
    stall: make((m) => {
      m.ink('#a97443', { mat: MAT.wood }).box(0, 0, 0, 3.4, 0.95, 1.3);
      for (let i = 0; i < 5; i++) m.ink(['#e8862f', '#c43b30', '#8aa63a', '#8fb6bd', '#f0c04a'][i]).ball(-1.35 + i * 0.67, 0.98, 0.15, 0.32, 0.2, 0.5, { fine: false });
      m.ink('#8b6a48').box(-1.65, 0, 0.7, 0.1, 2.7, 0.1).box(1.65, 0, 0.7, 0.1, 2.7, 0.1).box(-1.65, 0, -0.7, 0.1, 3.1, 0.1).box(1.65, 0, -0.7, 0.1, 3.1, 0.1);
      m.ink('#ffffff', { mat: MAT.cloth, look: 1, tint: 1 }).quad([-2, 2.55, 1.25], [2, 2.55, 1.25], [2, 3.25, -0.95], [-2, 3.25, -0.95]).quad([-2, 2.2, 1.27], [2, 2.2, 1.27], [2, 2.56, 1.27], [-2, 2.56, 1.27]);
    }),
    boat0: make(boat('#ffffff', false)),
    boat1: make(boat('#ffffff', true)),
    crane: make((m) => {
      m.ink('#e8622d', { mat: MAT.metal });
      for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) m.bar([x, 0, z], [x * 0.5, 9, z * 0.5], 0.22, 5);
      for (const y of [3, 6]) m.box(0, y, 0, 3.6, 0.25, 3.6);
      m.ink('#fff3da').box(0, 9, 0, 3, 2.4, 3).ink('#7fb4b8', { mat: MAT.glass }).box(0, 10, 0.1, 3.06, 1, 3.06);
      m.ink('#e8622d', { mat: MAT.metal }).bar([0, 10.8, 1], [0, 18, 10], 0.24, 5).bar([0, 12.4, -1], [0, 18, 10], 0.09, 4).bar([0, 11, 0], [0, 12.6, -1.4], 0.2, 5);
      m.ink('#35484a').bar([0, 18, 10], [0, 7, 10], 0.05, 3).box(0, 5.6, 10, 1.6, 1.4, 1.6);
    }),
    gull: make((m) => {
      m.ink('#fffaf0').ball(0, 0, 0, 0.16, 0.15, 0.42, { fine: false, ao: 0.8 });
      for (const s of [-1, 1]) {
        const v = [m.v([0, 0.05, -0.14], [0, 1, 0]), m.v([0, 0.05, 0.16], [0, 1, 0]), m.v([s * 0.62, 0.2, 0.05], [0, 1, 0], 0, 0, 1, 0.1), m.v([s * 0.6, 0.2, -0.16], [0, 1, 0], 0, 0, 1, 0.1), m.v([s * 1.25, 0.12, 0.2], [0, 1, 0], 0, 0, 0.6, 0.3)];
        m.tri(v[0], v[1], v[2]);
        m.tri(v[0], v[2], v[3]);
        m.tri(v[3], v[2], v[4]);
      }
    }),
  };
}

// ---- Redstone Mesa ----
function mesa(): Kit {
  const stack = (seed: number, r: number, h: number, steps: number): Draw => (m) => {
    // Layers that step in and out; the noise in the shader draws the strata.
    const n = 9, rand = seeded(seed), off = Array.from({ length: n }, () => 0.78 + rand() * 0.44);
    const prof: [number, number][] = [[1.3, 0]];
    for (let i = 0; i < steps; i++) {
      const t = i / steps, k = 1.06 - t * 0.28 + (rand() - 0.5) * 0.22;
      prof.push([k, t + 0.04], [k * 0.96, t + 1 / steps - 0.02]);
    }
    prof.push([0.7, 1], [0, 1.01]);
    m.ink('#c4603a', { mat: MAT.rock, tint: 1 });
    for (let k = 0; k + 1 < prof.length; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
        const p = (ang: number, o: number, q: [number, number]): V3 => [Math.cos(ang) * r * q[0] * o, q[1] * h, Math.sin(ang) * r * q[0] * o];
        m.quad(p(b, off[j], prof[k]), p(a, off[i], prof[k]), p(a, off[i], prof[k + 1]), p(b, off[j], prof[k + 1]), undefined, 0.75 + 0.25 * prof[k][1], 0.75 + 0.25 * prof[k + 1][1]);
      }
  };
  const cactus = (seed: number): Draw => (m) => {
    const r = seeded(seed), h = 3.4 + r() * 1.4;
    const arm = (path: V3[], w: number) => {
      m.ink('#5d8a4a', { mat: MAT.leaf, tint: 1 });
      path.slice(1).forEach((p, i) => m.bar(path[i], p, w, 7));
      const e = path[path.length - 1];
      m.ball(e[0], e[1], e[2], w, w * 1.2, w, { fine: false, ao: 0.9 });
      for (const q of path.slice(1, -1)) m.ball(q[0], q[1], q[2], w * 1.02, w * 1.02, w * 1.02, { fine: false, ao: 0.9 });
      m.ink('#ff8f7a').ball(e[0], e[1] + w * 1.1, e[2], w * 0.35, w * 0.3, w * 0.35, { fine: false, ao: 1 });
    };
    arm([[0, 0, 0], [0, h, 0]], 0.3);
    arm([[0.2, h * 0.38, 0], [1, h * 0.42, 0.05], [1.05, h * 0.78, 0.05]], 0.2);
    if (seed % 2) arm([[-0.2, h * 0.52, 0], [-0.85, h * 0.55, -0.1], [-0.9, h * 0.92, -0.1]], 0.18);
  };
  return {
    butte0: make(stack(4, 26, 46, 5)),
    butte1: make(stack(9, 17, 60, 6)),
    butte2: make(stack(21, 38, 34, 4)),
    hoodoo: make((m) => {
      m.at(0, 0, 0, () => stack(13, 1.5, 6.4, 5)(m));
      m.ink('#e08a55', { mat: MAT.rock, tint: 1 }).ball(0.1, 7, 0, 1.9, 0.95, 1.7, { lump: 0.14, flat: true, seed: 3 });
    }),
    cliff: make((m) => {
      // One bay of canyon wall, sixteen metres wide, leaning a little over the road.
      const cols = 7, rows = 7, H = 26, rand = seeded(5);
      const grid = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => {
        const c = i % (cols + 1), k = Math.floor(i / (cols + 1));
        const ledge = [0, 1.7, 1.0, 2.7, 2.0, 3.5, 2.6, 6][k];
        const edge = c === 0 || c === cols ? 0.6 : rand() * 2.2;
        return [(c / cols - 0.5) * 17, (k / rows) * H - 1 + rand() * 0.8, -ledge + edge] as V3;
      });
      m.ink('#c4603a', { mat: MAT.rock, tint: 1 });
      for (let k = 0; k < rows; k++)
        for (let c = 0; c < cols; c++) {
          const i = k * (cols + 1) + c;
          m.quad(grid[i], grid[i + 1], grid[i + cols + 2], grid[i + cols + 1], undefined, 0.68 + (k / rows) * 0.34, 0.68 + ((k + 1) / rows) * 0.34);
        }
      m.ink('#d98a52', { mat: MAT.ground }).quad([-8.5, H - 1, -5], [8.5, H - 1, -5], [8.5, H - 1, -26], [-8.5, H - 1, -26]);
    }),
    arch: make((m) => {
      // A window of rock right over the road, thirteen metres either side.
      const n = 14, rand = seeded(8);
      m.ink('#c4603a', { mat: MAT.rock, tint: 1 });
      const ring = Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI, w = 13.5 + rand() * 0.8, t = 3.4 + rand() * 1.6 + Math.abs(Math.cos(a)) * 3;
        return { a, i0: [Math.cos(a) * w, Math.sin(a) * 11.5, 2.4 + rand()], o0: [Math.cos(a) * (w + t), Math.sin(a) * (11.5 + t * 0.9), 1.6 + rand()] };
      });
      for (let i = 0; i < n; i++) {
        const p = ring[i], q = ring[i + 1];
        const f = (v: number[], s: number): V3 => [v[0], v[1] - 0.6, v[2] * s];
        m.quad(f(p.i0, 1), f(p.o0, 1), f(q.o0, 1), f(q.i0, 1));
        m.quad(f(p.o0, -1), f(p.i0, -1), f(q.i0, -1), f(q.o0, -1));
        m.quad(f(p.i0, -1), f(p.i0, 1), f(q.i0, 1), f(q.i0, -1), undefined, 0.6, 0.6);
        m.quad(f(p.o0, 1), f(p.o0, -1), f(q.o0, -1), f(q.o0, 1));
      }
    }),
    rock: make(rock('#c0643f', 7)),
    cactus0: make(cactus(3)),
    cactus1: make(cactus(6)),
    scrub: make((m) => {
      tuft('#b9a25a', 14, 0.8, 1.5)(m);
      blob(m, '#8f8a4a', 0, 0.22, 0, 0.42, 0.7, 4);
    }),
    pear: make((m) => {
      const r = seeded(12);
      m.ink('#6f9550', { mat: MAT.leaf, tint: 1 });
      for (let i = 0; i < 7; i++) m.at((r() - 0.5) * 1.1, 0.3 + r() * 0.8, (r() - 0.5) * 0.7, () => m.ball(0, 0, 0, 0.32, 0.42, 0.09, { fine: false, ao: 0.7 }), r() * 3, 1, 0, (r() - 0.5) * 0.9);
      m.ink('#e8567a').ball(0.2, 1.5, 0, 0.08).ball(-0.4, 1.2, 0.1, 0.07);
    }),
    fence: make((m) => {
      m.ink('#a06a42', { mat: MAT.wood }).box(-1.9, 0, 0, 0.2, 1.35, 0.2).box(0, 0.45, 0, 4, 0.14, 0.08).box(0, 0.95, 0, 4, 0.14, 0.08);
    }),
    pole: make((m) => {
      m.ink('#7d5638', { mat: MAT.wood }).bar([0, 0, 0], [0, 9, 0], 0.16, 6, 0.11).box(0, 7.9, 0, 2.6, 0.16, 0.16).box(0, 7.1, 0, 1.9, 0.14, 0.14);
      m.ink('#8fc7c2').box(-1.15, 8.06, 0, 0.12, 0.2, 0.12).box(1.15, 8.06, 0, 0.12, 0.2, 0.12).box(0.8, 7.24, 0, 0.12, 0.2, 0.12).box(-0.8, 7.24, 0, 0.12, 0.2, 0.12);
    }),
    pump: make((m) => {
      m.ink('#8a5c3c', { mat: MAT.wood });
      for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) m.bar([x, 0, z], [x * 0.2, 9, z * 0.2], 0.12, 4);
      for (const y of [2.6, 5.2]) m.box(0, y, 0, 2.6 - y * 0.24, 0.12, 0.1).box(0, y, 0, 0.1, 0.12, 2.6 - y * 0.24);
      m.at(0, 9.2, 0.5, () => {
        for (let i = 0; i < 12; i++) m.at(0, 0, 0, () => m.ink(i % 3 ? '#f1e0c0' : '#ec5a2c').quad([-0.16, 0.5, 0], [0.16, 0.5, 0.12], [0.34, 2.1, 0.12], [-0.34, 2.1, 0]), 0, 1, 0, (i / 12) * TAU);
        m.ink('#ec5a2c').quad([-0.05, -0.1, -0.4], [0.05, -0.1, -2.4], [0.05, 0.9, -2.7], [-0.05, 0.4, -0.4]);
      });
      m.ink('#9aa6a2', { mat: MAT.metal }).tube(3.2, 0, 0.4, 1.4, 1.6, 12);
    }),
    adobe0: make((m) => {
      m.ink('#ffffff', { mat: MAT.facade, look: WALL.adobe, tint: 1 }).box(0, 0, 0, 10, 4.2, 8, { taper: 0.96 }).box(-1.6, 4.2, -1, 5.6, 3, 5, { taper: 0.96 });
      m.ink('#7a4a2c', { mat: MAT.wood });
      for (let i = 0; i < 8; i++) m.box(-4.2 + i * 1.2, 3.5, 4.1, 0.2, 0.2, 0.9, { under: true });
      m.box(2.4, 0, 4, 1.3, 2.3, 0.2).box(-0.4, 2.7, 5.2, 10, 0.16, 2.6, { under: true }).box(-5, 0, 6.3, 0.22, 2.7, 0.22).box(4.2, 0, 6.3, 0.22, 2.7, 0.22).box(-0.6, 0, 6.3, 0.22, 2.7, 0.22);
      m.ink('#2f8a83', { mat: MAT.wood }).box(-2.6, 0.9, 4, 1.6, 1.3, 0.2);
      m.ink('#c8552f').tube(4.4, 0, 5.2, 0.36, 0.7, 8, 0.44).tube(-4, 0, 5.4, 0.3, 0.6, 8, 0.38);
      // Chillies drying.
      m.ink('#c8331f').ball(1.3, 2, 4.2, 0.14, 0.5, 0.14, { fine: false }).ball(0.9, 2.05, 4.2, 0.12, 0.42, 0.12, { fine: false });
    }),
    barn: make((m) => {
      m.ink('#b8452a', { mat: MAT.wood }).box(0, 0, 0, 9, 5, 11, { top: false });
      m.face([4.5, 5, 5.5], [-4.5, 5, 5.5], [0, 8.4, 5.5]);
      m.ink('#f1e0c0', { mat: MAT.wood }).box(0, 0, 5.5, 3.6, 3.8, 0.16).box(0, 5.2, 5.5, 1.4, 1.5, 0.2);
      m.ink('#8a3521', { mat: MAT.wood }).box(0, 0.2, 5.6, 3, 3.4, 0.1);
      m.ink('#8f8a80', { mat: MAT.tiles }).at(0, 0, 0, () => m.gable(0, 5, 0, 11, 9, 3.4, 0.6), Math.PI / 2);
    }),
    balloon: make((m) => {
      const inks = ['#ec5a2c', '#fff0cc', '#ffbf43', '#fff0cc', '#2b7f86', '#fff0cc'];
      for (let i = 0; i < 12; i++) m.ink(inks[i % 6], { mat: MAT.cloth }).lathe([[1.1, 0], [3.6, 3.2], [5.2, 6.8], [5.1, 9.4], [3.6, 12], [1.4, 13.2], [0, 13.4]], 1, { from: (i / 12) * TAU, to: ((i + 1) / 12) * TAU, ao: 0.8 });
      m.ink('#8a5c3c', { mat: MAT.wood }).box(0, -3.6, 0, 1.6, 1.2, 1.6);
      for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) m.ink('#5b3f2b').bar([x, -2.4, z], [x * 1.3, 0.2, z * 1.3], 0.04, 3);
      m.ink('#ffb347', { glow: 0.9 }).ball(0, -1.2, 0, 0.3, 0.5, 0.3, { fine: false });
    }),
  };
}

// ---- Lantern City ----
function lantern(rect: Record<string, Rect>): Kit {
  const tower = (w: number, h: number, d: number, seed: number): Draw => (m) => {
    const face = { mat: MAT.facade, look: WALL.tower, tint: 1 };
    const wall = '#ffffff';
    m.ink(wall, face).box(0, 0, 0, w, h * 0.72, d, { ao: 0.7 }).box(0, h * 0.72, 0, w * 0.76, h * 0.28, d * 0.76);
    m.ink('#6b6a6c').box(0, h * 0.72, 0, w + 0.5, 0.6, d + 0.5).box(0, h, 0, w * 0.8, 0.5, d * 0.8);
    m.ink('#4f5a60').box(w * 0.12, h + 0.5, 0, 2.4, 2.2, 2.4).bar([-w * 0.2, h, 0], [-w * 0.2, h + 7, 0], 0.09, 4);
    m.ink('#ff5a36', { glow: 0.95 }).ball(-w * 0.2, h + 7, 0, 0.26, 0.26, 0.26, { fine: false, ao: 1 });
    // Lit fins down the corners, in one colour per tower.
    const glow = ['#ff8a3d', '#ffca62', '#47c2b0', '#f0624a'][seed % 4];
    m.ink(glow, { glow: 0.8 });
    for (const x of seed % 2 ? [-1, 1] : [1]) m.box(x * (w / 2 + 0.08), 4, d / 2 + 0.08, 0.22, h * 0.68 - 4, 0.22);
    m.ink('#ffffff', { mat: MAT.facade, look: WALL.shop }).quad([-w / 2, 0, d / 2 + 0.08], [w / 2, 0, d / 2 + 0.08], [w / 2, 3.5, d / 2 + 0.08], [-w / 2, 3.5, d / 2 + 0.08]);
    m.ink('#8d3b2a').box(0, 3.5, d / 2 + 0.5, w + 0.2, 0.4, 1.1, { under: true });
    const r = rect['glyph' + (seed % 6)];
    m.at(w / 2 + 0.2, h * 0.24, d / 2 - 0.4, () => {
      board(m, r, 0.9, 0, 0, 2, 5.7, 0.62);
      m.ink('#2d3438').box(0.9, -0.1, -0.12, 2.2, 5.9, 0.14);
    });
  };
  const eave = (m: Mesh, y: number, w: number, d: number, h: number, tile: string) => {
    m.ink(tile, { mat: MAT.tiles }).hip(0, y, 0, w, d, h, 0.9, 0.5);
    m.ink('#d8492f').box(0, y - 0.14, 0, w + 1.7, 0.18, d + 1.7, { under: true });
    // Upturned corners.
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.ink('#ffbf43').bar([x * (w / 2 + 0.75), y, z * (d / 2 + 0.75)], [x * (w / 2 + 1.35), y + 0.75, z * (d / 2 + 1.35)], 0.13, 4, 0.04);
  };
  const lampion = (m: Mesh, x: number, z: number, r: number, color = '#ff6a35') => {
    m.ink(color, { glow: 0.62, sway: 0.06 }).lathe([[r * 0.45, -r * 0.95], [r, -r * 0.35], [r, r * 0.35], [r * 0.45, r * 0.95]], 8, { x, z, ao: 1 });
    m.ink('#ffcf6b', { glow: 0.4, sway: 0.06 });
    m.lathe([[r * 0.46, r * 0.9], [r * 0.4, r * 1.1]], 6, { x, z }).lathe([[r * 0.4, -r * 1.1], [r * 0.46, -r * 0.9]], 6, { x, z });
    m.quad([x - 0.03, -r * 1.9, z], [x + 0.03, -r * 1.9, z], [x + 0.03, -r * 1.05, z], [x - 0.03, -r * 1.05, z]);
  };
  const hang = (m: Mesh, x: number, y: number, z: number, r: number, color?: string) => m.at(0, y, 0, () => lampion(m, x, z, r, color));
  const shop = (w: number, floors: number, seed: number): Draw => (m) => {
    const d = 8, h = 3.5 + (floors - 1) * 3.1;
    m.ink('#ffffff', { mat: MAT.facade, look: WALL.tower, tint: 1 }).box(0, 3.5, 0, w, h - 3.5, d, { ao: 0.85, top: false });
    m.ink('#ffffff', { mat: MAT.facade, look: WALL.shop }).box(0, 0, 0, w, 3.5, d, { top: false });
    eave(m, h, w, d, 2.4, ['#2f5a58', '#3b4c66', '#6b3a34'][seed % 3]);
    if (floors > 2) {
      m.ink('#2f5a58', { mat: MAT.tiles });
      m.quad([-w / 2 - 0.4, 6.3, d / 2 + 1.1], [w / 2 + 0.4, 6.3, d / 2 + 1.1], [w / 2, 7, d / 2], [-w / 2, 7, d / 2]);
    }
    m.ink(['#c23b22', '#e0a02f', '#2f7f7a'][seed % 3], { mat: MAT.cloth, look: 1 }).quad([-w / 2 + 0.2, 2.85, d / 2 + 1.9], [w / 2 - 0.2, 2.85, d / 2 + 1.9], [w / 2 - 0.2, 3.6, d / 2], [-w / 2 + 0.2, 3.6, d / 2]);
    for (let i = 0; i < 4; i++) hang(m, -w / 2 + 0.9 + (i * (w - 1.8)) / 3, 2.35, d / 2 + 1.6, 0.34, i % 2 ? '#ffb648' : '#ff6a35');
    m.at(-w / 2 - 0.1, 4, d / 2 - 0.1, () => board(m, rect['glyph' + ((seed + 3) % 6)], -0.75, 0, 0.3, 1.5, 4.3, 0.66));
  };
  return {
    tower0: make(tower(13, 46, 13, 0)),
    tower1: make(tower(11, 62, 12, 1)),
    tower2: make(tower(17, 34, 13, 2)),
    tower3: make(tower(10, 80, 11, 3)),
    shop0: make(shop(8, 2, 0)),
    shop1: make(shop(9.4, 3, 1)),
    shop2: make(shop(7, 3, 2)),
    string: make((m) => {
      const y = (t: number) => 7 + 1.7 * (2 * t - 1) ** 2, n = 15;
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, x0 = -12 + a * 24, x1 = -12 + b * 24;
        m.ink('#2a2d30', { sway: 0.05 }).quad([x0, y(a) - 0.025, 0], [x1, y(b) - 0.025, 0], [x1, y(b) + 0.025, 0], [x0, y(a) + 0.025, 0]);
        if (i) hang(m, x0, y(a) - 0.62, 0, 0.44, ['#ff6a35', '#ffb648', '#ff6a35', '#f2583e'][i % 4]);
      }
    }),
    lamp: make((m) => {
      m.ink('#7f2e22', { mat: MAT.metal }).lathe([[0.26, 0], [0.22, 0.4], [0.1, 0.55], [0.09, 4.6]], 7).bar([-0.75, 4.5, 0], [0.75, 4.5, 0], 0.07, 4).bar([-0.75, 4.5, 0], [-0.9, 4.75, 0], 0.06, 4, 0.02).bar([0.75, 4.5, 0], [0.9, 4.75, 0], 0.06, 4, 0.02);
      hang(m, -0.62, 3.95, 0, 0.36);
      hang(m, 0.62, 3.95, 0, 0.36);
    }),
    neon: make((m) => {
      m.ink('#2d3438').box(0, 0, 0, 0.3, 7.6, 0.3);
      m.at(0, 2.6, 0.2, () => board(m, rect.glyph1, 0, 0, 0, 1.8, 5, 0.7));
    }),
    stall: make((m) => {
      m.ink('#8d4a30', { mat: MAT.wood }).box(0, 0, 0, 3.2, 1.05, 1.3).ink('#d9a35f', { mat: MAT.wood }).box(0, 1.05, 0.2, 3.5, 0.1, 1.7);
      m.ink('#5b3a2a').box(-1.55, 0, -0.6, 0.1, 2.9, 0.1).box(1.55, 0, -0.6, 0.1, 2.9, 0.1).box(-1.55, 0, 0.7, 0.1, 2.5, 0.1).box(1.55, 0, 0.7, 0.1, 2.5, 0.1);
      m.ink('#ffffff', { mat: MAT.cloth, look: 1, tint: 1 }).quad([-2, 2.4, 1.4], [2, 2.4, 1.4], [2, 3.1, -0.9], [-2, 3.1, -0.9]);
      for (let i = 0; i < 4; i++) m.ink('#c23b22', { mat: MAT.cloth, sway: 0.05 }).quad([-1.9 + i, 1.85, 1.38], [-1.02 + i, 1.85, 1.38], [-1.02 + i, 2.42, 1.4], [-1.9 + i, 2.42, 1.4]);
      m.ink('#ffc070', { glow: 0.55 }).quad([-1.5, 1.2, -0.55], [1.5, 1.2, -0.55], [1.5, 2.4, -0.55], [-1.5, 2.4, -0.55]);
      hang(m, -1.7, 2.1, 1.5, 0.27);
      hang(m, 1.7, 2.1, 1.5, 0.27);
    }),
    vending: make((m) => {
      m.ink('#ffffff', { tint: 1 }).box(0, 0, 0, 1.1, 2.1, 0.8);
      m.ink('#ffe6b8', { glow: 0.55 }).quad([-0.45, 0.95, 0.42], [0.45, 0.95, 0.42], [0.45, 1.95, 0.42], [-0.45, 1.95, 0.42]);
      for (let i = 0; i < 8; i++) m.ink(['#ec5a2c', '#2b7f86', '#ffbf43', '#7b2742'][i % 4]).box(-0.32 + (i % 4) * 0.21, i < 4 ? 1.45 : 1.02, 0.42, 0.14, 0.32, 0.05);
    }),
    cherry: make((m) => {
      trunk(m, '#5d4238', [[0, 0, 0], [0.2, 1.4, 0.1], [-0.1, 2.6, 0]], 0.3, 0.2);
      m.ink('#5d4238', { mat: MAT.wood }).bar([-0.1, 2.5, 0], [1.5, 4, 0.4], 0.14, 5).bar([-0.1, 2.5, 0], [-1.5, 3.8, -0.3], 0.13, 5).bar([0, 2.4, 0], [0.1, 4.4, -0.9], 0.12, 5);
      for (const [x, y, z, r] of [[0, 4.9, 0, 1.7], [1.7, 4.4, 0.5, 1.3], [-1.6, 4.2, -0.3, 1.35], [0.3, 4.3, -1.5, 1.2], [-0.2, 4.2, 1.4, 1.15]]) blob(m, '#f3a3a8', x, y, z, r, 0.72, x * 7 + 2, 0.6, 0.05);
    }),
    pagoda: make((m) => {
      // A roofed gate over the whole road.
      for (const x of [-10.4, 10.4]) {
        m.ink('#c23b22').lathe([[0.75, 0], [0.62, 9]], 10, { x }).ink('#e9dcc0').lathe([[1, 0], [0.95, 0.9], [0.75, 1.1]], 10, { x });
        m.ink('#ffbf43', { mat: MAT.metal }).lathe([[0.7, 7.6], [0.7, 8.1]], 10, { x });
      }
      m.ink('#c23b22').box(0, 7.3, 0, 23.4, 0.8, 0.9, { under: true }).box(0, 9, 0, 25, 0.6, 1.4, { under: true });
      m.ink('#8d2c1c').box(0, 8.1, 0, 20, 0.95, 0.4);
      for (let i = 0; i < 9; i++) m.ink('#ffcf6b', { glow: 0.3 }).box(-8 + i * 2, 8.25, 0.24, 1.2, 0.6, 0.08);
      m.at(0, 9.6, 0, () => eave(m, 0, 24.6, 3.4, 2, '#2f5a58'));
      for (const x of [-7.5, -2.5, 2.5, 7.5]) hang(m, x, 6.15, 0, 0.85, '#ff6a35');
    }),
    viaduct: make((m) => {
      // Sixteen metres of raised railway, running along x.
      m.ink('#8a8f90', { mat: MAT.stone }).box(0, 9, 0, 16.1, 1.3, 5.2, { under: true }).box(-6.4, 0, 0, 1.6, 9, 3.2, { taper: 0.85 });
      m.ink('#5e686c').box(0, 10.3, 2.5, 16.1, 0.9, 0.18).box(0, 10.3, -2.5, 16.1, 0.9, 0.18);
      m.ink('#ff8a3d', { glow: 0.6 }).box(0, 9.5, 2.64, 16.1, 0.12, 0.05).box(0, 9.5, -2.64, 16.1, 0.12, 0.05);
    }),
    train: make((m) => {
      m.ink('#fff0cc').box(0, 0.5, 0, 14, 2.9, 2.7).ink('#c23b22').box(0, 0.9, 0, 14.04, 0.5, 2.74).ink('#5e686c').box(0, 3.4, 0, 13.6, 0.3, 2.2);
      m.ink('#ffd58a', { glow: 0.65 });
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.box(-5.5 + i * 2.2, 1.8, s * 1.34, 1.7, 1.05, 0.06);
    }),
    planter: make((m) => {
      m.ink('#77706a', { mat: MAT.stone }).box(0, 0, 0, 2.4, 0.6, 0.9);
      blob(m, '#4f7f58', -0.5, 0.75, 0, 0.55, 0.7, 3);
      blob(m, '#5a8a52', 0.5, 0.75, 0, 0.5, 0.8, 5);
    }),
    tuft: make(tuft('#5f8a5a', 8, 0.5, 1)),
  };
}

// ---- Frostbell Pass ----
function glacier(): Kit {
  const pine = (seed: number, h: number): Draw => (m) => {
    const r = seeded(seed), tiers = 5, n = 9;
    trunk(m, '#6b4a38', [[0, 0, 0], [0, h * 0.3, 0]], 0.26, 0.2);
    for (let k = 0; k < tiers; k++) {
      const t = k / tiers, y = h * (0.13 + t * 0.7), R = h * 0.27 * (1 - t * 0.78), top = y + h * 0.33 * (1 - t * 0.3), off = r() * TAU;
      const tips: V3[] = [], dips: V3[] = [];
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * TAU, q = R * (0.88 + r() * 0.24), b = a + TAU / n / 2;
        tips.push([Math.cos(a) * q, y - R * 0.16, Math.sin(a) * q]);
        dips.push([Math.cos(b) * q * 0.66, y + R * 0.16, Math.sin(b) * q * 0.66]);
      }
      const peak: V3 = [0, top, 0];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        m.ink('#3c6f60', { mat: MAT.leaf, tint: 1, sway: 0.02 + t * 0.03 }).face(dips[i], tips[i], peak, 0.8, 0.95).face(tips[j], dips[i], peak, 0.62, 0.9);
        // A pad of snow on each bough.
        const pad = (p: V3, s: number, up: number): V3 => [p[0] * s, p[1] + (top - p[1]) * (1 - s) + up, p[2] * s];
        m.ink('#f6faff', { sway: 0.02 + t * 0.03 }).face(pad(dips[i], 0.93, 0.05), pad(tips[i], 0.95, 0.08), pad(tips[i], 0.42, 0.08), 0.96, 1).face(pad(tips[j], 0.95, 0.08), pad(dips[i], 0.93, 0.05), pad(tips[j], 0.42, 0.08), 0.9, 1);
      }
    }
  };
  const shard = (seed: number): Draw => (m) => {
    const r = seeded(seed);
    for (let i = 0; i < 5; i++) {
      const h = 1.6 + r() * 3.6, w = 0.45 + r() * 0.6;
      m.at((r() - 0.5) * 2.6, -0.3, (r() - 0.5) * 1.8, () => m.ink('#8fd0ea', { mat: MAT.ice }).lathe([[w, 0], [w * 0.85, h * 0.7], [0, h]], 5, { flat: true, ao: 0.75 }), r() * 3, 1, (r() - 0.5) * 0.5, (r() - 0.5) * 0.7);
    }
  };
  const chalet = (w: number, floors: number, seed: number): Draw => (m) => {
    const d = w * 0.95, h = floors * 2.7;
    m.ink('#a8998a', { mat: MAT.stone }).box(0, 0, 0, w + 0.3, 1.1, d + 0.3);
    m.ink('#ffffff', { mat: MAT.facade, look: WALL.chalet, tint: 1 }).box(0, 1, 0, w, h, d, { top: false });
    m.at(0, 0, 0, () => {
      const y = h + 1, rise = w * 0.42;
      m.ink('#a8703f', { mat: MAT.wood }).face([-d / 2, y, w / 2 - w, ] as V3, [-d / 2, y, w / 2], [-d / 2, y + rise, 0]).face([d / 2, y, w / 2], [d / 2, y, -w / 2], [d / 2, y + rise, 0]);
      m.ink('#6b4630', { mat: MAT.wood }).gable(0, y, 0, d, w, rise, 1);
      // Snow lies thick on the roof.
      m.ink('#f8fbff').at(0, 0.34, 0, () => m.gable(0, y, 0, d, w, rise, 1.06));
      for (const s of [-1, 1]) m.box(0, y - rise * 0.42 - 0.02, s * (w / 2 + 1), d + 2.1, 0.4, 0.14);
    }, Math.PI / 2);
    m.ink('#8a5a36', { mat: MAT.wood }).box(0, 3.45, d / 2 + 0.7, w + 0.6, 0.16, 1.5, { under: true }).box(0, 4.3, d / 2 + 1.4, w + 0.6, 0.12, 0.1);
    for (let i = 0; i <= 8; i++) m.box(-w / 2 - 0.2 + (i * (w + 0.4)) / 8, 3.6, d / 2 + 1.4, 0.1, 0.72, 0.08);
    for (let i = 0; i < 5; i++) m.ink(i % 2 ? '#e8567a' : '#cf4a35').ball(-w / 2 + 0.8 + (i * (w - 1.6)) / 4, 4.42, d / 2 + 1.42, 0.32, 0.18, 0.18, { fine: false });
    m.ink('#8d7f74', { mat: MAT.stone }).box(w * 0.26, h + 1, -d * 0.16, 0.9, w * 0.42 + 0.5, 0.9).ink('#f8fbff').box(w * 0.26, h + 1.5 + w * 0.42, -d * 0.16, 1.1, 0.24, 1.1);
    m.ink('#5b3f2b', { mat: MAT.wood }).box(-w * 0.2, 0.9, d / 2 + 0.02, 1.2, 2.1, 0.16);
    m.ink(['#cf4a35', '#2b7f86', '#e0a02f'][seed % 3]).box(-w * 0.2, 1, d / 2 + 0.1, 0.9, 1.9, 0.1);
  };
  return {
    pine0: make(pine(3, 10)),
    pine1: make(pine(8, 13.5)),
    pine2: make(pine(14, 7)),
    chalet0: make(chalet(9, 2, 0)),
    chalet1: make(chalet(7.4, 2, 1)),
    chalet2: make(chalet(11, 3, 2)),
    shard0: make(shard(4)),
    shard1: make(shard(11)),
    wall: make((m) => {
      // A bay of blue ice cliff, sixteen metres wide.
      const cols = 9, rand = seeded(6);
      m.ink('#8ccbe8', { mat: MAT.ice });
      let last = rand() * 1.4;
      for (let i = 0; i < cols; i++) {
        const x0 = (i / cols - 0.5) * 17, x1 = ((i + 1) / cols - 0.5) * 17, h = 9 + rand() * 7, z = i === cols - 1 ? 0.6 : rand() * 2.6, h2 = 9 + rand() * 7;
        m.quad([x0, -1, last + 1.2], [x1, -1, z + 1.2], [x1, h2 * 0.55, z], [x0, h * 0.55, last], undefined, 0.7, 0.95);
        m.quad([x0, h * 0.55, last], [x1, h2 * 0.55, z], [x1, h2, z - 1.8], [x0, h, last - 1.8], undefined, 0.92, 1.1);
        m.ink('#f6faff').quad([x0, h, last - 1.8], [x1, h2, z - 1.8], [x1, h2 + 1.2, -12], [x0, h + 1.2, -12]).ink('#8ccbe8', { mat: MAT.ice });
        for (let k = 0; k < 2; k++) {
          const x = x0 + rand() * (x1 - x0), l = 1 + rand() * 2.4;
          m.at(x, h * 0.55, Math.max(last, z) + 0.12, () => m.ink('#c4ecfa', { mat: MAT.ice }).lathe([[0, -l], [0.2, 0]], 5, { ao: 1 }));
        }
        m.ink('#8ccbe8', { mat: MAT.ice });
        last = z;
      }
    }),
    rock: make(rock('#7d8b9b', 9, MAT.stone)),
    drift: make((m) => m.ink('#f3f8ff').ball(0, 0, 0, 1.6, 0.62, 1.1, { lump: 0.08, seed: 3, ao: 0.86 })),
    marker: make((m) => {
      m.ink('#cf4a35').bar([0, 0, 0], [0, 2.5, 0], 0.075, 6).ink('#fff6e2').bar([0, 1.1, 0], [0, 1.5, 0], 0.082, 6).ink('#ffb648', { glow: 0.35 }).box(0, 2.5, 0, 0.17, 0.26, 0.17);
    }),
    lamp: make((m) => {
      m.ink('#4a3a34', { mat: MAT.wood }).bar([0, 0, 0], [0, 4.4, 0], 0.11, 6).bar([0, 4.2, 0], [0.9, 4.4, 0], 0.07, 4).bar([0, 3.5, 0], [0.7, 4.32, 0], 0.05, 4);
      m.ink('#ffc368', { glow: 0.62 }).box(0.85, 3.6, 0, 0.34, 0.5, 0.34).ink('#4a3a34').hip(0.85, 4.1, 0, 0.4, 0.4, 0.24, 0.08, 0);
    }),
    fence: make((m) => m.ink('#8a5a3c', { mat: MAT.wood }).box(-1.9, 0, 0, 0.18, 1.3, 0.18).box(0, 0.55, 0, 4, 0.13, 0.08).box(0, 1, 0, 4, 0.13, 0.08)),
    bell: make((m) => {
      m.ink('#7a4c33', { mat: MAT.wood }).box(-1.5, 0, 0, 0.35, 5, 0.35).box(1.5, 0, 0, 0.35, 5, 0.35).box(0, 4.4, 0, 3.8, 0.35, 0.35, { under: true });
      m.ink('#6b4630', { mat: MAT.wood }).gable(0, 5, 0, 3.6, 1.6, 1.1, 0.4);
      m.ink('#e0a23a', { mat: MAT.metal }).lathe([[0.95, 2.3], [0.85, 2.6], [0.62, 3.2], [0.5, 3.9], [0.2, 4.2], [0, 4.25]], 12).ink('#8a5a24').ball(0, 2.25, 0, 0.18);
    }),
    pylon: make((m) => {
      m.ink('#5f7384', { mat: MAT.metal }).lathe([[0.7, 0], [0.42, 15]], 8).box(0, 15, 0, 6.4, 0.45, 0.6, { under: true });
      for (const x of [-2.9, 2.9]) m.ink('#cf4a35').box(x, 14.6, 0, 0.6, 0.35, 1.7);
    }),
    gondola: make((m) => {
      m.ink('#3f4c55').bar([0, 0, 0], [0, -1.6, 0], 0.06, 4).box(0, -0.1, 0, 0.3, 0.2, 0.9);
      m.ink('#ffffff', { tint: 1, mat: MAT.metal }).box(0, -4.1, 0, 2.1, 0.95, 2.4, { under: true }).box(0, -1.75, 0, 2, 0.28, 2.3).ink('#bfe6f2', { mat: MAT.glass }).box(0, -3.15, 0, 2, 1.4, 2.3);
    }),
    tuft: make(tuft('#c9b98a', 7, 0.6, 1)),
    snowman: make((m) => {
      m.ink('#f8fbff').ball(0, 0.6, 0, 0.75, 0.7, 0.75).ball(0, 1.6, 0, 0.52).ball(0, 2.35, 0, 0.36).ink('#e8622d').bar([0, 2.35, 0.3], [0, 2.3, 0.75], 0.07, 5, 0.01).ink('#cf4a35').lathe([[0.42, 1.95], [0.42, 2.12]], 8);
      m.ink('#22302f').tube(0, 2.62, 0, 0.42, 0.06, 8).tube(0, 2.65, 0, 0.28, 0.42, 8).ball(-0.13, 2.45, 0.33, 0.045).ball(0.13, 2.45, 0.33, 0.045);
    }),
  };
}

// ---- Cinder Isle ----
function ember(): Kit {
  const leaves = (m: Mesh, color: string, n: number, long: number, wide: number, seed: number, lift: number, droop: number, y = 0.1) => {
    const r = seeded(seed);
    m.ink(color, { mat: MAT.leaf, tint: 1, sway: 0.07 });
    for (let i = 0; i < n; i++) frond(m, (i / n) * TAU + r() * 0.5, y, long * (0.75 + r() * 0.5), wide, lift * (0.7 + r() * 0.6), droop * (0.7 + r() * 0.6), 4);
  };
  const giant = (seed: number, h: number): Draw => (m) => {
    const r = seeded(seed);
    trunk(m, '#7a5a44', [[0, 0, 0], [0.3, h * 0.35, 0.1], [0, h * 0.7, 0], [0.3, h, 0]], 0.75, 0.32, 7);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + r() * 0.4;
      m.ink('#7a5a44', { mat: MAT.wood }).face([Math.cos(a) * 0.5, 2.6, Math.sin(a) * 0.5], [Math.cos(a) * 2.1, -0.2, Math.sin(a) * 2.1], [Math.cos(a + 0.5) * 0.7, -0.2, Math.sin(a + 0.5) * 0.7]).face([Math.cos(a) * 0.5, 2.6, Math.sin(a) * 0.5], [Math.cos(a - 0.5) * 0.7, -0.2, Math.sin(a - 0.5) * 0.7], [Math.cos(a) * 2.1, -0.2, Math.sin(a) * 2.1]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + r(), q = 2 + r() * 1.6, x = Math.cos(a) * q, z = Math.sin(a) * q, y = h * (0.88 + r() * 0.2);
      m.ink('#7a5a44', { mat: MAT.wood }).bar([0.1, h * 0.72, 0], [x * 0.8, y - 0.4, z * 0.8], 0.16, 4, 0.08);
      blob(m, i % 2 ? '#3f7a45' : '#5a8f42', x, y, z, 2 + r() * 0.8, 0.48, seed + i, 0.42, 0.05);
    }
    blob(m, '#64994a', 0.2, h * 1.08, 0, 2.6, 0.5, seed + 9, 0.5, 0.05);
    // Vines.
    m.ink('#4f7a3a', { mat: MAT.leaf, sway: 0.12 });
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU, q = 1.5 + r() * 1.8, l = 2.5 + r() * 3.5, x = Math.cos(a) * q, z = Math.sin(a) * q;
      m.quad([x - 0.08, h * 0.88 - l, z], [x + 0.08, h * 0.88 - l, z], [x + 0.06, h * 0.9, z], [x - 0.06, h * 0.9, z]);
    }
  };
  const column = (seed: number, n: number, tall: number): Draw => (m) => {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, q = Math.sqrt(r()) * 1.9, h = tall * (0.35 + r() * 0.75) * (1.15 - q * 0.26);
      m.at(Math.cos(a) * q, -0.4, Math.sin(a) * q, () => m.ink('#5a514d', { mat: MAT.stone, tint: 1 }).lathe([[0.52, 0], [0.5, h], [0, h + 0.05]], 6, { flat: true, ao: 0.55 }), 0.3);
    }
  };
  // Stacks that stand in the lava higher than the bridges, some with a fall down the face.
  const stack = (seed: number, tall: number, pour: boolean): Draw => (m) => {
    const r = seeded(seed);
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4 + r() * 0.5, q = Math.sqrt(i / 19) * 5.2, h = tall * (1 - q * 0.085) * (0.8 + r() * 0.28);
      m.at(Math.cos(a) * q, 0, Math.sin(a) * q, () => m.ink(i % 3 ? '#4c4441' : '#5d524d', { mat: MAT.stone, tint: 1 }).lathe([[1.62, 0], [1.4, h], [0, h + 0.12]], 6, { flat: true, ao: 0.6 }), r());
    }
    for (let i = 0; i < 5; i++) m.ink('#5f8a42', { mat: MAT.leaf }).ball(Math.cos(i * 2.4) * 1.9, tall * 0.93, Math.sin(i * 2.4) * 1.9, 1.5, 0.5, 1.4, { lump: 0.25, seed: seed + i });
    if (!pour) return;
    m.ink('#ff7a2a', { mat: MAT.lava, glow: 0.8 });
    const run: [number, number, number, number][] = [[0.2, tall * 0.72, 3.6, 0.7], [0.5, tall * 0.6, 5.9, 0.9], [0.1, tall * 0.34, 6.5, 1.1], [0.6, 0, 7, 1.9]];
    for (let i = 0; i + 1 < run.length; i++) {
      const [x0, y0, z0, w0] = run[i], [x1, y1, z1, w1] = run[i + 1];
      m.quad([x1 - w1, y1, z1], [x1 + w1, y1, z1], [x0 + w0, y0, z0], [x0 - w0, y0, z0]);
    }
  };
  const flame = (m: Mesh, x: number, y: number, z: number, s: number) => {
    m.ink('#ff8a2a', { glow: 0.95, sway: 0.05 }).lathe([[0.26 * s, y], [0.34 * s, y + 0.25 * s], [0.18 * s, y + 0.7 * s], [0, y + 1.15 * s]], 6, { x, z, ao: 1 });
    m.ink('#ffe08a', { glow: 1, sway: 0.03 }).lathe([[0.16 * s, y], [0.2 * s, y + 0.2 * s], [0, y + 0.75 * s]], 5, { x, z, ao: 1 });
  };
  const stone = { mat: MAT.facade, look: WALL.temple } as const;
  return {
    giant0: make(giant(3, 13)),
    giant1: make(giant(9, 17)),
    palm0: make(palm(5, 8, '#4f8f45', '#8a6a4c')),
    palm1: make(palm(12, 6, '#5f9a48', '#8a6a4c')),
    fern: make((m) => leaves(m, '#5f9a45', 8, 1.5, 0.24, 4, 0.9, 0.95)),
    banana: make((m) => {
      trunk(m, '#7f9a4a', [[0, 0, 0], [0.05, 1.5, 0]], 0.2, 0.14);
      leaves(m, '#6fa84a', 7, 2.7, 0.55, 7, 1.9, 1.7, 1.4);
    }),
    flower: make((m) => {
      leaves(m, '#4f8a42', 6, 1.2, 0.26, 9, 0.5, 0.5);
      for (let i = 0; i < 3; i++) m.at((i - 1) * 0.55, 0.9 + (i % 2) * 0.35, (i % 2) * 0.3, () => m.ink(['#ff6a4a', '#ffb03a', '#f0567a'][i], { sway: 0.05 }).lathe([[0.04, 0], [0.34, 0.24], [0.4, 0.42]], 6).ink('#ffe08a').ball(0, 0.2, 0, 0.1, 0.18, 0.1, { fine: false }));
    }),
    tuft: make(tuft('#79a04a', 11, 0.85, 1.3)),
    basalt0: make(column(3, 15, 6)),
    basalt1: make(column(8, 9, 3)),
    basalt2: make(column(15, 20, 11)),
    stack0: make(stack(4, 34, true)),
    stack1: make(stack(11, 27, false)),
    rock: make(rock('#5f5450', 5, MAT.stone)),
    vent: make((m) => {
      m.ink('#4a413e', { mat: MAT.stone }).lathe([[2.6, -0.3], [1.5, 0.8], [0.95, 1.5], [0.8, 1.35]], 9, { flat: true }).ink('#ff7a2a', { mat: MAT.lava, glow: 0.8 }).lathe([[0.95, 1.2], [0, 1.2]], 9);
    }),
    torch: make((m) => {
      m.ink('#7a6f60', { mat: MAT.stone }).box(0, 0, 0, 0.9, 0.5, 0.9).box(0, 0.5, 0, 0.55, 2, 0.55, { taper: 0.85 }).box(0, 2.5, 0, 0.95, 0.3, 0.95, { under: true });
      m.ink('#e0a23a', { mat: MAT.metal }).lathe([[0.2, 2.8], [0.42, 3.1], [0.4, 3.15]], 8);
      flame(m, 0, 3.1, 0, 1.2);
    }),
    pillar: make((m) => {
      m.ink('#9a917a', stone).box(0, 0, 0, 1.5, 0.7, 1.5).box(0, 0.7, 0, 1.05, 5.4, 1.05, { taper: 0.92 }).box(0, 6.1, 0, 1.5, 0.6, 1.5, { under: true });
      m.ink('#5a8a45', { mat: MAT.leaf }).ball(0.2, 6.8, 0.1, 0.8, 0.35, 0.7, { lump: 0.2, seed: 4 });
      m.ink('#e0a23a', { mat: MAT.metal }).box(0, 4.2, 0, 1.08, 0.35, 1.08);
    }),
    idol: make((m) => {
      // A round, sleepy face; it belongs to nobody but this island.
      m.ink('#8f8773', stone).box(0, 0, 0, 4, 1.2, 3.4).box(0, 1.2, 0, 3.2, 4.2, 2.6, { taper: 0.9 });
      m.ink('#a79e86', { mat: MAT.stone }).box(0, 4.1, 1.3, 2.7, 0.5, 0.6, { under: true }).box(0, 2.6, 1.45, 0.62, 1.5, 0.6, { under: true }).box(0, 1.75, 1.35, 1.7, 0.42, 0.5, { under: true }).box(-1.75, 2.2, 0, 0.45, 2.2, 1.2).box(1.75, 2.2, 0, 0.45, 2.2, 1.2);
      m.ink('#ff9a3a', { glow: 0.85 }).box(-0.78, 3.5, 1.2, 0.72, 0.36, 0.2).box(0.78, 3.5, 1.2, 0.72, 0.36, 0.2);
      m.ink('#8f8773', stone).box(0, 5.4, 0, 3.6, 0.8, 3, { taper: 0.8 });
      m.ink('#4f8a42', { mat: MAT.leaf }).ball(-0.6, 6.25, 0, 1.2, 0.4, 1, { lump: 0.2, seed: 2 }).ball(1.2, 6.05, 0.4, 0.8, 0.3, 0.7, { lump: 0.2, seed: 6 });
    }),
    temple: make((m) => {
      for (let i = 0; i < 6; i++) m.ink(i % 2 ? '#8a826e' : '#9a917a', stone).box(0, i * 3.4, 0, 34 - i * 5, 3.4, 34 - i * 5, { ao: 0.8, taper: 0.97 });
      m.ink('#a79e86', stone).box(0, 20.4, 0, 6.5, 4.6, 6.5).box(0, 25, 0, 8, 1, 8, { under: true });
      m.ink('#2a2320').box(0, 20.4, 3.2, 2.4, 3.2, 0.2).ink('#ff9a3a', { glow: 0.8 }).box(0, 20.6, 3.1, 1.7, 2.6, 0.3);
      m.ink('#b0a78e', stone);
      for (let i = 0; i < 22; i++) m.box(0, i * 0.93, 17.8 - i * 0.68, 5, 0.93, 0.9);
      flame(m, 0, 26, 0, 3.2);
      for (const [x, y, z, r] of [[-12, 4, 12, 3], [11, 7.4, 9, 2.4], [-8, 10.6, 8, 2], [13, 3.4, -4, 3]]) blob(m, '#4f8a42', x, y, z, r, 0.45, x + 20);
    }),
    hut: make((m) => {
      m.ink('#a8784a', { mat: MAT.wood }).box(0, 0.8, 0, 4.6, 2.6, 4, { top: false, under: true });
      for (const [x, z] of [[-2, -1.7], [2, -1.7], [-2, 1.7], [2, 1.7]]) m.bar([x, -0.3, z], [x, 0.9, z], 0.16, 5);
      m.ink('#3a2a20').box(0, 0.8, 2, 1.3, 2, 0.1);
      m.ink('#c9a058', { mat: MAT.wood }).hip(0, 3.2, 0, 4.6, 4, 2.9, 1, 0.2);
      m.ink('#ffc368', { glow: 0.6 }).box(-1.5, 1.8, 2.02, 0.8, 0.8, 0.06);
    }),
    rail: make((m) => m.ink('#b08a55', { mat: MAT.wood }).bar([-2, 0, 0], [-2, 1.2, 0], 0.11, 6).bar([-2, 0.95, 0.08], [2, 0.95, 0.08], 0.08, 5).bar([-2, 0.5, 0.08], [2, 0.5, 0.08], 0.07, 5)),
    vines: make((m) => {
      // Two trees leaning together over the road.
      for (const s of [-1, 1]) {
        trunk(m, '#6f5240', [[s * 12.5, -0.5, 0], [s * 11.6, 4, 0], [s * 8.6, 8.4, 0], [s * 3, 10.6, 0.2 * s]], 0.8, 0.3, 7);
        for (const [x, y, r, k] of [[11, 8.6, 2.6, 1], [7, 10.6, 2.5, 2], [3, 11.4, 2.2, 3], [13.5, 6.4, 2, 4]]) blob(m, k % 2 ? '#4f8a42' : '#64994a', s * x, y, (k - 2) * 0.6, r, 0.5, k + s * 3 + 5, 0.4, 0.04);
      }
      m.ink('#5a8a3f', { mat: MAT.leaf, sway: 0.16 });
      const r = seeded(4);
      for (let i = 0; i < 22; i++) {
        const x = -10.5 + i, l = 0.8 + r() * 2.1, y = 10.2 - Math.abs(x) ** 2 * 0.028;
        m.quad([x - 0.1, y - l, r() * 0.8], [x + 0.1, y - l, r() * 0.8], [x + 0.08, y, 0], [x - 0.08, y, 0]);
        if (i % 4 === 1) m.ink('#ff6a4a', { sway: 0.16 }).ball(x, y - l, 0.4, 0.2, 0.22, 0.2, { fine: false }).ink('#5a8a3f', { mat: MAT.leaf, sway: 0.16 });
      }
    }),
  };
}

export function props(id: PlaceId, rect: Record<string, Rect>, sides: number[]): Kit {
  const own = { harbor, mesa, lantern: () => lantern(rect), glacier, ember }[id]();
  return { ...shared(rect, id, sides), ...own };
}
