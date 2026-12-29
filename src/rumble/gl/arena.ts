// One arena, built once per race: barriers, signs, jumps, stands, lights and the town's own clutter.
import { alongCut, pointAt, project, wrapAngle, type Vec } from '../../trucks';
import type { Course } from '../tracks';
import type { Town } from '../career';
import { blend, dice, type V3 } from './math';
import { Mesh, move, turn, type Paint } from './mesh';
import { cells, PEOPLE, ROWS, type Bounds } from './paint';

export interface Arena {
  solid: Mesh;
  ground: Mesh;
  crowd: Mesh;
  land: Mesh;
  bounds: Bounds;
  lamps: V3[]; // floodlight faces
  start: { lights: V3[]; angle: number };
  rim: Vec[]; // front of the stands, for camera flashes
}

const both = [-1, 1] as const;
const SQUARE = 4; // stands are a squared-off oval

export function boundsOf(track: Course, margin = 15): Bounds {
  const xs = track.points.map((p) => p.x),
    ys = track.points.map((p) => p.y);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  const m = track.width / 2 + margin;
  const b = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2 + m, h: (y1 - y0) / 2 + m };
  // The stands are a rounded oval: grow it until no corner of the road runs under them.
  const room = track.width / 2 + 5;
  const reach = Math.max(
    ...[...track.points, ...track.cuts.flatMap((c) => c.points)].map(
      (p) => (((Math.abs(p.x - b.x) + room) / b.w) ** SQUARE + ((Math.abs(p.y - b.y) + room) / b.h) ** SQUARE) ** (1 / SQUARE),
    ),
  );
  if (reach > 1) (b.w *= reach), (b.h *= reach);
  return b;
}
/** Points round the stands, `d` metres further out than the front row, evenly spread. */
function oval(b: Bounds, n: number) {
  const at = (a: number, d: number): Vec => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return { x: b.x + (b.w + d) * Math.sign(c) * Math.abs(c) ** (2 / SQUARE), y: b.y + (b.h + d) * Math.sign(s) * Math.abs(s) ** (2 / SQUARE) };
  };
  const fine = 1440;
  const sums = [0];
  for (let i = 1; i <= fine; i++) {
    const p = at(((i - 1) / fine) * Math.PI * 2, 0),
      q = at((i / fine) * Math.PI * 2, 0);
    sums.push(sums[i - 1] + Math.hypot(q.x - p.x, q.y - p.y));
  }
  const angles: number[] = [];
  for (let i = 0, k = 0; i < n; i++) {
    const want = (i / n) * sums[fine];
    while (sums[k + 1] < want) k++;
    angles.push(((k + (want - sums[k]) / (sums[k + 1] - sums[k] || 1)) / fine) * Math.PI * 2);
  }
  return { ring: (d: number) => angles.map((a) => at(a, d)), length: sums[fine] };
}

