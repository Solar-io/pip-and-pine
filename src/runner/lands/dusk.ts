import { type Brush, cut, dots, glow, grain, line, oval, poly, wash } from '../ink';
import { deck, haze, type Land, slab, strip, type View } from '../land';
import { clamp, type Plane } from '../road';

// A great low moon, bare old trees and a fallen giant for a road. Things watch from the dark.
const bare =
  'M-20 900L-12 60L-26 -20L-70 -76L-124 -92L-78 -96L-112 -148L-64 -100L-30 -66L-16 -90L-34 -160L-84 -214L-40 -186L-44 -236L-22 -176L-6 -120L4 -190L-8 -262L14 -206L36 -262L22 -180L16 -96L40 -130L52 -196L62 -140L110 -170L66 -112L30 -62L74 -76L118 -52L70 -58L28 -30L18 60L24 900Z';
const gnarled =
  'M-96 1500L-62 700L-74 300L-52 60L-96 24L-190 40L-104 -6L-56 -40L-72 -240L-60 -420L-120 -520L-240 -560L-330 -540L-250 -590L-300 -680L-190 -590L-110 -570L-60 -500L-40 -640L-90 -800L-20 -690L10 -900L30 -690L20 -540L60 -480L150 -560L170 -680L200 -580L320 -640L220 -540L120 -470L66 -380L58 -200L70 -30L150 6L230 0L150 34L62 60L80 320L66 700L110 1500Z';
const barkLit =
  'M-52 60L-56 -40L-72 -240L-60 -420L-120 -520L-240 -560L-330 -540L-250 -590L-110 -570L-60 -500L-38 -400L-48 -240L-30 -40L-34 120L-50 320L-40 700L-62 1500H-96L-62 700L-74 300ZM60 -480L150 -560L170 -680L178 -560L90 -462L40 -400Z';
const thicket =
  'M-200 700V60L-186 22L-170 40L-166 -4L-148 26L-132 -26L-118 18L-96 -10L-88 30L-66 -36L-48 10L-26 -18L-16 22L8 -44L22 8L44 -22L52 24L78 -30L92 14L114 -12L122 26L146 -34L156 20L178 -6L200 60V700Z';
const thicketLit =
  'M-166 -4L-148 26L-132 -26L-118 18L-96 -10L-94 12L-116 40L-132 4L-146 48L-160 26ZM-66 -36L-48 10L-26 -18L-22 6L-46 34L-64 -4ZM8 -44L22 8L44 -22L46 4L20 34L8 -12ZM78 -30L92 14L114 -12L114 10L90 38L78 0ZM146 -34L156 20L178 -6L180 16L154 44L146 0Z';
const cloak = 'M-34 30Q-46 -34 -24 -62L-28 -88L-10 -76Q0 -80 10 -76L28 -88L24 -62Q46 -34 34 30Q18 44 0 44Q-18 44 -34 30Z';

/** An owl at rest: only the eyes move. */
function perched(c: Brush, x: number, y: number, s: number, t: number, i: number) {
  const open = Math.sin(t * 0.24 + i * 1.7) > 0.94 ? 0.1 : 1;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  cut(c, '#0d1430', cloak);
  cut(c, '#3d4f7a', 'M-30 24Q-42 -30 -22 -58L-26 -82L-12 -72Q-28 -40 -20 34Z');
  dots(c, '#ffd84a', [-12, -48, 9, 9 * open, 12, -48, 9, 9 * open]);
  dots(c, '#0d1430', [-11 + 2 * Math.sin(t * 0.1), -48, 4, 4.6 * open, 13 + 2 * Math.sin(t * 0.1), -48, 4, 4.6 * open]);
  cut(c, '#f09a3c', 'M-4 -42H4L0 -32Z');
  c.restore();
}

