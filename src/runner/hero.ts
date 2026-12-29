import type { Run } from './model';

type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const outline = '#351e29', cream = '#fff3cc', sun = '#fff6ae';

// Six couriers, one skeleton. Each brings a coat, a scarf, a satchel, a head and a tail.
interface Coat {
  leg: [string, string]; // fur and its lit edge
  paw: [string, string, string, string]; // fur, rim, pad, toes
  arm: [string, string, string];
  sleeve: [string, string]; // rim light and cuff
  body: string[];
  scarf: [string, string, string, string, string, string]; // light, mid, dark, deep, sheen, stripe
  bag: [string, string, string, string]; // light, mid, dark, stitching
}
const coats: Record<string, Coat> = {
  pip: {
    leg: ['#39222c', '#77403b'], paw: ['#43242c', '#cc6c42', '#c96953', '#ffae7f'],
    arm: ['#281e2a', '#4f2930', '#98503b'], sleeve: ['#ffb25b', '#dd6a26'],
    body: ['#ff922f', '#b1341c', '#57212a', '#a8391f'],
    scarf: ['#ff7434', '#ff361c', '#cd1420', '#ba1720', '#ffac54', '#ffd45f'],
    bag: ['#429890', '#14626a', '#133443', '#61b9aa'],
  },
  bramble: {
    leg: ['#8a5a45', '#d59a6d'], paw: ['#7a4c3d', '#eab583', '#e08f7c', '#ffc3a0'],
    arm: ['#7a4c3d', '#a8714f', '#dba474'], sleeve: ['#ffd9a0', '#b9804f'],
    body: ['#a8714f', '#7a4c3d', '#4a2f33', '#8a5a45'],
    scarf: ['#8fd15a', '#3fa14e', '#1d6f48', '#175a40', '#d2f08a', '#fff0a0'],
    bag: ['#d8574a', '#a22f38', '#5c1c2c', '#ff9d7a'],
  },
  nettle: {
    leg: ['#5b3a30', '#a06d4c'], paw: ['#54342c', '#c08a5c', '#c77f68', '#f2b08c'],
    arm: ['#4d3029', '#7a5039', '#b98357'], sleeve: ['#f0bd84', '#8a5a3e'],
    body: ['#b98357', '#7a5039', '#472c29', '#7a5039'],
    scarf: ['#ffd95a', '#f5a823', '#c9731a', '#b5631a', '#fff2a8', '#2c7fa3'],
    bag: ['#4a8fc4', '#24588c', '#152f57', '#8fc6e8'],
  },
  clover: {
    leg: ['#8d849c', '#d9d2e4'], paw: ['#948aa3', '#fff6e8', '#e58fa0', '#ffc3cd'],
    arm: ['#817890', '#a69cb6', '#d9d2e4'], sleeve: ['#fff6e8', '#a69cb6'],
    body: ['#d9d2e4', '#a69cb6', '#5f5670', '#8d849c'],
    scarf: ['#c58cff', '#9a55e0', '#6b2fae', '#55248c', '#e6c8ff', '#fff0a0'],
    bag: ['#f2a93b', '#c76f1f', '#7a3d18', '#ffd98a'],
  },
  burdock: {
    leg: ['#25232e', '#55535f'], paw: ['#201e28', '#8c8a94', '#b9808a', '#e8b0b8'],
    arm: ['#201e28', '#383643', '#6d6b78'], sleeve: ['#d9d6cc', '#8c8a94'],
    body: ['#8c8a94', '#5b5966', '#2b2934', '#45434f'],
    scarf: ['#7fd4ff', '#2f9fe0', '#1b64a8', '#164f86', '#c8efff', '#fff6d8'],
    bag: ['#b5763f', '#85492a', '#4b2a20', '#e8b77a'],
  },
  thistle: {
    leg: ['#2f8f45', '#9be05a'], paw: ['#3b9a48', '#d2f27a', '#f0a04b', '#ffd27a'],
    arm: ['#27793d', '#46a84a', '#8fd65a'], sleeve: ['#e2ff9a', '#46a84a'],
    body: ['#8fd65a', '#46a84a', '#1f6a3c', '#2f8f45'],
    scarf: ['#ff8fc4', '#f0509a', '#bd2a70', '#9a205c', '#ffc4de', '#fff0a0'],
    bag: ['#c98ad8', '#8f4fa8', '#54296b', '#f0c4f7'],
  },
};

