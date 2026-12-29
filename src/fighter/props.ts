// Things that more than one picture needs: what the cast carries, throws and is dressed up in.
import {
  abs, at, bee, cos, curve, cut, g, GOLD, halo, INK, line, oval, over, P, PAPER, pop, prop, ribbon, ring, sin, solid,
  STAR5, TAU, type Paint,
} from './press';

export const brass: Paint = ['#d99a34', '#8a4d24', '#ffe08a'];
export const honey: Paint = ['#f2a91e', '#b9641a', '#ffe48a'];
const oak: Paint = ['#b0713a', '#6f3d2a', '#e8aa62'];

export const star = (x: number, y: number, r: number, ink = GOLD, turn = 0, edge = 1.8) =>
  at(x, y, turn, r / 10, r / 10, () => {
    if (edge) (g.lineWidth = (edge * 20) / r), (g.strokeStyle = INK), g.stroke(P(STAR5));
    cut(ink, STAR5);
  });
const HEART = 'M0 10C-4 5-12 1-12-5-12-11-4-12 0-6 4-12 12-11 12-5 12 1 4 5 0 10Z';
export const heart = (x: number, y: number, r: number, ink = '#e2476f', turn = 0) =>
  at(x, y, turn, r / 12, r / 12, () => {
    pop(ink, P(HEART), 24 / r);
    cut('#ffb0bc', 'M-8-5C-8-8-5-9-3-7-5-6-6-4-6-2-8-3-8-4-8-5Z');
  });
// A quaver, or two joined at the top.
export function note(x: number, y: number, r: number, ink: string, turn = 0, pair = false) {
  at(x, y, turn, r / 10, r / 10, () => {
    const d = pair ? 'M-9 6A5 4 0 1 1-5 2V-13L9-17V2A5 4 0 1 1 5-1V-10L-1-8V6Z' : 'M-6 7A5 4 0 1 1-1 4V-14C4-13 9-9 7-1 6-5 3-7 2-7V8Z';
    pop(ink, P(d), 20 / r);
  });
}
export function flake(x: number, y: number, r: number, ink: string, turn = 0, edge = 0) {
  at(x, y, turn, r / 10, r / 10, () => {
    const d = 'M0-10V10M-8.7-5L8.7 5M-8.7 5L8.7-5M-3-9L0-6 3-9M-3 9L0 6 3 9M-9.3-1.9L-5.2-3-6.3-7.1M9.3 1.9L5.2 3 6.3 7.1M-9.3 1.9L-5.2 3-6.3 7.1M9.3-1.9L5.2-3 6.3-7.1';
    if (edge) curve(INK, 2 + (edge * 20) / r, d);
    curve(ink, 2, d);
  });
}
export function flower(x: number, y: number, r: number, ink: string, eye = GOLD, turn = 0) {
  at(x, y, turn, r / 10, r / 10, () => {
    g.fillStyle = INK;
    g.beginPath();
    for (let i = 0; i < 5; i++) g.moveTo(cos(i * 1.257) * 6 + 7, sin(i * 1.257) * 6), g.arc(cos(i * 1.257) * 6, sin(i * 1.257) * 6, 5 + 14 / r, 0, TAU);
    g.fill();
    for (let i = 0; i < 5; i++) oval(ink, cos(i * 1.257) * 6, sin(i * 1.257) * 6, 5);
    oval(INK, 0, 0, 3.6 + 6 / r);
    oval(eye, 0, 0, 3.6);
  });
}

// Straight off the griddle. `tip` turns it over: 1 is flat, 0 edge on, -1 the other side.
export function pancake(x: number, y: number, r: number, tip: number, turn = 0, butter = false) {
  at(x, y, turn, r / 40, r / 40, () => {
    const k = 0.24 + abs(tip) * 0.2, up = tip >= 0;
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(0, 3, 40 + 80 / r, 40 * k + 5 + 80 / r, 0, 0, TAU);
    g.fill();
    oval('#c67a35', 0, 5, 40, 40 * k + 3);
    oval('#f3c67a', 0, 1, 40, 40 * k);
    oval(up ? '#d98f43' : '#e8b365', 0, 0, 35, 40 * k - 3.4);
    oval(up ? '#e9a956' : '#f0c47e', -4, -1.6, 24, 40 * k - 7);
    if (!butter || !up) return;
    cut('#fff0a0', 'M-9-9L7-11 11-1-5 2Z', 3);
    cut('#ffd95a', 'M-5 2L11-1V4L-5 7Z', 2.4);
  });
}