function far(c: Brush, v: View) {
  const { half, t } = v,
    mid = -v.pan * 0.2;
  c.fillStyle = wash(c, -v.top, 330, '#0b1233', '#1d2f66', '#4b5f9a', '#b9a7b8', '#ffd9b0');
  c.fillRect(-half, -v.top, half * 2, 340 + v.top);
  const stars: number[] = [];
  for (let i = 0; i < half / 5; i++) stars.push((grain(i + 70) * 2 - 1) * half, -v.top + grain(-i - 9) * (200 + v.top), 0.6 + grain(i + 5) * 1.3, 0.6 + grain(i + 5) * 1.3);
  dots(c, '#fff3cfb0', stars);
  const x = mid + 26,
    y = 196;
  glow(c, x, y, 230, '#ffe9b8');
  oval(c, '#ffe9b84d', x, y, 116);
  oval(c, '#fff3cf', x, y, 98);
  dots(c, '#efd8ac', [x - 36, y - 30, 22, 17, x + 30, y - 48, 13, 10, x + 44, y + 14, 25, 20, x - 20, y + 36, 15, 11, x - 58, y + 14, 9, 8]);
  dots(c, '#fff9e2', [x - 39, y - 33, 17, 12, x + 40, y + 10, 19, 14]);
  // Long thin clouds cross the moon.
  for (let i = Math.floor((t * 0.3 - half - 260) / 210); i < (t * 0.3 + half + 260) / 210; i++) {
    const cx = i * 210 - t * 0.3,
      cy = 110 + 130 * grain(i),
      w = 90 + 90 * grain(i + 3);
    c.fillStyle = i % 2 ? '#7d86b3c0' : '#5a6ba3b0';
    c.beginPath();
    c.moveTo(cx - w, cy);
    c.quadraticCurveTo(cx - w * 0.2, cy - 17, cx + w * 0.2, cy - 6);
    c.quadraticCurveTo(cx + w * 0.6, cy - 12, cx + w, cy + 2);
    c.quadraticCurveTo(cx, cy + 12, cx - w, cy);
    c.fill();
  }
  // Something wide crosses the moon now and then.
  const u = ((t * 0.021) % 1.6) - 0.3,
    flap = Math.sin(t * 0.55) * 9;
  c.fillStyle = '#1c2750';
  c.beginPath();
  const ox = x - 190 + u * 380,
    oy = y - 40 + 30 * Math.sin(u * 5);
  c.moveTo(ox - 44, oy - 8 - flap);
  c.quadraticCurveTo(ox - 20, oy - 14, ox - 7, oy - 4);
  c.lineTo(ox - 6, oy - 12);
  c.lineTo(ox, oy - 8);
  c.lineTo(ox + 6, oy - 12);
  c.lineTo(ox + 7, oy - 4);
  c.quadraticCurveTo(ox + 20, oy - 14, ox + 44, oy - 8 - flap);
  c.quadraticCurveTo(ox + 22, oy + 8, ox, oy + 12);
  c.quadraticCurveTo(ox - 22, oy + 8, ox - 44, oy - 8 - flap);
  c.fill();
  // Hills, then woods in three depths of moonlit mist.
  c.fillStyle = '#6d76a6';
  c.beginPath();
  c.moveTo(-half, 330);
  for (let q = -half; q <= half + 24; q += 24) c.lineTo(q, 282 - 20 * Math.sin((q - mid) / 88) - 13 * Math.sin((q - mid) / 31));
  c.lineTo(half, 330);
  c.fill();
  c.fillStyle = wash(c, 304, 800, '#4a5a92', '#26356b', '#121b42', '#0a1029');
  c.fillRect(-half, 306, half * 2, 496 + v.bottom);
  for (let layer = 0; layer < 2; layer++) {
    const step = layer ? 104 : 58,
      run = t * (layer ? 3.2 : 1.1);
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-run / step); i < (half + 190 - run) / step; i++) {
        const r = i * step + run,
          k = Math.min(1, r / 220),
          n = i * 3 + side,
          h = (layer ? 0.95 : 0.5) * (0.45 + 0.7 * k) * (0.85 + 0.4 * grain(n));
        c.save();
        c.globalAlpha = Math.min(1, r / step);
        c.translate(side * (r + 18) - v.pan * 0.5, (layer ? 396 : 336) + k * 70);
        c.scale(n % 2 ? h : -h, h);
        cut(c, haze('#141d47', '#54639b', clamp((layer ? 0.4 : 0.95) - 0.4 * k)), bare);
        c.restore();
      }
    }
    c.fillStyle = wash(c, 270 + layer * 70, 400 + layer * 120, '#a9b4d800', '#a9b4d855', '#a9b4d800');
    c.fillRect(-half, 270 + layer * 70, half * 2, 130 + layer * 50);
  }
  // Undergrowth hides where the trunks go.
  for (let layer = 0; layer < 3; layer++) {
    const step = [120, 170, 240][layer]!,
      run = t * [1.4, 2.6, 4.6][layer]!;
    for (const side of [-1, 1]) {
      for (let i = Math.ceil(-run / step); i < (half + 240 - run) / step; i++) {
        const r = i * step + run,
          k = Math.min(1, r / 240),
          n = i * 3 + side,
          h = [0.6, 0.9, 1.35][layer]! * (0.5 + 0.7 * k);
        c.save();
        c.globalAlpha = Math.min(1, r / step);
        c.translate(side * (r + 20) - v.pan * 0.45, [364, 432, 560][layer]! + k * [40, 90, 130][layer]!);
        c.scale(n % 2 ? h : -h, h);
        cut(c, haze(['#2b3a72', '#1c2857', '#111a3f'][layer]!, '#5d6ba3', 1 - k), thicket);
        cut(c, haze(['#5467a0', '#3f5490', '#2f4379'][layer]!, '#8391c0', 1 - k), thicketLit);
        c.restore();
      }
    }
  }
  c.globalAlpha = 1;
  // Pairs of eyes, blinking out of step.
  const eyes: number[] = [];
  for (let i = 0; i < half / 34; i++) {
    const ex = (i % 2 ? 1 : -1) * (90 + grain(i + 40) * (half - 80)),
      ey = 372 + grain(i + 60) * 250,
      s = 2 + 2.6 * grain(i);
    if (Math.sin(t * 0.13 + i * 2.1) < -0.55) continue;
    eyes.push(ex - s * 1.7, ey, s, s, ex + s * 1.7, ey, s, s);
  }
  if (eyes.length) dots(c, '#ffd84a', eyes);
}

