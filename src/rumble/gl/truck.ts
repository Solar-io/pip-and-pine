// The trucks. Model space: x forwards, y up, z to the driver's right, the ground at y 0.
// Bones: 0 body, 1-4 wheels (front left, front right, rear left, rear right), 5 front axle, 6 rear axle.
// Links and shocks run between bones, so the suspension really stretches.
import type { Body } from '../career';
import type { V3 } from './math';
import { Mesh, move, turn, type Paint } from './mesh';

export const TRUCK_BONES = 7;
export const WHEEL = { r: 0.94, x: 1.4, z: 1.24, half: 0.42 };
const STEEL = '#3a3d42',
  DARK = '#23211f',
  GLASS = '#22323c',
  SHINE = '#5d7a86',
  TYRE = '#2b2927',
  CHROME = '#d8dad4';
const paint: Paint = { ink: 1 },
  low: Paint = { ink: 1, color: '#c4c4c4' },
  trim: Paint = { ink: 2 },
  accent: Paint = { ink: 3 },
  steel: Paint = { color: STEEL },
  dark: Paint = { color: DARK },
  chrome: Paint = { color: CHROME };
const lamp: Paint = { color: '#fff2c4', glow: 0.9 },
  brake: Paint = { color: '#d4281c', glow: 0.35 };
const both = [-1, 1] as const;

function wheel(m: Mesh, side: number) {
  const { r, half } = WHEEL;
  const n = 14;
  const core = r - 0.1;
  const ring = (radius: number, z: number): V3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [Math.cos(a) * radius, Math.sin(a) * radius, z * side];
    });
  m.loft(ring(core, -half + 0.08), ring(core, half - 0.08), { color: TYRE }, [false, false]);
  // Shoulders, then the sidewalls with a pale band so that you can see them turn.
  const bands: [number, number, number, number, string][] = [
    [core, half - 0.08, core - 0.13, half, '#35322f'],
    [core - 0.13, half, 0.5, half, TYRE],
  ];
  for (const [r0, z0, r1, z1, color] of bands)
    for (const s of both) {
      const a = ring(r0, z0 * s),
        b = ring(r1, z1 * s);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const quad: V3[] = [a[i], a[j], b[j], b[i]];
        const lit = r1 === 0.5 && i % 7 === 0 ? '#8a8478' : color;
        m.face(s * side > 0 ? quad : quad.reverse(), { color: lit });
      }
    }
  // Lugs: big chevrons, stepped half a pitch from one side to the other.
  for (let i = 0; i < n * 2; i++) {
    const s = i % 2 ? 1 : -1;
    const a = ((i + 0.5) / (n * 2)) * Math.PI * 2;
    const block = (radius: number, wide: number): V3[] =>
      (
        [
          [0.02, 0.1],
          [half * wide, -0.05],
          [half * wide, 0.09],
          [0.02, 0.24],
        ] as const
      ).map(([z, lead]) => [Math.cos(a + lead * 0.9) * radius, Math.sin(a + lead * 0.9) * radius, z * s] as V3);
    m.loft(block(core - 0.04, 1), block(r, 0.94), { color: i % 4 < 2 ? '#38342f' : '#312e2b' }, [false, true]);
  }
  // Rim: a deep dish outside, a plain plate inside.
  const lip = ring(0.5, half),
    dish = ring(0.4, half - 0.16);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const quad: V3[] = [lip[i], lip[j], dish[j], dish[i]];
    m.face(side > 0 ? quad : quad.reverse(), chrome);
  }
  m.face(side > 0 ? dish : [...dish].reverse(), { ink: 2, color: '#b8b8b8' });
  const back = ring(0.5, -half);
  m.face(side > 0 ? [...back].reverse() : back, dark);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    m.bar([0, 0, (half - 0.14) * side], [Math.cos(a) * 0.42, Math.sin(a) * 0.42, (half - 0.08) * side], 0.055, trim, 4);
  }
  m.bar([0, 0, (half - 0.16) * side], [0, 0, (half + 0.04) * side], 0.16, accent, 7, 0.1);
}