// Honey goes everywhere, so the pot has stopped pretending.
const POT = 'M-30-22C-50-8-50 26-28 38H28C50 26 50-8 30-22Z', RIM = 'M-34-38H34Q40-30 34-22H-34Q-40-30-34-38Z';
export function honeyPot(x: number, y: number, a: number, s: number) {
  at(x, y, a, s, s, () => prop('honeypot', [-60, -50, 120, 100], [POT, RIM], () => {
    solid(['#d98a4a', '#97502f', '#f7bd7c'], POT, 9, 4);
    cut('#fff3d6', 'M-22-2H22V24H-22Z', 3.4);
    cut(honey[0], 'M0 0C8 0 13 5 13 11S8 22 0 22-13 17-13 11-8 0 0 0Z');
    solid(honey, RIM, 5, 4);
    solid(honey, 'M-28-24H30C30-10 24-12 23-4 22 6 14 5 14-4 13-12 6-12 4-6 2 8-8 8-10-4-11-12-18-12-20-7-22 0-28-2-28-24Z', 5, 3.6);
  }, 0.5));
}

// Rook's cuckoo box, all roof and nerves. `out` is how far the bird has got.
const CHALET = 'M-34-6H34V52H-34Z', ROOF = 'M0-54L56-4 44 10 0-30-44 10-56-4Z';
export function cuckooBox(x: number, y: number, s: number, t: number, out: number, tick: number) {
  at(x, y, 0, s, s, () => {
    prop('cuckoo', [-66, -66, 132, 128], [CHALET, ROOF, 'M-34-4L0-32 34-4Z'], () => {
      solid(oak, 'M-34 52V-4L0-34 34-4V52Z', 8, 2.8);
      curve(oak[1], 2.4, 'M-34 12H-18M18 12H34M-34 32H-24M24 32H34');
      solid(['#c2432f', '#7a2530', '#f28a5c'], ROOF, 6, 2.8);
      for (const k of [-1, 1]) for (const u of [0.24, 0.5, 0.76]) oval(PAPER, k * (6 + u * 44), -44 + u * 46, 3);
      ring(brass, 0, 26, 19, 2.6);
      oval(PAPER, 0, 26, 13.4);
      cut('#7a2530', 'M-14 10V-6Q-14-20 0-20T14-6V10Z', 3);
    });
    for (const a of [tick, tick * 5]) line(INK, 3, 0, 26, sin(a) * (a === tick ? 8 : 11), 26 - cos(a) * (a === tick ? 8 : 11));
    if (out > 0) {
      const reach = out * 40, sway = sin(t * 13) * 5 * out;
      cut('#2c1320', 'M-10 8V-6Q-10-15 0-15T10-6V8Z');
      const q = new Path2D();
      for (let i = 0; i <= 18; i++) q[i ? 'lineTo' : 'moveTo']((i / 18) * reach + (i % 2 ? 1 : -1) * 1.5, -2 - (i / 18) * reach * 0.5 + (i % 2 ? 6 : -6) + (i / 18) * sway);
      g.strokeStyle = INK; g.lineWidth = 6; g.stroke(q);
      g.strokeStyle = brass[2]; g.lineWidth = 2.6; g.stroke(q);
      at(reach + 4, -4 - reach * 0.5 + sway, sway * 0.03, 1, 1, () => cuckoo(out > 0.6 && sin(t * 13) > -0.3));
    } else {
      cut(oak[2], 'M-11 9V-5Q-11-16-1-16V9ZM11 9V-5Q11-16 1-16V9Z', 2.4);
      oval(brass[2], -3.6, -2, 1.8);
      oval(brass[2], 3.6, -2, 1.8);
    }
  });
}
function cuckoo(loud: boolean) {
  const body = 'M-16 4C-18-14-4-24 8-20 22-16 24 2 14 12 2 20-14 16-16 4Z';
  pop('#f08434', P('M-14 2L-30-6-26 4-32 10-14 12Z'), 2.6);
  pop('#6fcfba', P(body), 2.8);
  cut('#c8fff0', 'M-10 8C-4 16 10 14 14 6 8 10-4 12-10 8Z');
  pop('#3f9c92', P('M-10-2C-6 8 4 10 8 4 2 2-2-2-10-2Z'), 1.8);
  if (loud) pop('#ffc83d', P('M18-10L34-16 24-4 32 4 16 0Z'), 2.4), cut('#7a1626', 'M20-6L25-4 20-1Z');
  else pop('#ffc83d', P('M18-10L33-4 17 1Z'), 2.4);
  oval('#ffffff', 9, -10, 4.4);
  oval(INK, 10.4, -10, 2.6);
  curve(INK, 2.4, 'M0-22Q-4-30-8-28M3-22Q3-32-1-33');
}