// Only fixed cuts go into the cache. All articulation is relative to the hips,
// in a 124-unit pose, so a replay needs neither a sprite clock nor a DOM.
const cuts = new Map<string, Path2D>();
function path(d: string) {
  let p = cuts.get(d);
  if (!p) {
    p = new Path2D(d);
    cuts.set(d, p);
  }
  return p;
}
function fill(c: Brush, d: string, ink: Ink, width = 0, edge = outline) {
  const p = path(d);
  c.fillStyle = ink;
  c.fill(p);
  if (width) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function stroke(c: Brush, d: string, ink: string, width: number) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke(path(d));
}
function wash(c: Brush, x: number, y: number, u: number, v: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function oval(c: Brush, x: number, y: number, w: number, h: number, ink: string) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = ink;
  c.fill();
}

function head(c: Brush, phase: number, fold: number, turn: number) {
  // The ivory ear rims and cheek fans are visible even looking straight ahead.
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(22, -11);
    c.rotate(.075 * Math.sin(2 * phase + side * .52) + fold * .86 - side * turn * .18);
    fill(c, 'M-13-5Q-5-24 10-25C18-25 20-5 12 6L14 9 3 10Z', cream, 2.5);
    fill(c, 'M-9-4Q-2-18 9-21Q17-12 9 5L0 6Z', wash(c, 5, -20, 0, 2, '#74312b', '#49202a', '#261c2a'));
    fill(c, 'M-7-6L1-11 0-7 9-14 7-5 11-7 8 3Z', '#a34528');
    stroke(c, 'M-10-10Q-2-23 10-24', sun, 2);
    c.restore();
  }
  fill(c, 'M-35 3Q-34-19-12-23L-18-27Q-8-29-3-26L-6-31Q6-29 11-23Q34-19 35 3L39 9 32 10 35 15Q23 24 0 23Q-24 24-35 15L-32 11-39 10Z',
    wash(c, -7, -26, 3, 22, '#ffcb61', '#f77b29', '#cf401b', '#78232a'), 2.6);
  fill(c, 'M-30-8Q-25-19-10-22L-15-26-3-24-4-29 10-22Q23-20 28-13Q10-22 2-17L5-21Q-12-17-18-10L-18-15Z', '#ffad40');
  stroke(c, 'M-32-5Q-26-20-11-22L-16-26-5-25M-4-29Q4-27 9-23', sun, 2);
  fill(c, 'M-23 2Q-15 11-6 11L-10 6 1 11 9 6 7 11Q18 8 24 0L22 17 1 22-20 18Z', '#ab321c');
  fill(c, 'M-23-4L-17-8-20-3ZM-15-5L-11-9-12-5ZM15-11L22-7 17-7Z', '#ffab43');
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.scale(1 - side * turn * .07, 1);
    fill(c, 'M33-6Q30 3 19 7L24 7Q20 14 9 18Q22 22 34 15L30 10 39 9Z',
      wash(c, 28, 0, 31, 20, '#fffde1', cream, '#efa767'));
    fill(c, 'M21 17L30 12 28 16 33 15Q28 19 21 17', '#e09356');
    c.restore();
  }
  // A tiny brass ear cuff on the same side as the scarf knot.
  stroke(c, 'M-35-5C-42-3-39 5-34 1', '#803426', 4);
  stroke(c, 'M-35-6C-42-4-39 4-34 0', '#ffcf49', 2.3);
  oval(c, -38, -4, 1.2, 1.6, sun);
}

