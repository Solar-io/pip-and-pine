// Things that stand on the land. 100 units = 1 space, feet at (0,0). L is the light where it stands.
import { CREAM, EDGE } from './folk';
import { type Brush, cut, glow, grain, line, oval, poly } from './ink';
import { blend, type Light } from './seasons';

const lit = (c: Brush, sun: number, draw: () => void) => {
  c.save();
  if (sun > 0) c.scale(-1, 1);
  draw();
  c.restore();
};
const BLOOM = [
  [-44, -100],
  [-28, -126],
  [-8, -144],
  [14, -138],
  [34, -140],
  [52, -112],
  [40, -92],
  [18, -104],
  [-2, -92],
  [-22, -90],
  [-56, -86],
  [60, -90],
  [2, -120],
  [28, -74],
  [-12, -70],
  [-40, -72],
];
export function orchardTree(c: Brush, L: Light, seed = 1) {
  if (L.s > 2.45) return bareTree(c, L, seed);
  cut(c, L.trunk, 'M-10 0Q-5-30-11-50L-36-78-30-84-7-62-3-90 5-90 7-60 31-86 37-80 12-48Q6-26 12 0Z');
  cut(
    c,
    L.leafD,
    'M-64-76Q-80-92-68-108-72-130-50-135-44-158-17-152 2-172 25-156 52-160 58-137 80-128 72-106 82-88 60-77 46-58 23-67 2-54-18-67-46-58-64-76Z',
  );
  lit(c, L.sunX, () => {
    cut(
      c,
      L.leafM,
      'M-66-86Q-76-104-62-114-64-130-43-134-36-154-12-148 6-164 25-150 44-150 48-134 60-122 50-108 44-94 26-98 10-84-8-97-34-82-66-86Z',
    );
    cut(
      c,
      L.leafL,
      'M-58-110Q-62-128-44-130-38-148-18-144-16-131-28-126-30-113-44-116T-58-110ZM-6-142Q4-160 21-148 36-147 35-136 24-129 16-136 4-133-6-142ZM-20-104Q-10-118 3-111 13-104 6-97-8-92-20-104ZM30-116Q36-126 46-120 50-112 42-107 32-107 30-116ZM-54-94Q-46-100-38-95-42-88-54-94Z',
    );
  });
  const r = L.s < 0.6 ? 4.4 : 5.6;
  for (let i = 0; i < 16; i++) {
    const [x, y] = BLOOM[i];
    if (grain(seed + i) < 0.28) continue;
    oval(c, L.fruit, x + grain(seed * 3 + i) * 7, y, r);
  }
}
function bareTree(c: Brush, L: Light, seed: number) {
  cut(
    c,
    L.trunk,
    'M-10 0Q-5-34-11-56L-44-92-68-98-66-103-44-100-52-130-46-132-34-96-10-70-8-120-24-150-18-152-3-128 2-164 8-164 6-120 26-146 31-142 11-108 9-68 34-100 32-128 39-128 41-104 66-120 69-114 42-92 13-50Q6-26 12 0Z',
  );
  cut(
    c,
    L.leafL,
    'M-66-104-44-101-50-124-39-98-28-86-46-93ZM-7-122-22-148-4-126ZM7-124 27-146 11-112ZM36-102 34-126 41-106 66-119 40-95ZM-12-5Q0-12 14-5L18 1H-16Z',
  );
  // Paper lanterns where the apples were.
  for (const [x, y] of [
    [-46, -84],
    [36, -84],
    [-14, -104],
    [18, -118],
  ]) {
    if (grain(seed + x) < 0.35) continue;
    line(c, L.trunk, 2, x, y - 6, x, y + 4);
    glow(c, x, y + 12, 26, '#ffc45e99');
    oval(c, '#e2582f', x, y + 12, 8, 9);
    oval(c, '#ffd267', x, y + 12, 5, 8);
  }
}
export function pine(c: Brush, L: Light) {
  c.fillStyle = L.trunk;
  c.fillRect(-6, -20, 12, 20);
  cut(
    c,
    L.pineD,
    'M0-196-15-164-8-166-26-134-14-138-38-102-22-106-50-66-30-70-62-26-34-30-8-18 6-28 36-20 62-26 32-70 50-66 24-106 38-102 15-138 26-134 9-166 15-164Z',
  );
  lit(c, L.sunX, () => {
    cut(
      c,
      L.pineM,
      'M0-196-15-164-8-166-26-134-14-138-38-102-22-106-50-66-30-70-62-26-34-30-12-22-18-60-4-66-14-100-1-104-9-136 1-140-4-166Z',
    );
    cut(
      c,
      L.pineL,
      L.s > 2.3
        ? 'M0-196-15-164-4-170-1-160 8-172ZM-13-138-38-102-20-112-10-100 2-112 14-104 24-108 12-140 4-130-4-136ZM-23-104-50-66-28-78-12-62 4-76 18-66 34-74 23-104 10-92-4-98ZM-32-68-62-26-34-38-14-24 6-38 24-28 44-36 33-68 14-54-8-62Z'
        : 'M0-196-15-164-7-168ZM-14-138-38-102-23-108ZM-23-106-50-66-31-72ZM-31-70-62-26-36-33Z',
    );
  });
}
export function poplar(c: Brush, L: Light) {
  if (L.s > 2.4) return pine(c, L);
  const gold = L.s > 1.4;
  c.fillStyle = L.trunk;
  c.fillRect(-5, -34, 10, 34);
  cut(c, gold ? L.t('#b8651f') : L.t('#2f7a45'), 'M0-196Q-24-160-26-110-30-60-18-34-4-22 12-30 30-50 27-104 22-164 0-196Z');
  lit(c, L.sunX, () =>
    cut(c, gold ? L.t('#f2b13a') : L.t('#6db350'), 'M0-196Q-24-160-26-110-30-60-18-34-10-60-12-100-4-104-10-140 2-150 0-196Z'),
  );
}
export function bush(c: Brush, L: Light) {
  const snow = L.s > 2.45;
  cut(c, snow ? L.dark : L.pineM, 'M-36 0Q-46-14-32-24-26-44-6-38 8-52 22-36 40-32 36-14 42-4 34 0Z');
  lit(c, L.sunX, () =>
    cut(c, snow ? L.leafL : L.pineL, 'M-34-8Q-36-20-24-24-18-38-4-33 8-44 18-32 8-26 4-30-6-20-14-24-22-12-34-8Z'),
  );
}
export function flowers(c: Brush, L: Light, seed = 1) {
  const s = L.s;
  if (s > 2.4) {
    cut(c, L.leafL, 'M-30 0Q-22-14-8-10 4-20 16-9 28-10 32 0Z');
    return;
  }
  const inks =
    s < 0.6
      ? ['#ff6f7d', '#ffd24e', '#fff4ea', '#ff9ec0']
      : s < 1.5
        ? ['#fff7e0', '#ffcf3c', '#f2654a', '#fff7e0']
        : ['#ffb13b', '#e5612c', '#fbe08a', '#b9334a'];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 9 + grain(seed + i) * 6,
      y = -13 - grain(seed * 7 + i) * 15;
    line(c, L.pineM, 2.6, x, 0, x + 1, y);
    if (s < 0.6) tulip(c, L.t(inks[(i + (seed | 0)) % 4]), x, y);
    else {
      oval(c, L.t(inks[(i + (seed | 0)) % 4]), x, y, 5.6, 4.8);
      oval(c, L.t('#7a4a22'), x, y, 1.9);
    }
  }
}
const tulip = (c: Brush, ink: string, x: number, y: number) => {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - 5, y - 8);
  c.lineTo(x - 2.2, y - 5);
  c.lineTo(x, y - 9);
  c.lineTo(x + 2.4, y - 5);
  c.lineTo(x + 5, y - 8);
  c.quadraticCurveTo(x + 6, y + 2, x, y + 2.5);
  c.quadraticCurveTo(x - 6, y + 2, x - 5, y - 8);
  c.fill();
};
export function sunflower(c: Brush, L: Light, seed = 1) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 24,
      h = -58 - grain(seed + i) * 26;
    line(c, L.t('#3f8a34'), 5, x, 0, x + 2, h);
    oval(c, L.t('#4f9d3c'), x + 9, h * 0.45, 10, 4.5, -0.5);
    oval(c, L.t('#4f9d3c'), x - 8, h * 0.6, 10, 4.5, 0.5);
    for (let k = 0; k < 9; k++)
      oval(c, L.t(k % 2 ? '#ffc21f' : '#ffd95c'), x + 2 + Math.cos(k * 0.7) * 12, h + Math.sin(k * 0.7) * 12, 7, 4, k * 0.7);
    oval(c, L.t('#6b3a1c'), x + 2, h, 8.5);
  }
}
export function sheep(c: Brush, L: Light, seed = 1) {
  const e = L.t(EDGE);
  for (const x of [-15, -6, 8, 16]) line(c, e, 4.5, x, -12, x, 0);
  cut(c, L.t('#fff8e8'), 'M-26-18Q-32-32-19-36-12-48 0-41 14-48 20-36 31-30 25-18 18-8 4-11-12-6-26-18Z', e, 2.4);
  cut(c, L.t('#4b3a40'), 'M20-34Q30-42 39-32 41-22 34-18 24-18 20-34Z', e, 2);
  oval(c, '#fff', 32, -29, 1.7);
}
export function hay(c: Brush, L: Light) {
  cut(c, L.t('#d99b34'), 'M-34 0V-26Q-34-46 0-48 34-46 34-26V0Z', L.t('#6e3b22'), 3);
  cut(c, L.t('#ffd36a'), 'M-30-2V-26Q-28-42 0-44-14-34-14-2Z');
  cut(c, null, 'M-6-38V-4M8-40V-4M22-34V-4', L.t('#a96a24'), 3);
}
export function pumpkins(c: Brush, L: Light) {
  const one = (x: number, r: number) => {
    oval(c, L.t('#a93f16'), x, -r * 0.8, r * 1.25, r * 0.9);
    oval(c, L.t('#ef7a24'), x - r * 0.25, -r * 0.85, r * 0.9, r * 0.82);
    oval(c, L.t('#ffa840'), x - r * 0.45, -r * 0.95, r * 0.4, r * 0.62);
    line(c, L.t('#4e6b2a'), 5, x, -r * 1.6, x + 4, -r * 2.05);
  };
  one(18, 14);
  one(-16, 19);
  one(6, 10);
}
export function hive(c: Brush, L: Light) {
  cut(c, L.t('#8a5a33'), 'M-24-6H24V-13H-24ZM-19 0H-13V-8H-19ZM13 0H19V-8H13Z');
  cut(c, L.t('#f5c04a'), 'M-20-13Q-26-28-17-36-14-52 0-54 14-52 17-36 26-28 20-13Z', L.t('#7a4a22'), 2.6);
  cut(c, null, 'M-19-26Q0-20 20-26M-16-38Q0-33 16-38', L.t('#b07a24'), 2.6);
  oval(c, L.t('#4a2c1c'), 0, -18, 4.5);
}
export function scarecrow(c: Brush, L: Light) {
  line(c, L.t('#6e4429'), 6, 0, 0, 0, -84);
  line(c, L.t('#6e4429'), 5, -34, -62, 34, -62);
  cut(c, L.t('#3f6f8f'), 'M-36-70H36L34-54 14-52 16-20H-15L-13-52-34-54Z', L.t(EDGE), 2);
  cut(c, L.t('#ffd98a'), 'M-12-90Q0-98 12-90L10-74Q0-68-10-74Z', L.t(EDGE), 2);
  cut(c, L.t('#a8452a'), 'M-24-92Q0-100 24-92L11-96 4-116-9-112-11-96Z', L.t(EDGE), 2);
}
export function snowman(c: Brush, L: Light) {
  const e = L.t(EDGE);
  for (const [y, r] of [
    [-20, 23],
    [-52, 16],
  ]) {
    oval(c, e, 0, y, r + 2.4);
    oval(c, '#eef5fb', 0, y, r);
    oval(c, '#a9c4e6', 5, y + 3, r * 0.75);
    oval(c, '#eef5fb', -2, y - 1, r * 0.82);
  }
  oval(c, e, -5, -55, 2.2);
  oval(c, e, 5, -55, 2.2);
  cut(c, '#f08a32', 'M0-51 18-47 0-46Z');
  cut(c, '#c93d2e', 'M-16-42Q0-34 16-42L17-35Q8-31 6-31L10-14 2-14 0-30Q-10-30-17-35Z', e, 1.8);
  cut(c, e, 'M-17-65H17V-69H11V-86H-11V-69H-17Z');
}
export function fence(c: Brush, L: Light) {
  const w = L.t('#fff4dc'),
    e = L.t('#7b5a48');
  for (const y of [-14, -26]) {
    line(c, e, 7.5, -50, y, 50, y);
    line(c, w, 4.5, -50, y, 50, y);
  }
  for (const x of [-42, -14, 14, 42]) {
    line(c, e, 10, x, 0, x, -36);
    line(c, w, 6.5, x, -1, x, -36);
  }
  if (L.s > 2.4) for (const x of [-42, -14, 14, 42]) oval(c, L.leafL, x, -39, 7, 4);
}
export function lamp(c: Brush, L: Light) {
  line(c, L.t(EDGE), 6, 0, 0, 0, -78);
  if (L.lamp > 0.1)
    glow(
      c,
      0,
      -88,
      62,
      '#ffc45e' +
        Math.round(L.lamp * 130)
          .toString(16)
          .padStart(2, '0'),
    );
  cut(c, L.t(EDGE), 'M-11-76H11L15-101H-15ZM-18-101Q0-116 18-101Z');
  cut(c, L.lamp > 0.1 ? '#fff0a8' : L.t('#dff0e6'), 'M-7.500-79H7.500L10.500-98H-10.500Z');
}
export function rock(c: Brush, L: Light) {
  cut(c, L.t('#8c8a86'), 'M-26 0-22-18-6-28 14-22 28 0Z');
  cut(c, L.s > 2.4 ? L.leafL : L.t('#bdbab0'), 'M-24-8-22-18-6-28 6-24-6-18Z');
}