export const flap = (t: number, i = 0) => sin(t * 30 + i * 1.3);
// A bee with a good deal more of everything, and a crown.
const QUEEN = 'M-62 2C-60-26-34-38-8-36 18-36 34-22 34 0 34 22 16 34-10 34-36 36-62 26-62 2Z';
export function queen(t: number) {
  for (const [a, k] of [[-0.5, 0.8], [0.1, 1]] as const) at(-14, -28, a + flap(t) * 0.22, k, k, () => { pop('#eafff8', P('M0 6C-26-8-40-52-18-62 6-66 14-28 6 6Z'), 2.6); curve('#9fd8d0', 2.2, 'M0 0Q-14-26-16-50M-2-6Q0-30-6-48'); });
  prop('queen', [-90, -76, 176, 124], [QUEEN, 'M-56-6L-84 2-56 12Z', 'M14-26C24-42 60-38 62-8 62 18 40 30 24 26 8 20 6-10 14-26Z'], () => {
    cut(INK, 'M-56-6L-84 2-56 12Z');
    solid(['#ffc83d', '#d9862a', '#fff0a8'], QUEEN, 12, 2.6);
    for (const d of ['M-46-26Q-36 2-46 27L-32 32Q-22 2-32-32Z', 'M-18-35Q-8 0-18 34L-2 33Q8 0-2-36Z']) cut(INK, d);
    solid(['#ffd766', '#dd9030', '#fff6c4'], 'M14-26C24-42 60-38 62-8 62 18 40 30 24 26 8 20 6-10 14-26Z', 7, 2.6);
    solid(['#ffb52e', '#c86a1c', '#fff0a8'], 'M18-30L12-58 26-46 36-66 46-46 60-56 54-30Q36-38 18-30Z', 5, 2.6);
    for (const [x, y, ink] of [[12, -59, '#e2476f'], [36, -67, '#6fcfba'], [60, -57, '#e2476f']] as const) oval(ink, x, y, 4.4, 4.4, 2.4);
    for (const [x, k] of [[34, 1], [52, 0.8]] as const) { oval(PAPER, x, -8, 7.4 * k, 9, 2.4); oval(INK, x + 2.4, -7, 4.2 * k, 5.6); oval('#ffffff', x + 1, -10, 1.8); curve(INK, 2.6, `M${x - 8 * k}-14L${x - 12 * k}-19M${x - 3}-18L${x - 5}-23`); }
    oval('#e8604a88', 26, 6, 6, 4);
    curve(INK, 3, 'M36 10Q46 16 54 8');
  });
}

// Paper, tied up with ribbon.
export function bow(x: number, y: number, s: number, ink: Paint, turn = 0) {
  at(x, y, turn, s, s, () => {
    pop(ink[1], P('M-4 0L-22 26-12 24-7 31 3 4ZM4 0L22 26 12 24 7 31-3 4Z'), 2.4);
    pop(ink[0], P('M0 0C-14-20-40-20-38-4-36 10-14 8 0 0 14 8 36 10 38-4 40-20 14-20 0 0Z'), 2.4);
    cut(ink[2], 'M-6-3C-16-14-30-14-31-7-24-10-14-8-6-3ZM6-3C16-14 30-14 31-7 24-10 14-8 6-3Z');
    curve(ink[1], 2.2, 'M-8 0Q-18-3-26 0M8 0Q18-3 26 0');
    oval(ink[0], 0, 0, 8, 7, 2.4);
    oval(ink[2], -2, -2, 3, 2.4);
  });
}
export function balloon(x: number, y: number, r: number, ink: Paint, t: number, hx: number, hy: number) {
  const q = new Path2D();
  q.moveTo(hx, hy);
  q.quadraticCurveTo((hx + x) / 2 + sin(t * 2) * 8, (hy + y) / 2 + 10, x, y + r * 1.2);
  g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(q);
  at(x, y, sin(t * 1.7 + x) * 0.08, r / 20, r / 20, () => {
    pop(ink[0], P('M0-23C15-23 20-12 20-2 20 10 8 19 2 22L6 28H-6L-2 22C-8 19-20 10-20-2-20-12-15-23 0-23Z'), 40 / r);
    cut(ink[1], 'M18-8C22 8 8 18 0 20 10 10 14 4 14-10Z');
    oval('#ffffffcc', -8, -10, 3.4, 6, 0, 0.5);
  });
}

// ── What a finisher leaves you wearing ──────────────────────────────────────