function scarf(c: Brush, phase: number, lift: number, [light, mid, dark, deep, sheen, stripe]: Coat['scarf']) {
  c.save();
  c.translate(-20, 1);
  c.rotate(.12 * Math.sin(phase * 2 - .6) - .12 + lift);
  fill(c, 'M1 0Q-19 2-25 16L-38 19-33 12-40 10Q-21-3 0-7Z', deep, 2);
  fill(c, 'M-4-6C-27-6-34-24-57-15L-47-9-55 0C-30-9-26 14-1 5Z',
    wash(c, -30, -16, -34, 6, light, mid, dark), 2.2);
  fill(c, 'M-55-15Q-40-21-26-13L-14-8Q-39-16-50-12Z', sheen);
  stroke(c, 'M-42-17Q-38-12-42-3M-37-16Q-34-10-37-3', stripe, 1.8);
  c.restore();
  fill(c, 'M-26-9Q0-3 24-10Q31-3 25 6Q6 15-25 7Z',
    wash(c, 0, -8, 1, 11, light, mid, dark), 2.3);
  fill(c, 'M-20 0Q-4 9 22-2Q13 7-11 7ZM18 5L26-3 24 5Z', light);
  fill(c, 'M-31-4Q-24-10-18-6L-15 4Q-20 12-29 7Z', mid, 1.9, outline);
  stroke(c, 'M-29-3Q-24-7-19-5M-29 0L-27 4', sheen, 2);
}

function satchel(c: Brush, [light, mid, dark, stitch]: Coat['bag']) {
  fill(c, 'M-20-11Q-20-15-14-15H14Q20-15 20-10V10Q18 16 11 16H-15Q-20 15-20 10Z',
    wash(c, -13, -8, 8, 16, light, mid, dark), 2.6);
  stroke(c, 'M-16 3V10Q-16 12-12 12H13Q16 12 16 9V3', stitch, 1.4);
  fill(c, 'M-20-3V-11Q-20-15-15-15H15Q20-15 20-11V-3L0 7Z',
    wash(c, -3, -15, 0, 5, '#ffd079', '#c76b2d', '#833928'), 1.9);
  stroke(c, 'M-18-10Q-18-13-14-13H13M-16-4L0 4 16-4', '#ffe088', 1.4);
  fill(c, 'M-6-4L0-8 6-4V4L0 8-6 4Z', '#6a2e24', 1.3);
  fill(c, 'M0-6L5 0 0 6-5 0Z', '#ffba35');
  fill(c, 'M0-6L1 0-5 0Z', sun);
  oval(c, -14, -8, 1.5, 1.5, sun);
  oval(c, 14, -8, 1.5, 1.5, sun);
}

function tail(c: Brush) {
  const plume = 'M0-4C17-16 30 4 40-12C48-25 45-39 64-44L62-40 71-43C84-20 70 15 44 20C23 25 5 13 0 6Z';
  const rings = 'M8-11Q19-1 10 18L21 23Q30 9 19-10ZM31-8Q43 3 32 25L44 24Q56 6 39-13ZM42-19Q60-21 71-3L78-16Q66-35 44-30Z';
  fill(c, plume, wash(c, 45, -26, 64, 11, '#ffae43', '#ff8726', '#d4461b', '#8e2520'), 2.6);
  c.save();
  c.clip(path(plume));
  fill(c, rings, wash(c, 33, -13, 47, 18, '#b6491e', '#832429', '#4e202b'));
  fill(c, 'M40-31Q56-39 63-31L62-35 68-31 68-34 81-27V-51H40Z', cream);
  fill(c, 'M0 4C51 32 77-8 70-45L87-8 70 30H0Z', '#4c172b4d');
  fill(c, 'M0-7Q19-2 28-3L22-1C47 2 39-35 66-42L46-53 0-23Z', '#ffd36877');
  stroke(c, 'M4-5C17-13 32 6 41-12C48-24 47-36 62-42M64-39L70-42', sun, 2.3);
  c.restore();
}

function leg(c: Brush, kick: number, tuck: number, { leg: [fur, lit], paw: [paw, rim, pad, toe] }: Coat) {
  c.save();
  c.translate(10, 0);
  c.rotate(-.17 * kick - .56 * tuck);
  const reach = 21 - 13 * kick - 10 * tuck;
  c.save();
  c.scale(1, reach / 21);
  fill(c, 'M-9-6Q-12 5-6 21H6Q12 6 8-6Z', fur, 2.4);
  fill(c, 'M4-4L9-4 7 13 3 19Z', lit);
  c.restore();
  c.translate(0, reach);
  c.rotate(.12 + kick * .34);
  c.scale(1 + kick * .25, .72 + kick * .52);
  fill(c, 'M-8 2Q-11-9-3-10Q2-13 7-8Q12-1 8 7Q-4 14-8 2Z', paw, 2.4);
  stroke(c, 'M6-7Q11-2 8 5', rim, 1.6);
  if (kick > .2) {
    oval(c, 0, 2, 4.8, 3.8, pad);
    for (const i of [-1, 0, 1]) oval(c, i * 4, -5 + Math.abs(i), 1.45, 1.9, toe);
  }
  c.restore();
}