function running(m: Mesh) {
  const { x, z, half } = WHEEL;
  both.forEach((fore, f) =>
    both.forEach((side, s) => {
      m.bone = 1 + (f === 1 ? 0 : 2) + s;
      wheel(m, side);
      // Two coil-overs per corner: axle end in one bone, body end in the other.
      const axle = f === 1 ? 5 : 6;
      const ax = fore * x;
      for (const lean of [-0.3, 0.34]) {
        const foot: V3 = [lean * 0.5, 0.1, side * 0.72],
          head: V3 = [ax + lean, 1.86, side * 0.66];
        m.bar(foot, head, 0.085, accent, 6, 0.085, [true, true], [axle, 0]);
        m.bar([foot[0], foot[1] - 0.04, foot[2]], [foot[0] + lean * 0.22, 0.5, side * 0.71], 0.055, chrome, 5, 0.055, [true, true], [axle, axle]);
      }
      // Four-link bars back to the middle of the frame.
      m.bar([0, -0.08, side * 0.5], [ax * 0.18, 1.02, side * 0.3], 0.06, trim, 4, 0.06, [true, true], [axle, 0]);
    }),
  );
  for (const axle of [5, 6]) {
    m.bone = axle;
    m.bar([0, 0, -z + half * 0.7], [0, 0, z - half * 0.7], 0.12, steel, 6);
    m.bar([-0.3, 0, 0.04], [0.3, 0, 0.04], 0.24, { color: '#4a4d52' }, 7, 0.2);
  }
  // Frame: rails, belly, drive shaft. Everything above the axles hangs from here.
  m.bone = 0;
  for (const s of both) m.box(-2.05, 1.18, s * 0.42 - 0.07, 2.05, 1.36, s * 0.42 + 0.07, accent);
  m.box(-0.62, 0.96, -0.36, 0.7, 1.24, 0.36, steel, { x0: -0.5, x1: 0.55, z: 0.06 });
  for (const at of [-1.9, -0.9, 0.95, 1.9]) m.box(at - 0.06, 1.2, -0.4, at + 0.06, 1.32, 0.4, steel);
}

const glass = (m: Mesh, corners: V3[], shine = 0.35) => {
  m.face(corners, { color: GLASS });
  // One pale slash, so that the glass reads as glass.
  const at = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const lift = (p: V3): V3 => [p[0], p[1] + 0.006, p[2] + Math.sign(p[2]) * 0.006];
  if (corners.length === 4)
    m.face([at(corners[0], corners[1], shine), at(corners[0], corners[1], shine + 0.16), at(corners[3], corners[2], shine + 0.3), at(corners[3], corners[2], shine + 0.14)].map(lift), {
      color: SHINE,
    });
};

/** A cab: solid block, dark windows proud of it by a hair. Outline is the base then the roof. */
function cab(m: Mesh, base: [number, number, number, number], roof: [number, number, number, number], skin: Paint = paint) {
  const [x0, x1, y0, z0] = base,
    [r0, r1, y1, z1] = roof;
  m.loft(
    [
      [x0, y0, -z0],
      [x1, y0, -z0],
      [x1, y0, z0],
      [x0, y0, z0],
    ],
    [
      [r0, y1, -z1],
      [r1, y1, -z1],
      [r1, y1, z1],
      [r0, y1, z1],
    ],
    skin,
  );
  // Points on the cab's own faces, nudged outwards.
  const spot = (x: number, y: number, z: number): V3 => {
    const back = x0 + (r0 - x0) * y,
      front = x1 + (r1 - x1) * y;
    return [back + (front - back) * x, y0 + (y1 - y0) * y, (z0 + (z1 - z0) * y) * z];
  };
  const e = 0.012;
  const nudge = (p: V3, dx: number, dz: number): V3 => [p[0] + dx, p[1], p[2] + dz];
  glass(m, [spot(1, 0.12, 0.86), spot(1, 0.12, -0.86), spot(1, 0.86, -0.84), spot(1, 0.86, 0.84)].map((p) => nudge(p, e, 0)));
  glass(m, [spot(0, 0.2, -0.8), spot(0, 0.2, 0.8), spot(0, 0.84, 0.78), spot(0, 0.84, -0.78)].map((p) => nudge(p, -e, 0)));
  glass(m, [spot(0.12, 0.16, 1), spot(0.88, 0.16, 1), spot(0.86, 0.84, 1), spot(0.14, 0.84, 1)].map((p) => nudge(p, 0, e)));
  glass(m, [spot(0.88, 0.16, -1), spot(0.12, 0.16, -1), spot(0.14, 0.84, -1), spot(0.86, 0.84, -1)].map((p) => nudge(p, 0, -e)));
}