function shroom(c: Brush, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  cut(c, '#cfeee2', 'M-5 2L-3 -22H4L6 2Z', '#10203c', 3);
  cut(c, '#2bb7a6', 'M-22 -20Q-20 -44 0 -44Q21 -44 23 -20Q0 -12 -22 -20Z', '#10203c', 4);
  cut(c, '#a5ffe0', 'M-18 -24Q-14 -40 0 -40Q-8 -34 -8 -24ZM6 -34h7v6h-7Z');
  c.restore();
}

function prop(c: Brush, v: View, p: Plane, side: number, i: number) {
  const edge = v.lane * deck,
    g = grain(i * 3 + side),
    close = (i + (side > 0 ? 1 : 0)) % 2 === 0;
  const x = p.x + side * p.k * (edge + (close ? 74 : 330) + 110 * g);
  if (Math.abs(x) > v.half + 330 * p.k) return;
  c.save();
  c.translate(x, p.y);
  c.scale(p.k * -side, p.k);
  if (close) {
    // A stump of rotten wood, alight with toadstools.
    cut(c, '#0a1029', 'M-60 900L-54 60L-74 4L-40 -34L-20 -14L4 -52L22 -16L52 -28L62 20L50 80L60 900Z');
    cut(c, '#33406f', 'M-60 900L-54 60L-74 4L-40 -34L-30 0L-36 70L-34 900Z');
    if (p.k > 0.2) glow(c, 4, -50, 90, '#46e0c0');
    shroom(c, -28, -26, 1);
    shroom(c, 24, -20, 1.35);
    shroom(c, 2, -46, 0.8);
  } else {
    cut(c, '#0b1130', gnarled);
    cut(c, '#3a4777', barkLit);
    cut(c, '#8fa3d6', 'M-250 -590L-110 -570L-60 -500L-38 -400L-56 -430L-74 -500L-120 -548ZM-56 -40L-72 -240L-62 -240L-44 -30L-50 60ZM-74 300L-52 60L-46 120L-64 310ZM170 -680L178 -560L90 -462L150 -560Z');
    cut(c, '#050817', 'M-20 -330Q-26 -372 2 -382Q32 -376 30 -326Q26 -290 4 -288Q-16 -294 -20 -330Z', '#3a4777', 6);
    perched(c, i % 3 ? 4 : -170, i % 3 ? -300 : -594, i % 3 ? 0.62 : 0.95, v.t, i);
  }
  c.restore();
}