/** A small building seen from its corner. Sizes in drawing units. */
export function building(
  c: Brush,
  L: Light,
  { a = 70, b = 90, h = 60, r = 46, wall = '#fff1d2', roof = '#b5432c', door = '#4b2f2c', chimney = false, side = 3 } = {},
) {
  const e = L.t(EDGE),
    x0 = -(a + b) / 2,
    x1 = x0 + a,
    x2 = x1 + b,
    sun = L.sunX > 0;
  const face = L.t(wall),
    dim = blend(face, L.shade, 0.3),
    front = sun ? dim : face,
    flank = sun ? face : dim,
    glass = L.lamp > 0.2 ? '#ffd968' : L.t('#3d5f70');
  c.lineJoin = 'round';
  poly(c, flank, x1, 0, x1, -h, x2, -h, x2, 0);
  poly(c, front, x0, 0, x0, -h, x0 + a / 2, -h - r, x1, -h, x1, 0);
  line(c, e, 2.6, x0, 0, x0, -h);
  line(c, e, 2.6, x1, 0, x1, -h);
  line(c, e, 2.6, x2, 0, x2, -h);
  line(c, e, 2.6, x0, 0, x2, 0);
  if (chimney) {
    poly(c, L.t('#a8573d'), x2 - 34, -h - r + 6, x2 - 34, -h - r - 22, x2 - 18, -h - r - 22, x2 - 18, -h - r + 10);
    line(c, e, 5, x2 - 38, -h - r - 22, x2 - 14, -h - r - 22);
  }
  const top = L.t(roof),
    edge = L.s > 2.3 ? L.leafL : blend(top, '#ffffff', 0.24);
  poly(c, e, x0 + a / 2 - 2, -h - r - 5, x2 - a / 2 + 12, -h - r - 5, x2 + 10, -h + 6, x1 + 2, -h + 6);
  poly(
    c,
    L.s > 2.3 ? blend(top, L.leafL, 0.82) : top,
    x0 + a / 2 + 3,
    -h - r - 1,
    x2 - a / 2 + 9,
    -h - r - 1,
    x2 + 5,
    -h + 2,
    x1 + 5,
    -h + 2,
  );
  for (let i = 1; i < 3; i++) {
    const u = i / 3;
    line(
      c,
      L.s > 2.3 ? L.dark : blend(top, EDGE, 0.24),
      2,
      x0 + a / 2 + (a / 2) * u + 4,
      -h - r + r * u,
      x2 - (a / 2) * (1 - u) + 6,
      -h - r + r * u,
    );
  }
  line(c, e, 9, x0 - 7, -h + 7, x0 + a / 2, -h - r - 2, x1 + 5, -h + 5);
  line(c, edge, 4.5, x0 - 6, -h + 5.5, x0 + a / 2, -h - r - 3, x1 + 4, -h + 3.5);
  poly(c, e, x0 + a / 2 - 12, 0, x0 + a / 2 - 12, -34, x0 + a / 2 + 12, -34, x0 + a / 2 + 12, 0);
  poly(c, L.t(door), x0 + a / 2 - 9, 0, x0 + a / 2 - 9, -31, x0 + a / 2 + 9, -31, x0 + a / 2 + 9, 0);
  oval(c, e, x0 + a / 2, -h - r * 0.32, 8.5);
  oval(c, glass, x0 + a / 2, -h - r * 0.32, 6);
  for (let i = 0; i < side; i++) {
    const w = b / side,
      x = x1 + w * (i + 0.5);
    poly(c, e, x - 9, -20, x - 9, -h + 12, x + 9, -h + 12, x + 9, -20);
    poly(c, glass, x - 6.5, -22.5, x - 6.5, -h + 14.5, x + 6.5, -h + 14.5, x + 6.5, -22.5);
    line(c, e, 2, x, -21, x, -h + 13);
  }
  if (L.lamp > 0.2) {
    c.globalAlpha *= 0.8;
    glow(c, x1 + b / 2, -h / 2, b * 0.9, '#ffb84a55');
    c.globalAlpha /= 0.8;
  }
}
export function board(c: Brush, L: Light, text: string, y = -62, w = 0) {
  c.font = '700 23px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const half = (w || c.measureText(text).width + 26) / 2,
    e = L.t(EDGE, true);
  line(c, e, 7, -half + 13, 0, -half + 13, y);
  line(c, e, 7, half - 13, 0, half - 13, y);
  poly(c, e, -half - 3, y - 20, half + 3, y - 20, half + 3, y + 20, -half - 3, y + 20);
  poly(c, L.t('#c93d2e', true), -half, y - 17, half, y - 17, half, y + 17, -half, y + 17);
  c.strokeStyle = L.t(CREAM, true);
  c.lineWidth = 1.6;
  c.strokeRect(-half + 4, y - 13, half * 2 - 8, 26);
  c.fillStyle = L.t(CREAM, true);
  c.fillText(text, 0, y + 1.5);
}
export type Drawing = (c: Brush, L: Light, seed?: number, t?: number) => void;
export const LANDMARKS = {
  school(c, L) {
    building(c, L, { a: 84, b: 124, h: 74, r: 48, wall: '#e2573a', roof: '#33504f', side: 4 });
    const e = L.t(EDGE);
    poly(c, e, -80, -112, -80, -160, -44, -160, -44, -112);
    poly(c, L.t('#fff1d2'), -77, -112, -77, -157, -47, -157, -47, -112);
    poly(c, e, -70, -116, -70, -146, -54, -146, -54, -116);
    cut(c, L.t('#ffc45e'), 'M-68-124Q-68-138-62-138-56-138-56-124L-54-121H-70Z');
    poly(c, e, -88, -157, -62, -192, -36, -157);
    poly(c, L.s > 2.3 ? L.leafL : L.t('#33504f'), -81, -160, -62, -186, -43, -160);
  },
  chapel(c, L) {
    building(c, L, { a: 72, b: 96, h: 70, r: 52, wall: '#fff6e4', roof: '#3d6e86', side: 3 });
    const e = L.t(EDGE);
    poly(c, e, -66, -110, -66, -158, -30, -158, -30, -110);
    poly(c, L.t('#fff6e4'), -63, -110, -63, -155, -33, -155, -33, -110);
    poly(c, e, -72, -155, -48, -214, -24, -155);
    poly(c, L.t('#3d6e86'), -65, -158, -48, -205, -31, -158);
    oval(c, e, -48, -134, 9);
    oval(c, L.t('#ffc45e'), -48, -134, 6);
    // The flower arch beside it.
    c.save();
    c.translate(112, 0);
    c.strokeStyle = L.t('#7a4f38');
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(-32, 0);
    c.lineTo(-32, -62);
    c.arc(0, -62, 32, Math.PI, 0);
    c.lineTo(32, 0);
    c.stroke();
    for (let i = 0; i < 17; i++) {
      const u = i / 16,
        a = Math.PI * (1 + u),
        x = u < 0.2 || u > 0.8 ? Math.sign(u - 0.5) * 32 : Math.cos(a) * 33,
        y = u < 0.2 ? -u * 310 : u > 0.8 ? -(1 - u) * 310 : -62 + Math.sin(Math.PI + ((u - 0.2) / 0.6) * Math.PI) * 33;
      oval(
        c,
        L.t(['#ffffff', '#ff9ab0', '#ffd867'][i % 3]),
        u < 0.2 || u > 0.8 ? x : -Math.cos(((u - 0.2) / 0.6) * Math.PI) * 33,
        y,
        9,
        8,
      );
      oval(c, L.t('#4f9d4a'), x + 5, y + 6, 4);
    }
    c.restore();
  },
  homes(c, L) {
    c.save();
    c.translate(-86, -6);
    c.scale(0.86, 0.86);
    building(c, L, { a: 58, b: 60, h: 48, r: 40, wall: '#ffd98a', roof: '#2f6a5c', side: 2, chimney: true });
    c.restore();
    c.save();
    c.translate(66, 0);
    building(c, L, { a: 66, b: 74, h: 58, r: 48, wall: '#fff1d2', roof: '#b5432c', side: 2, chimney: true });
    c.restore();
  },
  lodge(c, L, t = 0) {
    c.save();
    c.scale(1.25, 1.25);
    building(c, L, { a: 92, b: 150, h: 66, r: 60, wall: '#c9804a', roof: '#7c2d2a', side: 5, chimney: true });
    c.restore();
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.12 + i / 4) % 1;
      c.globalAlpha = 0.5 * (1 - u);
      oval(c, '#dfeaf2', 118 + Math.sin(u * 5 + i) * 10 + u * 24, -190 - u * 90, 9 + u * 17);
    }
    c.globalAlpha = 1;
    const e = EDGE;
    c.strokeStyle = e;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-158, -86);
    c.quadraticCurveTo(-100, -56, -40, -78);
    c.quadraticCurveTo(50, -46, 158, -84);
    c.stroke();
    for (let i = 0; i < 13; i++) {
      const u = i / 12,
        x = -158 + u * 316,
        y =
          x < -40
            ? -86 + 28 * Math.sin(((x + 158) / 118) * Math.PI) * 0.7
            : -80 + 26 * Math.sin(((x + 40) / 198) * Math.PI) * 0.85;
      glow(c, x, y + 8, 17, '#ffd267aa');
      oval(c, ['#ffd267', '#ff8a5c', '#9fe0cf'][i % 3], x, y + 7, 5.5, 6.5);
    }
  },
  barn(c, L) {
    building(c, L, { a: 104, b: 100, h: 66, r: 58, wall: '#b8392a', roof: '#5b4a4a', door: '#fff1d2', side: 2 });
    c.save();
    c.translate(136, 0);
    const e = L.t(EDGE);
    poly(c, e, -25, 0, -25, -120, 25, -120, 25, 0);
    poly(c, L.t('#d8cdb8'), -22, 0, -22, -120, 22, -120, 22, 0);
    poly(c, L.t('#fff6e4'), -22, 0, -22, -120, -6, -120, -6, 0);
    cut(c, L.t('#5b4a4a'), 'M-25-118Q-22-148 0-150 22-148 25-118Z', e, 2.6);
    line(c, L.t('#8d8578'), 2, -22, -40, 22, -40);
    line(c, L.t('#8d8578'), 2, -22, -80, 22, -80);
    c.restore();
  },
  mill(c, L, t = 0) {
    const e = L.t(EDGE);
    cut(c, L.t('#fff1d2'), 'M-34 0-22-104H22L34 0Z', e, 2.8);
    cut(c, L.t('#d9b98c'), 'M4 0 2-104H22L34 0Z');
    cut(c, L.t('#33504f'), 'M-28-102Q-22-136 0-138 22-136 28-102Z', e, 2.8);
    cut(c, e, 'M-9 0V-24Q0-34 9-24V0Z');
    oval(c, e, 0, -72, 8);
    oval(c, L.lamp > 0.2 ? '#ffd968' : L.t('#3d5f70'), 0, -72, 5.5);
    c.save();
    c.translate(0, -112);
    c.rotate(t * 0.22);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      cut(c, L.t('#fff6e4'), 'M2-12H18L20-74H2Z', e, 2);
      cut(c, L.t('#e0603a'), 'M3-60H19.500L20-72H3Z');
      line(c, e, 4, 0, 0, 0, -78);
    }
    oval(c, e, 0, 0, 7);
    oval(c, L.t('#ffc45e'), 0, 0, 4);
    c.restore();
  },
} satisfies Record<string, Drawing>;