export const TEAL: Paint = ['#6fcfba', '#2a8580', '#c8fff0'], ROSE: Paint = ['#e2476f', '#95254d', '#ff9fae'], AMBER: Paint = ['#ffcf56', '#cf8128', '#fff0a8'], RED: Paint = ['#c93226', '#7d1e2b', '#ff7a58'], NAVY: Paint = ['#2f5f9a', '#1d3560', '#7fb2dc'], SNOW: Paint = ['#eef8fb', '#a9cfe0', '#ffffff'];
// Hats are drawn with their brim at 0, about 46 half-widths across, in quarter units.
export const boater = () => prop('boater', [-78, -66, 156, 90], ['M-68-4C-40-16 40-16 68-4 72 6 40 14 0 14S-72 6-68-4Z', 'M-42-6V-50Q0-60 42-50V-6Z'], () => {
  solid(['#f3d79a', '#c0924e', '#fff3c8'], 'M-68-4C-40-16 40-16 68-4 72 6 40 14 0 14S-72 6-68-4Z', 5, 5);
  solid(['#f3d79a', '#c0924e', '#fff3c8'], 'M-42-4V-50Q0-60 42-50V-4Q0 6-42-4Z', 8, 5);
  cut(RED[0], 'M-42-24Q0-14 42-24V-6Q0 4-42-6Z', 4);
  curve('#c0924e', 3, 'M-34-44Q0-52 34-44');
}, 0.999);
export const partyHat = () => prop('conehat', [-74, -196, 148, 220], ['M-56 0L-4-158Q0-164 4-158L56 0Q0 22-56 0Z', 'M-22-160A22 22 0 1 1 22-160A22 22 0 1 1-22-160Z'], () => {
  const cone = 'M-56 0L-4-158Q0-164 4-158L56 0Q0 22-56 0Z';
  solid(TEAL, cone, 12, 5);
  g.save();
  g.clip(P(cone));
  for (const y of [-6, -66, -122]) curve(AMBER[0], 17, `M-70 ${y - 8}Q0 ${y + 22} 70 ${y - 16}`);
  for (const [x, y] of [[-20, -34], [16, -28], [2, -92], [-8, -140]]) oval(ROSE[0], x, y, 8);
  cut('#1f6f6c55', 'M-60 4L-4-160-14-160-80 0Z');
  g.restore();
  curve(INK, 5, cone);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; oval(ROSE[1], cos(a) * 13, -160 + sin(a) * 13, 9); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; oval(ROSE[0], cos(a) * 11 + 1, -162 + sin(a) * 11, 7.6); }
  oval(ROSE[2], 4, -167, 6);
  for (let i = -5; i <= 5; i++) oval(PAPER, i * 11, 9 - i * i * 0.42, 8, 7, 4);
}, 0.999);
export const carrot = () => prop('carrot', [-16, -24, 104, 46], ['M-4-15C14-18 40-8 76 4 40 14 12 18-4 13-12 8-12-10-4-15Z'], () => {
  solid(['#f58a2e', '#b8501c', '#ffc06a'], 'M-4-15C14-18 40-8 76 4 40 14 12 18-4 13-12 8-12-10-4-15Z', 6, 4.4);
  curve('#b8501c', 3, 'M12-13Q16-6 13-2M30 11Q32 4 29 1M46-5Q48-1 46 2');
}, 0.999);
// Not a hat, strictly.
export const pail = () => prop('pail', [-66, -84, 132, 112], ['M-52 0Q0 22 52 0L36-70Q0-82-36-70Z'], () => {
  solid(['#6fa8bc', '#356478', '#cdeef4'], 'M-52 0Q0 22 52 0L36-70Q0-82-36-70Z', 10, 5);
  curve(INK, 11, 'M-51-4Q0 17 51-4');
  curve('#cdeef4', 5, 'M-49-4Q0 15 49-4');
  curve('#356478', 4, 'M-44-28Q0-12 44-28');
}, 0.999);
export function strawberry() {
  pop('#e2304a', P('M0 14C-16 4-17-12 0-11 17-12 16 4 0 14Z'), 4.4);
  for (const [x, y] of [[-6, -4], [4, -5], [0, 3], [8, 0], [-3, 8]]) oval('#ffe08a', x, y, 1.2, 1.8);
  pop('#5f9a4a', P('M0-9L-12-13-5-15-4-21 1-16 7-20 6-14 13-11Z'), 3);
}
export function moon() {
  halo('#ffe9a0', 0, 0, 48, 0.8);
  pop('#ffe48a', P('M6-22C-14-24-26-6-20 8-15 21 2 26 14 18-2 17-10 6-8-5-7-13-2-19 6-22Z'), 2.6);
  cut('#fff6cf', 'M2-19C-12-18-20-5-16 7-15-6-9-14 2-19Z');
  curve(INK, 2, 'M-15 2Q-12 5-9 2M-10 11Q-7 13-5 10');
}