/** The number, on both doors and flat on the roof where the camera sees it. */
function numbers(m: Mesh, door: [x: number, y: number, z: number, size: number], roof: [x: number, y: number, size: number]) {
  const own: Paint = { sheet: 2 };
  const [x, y, z, s] = door;
  m.sign(
    [
      [x - s, y - s, z],
      [x + s, y - s, z],
      [x + s, y + s, z],
      [x - s, y + s, z],
    ],
    [0, 0, 1, 1],
    own,
  );
  m.sign(
    [
      [x + s, y - s, -z],
      [x - s, y - s, -z],
      [x - s, y + s, -z],
      [x + s, y + s, -z],
    ],
    [0, 0, 1, 1],
    own,
  );
  const [rx, ry, rs] = roof;
  // Reads the right way up from behind.
  m.sign(
    [
      [rx - rs, ry, -rs],
      [rx - rs, ry, rs],
      [rx + rs, ry, rs],
      [rx + rs, ry, -rs],
    ],
    [0, 0, 1, 1],
    own,
  );
}
function fenders(m: Mesh, y = 1.78, z = 1.02, skin: Paint = trim) {
  for (const x of [-WHEEL.x, WHEEL.x])
    for (const s of both) {
      const arch: [number, number][] = [
        [-0.98, y - 0.2],
        [-0.72, y + 0.12],
        [0.72, y + 0.12],
        [0.98, y - 0.2],
      ];
      for (let i = 0; i < 3; i++) {
        const [a, b] = [arch[i], arch[i + 1]];
        m.loft(
          [
            [x + a[0], a[1], s * (z - 0.16)],
            [x + a[0], a[1], s * (z + 0.2)],
            [x + a[0], a[1] + 0.08, s * (z + 0.2)],
            [x + a[0], a[1] + 0.08, s * (z - 0.16)],
          ],
          [
            [x + b[0], b[1], s * (z - 0.16)],
            [x + b[0], b[1], s * (z + 0.2)],
            [x + b[0], b[1] + 0.08, s * (z + 0.2)],
            [x + b[0], b[1] + 0.08, s * (z - 0.16)],
          ],
          skin,
        );
      }
    }
}
function nose(m: Mesh, x: number, y0: number, y1: number, z: number) {
  m.box(x - 0.04, y0, -z, x + 0.05, y1, z, dark);
  for (let i = 0; i < 4; i++) m.box(x + 0.02, y0 + ((i + 0.3) * (y1 - y0)) / 4, -z * 0.94, x + 0.08, y0 + ((i + 0.62) * (y1 - y0)) / 4, z * 0.94, chrome);
  for (const s of both) m.bar([x, (y0 + y1) / 2, s * (z + 0.14)], [x + 0.09, (y0 + y1) / 2, s * (z + 0.14)], 0.14, lamp, 8);
  m.box(x - 0.02, y0 - 0.24, -z - 0.24, x + 0.18, y0 - 0.06, z + 0.24, chrome, { x1: x + 0.12 });
}
function tail(m: Mesh, x: number, y: number, z: number) {
  for (const s of both) m.box(x - 0.05, y - 0.13, s * z - 0.11, x + 0.02, y + 0.13, s * z + 0.11, brake);
  m.box(x - 0.14, y - 0.4, -z - 0.1, x + 0.04, y - 0.24, z + 0.1, chrome);
}
function stacks(m: Mesh, x: number, y0: number, y1: number, z: number) {
  for (const s of both) {
    m.bar([x, y0, s * z], [x, y1, s * z], 0.075, chrome, 7);
    m.bar([x, y1, s * z], [x - 0.12, y1 + 0.16, s * z], 0.075, dark, 7, 0.08);
  }
}
function lightbar(m: Mesh, x: number, y: number, z: number) {
  for (const s of both) m.bar([x, y - 0.95, s * z], [x, y, s * (z - 0.1)], 0.055, steel, 5);
  m.bar([x, y, -z + 0.08], [x, y, z - 0.08], 0.055, steel, 5);
  for (let i = -1; i <= 1; i++) m.box(x + 0.02, y + 0.03, i * 0.46 - 0.15, x + 0.16, y + 0.25, i * 0.46 + 0.15, { color: '#ffd25a', glow: 0.85 });
}