function arm(c: Brush, swing: number, spread: number, coat: Coat) {
  c.save();
  c.translate(16, -24);
  c.rotate(-.65 - .36 * swing - 1.12 * spread);
  c.scale(1, .87 + .17 * swing);
  fill(c, 'M-7 0Q-4-9 6-4Q12 5 9 15C17 29-6 33-6 20L-4 13Q-10 8-7 0Z',
    wash(c, -4, 8, 10, 13, ...coat.arm), 2.3);
  stroke(c, 'M6-2Q11 5 8 14L10 18', coat.sleeve[0], 1.8);
  stroke(c, 'M-3 12Q3 16 9 13', coat.sleeve[1], 3.6);
  stroke(c, 'M4 14L8 13', sun, 1.8);
  c.restore();
}

function shield(c: Brush, phase: number, low: boolean, spare: boolean) {
  c.save();
  c.translate(0, low ? -30 : -56);
  if (low) c.scale(1, .64);
  // The sturdy one has a second, golden band outside the first.
  if (spare) {
    c.save();
    c.rotate(-.22 * phase);
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI * 2 / 3);
      stroke(c, 'M-34-72A80 80 0 0 1 34-72', '#8a4a16', 8);
      stroke(c, 'M-34-72A80 80 0 0 1 34-72', '#ffc93f', 5);
      stroke(c, 'M-30-75A80 80 0 0 1 10-81', '#fff6c0', 1.8);
    }
    c.restore();
  }
  c.rotate(.35 * phase);
  for (const side of [-1, 1]) {
    c.rotate(Math.PI);
    stroke(c, 'M-58-37A69 69 0 0 1 38-58', '#3ff8dd77', 6);
    stroke(c, 'M-58-37A69 69 0 0 1 38-58', '#b2fff0', 1.7);
    c.save();
    c.translate(6, -69);
    const light = 1 + side * .26 * Math.sin(phase);
    c.scale(light, light);
    fill(c, 'M0-10L3-2 8 0 3 2 0 10-3 2-8 0-3-2Z', '#fffeda', 1.7, '#53ecd8');
    c.restore();
  }
  c.restore();
}

// Bramble: a dome of quills with two small ears, and no tail to speak of.
const quills = 'M-31 10L-41 5-34-1-43-9-34-12-40-22-30-22-33-33-22-30-21-41-11-34-5-45 1-36 9-45 13-35 23-40 24-29 35-32 32-21 42-20 35-11 44-6 35 0 41 7 31 11Q0 22-31 10Z';
const spines = 'M-26 4L-31-5-23-3-27-15-18-11-19-24-11-18-6-31 0-20 7-31 11-18 21-23 18-11 28-14 23-3 31-3 26 5 19-2 14 7 8-5 2 6-4-5-10 7-15-3-21 6Z';
const tips = 'M-41 5L-33 3M-43-9L-34-8M-40-22L-32-18M-33-33L-26-26M-21-41L-17-31M-5-45L-4-33M9-45L7-33M23-40L18-30M35-32L28-25M42-20L34-17M44-6L35-6M-26 1L-22-6M-15 1L-12-6M-3 0L0-7M9 1L11-6M20 1L22-6M-18-12L-15-19M-5-15L-3-24M8-15L9-24M19-13L18-20';
function prickles(c: Brush, w: number, h: number) {
  c.save();
  c.scale(w, h);
  fill(c, quills, wash(c, 0, -44, 0, 14, '#a9785a', '#7a5147', '#4a3038'), 2.6);
  fill(c, spines, '#5b3b3c');
  stroke(c, tips, '#ffe6b4', 2);
  c.restore();
}
function brambleHead(c: Brush, phase: number, fold: number, turn: number) {
  fill(c, 'M-34 4Q-36 18-24 21Q0 27 24 21Q36 18 34 4Q20 12 0 12Q-20 12-34 4Z', wash(c, 0, 2, 0, 24, '#f6d3a2', '#d59a6d'), 2.6);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (1 - side * turn * .07), 1);
    fill(c, 'M33 4Q30 12 19 14L26 20Q35 18 40 12L34 11Z', wash(c, 28, 4, 31, 20, '#fffde1', cream, '#efc08a'));
    c.restore();
  }
  prickles(c, .94, .92);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(28, -19);
    c.rotate(.3 + .08 * Math.sin(2 * phase + side * .5) + fold * .5);
    fill(c, 'M-8 8Q-13-8 1-12Q15-9 11 5Q7 11-8 8Z', '#c98f64', 2.4);
    fill(c, 'M-4 6Q-7-4 2-7Q9-5 7 3Q4 8-4 6Z', '#f7bf9c');
    c.restore();
  }
}