export function buildArena(track: Course, town: Town, seed: number): Arena {
  const roll = dice(seed);
  const { theme } = town;
  const b = boundsOf(track);
  const solid = new Mesh(),
    ground = new Mesh(),
    crowd = new Mesh(),
    land = new Mesh();
  const W = track.width;
  const [cream, bold] = theme.wall;
  const steel: Paint = { color: blend(theme.stand, '#c9cdd0', 0.35) },
    deep: Paint = { color: blend(theme.stand, '#15120f', 0.45) };
  const beside = (s: number, off: number) => {
    const p = pointAt(track, s);
    return { x: p.x - Math.sin(p.angle) * off, y: p.y + Math.cos(p.angle) * off, angle: p.angle };
  };
  // Metres of free ground to the nearest lane, side roads included.
  const offMain = (p: Vec) => project(track, p).dist - W / 2;
  const clear = (p: Vec) => Math.min(offMain(p), ...track.cuts.map((c) => alongCut(c, p).dist - c.width / 2));
  const inside = (p: Vec, d: number) => Math.abs((p.x - b.x) / (b.w + d)) ** SQUARE + Math.abs((p.y - b.y) / (b.h + d)) ** SQUARE < 1;

  // ---- Ground: the floor, the jumps cut from the same dirt, and heaps of spare.
  ground.face(
    [
      [-420, 0, 420],
      [420, 0, 420],
      [420, 0, -420],
      [-420, 0, -420],
    ],
    {},
  );
  for (const r of track.ramps) {
    const back = r.back ?? 4,
      top = r.top ?? 0,
      half = r.width / 2,
      L = r.length,
      E = L + top; // where the down-slope starts
    const at = (m: Mesh, draw: () => void) => m.place((t) => turn(move(t, r.x, 0, r.y), 'y', -r.angle), draw);
    const n = 5;
    at(ground, () => {
      // A slight dish in the run-up, straight sides sloped like a spoil heap.
      for (let i = 0; i < n; i++) {
        const u0 = i / n,
          u1 = (i + 1) / n;
        const y0 = r.height * u0,
          y1 = r.height * u1;
        ground.face(
          [
            [u0 * L, y0, half],
            [u1 * L, y1, half],
            [u1 * L, y1, -half],
            [u0 * L, y0, -half],
          ],
          { color: i % 2 ? '#fbf3e6' : '#f2e7d6' },
        );
        for (const s of both) {
          const edge: V3[] = [
            [u0 * L, 0, s * (half + y0 * 0.55)],
            [u1 * L, 0, s * (half + y1 * 0.55)],
            [u1 * L, y1, s * half],
            [u0 * L, y0, s * half],
          ];
          ground.face(s > 0 ? edge : edge.reverse(), { color: '#d2bfa6' });
        }
      }
      if (top) {
        ground.face(
          [
            [L, r.height, half],
            [E, r.height, half],
            [E, r.height, -half],
            [L, r.height, -half],
          ],
          { color: '#f6ecdc' },
        );
        for (const s of both) {
          const edge: V3[] = [
            [L, 0, s * (half + r.height * 0.55)],
            [E, 0, s * (half + r.height * 0.55)],
            [E, r.height, s * half],
            [L, r.height, s * half],
          ];
          ground.face(s > 0 ? edge : edge.reverse(), { color: '#d2bfa6' });
        }
      }
      // The far side: a slope, or a sheer face to jump from.
      ground.face(
        [
          [E, r.height, half],
          [E + back, 0.02, half],
          [E + back, 0.02, -half],
          [E, r.height, -half],
        ],
        { color: back ? '#cbb799' : '#8a735c' },
      );
      for (const s of both) {
        const edge: V3[] = [
          [E, 0, s * (half + r.height * 0.55)],
          [E + back, 0, s * half],
          [E, r.height, s * half],
        ];
        ground.face(s > 0 ? edge : edge.reverse(), { color: '#c2ad90' });
      }
    });
    // The lip: painted planks, so that it reads from a long way back. Arrows point the way up.
    at(solid, () => {
      const parts = 10;
      const slope = r.height / L;
      for (let i = 0; i < parts; i++) {
        const z0 = -half + (i * r.width) / parts,
          z1 = -half + ((i + 1) * r.width) / parts;
        solid.box(L - 0.75, r.height - 0.75 * slope - 0.2, z0, L + 0.06, r.height + 0.05, z1, { color: i % 2 ? cream : bold });
      }
      for (const s of both)
        for (const x of [0.34, 0.56]) {
          const u = x * L,
            k = L * 0.13;
          const y = (v: number) => v * slope + 0.05;
          for (const side of both) {
            const a: V3[] = [
              [u, y(u), s * W * 0.25 + side * 1.3],
              [u + k, y(u + k), s * W * 0.25],
              [u + k * 1.7, y(u + k * 1.7), s * W * 0.25],
              [u + k * 0.7, y(u + k * 0.7), s * W * 0.25 + side * 1.3],
            ];
            solid.face(side > 0 ? a.reverse() : a, { color: '#fff2d6' });
          }
        }
    });
  }

  // ---- Pits: junk cars in a black hole, striped kerbs at both ends.
  for (const pit of track.pits)
    solid.place(
      (t) => turn(move(t, pit.x, 0, pit.y), 'y', -pit.angle),
      () => {
        const half = pit.width / 2;
        solid.face(
          [
            [0, 0.05, half],
            [pit.length, 0.05, half],
            [pit.length, 0.05, -half],
            [0, 0.05, -half],
          ],
          { color: '#1c1310' },
        );
        for (let i = 0; i < 12; i++) {
          const x = 2 + roll() * (pit.length - 4),
            z = (roll() * 2 - 1) * (half - 2.2),
            color = ['#7f9db0', '#c9b458', '#b06a52', '#8fa06c', '#cfc8b8'][i % 5];
          solid.place(
            (t) => turn(move(t, x, 0.05 + (i % 3) * 0.14, z), 'y', roll() * 6.3),
            () => {
              solid.box(-1.6, 0, -0.75, 1.6, 0.42, 0.75, { color });
              solid.box(-0.7, 0.42, -0.65, 0.55, 0.78, 0.65, { color: blend(color, '#1c1512', 0.35) });
            },
          );
        }
        for (const x of [-0.5, pit.length])
          for (let i = 0; i < 10; i++)
            solid.box(x, 0, -half + (i * pit.width) / 10, x + 0.5, 0.16, -half + ((i + 1) * pit.width) / 10, { color: i % 2 ? '#f6c52e' : '#211b18' });
      },
    );
  // ---- Fire hoops over the gaps: posts and a ring of iron.
  for (const ring of track.rings)
    solid.place(
      (t) => turn(move(t, ring.x, 0, ring.y), 'y', -ring.angle),
      () => {
        const R = 4.4,
          n = 14;
        const at = (k: number): V3 => [0, ring.z + 1.6 + Math.sin((k / n) * Math.PI * 2) * R, Math.cos((k / n) * Math.PI * 2) * R];
        for (let i = 0; i < n; i++) solid.bar(at(i), at(i + 1), 0.2, { color: i % 2 ? '#f08a24' : '#ffd25a', glow: 0.8 }, 5);
        // Hung from a beam, with the posts well outside the road.
        const top = ring.z + 1.6 + R + 0.7,
          reach = W / 2 + 1.9;
        for (const s of both) solid.bar([0, 0, s * reach], [0, top, s * reach], 0.26, steel, 6);
        solid.bar([0, top, -reach], [0, top, reach], 0.22, steel, 6);
        solid.bar([0, top, 0], [0, top - 0.7, 0], 0.14, steel, 5);
      },
    );
  // ---- What the hazards hang from and come out of.
  for (const h of track.hazards)
    solid.place(
      (t) => turn(move(t, h.x, 0, h.y), 'y', -h.angle),
      () => {
        if (h.kind === 'ball') {
          const reach = W / 2 + 1.9;
          for (const s of both) solid.bar([0, 0, s * reach], [0, 11.6, s * reach], 0.3, steel, 6);
          solid.box(-0.35, 11.2, -reach - 0.3, 0.35, 11.9, reach + 0.3, { color: '#f6c52e' });
          for (let i = 0; i < 8; i++) solid.box(-0.37, 11.19, -reach + (i * reach) / 4, 0.37, 11.91, -reach + ((i + 0.5) * reach) / 4, { color: '#211b18' });
        } else if (h.kind === 'fire') {
          solid.bar([0, 0, 0], [0, 0.07, 0], h.r, { color: '#241a16' }, 14);
          for (let i = -2; i <= 2; i++) solid.box(-h.r * 0.8, 0.07, i * h.r * 0.34 - 0.12, h.r * 0.8, 0.14, i * h.r * 0.34 + 0.12, { color: '#6f6a66' });
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            solid.bar([Math.cos(a) * h.r, 0.05, Math.sin(a) * h.r], [Math.cos(a) * h.r, 0.3, Math.sin(a) * h.r], 0.2, { color: i % 2 ? '#f6c52e' : '#c8371f' }, 6);
          }
        } else if (h.kind === 'roller') {
          // A painted lane across the road shows where it rolls.
          for (let i = -6; i < 6; i++)
            solid.box(-1, 0.02, (i * W) / 12, 1, 0.05, ((i + 0.55) * W) / 12, { color: '#f6c52e' });
        }
      },
    );

  // ---- Barriers down both sides, open where lanes meet.
  const gap = 2.6;
  const count = Math.round(track.length / gap);
  for (const side of both) {
    const off = side * (W / 2 + 0.86); // the core stops a truck at its middle, not at its hubcaps
    const posts = Array.from({ length: count }, (_, i) => {
      const p = beside((i / count) * track.length, off);
      return { ...p, open: clear(p) < 0.5 };
    });
    for (let i = 0; i < count; i++) {
      const p = posts[i],
        q = posts[(i + 1) % count];
      if (p.open || q.open) continue;
      const cut = (o: typeof p): V3[] => {
        const nx = -Math.sin(o.angle),
          ny = Math.cos(o.angle);
        return (
          [
            [-0.42, 0],
            [0.42, 0],
            [0.26, 0.42],
            [0.2, 1],
            [-0.2, 1],
            [-0.26, 0.42],
          ] as const
        ).map(([u, y]) => [o.x + nx * u, y, o.y + ny * u]);
      };
      solid.loft(cut(p), cut(q), { color: Math.floor(i / 2) % 2 ? cream : bold }, [i % 2 === 0, i % 2 === 1]);
    }
    // Sponsor boards behind, and arrows on the outside of the tighter bends.
    let brand = side > 0 ? 0 : 4;
    for (let s = side > 0 ? 4 : 12; s < track.length - 5; ) {
      const mid = pointAt(track, s);
      const bend = wrapAngle(pointAt(track, s + 9).angle - pointAt(track, s - 9).angle);
      const outside = bend * side < 0;
      const back = beside(s, side * (W / 2 + 2.3));
      const roomy = clear(back) > 2 && inside(back, -2);
      const facing = mid.angle + (side > 0 ? 0 : Math.PI);
      const put = (w: number, y0: number, y1: number, cell: (typeof cells)['check'], legs: Paint) =>
        solid.place(
          (t) => turn(move(t, back.x, 0, back.y), 'y', -facing),
          () => {
            // Local +x runs along the board as the reader sees it, -z faces the track.
            solid.box(-w / 2 - 0.07, y0 - 0.07, 0.02, w / 2 + 0.07, y1 + 0.07, 0.14, { color: blend(bold, '#1c1512', 0.35) });
            solid.sign(
              [
                [w / 2, y0, 0],
                [-w / 2, y0, 0],
                [-w / 2, y1, 0],
                [w / 2, y1, 0],
              ],
              cell,
            );
            if (w > 4)
              solid.sign(
                [
                  [-w / 2, y0, 0.15],
                  [w / 2, y0, 0.15],
                  [w / 2, y1, 0.15],
                  [-w / 2, y1, 0.15],
                ],
                cell,
              );
            for (const x of [-w * 0.38, w * 0.38]) solid.box(x - 0.07, 0, 0.14, x + 0.07, y1, 0.26, legs);
          },
        );
      if (roomy && Math.abs(bend) > 0.62 && outside) {
        // Mirror the arrow by reading its cell backwards for left-handers.
        const [u, v, w, h] = cells.arrow;
        put(1.9, 0.75, 2.45, side > 0 ? [u + w, v, -w, h] : [u, v, w, h], steel);
        s += 6.5;
      } else if (roomy && Math.abs(bend) < 0.42) {
        put(6, 0.5, 2, cells.brands[brand++ % 8], steel);
        s += side > 0 ? 9 : 15;
      } else s += 4;
    }
  }

  // ---- The side road gets its own kerbs, and a big arrow at its mouth.
  for (const cut of track.cuts) {
    const long = alongCut(cut, cut.points[0]).length;
    const at = (s: number) => {
      let gone = 0;
      for (let i = 0; i + 1 < cut.points.length; i++) {
        const p = cut.points[i],
          q = cut.points[i + 1],
          len = Math.hypot(q.x - p.x, q.y - p.y);
        if (s <= gone + len || i + 2 === cut.points.length) {
          const k = (s - gone) / len;
          return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, angle: Math.atan2(q.y - p.y, q.x - p.x) };
        }
        gone += len;
      }
      return { ...cut.points[0], angle: 0 };
    };
    for (const side of both) {
      const off = side * (cut.width / 2 + 0.7);
      for (let s = 0; s < long - gap; s += gap) {
        const [a, b2] = [at(s), at(s + gap)].map((p) => ({ x: p.x - Math.sin(p.angle) * off, y: p.y + Math.cos(p.angle) * off }));
        if (clear(a) < 0.3 || clear(b2) < 0.3) continue;
        solid.bar([a.x, 0.35, a.y], [b2.x, 0.35, b2.y], 0.34, { color: Math.floor(s / gap) % 2 ? '#f6c52e' : '#2a2422' }, 5);
      }
    }
    for (const s of [6, 14, long / 2 - 20]) {
      const p = at(s);
      solid.place(
        (t) => turn(move(t, p.x, 0, p.y), 'y', -p.angle),
        () => {
          for (const x of [0, 2.2]) {
            solid.face([[x + 2, 0.09, 0], [x, 0.09, -2.6], [x - 0.9, 0.09, -2.6], [x + 1.1, 0.09, 0]], { color: '#fff2c4', glow: 0.5 });
            solid.face([[x + 1.1, 0.09, 0], [x - 0.9, 0.09, 2.6], [x, 0.09, 2.6], [x + 2, 0.09, 0]], { color: '#fff2c4', glow: 0.5 });
          }
        },
      );
    }
  }

  // ---- Start: a painted beam on two stacks of monster tyres, five lights hanging from it.
  const line = pointAt(track, 0);
  const lights: V3[] = [];
  solid.place(
    (t) => turn(move(t, line.x, 0, line.y), 'y', -line.angle),
    () => {
      const reach = W / 2 + 2.6;
      const squares = Math.round(W / 1.2);
      const size = W / squares;
      for (let i = 0; i < squares; i++)
        for (let j = 0; j < 3; j++)
          solid.face(
            [
              [-1.8 + j * 1.2, 0.03, -W / 2 + (i + 1) * size],
              [-0.6 + j * 1.2, 0.03, -W / 2 + (i + 1) * size],
              [-0.6 + j * 1.2, 0.03, -W / 2 + i * size],
              [-1.8 + j * 1.2, 0.03, -W / 2 + i * size],
            ],
            { color: (i + j) % 2 ? '#2a2422' : '#f8f1e0' },
          );
      for (const s of both) {
        for (let i = 0; i < 5; i++) {
          const y = i * 0.86;
          solid.bar([0, y, s * reach], [0, y + 0.8, s * reach], 1.05, { color: i % 2 ? '#35302d' : '#2b2725' }, 12);
          solid.bar([0, y + 0.18, s * reach], [0, y + 0.62, s * reach], 1.09, { color: i % 2 ? bold : cream }, 12);
        }
        solid.bar([0, 4.2, s * reach], [0, 8.6, s * reach], 0.22, steel, 6);
        // A pennant on each post.
        solid.loft(
          [
            [0, 9.6, s * reach],
            [0, 8.7, s * reach],
            [0.05, 8.7, s * reach],
          ],
          [
            [-1.7, 9.2, s * reach + 0.1],
            [-1.7, 9.1, s * reach + 0.1],
            [-1.65, 9.1, s * reach + 0.1],
          ],
          { color: bold },
        );
        solid.bar([0, 8.5, s * reach], [0, 9.7, s * reach], 0.06, steel, 5);
      }
      solid.box(-0.3, 5.9, -reach - 0.5, 0.3, 8.1, reach + 0.5, { color: bold });
      solid.box(-0.36, 5.78, -reach - 0.6, 0.36, 5.95, reach + 0.6, { color: cream });
      solid.box(-0.36, 8.05, -reach - 0.6, 0.36, 8.22, reach + 0.6, { color: cream });
      const half = Math.min(reach, 7.5);
      solid.sign(
        [
          [-0.31, 6.05, -half],
          [-0.31, 6.05, half],
          [-0.31, 7.95, half],
          [-0.31, 7.95, -half],
        ],
        cells.bowl,
      );
      solid.sign(
        [
          [0.31, 6.05, half],
          [0.31, 6.05, -half],
          [0.31, 7.95, -half],
          [0.31, 7.95, half],
        ],
        cells.tour,
      );
      for (let i = -2; i <= 2; i++) {
        solid.box(-0.42, 4.95, i * 1.3 - 0.5, 0.1, 5.8, i * 1.3 + 0.5, { color: '#241f1d' });
        const c = Math.cos(line.angle),
          q = Math.sin(line.angle);
        lights.push([line.x - 0.5 * c - i * 1.3 * q, 5.38, line.y - 0.5 * q + i * 1.3 * c]);
      }
    },
  );

  // ---- The stands: front wall with banners, stepped rows, a rim with pennants.
  const N = 176;
  const shape = oval(b, N);
  const RISE = 1.08,
    DEPTH = 1.5,
    LEVELS = 9;
  const front = shape.ring(0);
  const wallTop = 2;
  const up = (p: Vec, y: number): V3 => [p.x, y, p.y];
  // Quads are written as seen from the arena floor: left to right, then up.
  const across = (m: Mesh, p: Vec, q: Vec, y0: number, y1: number, p1: Vec, q1: Vec, paint: Paint) =>
    m.face([up(p, y0), up(q, y0), up(q1, y1), up(p1, y1)], paint);
  const step = Math.floor(N / 88);
  const rows = Array.from({ length: LEVELS + 1 }, (_, r) => shape.ring(1.2 + r * DEPTH));
  for (let i = 0; i < N; i += step) {
    const j = (i + step) % N;
    across(solid, front[i], front[j], 0, wallTop, front[i], front[j], { color: Math.floor(i / step) % 2 ? bold : blend(bold, '#1c1512', 0.18) });
    across(solid, front[i], front[j], wallTop, wallTop + 0.02, rows[0][i], rows[0][j], { color: cream });
    for (let r = 0; r < LEVELS; r++) {
      const y = wallTop + r * RISE;
      across(solid, rows[r][i], rows[r][j], y - 0.3, y + RISE - 0.35, rows[r][i], rows[r][j], { color: blend(theme.stand, '#1a1512', 0.12) });
      across(solid, rows[r][i], rows[r][j], y + RISE - 0.35, y + RISE - 0.33, rows[r + 1][i], rows[r + 1][j], { color: theme.stand });
    }
  }
  const topY = wallTop + LEVELS * RISE;
  const last = rows[LEVELS];
  for (let i = 0; i < N; i += step) {
    const j = (i + step) % N;
    across(solid, last[i], last[j], topY - 0.4, topY + 1.5, last[i], last[j], { color: Math.floor(i / step / 2) % 2 ? cream : blend(cream, bold, 0.85) });
  }
  // Wall banners between the panels.
  const wide = shape.length / N;
  const span = Math.max(2, Math.round(7 / wide));
  let sign = 2;
  for (let i = 0; i + span < N; i += span + 1) {
    const p = shape.ring(-0.06)[i],
      q = shape.ring(-0.06)[i + span];
    solid.sign([up(p, 0.28), up(q, 0.28), up(q, wallTop - 0.22), up(p, wallTop - 0.22)], cells.brands[sign++ % 8]);
  }
  // Rows of people. An aisle every so often keeps it from looking like wallpaper.
  for (let r = 0; r < LEVELS; r++) {
    const near = shape.ring(1.2 + r * DEPTH + 0.85);
    const y = wallTop + (r + 1) * RISE - 0.36;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if (i % 22 === 0) {
        across(solid, near[i], near[j], y, y + 0.3, near[i], near[j], { color: '#e9c04c' });
        continue;
      }
      if (roll() < 0.05) continue;
      const seats = Math.max(3, Math.round(wide / 0.62));
      const u = Math.floor(roll() * (PEOPLE - seats + 1)) / PEOPLE,
        v = Math.floor(roll() * ROWS) / ROWS;
      const tone = 0.8 + (r / LEVELS) * 0.2;
      const c = Math.round(tone * 255)
        .toString(16)
        .padStart(2, '0');
      crowd.bone = 1 + Math.floor(roll() * 250);
      crowd.face([up(near[i], y), up(near[j], y), up(near[j], y + 1.62), up(near[i], y + 1.62)], { color: `#${c}${c}${c}` }, [
        [u, v + 1 / ROWS - 0.004],
        [u + seats / PEOPLE, v + 1 / ROWS - 0.004],
        [u + seats / PEOPLE, v + 0.03],
        [u, v + 0.03],
      ]);
    }
  }
  crowd.bone = 0;

  // Pennants on the rim, floodlights behind it, and one big board.
  for (let i = 0; i < N; i += 4) {
    const p = last[i],
      q = last[(i + 1) % N];
    solid.bar(up(p, topY + 1.4), up(p, topY + 4), 0.07, steel, 4);
    const w = 1.5;
    const dx = ((q.x - p.x) / wide) * w,
      dy = ((q.y - p.y) / wide) * w;
    const flag: V3[] = [up(p, topY + 3), [p.x + dx, topY + 3.5, p.y + dy], up(p, topY + 4)];
    const color = [bold, cream, '#f0b429'][(i / 4) % 3];
    solid.face(flag, { color });
    solid.face([...flag].reverse(), { color });
  }
  const lamps: V3[] = [];
  const far = shape.ring(1.2 + LEVELS * DEPTH + 3);
  for (let k = 0; k < 6; k++) {
    const i = Math.round(((k + 0.5) / 6) * N) % N;
    const p = far[i];
    const angle = Math.atan2(b.y - p.y, b.x - p.x);
    solid.place(
      (t) => turn(move(t, p.x, 0, p.y), 'y', -angle),
      () => {
        const H = 27;
        for (const x of both) for (const z of both) solid.bar([x * 0.9, 0, z * 0.9], [x * 0.45, H, z * 0.45], 0.16, steel, 4);
        for (let y = 8; y < H - 2; y += 4) {
          const w = 0.9 - (y / H) * 0.45,
            w2 = 0.9 - ((y + 4) / H) * 0.45;
          solid.bar([w, y, -w], [w2, y + 4, w2], 0.09, steel, 3);
          solid.bar([w, y, w], [w2, y + 4, -w2], 0.09, steel, 3);
        }
        solid.box(-0.2, H, -4.4, 0.35, H + 4.6, 4.4, deep);
        for (let row = 0; row < 3; row++)
          for (let col = 0; col < 5; col++) {
            const y = H + 0.45 + row * 1.42,
              z = -3.9 + col * 1.66;
            solid.box(0.33, y, z, 0.5, y + 1.12, z + 1.2, { color: '#fff3cf', glow: 0.35 + theme.lamps * 0.65 });
          }
      },
    );
    const c = Math.cos(angle),
      s = Math.sin(angle);
    lamps.push([p.x + c * 0.8, 29.4, p.y + s * 0.8]);
  }
  // The big board stands at the end of the bowl the grid looks towards.
  {
    const ahead = Math.cos(line.angle) >= 0 ? 0 : Math.round(N / 2);
    const p = far[ahead];
    const angle = Math.atan2(b.y - p.y, b.x - p.x);
    solid.place(
      (t) => turn(move(t, p.x, 0, p.y), 'y', -angle),
      () => {
        for (const z of [-6, 6]) solid.box(-0.4, 0, z - 0.4, 0.4, 14, z + 0.4, steel);
        solid.box(-0.5, 13, -11, 0.4, 22.4, 11, deep);
        const face = (y0: number, y1: number, half: number, cell: (typeof cells)['screen'], glow: number) =>
          solid.sign(
            [
              [0.45, y0, half],
              [0.45, y0, -half],
              [0.45, y1, -half],
              [0.45, y1, half],
            ],
            cell,
            { glow },
          );
        face(13.5, 18.4, 10.4, cells.screen, 0);
        face(18.8, 22, 10.4, cells.arena, 0);
      },
    );
  }

  // ---- Infield clutter. Low things may sit near the lanes, tall things well away from them.
  const taken: { p: Vec; r: number }[] = [];
  const find = (room: number, r: number): Vec | undefined => {
    for (let i = 0; i < 90; i++) {
      const p = { x: b.x + (roll() * 2 - 1) * (b.w - 6), y: b.y + (roll() * 2 - 1) * (b.h - 6) };
      if (clear(p) < room || !inside(p, -5) || taken.some((o) => Math.hypot(o.p.x - p.x, o.p.y - p.y) < o.r + r)) continue;
      taken.push({ p, r });
      return p;
    }
  };
  const scatter = (n: number, room: number, r: number, draw: (i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const p = find(room, r);
      if (!p) continue;
      solid.place(
        (t) => turn(move(t, p.x, 0, p.y), 'y', roll() * 6.3),
        () => draw(i),
      );
    }
  };
  props(solid, town, { scatter, roll, bold, cream, steel });
  for (let i = 0; i < 10; i++) {
    const p = find(3.4, 3);
    if (!p) continue;
    const r = 1.6 + roll() * 2.2,
      h = 0.7 + roll() * 1.5;
    ground.place(
      (t) => turn(move(t, p.x, 0, p.y), 'y', roll() * 6),
      () => {
        const ring = (k: number, y: number): V3[] =>
          Array.from({ length: 8 }, (_, n) => {
            const a = (n / 8) * Math.PI * 2;
            return [Math.cos(a) * r * k * (1 + 0.2 * Math.sin(n * 2.4)), y, Math.sin(a) * r * k];
          });
        ground.loft(ring(1, 0), ring(0.55, h * 0.72), { color: '#e2d2ba' }, [false, false]);
        ground.loft(ring(0.55, h * 0.72), ring(0.12, h), { color: '#f0e2cc' }, [false, true]);
      },
    );
  }

  // ---- The country beyond, on a drum too big to notice.
  const R = 360,
    H = 150,
    K = 32;
  for (let i = 0; i < K; i++) {
    const a0 = (i / K) * Math.PI * 2,
      a1 = ((i + 1) / K) * Math.PI * 2;
    const at = (a: number, y: number): V3 => [b.x + Math.cos(a) * R, y, b.y + Math.sin(a) * R];
    land.face([at(a0, -12), at(a1, -12), at(a1, H - 12), at(a0, H - 12)], {}, [
      [i / K, 1],
      [(i + 1) / K, 1],
      [(i + 1) / K, 0],
      [i / K, 0],
    ]);
  }
  return { solid, ground, crowd, land, bounds: b, lamps, start: { lights, angle: line.angle }, rim: rows[4] };
}