const shells: Record<Body, (m: Mesh) => void> = {
  // Square-shouldered pickup with a scoop and a stripe.
  pickup(m) {
    m.box(-2.3, 1.36, -0.98, 2.24, 1.8, 0.98, paint, { x0: -2.36, x1: 2.32, z: 0.02 });
    m.box(0.92, 1.8, -0.94, 2.3, 2.02, 0.94, paint, { x0: 0.86, x1: 2.2, z: 0.06 });
    m.box(1.05, 2.02, -0.24, 1.75, 2.16, 0.24, dark, { x1: 1.55, z: 0.03 });
    cab(m, [-0.78, 0.98, 1.8, 0.95], [-0.6, 0.38, 2.6, 0.76]);
    // Bed: floor, sides, tailgate.
    for (const s of both) m.box(-2.36, 1.8, s * 0.9 - 0.07, -0.78, 2.1, s * 0.9 + 0.07, paint);
    m.box(-2.38, 1.8, -0.9, -2.26, 2.1, 0.9, low);
    m.box(-2.26, 1.79, -0.84, -0.78, 1.83, 0.84, dark);
    for (const s of both) {
      m.box(-2.4, 1.52, s * 0.985 - 0.02, 2.3, 1.62, s * 0.985 + 0.02, trim);
      m.box(0.9, 2.015, s * 0.46 - 0.13, 2.18, 2.05, s * 0.46 + 0.13, trim, { x0: 0.94 });
    }
    fenders(m);
    nose(m, 2.3, 1.5, 1.92, 0.62);
    tail(m, -2.36, 1.92, 0.8);
    stacks(m, -0.98, 1.8, 2.86, 0.72);
    lightbar(m, -1.05, 2.72, 0.8);
    numbers(m, [0.1, 1.72, 1.02, 0.36], [-0.1, 2.62, 0.4]);
  },
  // Ma Haystack's old farm truck: round shoulders, slatted sides, a full load.
  hayrick(m) {
    m.box(-0.9, 1.36, -0.94, 2.1, 1.86, 0.94, paint, { z: 0.06 });
    m.bar([0.8, 1.86, 0], [2.3, 1.78, 0], 0.62, paint, 10, 0.5);
    for (const s of both) m.bar([0.72, 1.72, s * 0.84], [2.05, 1.62, s * 0.84], 0.32, trim, 8, 0.24);
    cab(m, [-0.86, 0.72, 1.84, 0.9], [-0.76, 0.4, 2.66, 0.74]);
    m.box(-0.9, 2.66, -0.8, 0.56, 2.74, 0.8, trim, { x0: -0.8, x1: 0.4, z: 0.1 });
    m.box(-2.5, 1.4, -1.02, -0.92, 1.62, 1.02, { color: '#8a5a34' });
    const straw = ['#e9c25a', '#dcae45', '#f0cf70', '#cf9f3c'];
    const bales: [number, number, number][] = [
      [-2.05, 1.62, -0.5],
      [-2.05, 1.62, 0.5],
      [-1.28, 1.62, -0.5],
      [-1.28, 1.62, 0.5],
      [-1.68, 2.14, -0.42],
      [-1.62, 2.14, 0.45],
      [-1.66, 2.66, 0.05],
    ];
    bales.forEach(([x, y, z], i) =>
      m.place(
        (t) => turn(move(t, x, y, z), 'y', (i % 3) * 0.12 - 0.12),
        () => {
          m.box(-0.36, 0, -0.46, 0.36, 0.5, 0.46, { color: straw[i % 4] }, { z: 0.03 });
          for (const s of both) m.box(-0.375, 0, s * 0.2 - 0.025, 0.375, 0.51, s * 0.2 + 0.025, { color: '#a8412a' });
        },
      ),
    );
    for (const s of both)
      for (const y of [1.74, 2.02]) m.box(-2.52, y, s * 1.04 - 0.035, -0.94, y + 0.15, s * 1.04 + 0.035, { color: '#a9713f' });
    for (const s of both) for (const x of [-2.4, -1.7, -1.02]) m.box(x - 0.05, 1.5, s * 1.09 - 0.03, x + 0.05, 2.26, s * 1.09 + 0.03, { color: '#7a4d2b' });
    nose(m, 2.24, 1.5, 1.94, 0.36);
    tail(m, -2.52, 1.52, 0.8);
    numbers(m, [-0.06, 1.66, 0.96, 0.32], [-0.16, 2.755, 0.38]);
    stacks(m, 0.82, 1.9, 2.86, 0.7);
  },
  // Captain Brine's chip van: a tall box, a striped awning and the catch of the day.
  chipvan(m) {
    m.box(-2.25, 1.36, -1, 2.2, 1.84, 1, paint, { x1: 2.24, z: 0.02 });
    m.box(-2.2, 1.84, -0.98, 0.7, 2.74, 0.98, trim, { x0: -2.12, x1: 0.62, z: 0.06 });
    cab(m, [0.62, 1.94, 1.84, 0.96], [0.62, 1.3, 2.66, 0.84]);
    m.box(1.3, 1.84, -0.9, 2.24, 1.98, 0.9, paint, { x1: 2.14, z: 0.05 });
    // Serving hatch and awning, both sides.
    for (const s of both) {
      m.box(-1.7, 2.06, s * 0.99 - 0.03, 0.1, 2.5, s * 0.99 + 0.03, dark);
      for (let i = 0; i < 6; i++)
        m.loft(
          [
            [-1.8 + i * 0.34, 2.58, s * 0.96],
            [-1.46 + i * 0.34, 2.58, s * 0.96],
            [-1.46 + i * 0.34, 2.5, s * 0.96],
            [-1.8 + i * 0.34, 2.5, s * 0.96],
          ],
          [
            [-1.8 + i * 0.34, 2.38, s * 1.36],
            [-1.46 + i * 0.34, 2.38, s * 1.36],
            [-1.46 + i * 0.34, 2.32, s * 1.36],
            [-1.8 + i * 0.34, 2.32, s * 1.36],
          ],
          i % 2 ? { color: '#fff4dc' } : { color: '#d8452a' },
        );
      m.box(-2.3, 1.56, s * 1.005 - 0.02, 2.2, 1.66, s * 1.005 + 0.02, trim);
    }
    // The fish.
    const fish: Paint = { color: '#f08a4a' },
      belly: Paint = { color: '#ffd9a0' };
    m.place(
      (t) => turn(move(t, -0.72, 3.12, 0), 'z', 0.14),
      () => {
        m.bar([0, 0, 0], [1.05, 0.02, 0], 0.36, fish, 8, 0.1);
        m.bar([0, 0, 0], [-0.95, 0.02, 0], 0.36, fish, 8, 0.09);
        m.bar([-0.5, -0.14, 0], [0.6, -0.14, 0], 0.26, belly, 8, 0.12);
        m.loft(
          [
            [-0.9, -0.05, 0.05],
            [-0.9, -0.05, -0.05],
            [-0.9, 0.09, -0.05],
            [-0.9, 0.09, 0.05],
          ],
          [
            [-1.42, -0.36, 0.03],
            [-1.42, -0.36, -0.03],
            [-1.42, 0.46, -0.03],
            [-1.42, 0.46, 0.03],
          ],
          { color: '#c85a2a' },
        );
        m.loft(
          [
            [-0.45, 0.3, 0.04],
            [0.35, 0.3, 0.04],
            [0.35, 0.3, -0.04],
            [-0.45, 0.3, -0.04],
          ],
          [
            [-0.55, 0.62, 0.02],
            [-0.1, 0.62, 0.02],
            [-0.1, 0.62, -0.02],
            [-0.55, 0.62, -0.02],
          ],
          { color: '#c85a2a' },
        );
        for (const s of both) {
          m.bar([0.62, 0.1, s * 0.16], [0.62, 0.1, s * 0.27], 0.1, { color: '#fffdf2' }, 7);
          m.bar([0.64, 0.1, s * 0.25], [0.64, 0.1, s * 0.3], 0.055, dark, 6);
        }
      },
    );
    for (const x of [-1.2, -0.3]) m.bar([x, 2.7, 0], [x, 2.95, 0], 0.06, steel, 5);
    fenders(m, 1.72, 1.04, paint);
    nose(m, 2.24, 1.46, 1.8, 0.6);
    tail(m, -2.24, 1.86, 0.82);
    numbers(m, [1.1, 1.62, 1.03, 0.3], [-1.75, 2.76, 0.34]);
    stacks(m, 0.76, 1.9, 2.96, 0.98);
  },
  // Rosa Horn's bull: low roof, long bonnet, the biggest horns in three counties.
  longhorn(m) {
    m.box(-2.2, 1.36, -0.98, 2.3, 1.78, 0.98, paint, { x0: -2.32, x1: 2.4, z: 0.03 });
    m.box(0.3, 1.78, -0.94, 2.38, 2.06, 0.94, paint, { x0: 0.24, x1: 2.12, z: 0.12 });
    cab(m, [-1.3, 0.46, 1.78, 0.93], [-0.95, -0.02, 2.46, 0.7]);
    m.box(-2.32, 1.78, -0.94, -1.1, 1.98, 0.94, paint, { x0: -2.26, x1: -1.3, z: 0.12 });
    // Forelock, brow, horns and ring.
    m.box(1.5, 2.04, -0.42, 2.2, 2.26, 0.42, { color: '#4a1a12' }, { x0: 1.7, x1: 2.05, z: 0.12 });
    for (const s of both) {
      const horn = ['#cdb994', '#ead9b8', '#f6ecd6', '#3b2a20'];
      const way: V3[] = [
        [1.86, 2.14, s * 0.3],
        [1.88, 2.24, s * 0.92],
        [2.0, 2.44, s * 1.46],
        [2.2, 2.84, s * 1.72],
        [2.34, 3.12, s * 1.66],
      ];
      const thick = [0.19, 0.165, 0.13, 0.08, 0.01];
      for (let i = 0; i < 4; i++) m.bar(way[i], way[i + 1], thick[i], { color: horn[i] }, 7, thick[i + 1]);
      m.box(2.0, 1.84, s * 0.52 - 0.14, 2.32, 1.98, s * 0.52 + 0.14, { color: '#ffcf5a', glow: 0.8 }, { x1: 2.2 });
      m.box(-2.34, 1.5, s * 0.99 - 0.02, 2.36, 1.6, s * 0.99 + 0.02, trim);
      m.box(0.34, 2.045, s * 0.62 - 0.07, 2.0, 2.08, s * 0.62 + 0.07, trim, { x1: 1.9 });
    }
    const ring: V3[] = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return [2.5, 1.42 + Math.cos(a) * 0.17, Math.sin(a) * 0.17];
    });
    for (let i = 0; i < 8; i++) m.bar(ring[i], ring[i + 1], 0.04, { color: '#f0b93a' }, 4);
    m.bar([-2.3, 1.9, 0], [-2.72, 2.5, 0], 0.05, { color: '#4a1a12' }, 5);
    m.bar([-2.7, 2.46, 0], [-2.86, 2.1, 0], 0.13, { color: '#4a1a12' }, 6, 0.03);
    fenders(m, 1.76, 1.02, paint);
    nose(m, 2.38, 1.46, 1.8, 0.5);
    tail(m, -2.32, 1.86, 0.78);
    stacks(m, -1.5, 1.8, 2.66, 0.84);
    numbers(m, [-0.42, 1.6, 1.02, 0.34], [-0.48, 2.475, 0.36]);
  },
  // The Duchess's town car: black lacquer, gold rails, and yes, a crown.
  regent(m) {
    m.box(-2.4, 1.36, -0.96, 2.4, 1.86, 0.96, paint, { x0: -2.46, x1: 2.42, z: 0.03 });
    m.box(0.95, 1.86, -0.8, 2.42, 2.12, 0.8, paint, { x0: 0.9, x1: 2.36, z: 0.14 });
    cab(m, [-1.5, 0.95, 1.86, 0.93], [-1.3, 0.55, 2.66, 0.8]);
    m.box(-2.46, 1.86, -0.86, -1.4, 2.06, 0.86, paint, { x0: -2.36, x1: -1.5, z: 0.12 });
    for (const s of both) {
      m.box(-2.46, 1.78, s * 0.965 - 0.03, 2.42, 1.86, s * 0.965 + 0.03, trim);
      m.box(-1.36, 2.62, s * 0.8 - 0.04, 0.58, 2.7, s * 0.8 + 0.04, trim);
      m.box(-0.38, 1.9, s * 0.95 - 0.03, -0.3, 2.64, s * 0.86 + 0.03, trim);
      // Little flags on the wings.
      m.bar([2.1, 2.0, s * 0.78], [2.1, 2.62, s * 0.78], 0.025, chrome, 4);
      m.box(1.68, 2.36, s * 0.78 - 0.012, 2.09, 2.6, s * 0.78 + 0.012, { color: '#c8371f' }, { x0: 1.74 });
    }
    // Tall radiator.
    m.box(2.34, 1.44, -0.46, 2.5, 2.24, 0.46, trim, { z: 0.06 });
    for (let i = 0; i < 6; i++) m.box(2.48, 1.5, -0.36 + i * 0.13, 2.53, 2.12, -0.28 + i * 0.13, dark);
    for (const s of both) m.bar([2.4, 1.78, s * 0.72], [2.56, 1.78, s * 0.72], 0.19, lamp, 9);
    m.box(2.36, 1.2, -1.12, 2.62, 1.38, 1.12, trim, { x1: 2.54 });
    // Crown: a band, points and red balls.
    const cx = -1.02,
      cy = 2.68;
    m.bar([cx, cy, 0], [cx, cy + 0.2, 0], 0.46, trim, 10, 0.5, [false, true]);
    m.bar([cx, cy + 0.1, 0], [cx, cy + 0.34, 0], 0.36, { color: '#a02a3a' }, 10, 0.24);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const at: V3 = [cx + Math.cos(a) * 0.44, cy + 0.18, Math.sin(a) * 0.44];
      const tip: V3 = [cx + Math.cos(a) * 0.52, cy + 0.54, Math.sin(a) * 0.52];
      m.bar(at, tip, 0.14, trim, 5, 0.03);
      m.bar([tip[0], tip[1] - 0.02, tip[2]], [tip[0], tip[1] + 0.12, tip[2]], 0.07, { color: '#e2473a' }, 6, 0.05);
    }
    fenders(m, 1.74, 1.0, paint);
    tail(m, -2.46, 1.94, 0.76);
    stacks(m, -1.72, 1.9, 2.5, 0.82);
    numbers(m, [-1.0, 1.58, 0.99, 0.27], [0.02, 2.68, 0.36]);
  },
};