// Nettle: sleek and round, with whiskers and a rudder.
function nettleHead(c: Brush, phase: number, fold: number, turn: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(28, -13);
    c.rotate(.06 * Math.sin(2 * phase + side * .5) + fold * .6);
    fill(c, 'M-7 6Q-11-8 1-9Q12-8 10 4Q5 9-7 6Z', '#6b4534', 2.4);
    fill(c, 'M-3 3Q-4-4 2-5Q8-4 6 2Q2 5-3 3Z', '#c98d6d');
    c.restore();
    stroke(c, side < 0 ? 'M-33 10L-46 7M-33 13L-47 14M-32 16L-44 21' : 'M33 10L46 7M33 13L47 14M32 16L44 21', '#fff3d6', 1.5);
  }
  fill(c, 'M-35 3Q-36-20-14-26Q0-30 14-26Q36-20 35 3Q36 18 22 21Q0 26-22 21Q-36 18-35 3Z',
    wash(c, -8, -28, 4, 22, '#d6a06c', '#9a6644', '#6b4333', '#47292a'), 2.6);
  fill(c, 'M-31-2Q-29-18-12-22Q2-26 14-21Q-4-20-12-10Q-22-12-31-2Z', '#eec08c');
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (1 - side * turn * .07), 1);
    fill(c, 'M35 1Q31 9 20 11L27 13Q22 18 11 20Q26 24 34 16Q37 9 35 1Z', wash(c, 28, 2, 31, 20, '#fffde1', cream, '#e8bd8a'));
    c.restore();
  }
  fill(c, 'M-14 2Q0 9 14 2Q8 12 0 12Q-8 12-14 2Z', '#6b4333');
}
function rudder(c: Brush) {
  const d = 'M-10-8C10-20 30-3 44-12C56-21 62-38 76-36C88-30 78-2 58 10C38 22 8 19-8 9Z';
  fill(c, d, wash(c, 40, -26, 52, 14, '#c78f5e', '#8a5a3e', '#54342c'), 2.6);
  fill(c, 'M0-6C16-12 32 4 48-7C60-16 64-30 75-32C70-20 62-8 48 0C32 8 14 3 0-6Z', '#e2b07c');
  stroke(c, 'M18 8Q40 13 56 2M30 12Q44 12 54 6', '#6b4333', 1.8);
}