interface Kit {
  scatter(n: number, room: number, r: number, draw: (i: number) => void): void;
  roll: () => number;
  bold: string;
  cream: string;
  steel: Paint;
}
function props(m: Mesh, town: Town, { scatter, roll, bold, cream, steel }: Kit) {
  // Everywhere: marquees for the crews, tyre stacks, crates.
  scatter(3, 4.5, 6, (i) => {
    const w = 3.2,
      d = 2.4;
    for (const x of both) for (const z of both) m.box(x * w - 0.08, 0, z * d - 0.08, x * w + 0.08, 2.3, z * d + 0.08, steel);
    const colors = [bold, cream];
    for (let k = 0; k < 6; k++) {
      const x0 = -w + (k * w) / 3,
        x1 = x0 + w / 3;
      m.loft(
        [
          [x0, 2.2, -d - 0.2],
          [x1, 2.2, -d - 0.2],
          [x1, 2.2, d + 0.2],
          [x0, 2.2, d + 0.2],
        ],
        [
          [x0 * 0.35, 3.7, -0.1],
          [x1 * 0.35, 3.7, -0.1],
          [x1 * 0.35, 3.7, 0.1],
          [x0 * 0.35, 3.7, 0.1],
        ],
        { color: colors[(k + i) % 2] },
      );
    }
    m.box(-1.6, 0, -0.5, 1.4, 0.85, 0.5, { color: '#8a5a34' });
    m.box(-1.3, 0.85, -0.3, -0.5, 1.3, 0.3, { color: '#c8432a' });
  });
  scatter(8, 2, 1.8, () => {
    const n = 2 + Math.floor(roll() * 2);
    for (let k = 0; k < n; k++) m.bar([0, k * 0.56, 0], [0, k * 0.56 + 0.52, 0], 0.85 - k * 0.03, { color: k % 2 ? '#3a3531' : '#2b2725' }, 10);
    m.bar([1.6, 0, 0.3], [1.6, 0.5, 0.3], 0.84, { color: '#35302c' }, 10);
  });
  scatter(3, 3, 2.4, (i) => {
    // Service trucks in the crew's colours.
    const color = [bold, cream, '#3f6d86'][i % 3];
    m.box(-2.4, 0.55, -1, 0.7, 2.3, 1, { color });
    m.box(0.75, 0.55, -0.95, 2.4, 1.25, 0.95, { color });
    m.box(0.75, 1.25, -0.92, 1.9, 2.05, 0.92, { color: '#22323c' }, { x1: 1.5, z: 0.1 });
    for (const x of [-1.6, 1.6]) for (const s of both) m.bar([x, 0.45, s * 0.7], [x, 0.45, s * 1.02], 0.45, { color: '#24211f' }, 9);
  });
  const { land } = town.theme;
  if (land === 'farm') {
    scatter(14, 1.8, 1.4, () => {
      m.bar([-0.75, 0.68, 0], [0.75, 0.68, 0], 0.68, { color: '#e2b84c' }, 11);
      m.bar([-0.78, 0.68, 0], [0.78, 0.68, 0], 0.4, { color: '#c99a35' }, 11);
    });
    scatter(1, 13, 4, () => {
      for (const x of both) for (const z of both) m.bar([x * 2, 0, z * 2], [x * 1.5, 8, z * 1.5], 0.16, { color: '#6d5243' }, 5);
      m.bar([0, 8, 0], [0, 11.6, 0], 2.5, { color: cream }, 12);
      m.bar([0, 9, 0], [0, 10.3, 0], 2.54, { color: bold }, 12);
      m.bar([0, 11.6, 0], [0, 13.2, 0], 2.8, { color: '#6d5243' }, 12, 0.1);
    });
  } else if (land === 'harbor') {
    scatter(7, 3.2, 3.6, (i) => {
      const colors = ['#b8482c', '#d79a3a', '#2f7f86', '#e6ddc6'];
      for (let k = 0; k <= (i % 3 === 0 ? 1 : 0); k++) {
        m.box(-3, k * 2.3, -1.2, 3, k * 2.3 + 2.2, 1.2, { color: colors[(i + k) % 4] });
        for (let x = -2.6; x < 3; x += 0.75) for (const s of both) m.box(x, k * 2.3 + 0.15, s * 1.22 - 0.03, x + 0.3, k * 2.3 + 2.05, s * 1.22 + 0.03, { color: blend(colors[(i + k) % 4], '#1c1512', 0.2) });
      }
    });
    scatter(8, 1.8, 1.2, () => {
      for (let k = 0; k < 3; k++) m.bar([Math.cos(k * 2.1) * 0.5, 0, Math.sin(k * 2.1) * 0.5], [Math.cos(k * 2.1) * 0.5, 1.05, Math.sin(k * 2.1) * 0.5], 0.42, { color: ['#d8802a', '#2f7f86', '#d8802a'][k] }, 9);
    });
  } else if (land === 'mesa') {
    scatter(9, 3, 3, () => {
      const h = 1 + roll() * 2.2;
      const ring = (k: number, y: number): V3[] => Array.from({ length: 7 }, (_, n) => [Math.cos((n / 7) * 6.283) * k * (1 + 0.25 * Math.sin(n * 3.1)), y, Math.sin((n / 7) * 6.283) * k] as V3);
      m.loft(ring(1.7, 0), ring(1.25, h * 0.7), { color: '#a4532f' }, [false, false]);
      m.loft(ring(1.25, h * 0.7), ring(0.8, h), { color: '#c06a3e' }, [false, true]);
    });
    scatter(10, 2.2, 1.4, () => {
      const green: Paint = { color: '#5f8a4a' };
      m.bar([0, 0, 0], [0, 2.5, 0], 0.32, green, 7, 0.26);
      for (const s of both) {
        m.bar([0, 0.9 + (s > 0 ? 0.3 : 0), 0], [0, 1 + (s > 0 ? 0.3 : 0), s * 0.75], 0.18, green, 6);
        m.bar([0, 1 + (s > 0 ? 0.3 : 0), s * 0.75], [0, 1.9 + (s > 0 ? 0.3 : 0), s * 0.75], 0.18, green, 6, 0.14);
      }
    });
  } else {
    scatter(16, 3, 1.8, () => {
      const h = 3 + roll() * 1.6;
      m.bar([0, 0, 0], [0, 0.8, 0], 0.22, { color: '#5a3d2a' }, 6);
      for (let k = 0; k < 3; k++) m.bar([0, 0.6 + k * h * 0.24, 0], [0, 0.6 + k * h * 0.24 + h * 0.42, 0], 1.35 - k * 0.34, { color: ['#234f3f', '#2c5f4b', '#e8eee6'][k] }, 8, 0.03);
    });
    scatter(8, 2, 1.2, () => {
      m.bar([0, 0, 0], [0, 1, 0], 0.55, { color: '#dfe6e4' }, 8, 0.45);
      m.bar([0, 1, 0], [0, 1.4, 0], 0.22, { color: '#ffc35a', glow: 1 }, 6, 0.05);
    });
  }
}