const built = new Map<Body, Mesh>();
export function truckMesh(body: Body): Mesh {
  let mesh = built.get(body);
  if (!mesh) {
    built.set(body, (mesh = new Mesh()));
    running(mesh);
    shells[body](mesh);
  }
  return mesh;
}

export const carColors = ['#7f9db0', '#c9b458', '#b06a52', '#8fa06c', '#cfc8b8', '#a0708a'];
/** Two bones a car, shell then cabin, so the roof goes further down than the doors. */
export function carMesh(count: number): Mesh {
  const m = new Mesh();
  for (let i = 0; i < count; i++) {
    const color = carColors[i % carColors.length];
    m.bone = i * 2;
    m.box(-2, 0.3, -0.88, 2, 0.86, 0.88, { color }, { x0: -1.94, x1: 1.96, z: 0.05 });
    m.box(-2.08, 0.32, -0.8, -1.9, 0.5, 0.8, chrome);
    m.box(1.9, 0.32, -0.8, 2.1, 0.5, 0.8, chrome);
    for (const s of both) {
      m.box(1.94, 0.6, s * 0.62 - 0.14, 2.02, 0.76, s * 0.62 + 0.14, { color: '#f7efd2' });
      m.box(-2.01, 0.6, s * 0.62 - 0.14, -1.94, 0.76, s * 0.62 + 0.14, { color: '#b2382a' });
      for (const x of [-1.25, 1.25]) m.bar([x, 0.32, s * 0.72], [x, 0.32, s * 0.92], 0.32, dark, 9);
    }
    // A spray-painted cross says who it's for.
    for (const a of [-0.6, 0.6])
      m.place(
        (t) => turn(move(t, 1.36, 0.868, 0), 'y', a),
        () => m.box(-0.42, 0, -0.06, 0.42, 0.01, 0.06, { color: '#f5efe0' }),
      );
    m.bone = i * 2 + 1;
    cab(m, [-1.35, 0.95, 0.84, 0.82], [-0.95, 0.35, 1.36, 0.66], { color });
  }
  return m;
}