// Clover: two tall ears that swing as she runs, and a puff of a tail.
function cloverHead(c: Brush, phase: number, fold: number, turn: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(14, -18);
    c.scale(1, .86);
    c.rotate(.2 + .1 * Math.sin(2 * phase + side * .7) + fold * .9 - side * turn * .2);
    fill(c, 'M-10 2C-18-22-10-52 4-56C18-52 16-22 9 2Z', wash(c, 0, -56, 0, 2, '#e8e2f0', '#a69cb6'), 2.6);
    fill(c, 'M-4-4C-10-22-5-42 3-47C10-40 9-20 4-4Z', '#f3a7b8');
    fill(c, 'M-6-48Q4-60 12-46Q4-50-6-48Z', '#5f5670');
    c.restore();
  }
  fill(c, 'M-33 4Q-34-20-12-24Q0-28 12-24Q34-20 33 4L40 12 30 13 33 18Q18 26 0 24Q-18 26-33 18L-30 13-40 12Z',
    wash(c, -6, -26, 4, 24, '#efeaf6', '#bdb4cc', '#8d849c'), 2.6);
  fill(c, 'M-24-8Q-12-22 8-21Q-6-17-10-8Q-16-10-24-8Z', '#ffffff');
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (1 - side * turn * .07), 1);
    fill(c, 'M32 3Q29 13 18 15L25 18Q19 21 10 22Q24 26 33 17L30 14 37 11Z', '#fff6e8');
    c.restore();
  }
}
function puff(c: Brush) {
  for (const [x, y, r] of [[0, 2, 15], [-9, -3, 9], [10, -4, 10], [2, -10, 9], [-6, 10, 8], [9, 9, 8]] as const) oval(c, x, y, r + 2, r + 2, outline);
  for (const [x, y, r] of [[0, 2, 15], [-9, -3, 9], [10, -4, 10], [2, -10, 9], [-6, 10, 8], [9, 9, 8]] as const) oval(c, x, y, r, r, '#fff6e8');
  oval(c, -3, -4, 8, 7, '#ffffff');
}
// Burdock: broad and low, with a white blaze and two dark stripes down his head.
function burdockHead(c: Brush, phase: number, fold: number, turn: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(30, -17);
    c.rotate(.05 * Math.sin(2 * phase + side * .5) + fold * .5);
    oval(c, 0, 0, 12, 12, outline);
    oval(c, 0, 0, 10, 10, '#fff8ea');
    oval(c, 0, 2, 6, 6, '#2b2934');
    c.restore();
  }
  const skull = 'M-38 6Q-36-20-16-26Q0-30 16-26Q36-20 38 6L44 16 30 15Q18 24 0 24Q-18 24-30 15L-44 16Z';
  fill(c, skull, wash(c, 0, -28, 0, 24, '#f4f1e6', '#c9c6bc'), 2.8);
  c.save();
  c.clip(path(skull));
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (1 - side * turn * .1), 1);
    fill(c, 'M9-32Q22-30 27-20Q33-6 36 14L18 28Q20 6 13-10Q9-20 9-32Z', '#2b2934');
    c.restore();
  }
  c.restore();
  stroke(c, 'M0-26V16', '#ffffff', 5);
}
function stub(c: Brush) {
  const d = 'M-9-6Q8-14 20-4Q30 8 24 20Q14 22 4 14Q-6 8-9 4Z';
  fill(c, d, wash(c, 0, -10, 0, 20, '#8c8a94', '#383643'), 2.6);
  fill(c, 'M16 2Q28 8 24 20Q17 21 12 17Q20 12 16 2Z', '#f4f1e6');
}
// Thistle: a wide green head with eyes on top, and no tail at all.
function thistleHead(c: Brush, phase: number, fold: number, turn: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(20, -20 - 1.5 * Math.sin(2 * phase + side));
    c.rotate(fold * .3);
    oval(c, 0, 0, 16, 16, outline);
    oval(c, 0, 0, 13.6, 13.6, '#8fd65a');
    oval(c, 4, -3, 8, 9, '#ffd23f');
    oval(c, 6, -3, 2.6, 6, outline);
    oval(c, 3, -7, 2, 2, '#ffffff');
    c.restore();
  }
  fill(c, 'M-40 4Q-38-16-18-17Q-10-8 0-8Q10-8 18-17Q38-16 40 4Q40 22 0 24Q-40 22-40 4Z',
    wash(c, -6, -18, 4, 24, '#b9ee68', '#55b64c', '#2f8f45'), 2.8);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (1 - side * turn * .07), 1);
    fill(c, 'M39 6Q37 21 8 23Q22 17 24 11Q33 12 39 6Z', '#fff4b8');
    oval(c, 26, -1, 4, 3, '#2f8f45');
    c.restore();
  }
  oval(c, 0, 2, 5, 3.5, '#2f8f45');
  stroke(c, 'M-14 8Q0 13 14 8', '#1f6a3c', 2);
}

