import { type Brush, cut, dots, glow, grain, line, oval, poly, wash } from '../ink';
import { deck, haze, type Land, slab, type View } from '../land';
import { clamp, type Plane } from '../road';
import { cloud } from './parts';

// An old causeway above the weather. Pale stone, thin air, and nothing at all underneath.
const billow =
  'M-220 900V30Q-206 -6 -170 -4Q-160 -40 -118 -36Q-96 -74 -48 -58Q-20 -92 26 -66Q64 -84 88 -44Q126 -56 144 -20Q188 -26 196 8Q216 10 220 30V900Z';
const foam =
  'M-206 8Q-196 -6 -170 -4Q-160 -40 -118 -36Q-96 -74 -48 -58Q-20 -92 26 -66Q64 -84 88 -44Q126 -56 144 -20Q188 -26 196 8Q172 -8 142 0Q120 -30 84 -18Q54 -56 20 -36Q-18 -60 -50 -30Q-92 -44 -112 -10Q-150 -14 -164 14Q-190 0 -206 8Z';
const isle = 'M-92 0Q-60 -14 0 -12Q66 -14 96 2L70 30L48 34L36 78L12 62L-4 112L-22 66L-44 74L-52 34L-76 30Z';
const tower =
  'M-34 0V-120L-42 -126V-150H-30V-138H-18V-150H-4V-134L10 -142V-150H22L30 -128L26 -90L34 -84V0ZM-10 -20V-52Q0 -66 10 -52V-20ZM-8 -84V-104Q0 -112 8 -104V-84Z';

function far(c: Brush, v: View) {
  const { half, t } = v,
    mid = -v.pan * 0.2;
  c.fillStyle = wash(c, -v.top, 300, '#3c6f96', '#6fa6b8', '#c4ddcf', '#fff0cf');
  c.fillRect(-half, -v.top, half * 2, 330 + v.top);
  const sun = mid - 70;
  glow(c, sun, 128, 170, '#fffbe6');
  oval(c, '#fffef2', sun, 128, 27);
  for (let i = Math.floor((t * 0.5 - half - 180) / 230); i < (t * 0.5 + half + 180) / 230; i++) {
    cloud(c, i * 230 - t * 0.5, 40 + 90 * grain(i + 6), 0.32 + 0.35 * grain(i), i % 2 ? 1 : -1, '#d2e4df', '#fffaeb');
  }
  // Islands of the old city still hang in the air.
  for (let i = -Math.ceil(half / 190); i <= half / 190; i++) {
    const g = grain(i + 21),
      x = i * 190 + mid * 1.2 + (g - 0.5) * 60,
      y = 196 + 62 * grain(i + 4) + 5 * Math.sin(t / 19 + i * 2);
    if (Math.abs(x) < 58) continue;
    c.save();
    c.translate(x, y);
    c.scale((i % 2 ? 1 : -1) * (0.55 + 0.5 * g), 0.55 + 0.5 * g);
    cut(c, '#8fa9ae', isle);
    cut(c, '#c9cbb8', 'M-92 0Q-60 -14 0 -12Q-30 6 -36 60L-44 74L-52 34L-76 30Z');
    c.save();
    c.translate(-22, -8);
    c.scale(0.86, 0.9);
    cut(c, '#8fa9ae', tower);
    cut(c, '#efe4c4', 'M-34 0V-120L-42 -126V-150H-30V-138H-18V-120L-14 0Z');
    c.restore();
    cut(c, '#7fa583', 'M-94 0Q-60 -18 0 -15Q66 -18 98 2Q70 8 58 2Q40 14 26 2Q0 10 -14 0Q-44 14 -58 2Q-80 10 -94 0Z');
    c.restore();
  }
  // A broken aqueduct on the skyline.
  for (let i = -Math.ceil(half / 118); i <= half / 118; i++) {
    if (grain(i + 33) < 0.34) continue;
    c.save();
    c.translate(i * 118 + mid * 1.6, 306);
    cut(c, '#a9bfba', 'M-60 40V-62H58V-48L62 -44V40H40V-6Q34 -36 0 -36Q-34 -36 -40 -6V40Z');
    cut(c, '#ece3c6', 'M-60 -62H58V-52H-60ZM-60 -52H-46V40H-60Z');
    c.restore();
  }
  c.fillStyle = wash(c, 292, 800, '#fff4d8', '#c3dcd8', '#7fa9b8', '#4c7c98', '#35607f');
  c.fillRect(-half, 304, half * 2, 498 + v.bottom);
  for (let layer = 0; layer < 3; layer++) {
    const step = [130, 170, 250][layer]!,
      run = t * [0.9, 2, 4.4][layer]!;
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-run / step); i < (half + 260 - run) / step; i++) {
        const r = i * step + run,
          k = Math.min(1, r / 260),
          n = i * 3 + side,
          s = [0.5, 0.75, 1.15][layer]! * (0.5 + 0.7 * k);
        c.save();
        c.globalAlpha = Math.min(1, r / step);
        c.translate(side * (r + 10) - v.pan * 0.4, [322, 392, 520][layer]! + k * [30, 80, 150][layer]! + 20 * grain(n));
        c.scale(n % 2 ? s : -s, s);
        cut(c, haze(['#dbe7dc', '#a9c8cd', '#6f9fb4'][layer]!, '#fff4d8', 1 - k), billow);
        cut(c, haze(['#fffdf0', '#e6eee2', '#b4d2d6'][layer]!, '#fffdf0', 1 - k), foam);
        c.restore();
      }
    }
  }
  c.globalAlpha = 1;
}