/** One bone each: barrels, the wrecking ball on its chain and the rolling tyre. */
export function hazardMesh(kinds: string[]): Mesh {
  const m = new Mesh();
  kinds.forEach((kind, i) => {
    m.bone = i;
    if (kind === 'barrel') {
      m.bar([0, 0, 0], [0, 1.7, 0], 0.82, { color: '#c8321c' }, 10);
      for (const y of [0.2, 0.78, 1.42]) m.bar([0, y, 0], [0, y + 0.14, 0], 0.87, { color: '#f6c52e' }, 10);
      m.bar([0, 1.7, 0], [0, 1.82, 0], 0.3, dark, 8);
    } else if (kind === 'ball') {
      // The ball at the origin, its chain going up to the beam.
      const iron = { color: '#2b2b30' };
      for (const [y, r] of [[-1.7, 0.7], [-1.2, 1.45], [-0.5, 1.85], [0.5, 1.85], [1.2, 1.45]] as const) {
        const next = { '-1.7': [-1.2, 1.45], '-1.2': [-0.5, 1.85], '-0.5': [0.5, 1.85], '0.5': [1.2, 1.45], '1.2': [1.7, 0.7] }[String(y) as '0.5']!;
        m.bar([0, y, 0], [0, next[0], 0], r, iron, 10, next[1]);
      }
      m.bar([0, -0.2, 0], [0, 0.2, 0], 1.9, { color: '#f6c52e' }, 10);
      m.bar([0, 1.6, 0], [0, 9.4, 0], 0.16, { color: '#8b8f94' }, 6);
    } else if (kind === 'roller') {
      // A tyre as tall as a truck, lying on its axle along x.
      m.bar([-1, 0, 0], [1, 0, 0], 1.75, { color: '#26221f' }, 14);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        m.bar([-1.05, Math.cos(a) * 1.72, Math.sin(a) * 1.72], [1.05, Math.cos(a) * 1.72, Math.sin(a) * 1.72], 0.22, { color: '#3d3733' }, 5);
      }
      m.bar([-1.12, 0, 0], [1.12, 0, 0], 0.8, { color: '#f0b429' }, 10);
      m.bar([-1.16, 0, 0], [1.16, 0, 0], 0.3, { color: '#c8371f' }, 8);
    }
  });
  return m;
}