export const dusk: Land = {
  far,
  prop,
  every: 7,
  streak: '#cfe2ffb0',
  shade: ['#0a102900', '#0a102966'],
  slab(c, s) {
    const { a, b, n } = s,
      h = a.y - b.y;
    // The trunk rounds away at both sides.
    poly(c, '#150f27', b.x - 1.66 * b.lane, b.y + 8 * b.k, b.x + 1.66 * b.lane, b.y + 8 * b.k, a.x + 1.66 * a.lane, a.y + 34 * a.k, a.x - 1.66 * a.lane, a.y + 34 * a.k);
    const g = n % 3;
    slab(c, ['#5b4a63', '#604e67', '#57465f'][g < 0 ? g + 3 : g]!, s, -deck, deck);
    if (h < 2) return;
    slab(c, '#41344f', s, -deck, -1.24);
    slab(c, '#41344f', s, 1.24, deck);
    if (h < 5) return;
    // Rings where a bough once grew.
    if (n % 7 === 3) {
      const x = a.x + (grain(n) - 0.5) * 2.2 * a.lane,
        y = (a.y + b.y) / 2;
      oval(c, '#362b45', x, y, 21 * a.k, h * 0.42);
      oval(c, '#7f6a80', x, y, 15 * a.k, h * 0.29);
      oval(c, '#362b45', x, y, 7 * a.k, h * 0.14);
    }
  },
  strips(c, run) {
    // Bark runs the length of the road: dark furrows, moonlit ridges.
    for (let j = 0; j < 9; j++) {
      const off = -1.22 + j * 0.305;
      if (Math.abs(Math.abs(off) - 0.5) < 0.1) continue;
      furrow(c, '#3a2e49', run, off, 0.05, j);
      furrow(c, '#93809a', run, off + 0.055, 0.016, j);
    }
    for (const l of [-0.5, 0.5]) {
      strip(c, '#2f2540', run, l, 0.05);
      strip(c, '#c3b4cc', run, l - 0.008, 0.018);
    }
    for (const edge of [-1, 1]) {
      furrow(c, '#1f5a57', run, edge * 1.5, 0.2, 20, 5);
      furrow(c, '#4fa58a', run, edge * 1.52, 0.13, 21, 10);
      furrow(c, '#b7ecc0', run, edge * 1.55, 0.035, 22, 12);
    }
  },
  trim(c, { a, n }, edge) {
    if (n % 4) return;
    const x = a.x + edge * 1.56 * a.lane;
    if (n % 8 === 0 && a.k > 0.22) glow(c, x, a.y - 30 * a.k, 58 * a.k, '#46e0c0');
    if (n % 8 === 0) {
      shroom(c, x, a.y - 4 * a.k, 1.25 * a.k);
      shroom(c, x + edge * 22 * a.k, a.y + 4 * a.k, 0.8 * a.k);
    } else {
      c.save();
      c.translate(x, a.y);
      c.scale(a.k * edge, a.k);
      cut(c, '#1f5a57', 'M-10 4Q-16 -30 -34 -42Q-10 -40 -2 -14Q0 -44 16 -58Q14 -30 10 -12Q22 -28 40 -28Q26 -16 16 6Z', '#10203c', 3);
      cut(c, '#6fc79c', 'M-6 2Q-10 -24 -26 -36Q-8 -28 0 -6Q2 -36 13 -48Q10 -24 6 2Z');
      c.restore();
    }
  },
};

type Run = Parameters<Land['strips']>[1];
/** A strip that wanders a little, the same way each time it is passed. */
function furrow(c: Brush, ink: string, run: Run, off: number, wide: number, j: number, up = 0) {
  c.fillStyle = ink;
  c.beginPath();
  const at = (n: number) => off + 0.05 * Math.sin(n * 0.9 + j * 2.3) + 0.03 * Math.sin(n * 0.37 + j);
  const w = (n: number) => wide * (0.55 + 0.45 * Math.sin(n * 0.71 + j * 1.3));
  const f = run[0]!;
  c.moveTo(f.b.x + (at(f.n + 1) - w(f.n + 1) / 2) * f.b.lane, f.b.y - up * f.b.k);
  for (const { a, n } of run) c.lineTo(a.x + (at(n) - w(n) / 2) * a.lane, a.y - up * a.k);
  for (let i = run.length - 1; i >= 0; i--) {
    const { a, n } = run[i]!;
    c.lineTo(a.x + (at(n) + w(n) / 2) * a.lane, a.y - up * a.k);
  }
  c.fill();
}