const column = 'M-44 900V-20H-52V-52H-40V-300L-26 -322L-12 -306L6 -330L18 -300L40 -286V-52H52V-20H44V900Z';
function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const edge = v.lane * deck,
    g = grain(i * 3 + side),
    kind = Math.abs(i + (side > 0 ? 1 : 0)) % 3;
  const x = p.x + side * p.k * (edge + [92, 330, 150][kind]! + 110 * g);
  if (Math.abs(x) > v.half + 260 * p.k) return;
  c.save();
  c.translate(x, p.y);
  c.scale(p.k * -side, p.k);
  if (kind === 1) {
    // One pier of a vanished bridge.
    cut(c, '#4e5f70', 'M-150 1400V-60L-170 -70V-110L-130 -120V-330Q-120 -460 0 -500L40 -640L70 -560L130 -600L150 -480L190 -470V-420L150 -410V1400Z');
    cut(c, '#c9bfa6', 'M-150 1400V-60L-170 -70V-110L-130 -120V-330Q-120 -460 0 -500L40 -640L50 -470Q-20 -420 -30 -300V1400Z');
    cut(c, '#f7ebcd', 'M-150 1400V-60L-170 -70V-110L-130 -120V-330Q-120 -460 0 -500L40 -640L38 -500Q-80 -450 -94 -320V-110L-126 -96L-110 -60V1400Z');
    cut(c, '#8c8577', 'M-130 -20H-20V-10H-130ZM-100 90H0V100H-100ZM-130 210H-30V220H-130ZM-60 -210H20V-200H-60Z');
    cut(c, '#6f9a6a', 'M-134 -330Q-90 -300 -100 -200Q-116 -240 -132 -230ZM30 -600Q90 -520 60 -420Q50 -500 30 -520Z');
  } else if (kind === 0) {
    c.scale(0.8, 0.8);
    cut(c, '#4e5f70', column);
    cut(c, '#cfc4a8', 'M-44 900V-20H-52V-52H-40V-300L-26 -322L-12 -306L6 -330L8 900Z');
    cut(c, '#f7ebcd', 'M-44 900V-20H-52V-52H-40V-300L-26 -322L-20 -300V-52H-30V-20H-24V900Z');
    cut(c, '#8c8577', 'M-6 -290H0V-56H-6ZM16 -286H22V-56H16ZM-6 -10H0V800H-6ZM16 -10H22V800H16Z');
    cut(c, '#6f9a6a', 'M-54 -52H54V-40Q40 -20 30 -40Q14 -6 0 -40Q-20 -10 -30 -40Q-46 -22 -54 -40Z');
  } else {
    // A drifting piece of the road, with a tree still on it.
    c.translate(0, 40 + 16 * Math.sin(v.t / 13 + i));
    cut(c, '#4e5f70', isle);
    cut(c, '#cfc4a8', 'M-92 0Q-60 -14 0 -12Q-24 10 -34 60L-44 74L-52 34L-76 30Z');
    cut(c, '#5b4a48', 'M-8 -6L-4 -70L-24 -100L0 -84L16 -112L8 -66L14 -6Z');
    cut(c, '#5d8f68', 'M-50 -84Q-60 -124 -20 -128Q4 -160 36 -132Q66 -120 50 -86Q20 -66 0 -80Q-28 -64 -50 -84Z');
    cut(c, '#b9d188', 'M-46 -92Q-52 -122 -18 -124Q4 -152 28 -134Q0 -132 -6 -112Q-32 -116 -46 -92Z');
    cut(c, '#8fb574', 'M-94 0Q-60 -18 0 -15Q66 -18 98 2Q70 10 58 2Q40 16 26 2Q0 12 -14 0Q-44 16 -58 2Q-80 12 -94 0Z');
  }
  c.restore();
}