/** One bone each: a nitro bottle or a bolt-shaped token, floating at waist height. */
export function pickupMesh(kinds: ('nitro' | 'cash')[]): Mesh {
  const m = new Mesh();
  kinds.forEach((kind, i) => {
    m.bone = i;
    if (kind === 'nitro') {
      const blue: Paint = { color: '#1e8fa8', glow: 0.25 };
      m.bar([0, -0.55, 0], [0, 0.42, 0], 0.36, blue, 10);
      m.bar([0, 0.42, 0], [0, 0.66, 0], 0.36, blue, 10, 0.14);
      m.bar([0, 0.62, 0], [0, 0.8, 0], 0.12, chrome, 7);
      m.bar([0, -0.12, 0], [0, 0.16, 0], 0.375, { color: '#fff4d8', glow: 0.35 }, 10);
      m.box(-0.22, 0.78, -0.05, 0.22, 0.88, 0.05, { color: '#d8452a', glow: 0.2 });
    } else {
      const gold: Paint = { color: '#f2b632', glow: 0.35 };
      m.bar([0, 0, -0.09], [0, 0, 0.09], 0.52, gold, 12);
      m.bar([0, 0, -0.12], [0, 0, 0.12], 0.4, { color: '#ffd873', glow: 0.35 }, 12);
      for (const s of both) {
        m.box(-0.07, -0.26, s * 0.13 - 0.02, 0.07, 0.26, s * 0.13 + 0.02, { color: '#9a5c14' });
      }
    }
  });
  return m;
}