const heads: Record<string, typeof head> = {
  bramble: brambleHead, nettle: nettleHead, clover: cloverHead, burdock: burdockHead, thistle: thistleHead,
};
// Bramble and Thistle have no tail to speak of.
const tails: Record<string, (c: Brush) => void> = { pip: tail, nettle: rudder, clover: puff, burdock: stub };

/** What the runner rides, in the same units as the pose; `front` is the part that hides the legs. */
function cart(c: Brush, s: Run, front: boolean) {
  if (!front) {
    fill(c, 'M-42-46Q0-54 42-46L36-34H-36Z', '#4a2528', 2.6);
    return;
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 25, -6);
    oval(c, 0, 0, 9.5, 9.5, outline);
    oval(c, 0, 0, 6.6, 6.6, '#9fb0b2');
    c.rotate(s.distance * 1.6);
    stroke(c, 'M-5 0H5M0-5V5', '#4d5d68', 2.2);
    c.restore();
  }
  fill(c, 'M-43-45Q0-37 43-45L35-9Q0-3-35-9Z', wash(c, -30, -40, 26, -8, '#e08a45', '#b9572d', '#7a3226'), 3);
  stroke(c, 'M-17-41L-14-7M17-41L14-7', '#7a3226', 2);
  fill(c, 'M-41-34Q0-26 41-34L39-26Q0-18-39-26Z', '#5b6670', 2);
  fill(c, 'M-40-33Q0-25 10-26V-23Q-20-22-39-29Z', '#b9c9c8');
  fill(c, 'M-46-49Q0-39 46-49L45-41Q0-32-45-41Z', '#ffc24a', 2.6);
  fill(c, 'M-43-46Q0-37 20-40L19-38Q-10-36-43-43Z', '#fff3b0');
  fill(c, 'M0-28C-8-28-10-19-4-14Q-3-17-1-18C-1-14 2-12 4-13C10-18 8-24 4-28Q4-24 2-23Q3-26 0-28Z', '#ffd35a', 1.6);
}
function raft(c: Brush, s: Run) {
  const spray = Math.sin(s.distance * 1.1);
  if (!s.jump) {
    // A bow wave to either side, and the wash behind.
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      fill(c, 'M47-15Q62-18 68-4Q72 14 92 48Q76 40 66 22Q58 6 54 10Z', '#eafff6');
      fill(c, 'M56 6Q64 30 80 56Q62 44 52 22Z', '#bff2ea');
      oval(c, 72 + 4 * spray, -6 - 6 * Math.abs(spray), 3.6, 3.6, '#ffffff');
      oval(c, 82 - 3 * spray, 8 - 5 * spray, 2.6, 2.6, '#ffffff');
      c.restore();
    }
    fill(c, 'M-50 16Q0 34 50 16Q34 40 40 62Q20 40 0 46Q-20 40-40 62Q-34 40-50 16Z', '#d6fff3a8');
  }
  fill(c, 'M-46-16L-56 12H56L46-16Z', '#5c3328', 3);
  for (let i = 0; i < 5; i++) {
    const a = -46 + i * 18.4, b = -56 + i * 22.4;
    c.beginPath();
    c.moveTo(a + 1, -15);
    c.lineTo(a + 17, -15);
    c.lineTo(b + 21, 12);
    c.lineTo(b + 1, 12);
    c.fillStyle = i % 2 ? '#d28d4e' : '#e2a05c';
    c.fill();
    c.beginPath();
    c.moveTo(a + 2, -15);
    c.lineTo(a + 6, -15);
    c.lineTo(b + 7, 12);
    c.lineTo(b + 2, 12);
    c.fillStyle = '#ffd08a';
    c.fill();
  }
  for (const [y, w] of [[-9, 49], [5, 54]] as const) {
    c.fillStyle = '#8a5a3e';
    c.fillRect(-w, y - 1, w * 2, 5);
    c.fillStyle = '#fff0c4';
    c.fillRect(-w, y - 1, w * 2, 2);
  }
  for (let i = 0; i < 5; i++) {
    const x = -44.8 + i * 22.4;
    oval(c, x, 14, 11.6, 9.4, outline);
    oval(c, x, 14, 9.2, 7.2, '#f0b56c');
    oval(c, x, 14, 5.6, 4.2, '#c67e42');
    oval(c, x, 14, 2.4, 1.8, '#f0b56c');
  }
}