const tones = ['#d8ccb2', '#d2c6ac', '#dcd1b8', '#d5c9af', '#cfc3a9'];
export const crumble: Land = {
  far,
  prop,
  every: 7,
  streak: '#fffbe8c9',
  shade: ['#24364a00', '#24364a4d'],
  slab(c, s) {
    const { a, b, n, bare } = s,
      h = a.y - b.y;
    const l = bare === -1 ? -0.5 : -deck,
      r = bare === 1 ? 0.5 : deck;
    poly(c, '#5b5a60', b.x + l * b.lane, b.y, b.x + r * b.lane, b.y, a.x + r * a.lane, a.y + 26 * a.k, a.x + l * a.lane, a.y + 26 * a.k);
    slab(c, tones[Math.floor(grain(n) * 5)]!, s, l, r);
    if (h < 1.6) return;
    slab(c, '#a59a86', s, l, r, 0, 0.05);
    if (h < 3) return;
    // Flagstones: every other course is laid half a stone across.
    for (let j = 0; j < 7; j++) {
      const u = -1.5 + j * 0.5 + (n % 2 ? 0.25 : 0);
      if (u <= l || u >= r - 0.02) continue;
      const g = grain(n * 5 + j);
      if (h > 6 && g > 0.56) slab(c, g > 0.8 ? '#e9dfc7' : '#c3b69c', s, u, Math.min(r, u + 0.5), 0.05, 1);
      slab(c, '#a59a86', s, u - 0.007, u + 0.007, 0.05, 1);
    }
    if (h < 7) return;
    for (let j = 0; j < 2; j++) {
      const u = (grain(n * 9 + j) - 0.5) * 2.6;
      if (u < l + 0.1 || u > r - 0.3) continue;
      const x = a.x + u * a.lane,
        w = 26 * a.k;
      if (j) line(c, '#8a8174', 1.8 * a.k, x, a.y - h * 0.8, x + w * 0.5, a.y - h * 0.55, x + w * 0.3, a.y - h * 0.4, x + w, a.y - h * 0.16);
      else if (n % 3 === 0) dots(c, '#93a875', [x, a.y - h * 0.12, w * 0.7, h * 0.12, x + w * 0.6, a.y - h * 0.16, w * 0.4, h * 0.1]);
    }
  },
  strips(c, run) {
    // Lanes are inlaid with a worn line of blue.
    c.fillStyle = '#5f92a3';
    c.beginPath();
    for (const { a, b, n, bare } of run) {
      if (n % 2) continue;
      for (const l of [-0.5, 0.5]) {
        if (bare && bare * 0.5 === l) continue;
        c.moveTo(a.x + (l - 0.024) * a.lane, a.y);
        c.lineTo(b.x + (l - 0.024) * b.lane, b.y);
        c.lineTo(b.x + (l + 0.024) * b.lane, b.y);
        c.lineTo(a.x + (l + 0.024) * a.lane, a.y);
      }
    }
    c.fill();
  },
  // What is left of a balustrade.
  trim(c, { a, b, n, bare }, edge) {
    if (bare === edge) return;
    const x = a.x + edge * 1.5 * a.lane,
      y = b.x + edge * 1.5 * b.lane;
    const whole = grain(Math.floor(n / 5) * 3 + edge) > 0.4;
    if (whole) {
      const w = 0.07;
      poly(c, '#5b5a60', x - w * a.lane, a.y - 44 * a.k, y - w * b.lane, b.y - 44 * b.k, y + w * b.lane, b.y - 44 * b.k, x + w * a.lane, a.y - 44 * a.k,
        x + w * a.lane, a.y - 34 * a.k, x - w * a.lane, a.y - 34 * a.k);
      poly(c, '#f3e8cb', x - w * a.lane, a.y - 46 * a.k, y - w * b.lane, b.y - 46 * b.k, y + w * b.lane, b.y - 46 * b.k, x + w * a.lane, a.y - 46 * a.k);
    }
    c.save();
    c.translate(x, a.y);
    c.scale(a.k, a.k);
    const m = ((n % 5) + 5) % 5;
    if (m === 0) {
      cut(c, '#5b5a60', whole ? 'M-16 4V-62H16V4Z' : 'M-16 4V-34L-6 -44L2 -30L16 -26V4Z');
      cut(c, '#e6dabd', whole ? 'M-13 2V-58H4V2Z' : 'M-13 2V-32L-6 -40L2 -28V2Z');
      if (whole) {
        oval(c, '#5b5a60', 0, -68, 14, 13);
        oval(c, '#f3e8cb', -2, -70, 10, 9);
      }
    } else if (whole) {
      cut(c, '#5b5a60', 'M-7 0Q-11 -14 -5 -24V-36H6V-24Q12 -14 7 0Z');
      cut(c, '#e6dabd', 'M-5 -1Q-8 -14 -3 -24V-35H1V-24V-1Z');
    } else if (m === 2) cut(c, '#cfc2a7', 'M-16 4L-12 -14L2 -18L14 -6L16 4Z', '#5b5a60', 3);
    c.restore();
  },
};