/** The course owns the foot shadow and translates the anchor for jump height. */
export function drawCourier(ctx: CanvasRenderingContext2D, s: Run, x: number, y: number, size: number, ride?: 'cart' | 'raft'): void {
  const coat = coats[s.hero] ?? coats.pip!;
  const phase = s.distance * 1.32 + 1;
  const stride = Math.sin(phase) * (ride ? .16 : 1);
  const lean = Math.max(-1, Math.min(1, s.lane - s.x));
  const low = s.slide > 0 && !s.crash;
  const leap = s.crash ? 1 : s.jump;
  const tuck = low ? 1 : leap;
  const bob = (1 - tuck) * (ride ? .3 + .2 * Math.sin(phase * .5) : 1 - stride * stride);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 124, size / 124);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (ride) {
    // It pitches with the jump and leans into a change of lane.
    ctx.rotate(lean * .07 + (s.crash ? .16 : 0) + .012 * Math.sin(phase));
    if (ride === 'cart') cart(ctx, s, false);
    else raft(ctx, s);
  }
  ctx.save();
  if (ride === 'cart' && !low) ctx.translate(0, -15);
  else if (ride === 'raft') ctx.translate(0, -5);
  if (s.shield) shield(ctx, phase, low, s.spare);
  if (s.crash) {
    // Impact is a terminal frame: tip onto one shoulder with both paws aloft.
    ctx.translate(0, -78);
    ctx.rotate(-2.18);
    ctx.translate(0, 37);
  } else {
    ctx.translate(lean * 5, low ? -14 : -30 - 3.8 * bob);
    ctx.rotate(lean * .21 + stride * .035);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const swing = side * stride * (1 - tuck);
    leg(ctx, (.5 + .5 * swing) * (1 - tuck) * (ride ? .3 : 1) + (side > 0 ? .38 : .04) * tuck, tuck, coat);
    if (low) ctx.translate(0, 19);
    arm(ctx, -swing, low ? .55 : ride ? Math.max(.42 + .1 * Math.sin(phase * .4 + side), leap) : leap, coat);
    ctx.restore();
  }
  if (low) ctx.scale(1.15, .71);
  fill(ctx, 'M-17-31Q-27-9-19 4Q0 16 19 4Q27-9 17-31Z', wash(ctx, -21, -12, 21, -8, ...coat.body), 2.4);
  if (s.hero === 'bramble') {
    ctx.save();
    ctx.translate(0, -8);
    prickles(ctx, .84 + .02 * Math.sin(phase), .82);
    ctx.restore();
  }
  stroke(ctx, 'M14-32L-16-9', '#482226', 9);
  stroke(ctx, 'M14-32L-16-9', '#e58a38', 5);
  const behind = tails[coats[s.hero] ? s.hero : 'pip'];
  if (behind) {
    ctx.save();
    ctx.translate(1, -1);
    ctx.rotate(low ? .09 : .12 * Math.sin(phase - .7) - lean * .22 - leap * .2);
    ctx.scale(low ? .85 : .97 + .04 * Math.sin(phase), low ? .78 : 1 + .08 * Math.cos(phase));
    behind(ctx);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(-6 + stride * 1.6, -11 - 2 * bob);
  ctx.rotate(-.12 + stride * .075);
  satchel(ctx, coat.bag);
  ctx.restore();
  if (low) ctx.scale(1 / 1.15, 1 / .71);
  ctx.translate(lean * 2, low ? -12 : -36);
  ctx.save();
  ctx.translate(lean * 3, low ? -17 : -20 - bob);
  ctx.rotate(-.05 * stride + .09 * lean);
  if (low) ctx.scale(1, .85);
  (heads[s.hero] ?? head)(ctx, phase, low ? 1 : leap * .38, lean);
  ctx.restore();
  scarf(ctx, phase, low ? .38 : -leap * .24, coat.scarf);
  ctx.restore();
  if (ride === 'cart') cart(ctx, s, true);
  ctx.restore();
}
