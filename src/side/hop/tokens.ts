// The small pictures that sit inside buttons: who has called, what is in the bag, and the
// pieces of the visitors' games. Each is drawn in a square 100 across, origin in the middle.
import type { Token } from '../art';
import { type Brush, cut, line, oval, poly } from '../../runner/ink';
import { at, faint, glint, gold, inked, plum, ring } from './press';
import * as pickups from './pickups';

const { cos, PI, sin } = Math;
const TAU = PI * 2;
const LINE = 4.4;
const shut = (t: number, seed: number) => (t + seed) % 3.7 < 0.13; // a blink

function magpie(c: Brush, t: number) {
  // The cardsharp: white waistcoat, bowler tipped, one eye on your acorns.
  inked(c, '#263250', 'M-42 48C-44 18-30 4-4 4 22 4 38 18 38 48Z', LINE);
  cut(c, '#3f7fc4', 'M-38 46C-40 24-32 12-22 9-28 22-28 34-26 46Z');
  inked(c, '#fffaf0', 'M-16 48C-18 24-8 12 6 12 22 12 28 28 26 48Z', 3.4);
  for (const y of [32, 42]) oval(c, plum, 7, y, 2.2);
  at(c, -2, -8, 0.05 * sin(t * 1.6), 1, 1, () => {
    inked(c, '#4a4358', 'M16-6Q40-8 50 6 36 12 16 12Z', LINE);
    line(c, plum, 2.6, 20, 3, 46, 5.4);
    line(c, '#8f88a6', 2.4, 22, -2, 35, -1);
    inked(c, '#263250', 'M-26 2C-28-18-16-28 2-28 20-28 28-16 26 0 24 16 12 22-2 22-18 22-25 14-26 2Z', LINE);
    cut(c, '#4b6aa8', 'M-20 2C-22-12-14-21 0-22-10-14-13-4-12 8-15 12-19 8-20 2Z');
    if (shut(t, 0)) line(c, '#fffaf0', 3.4, 2, -4, 9, -2, 16, -5);
    else {
      oval(c, '#fffaf0', 9, -4, 8.6, 8);
      oval(c, plum, 11.6, -2.6, 4.2, 4.8);
      oval(c, '#ffffff', 10, -5.4, 1.6);
      cut(c, '#263250', 'M-1-5Q0-15 9-15T19-7Q9-10-1-5Z');
    }
    // Hat.
    at(c, -3, -20, -0.17, 1, 1, () => {
      inked(c, '#7a2f52', 'M-21 1C-21-20-13-27 0-27S21-20 21 1Z', LINE);
      cut(c, '#a84a72', 'M-17-1C-17-16-11-23-3-24-9-16-10-8-10-1Z');
      cut(c, gold, 'M-21.6-7Q0-2 21.6-7V1Q0 6-21.6 1Z', plum, 2.4);
      inked(c, '#7a2f52', 'M-32 0Q-24 6 0 6T32 0Q30 10 0 11T-32 0Z', LINE);
    });
  });
  cut(c, '#e8503a', 'M6 17L-7 10-6 25ZM6 17L19 10 18 25Z', plum, 3);
  oval(c, plum, 6, 17, 4.6);
  oval(c, '#ff8a70', 6, 17, 2.6);
}
function mole(c: Brush, t: number) {
  // Sorter of the night post: eyeshade, thick glasses, somebody's letter.
  inked(c, '#7b6687', 'M-40 48C-46 6-32-30 0-30S46 6 40 48Z', LINE);
  cut(c, '#9c86a8', 'M-35 40C-39 8-28-22-4-25-22-12-28 14-26 40Z');
  cut(c, '#5f4c6c', 'M35 46C39 10 30-14 18-22 28 0 28 24 22 46Z');
  for (const s of [-1, 1]) {
    ring(c, '#d9f2ee', s * 15, -5, 13, 13, 3.6);
    if (shut(t, 1.3)) line(c, plum, 3, s * 15 - 4, -4, s * 15, -2.6, s * 15 + 4, -4);
    else oval(c, plum, s * 15 + 1.4, -4, 3.4, 4);
    line(c, '#ffffff', 2.6, s * 15 - 8, -8, s * 15 - 4, -12);
  }
  line(c, plum, 4, -3, -6, 3, -6);
  const sniff = 0.7 * sin(t * 6) * +(t % 2.6 < 0.7);
  inked(c, '#cbb6c9', 'M-17 14C-18 4-9 0 0 0S18 4 17 14C15 23 6 25 0 25S-15 23-17 14Z', 3.4);
  at(c, sniff, 8, 0, 1, 1, () => (inked(c, '#ff8f9a', 'M-10-2C-10-9 10-9 10-2 10 6 4 8 0 8S-10 6-10-2Z', 3.4), oval(c, '#ffd2d2', -3.4, -4, 3, 1.8)));
  // Eyeshade: a green dome of light and its strap.
  inked(c, '#1f7a5c', 'M-34-20C-28-46 28-46 34-20 22-28-22-28-34-20Z', LINE);
  cut(c, '#55b383', 'M-27-26C-18-41 6-42 16-38-2-36-16-34-27-26Z');
  // The letter he is reading.
  inked(c, '#fff3d6', 'M-24 26L24 24 26 50H-22Z', LINE);
  line(c, plum, 3, -23, 28, 2, 42, 23, 26);
  oval(c, '#e0402f', 1.6, 41, 5.4);
  for (const s of [-1, 1]) (inked(c, '#ff9aa0', `M${s * 25} 30C${s * 40} 28 ${s * 42} 40 ${s * 36} 48L${s * 20} 47Q${s * 16} 42 ${s * 20} 39 ${s * 15} 35 ${s * 25} 30Z`, 3.4), line(c, plum, 2, s * 23, 38.6, s * 29, 39));
}
function hedgehog(c: Brush, t: number) {
  const spikes = (n: number, r: number, k: number, ink: string, width: number) => {
    c.beginPath();
    for (let i = 0; i <= n * 2; i++) {
      const a = PI * 0.86 + (i / (n * 2)) * PI * 1.28, q = i % 2 ? r * k : r;
      c.lineTo(-2 + cos(a) * q * 0.98, 8 + sin(a) * q);
    }
    c.lineTo(26, 48);
    c.lineTo(-30, 48);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
    if (width) ((c.lineWidth = width), (c.strokeStyle = plum), c.stroke());
  };
  spikes(12, 38, 1.32, '#8a5636', LINE);
  spikes(10, 28, 1.34, '#b57a45', 0);
  spikes(8, 20, 1.3, '#d9a262', 0);
  // Face, turned up to look into the tree.
  at(c, 6, 14, 0.04 * sin(t * 2), 1, 1, () => {
    inked(c, '#ffe2b8', 'M-24 34C-34 12-28-12-10-16-4-18 2-14 6-12 14-18 26-14 28-2 40 2 42 12 34 16 32 28 22 34 18 36Z', LINE);
    cut(c, '#f0bf88', 'M-20 34C-30 14-24-6-12-10-20 8-16 24-6 34Z');
    ring(c, '#3b1c26', 38, 7, 5.6, 5, 0.01);
    oval(c, '#a87a80', 36.4, 5.2, 1.8, 1.4);
    for (const x of [1, 19]) shut(t, 2.4) ? line(c, plum, 3.2, x - 4, 3, x, 5, x + 4, 3) : (oval(c, plum, x, 2, 4, 5), oval(c, '#ffffff', x - 1.2, 0, 1.6));
    oval(c, '#ff9a80', -8, 13, 6, 4);
    c.beginPath();
    c.moveTo(11, 17);
    c.quadraticCurveTo(19, 25, 28, 17);
    c.lineWidth = 3.4;
    c.strokeStyle = plum;
    c.stroke();
    inked(c, '#ffd2a0', 'M-22-8C-32-10-32-22-22-22-14-22-12-14-14-10Z', 3.4);
  });
  // One from the orchard, that he has not noticed yet.
  at(c, -17, -24, -0.4 + 0.06 * sin(t * 2.3), 1, 1, () => {
    line(c, plum, 4.4, 0, 4, 2, 14);
    cut(c, '#e8503a', 'M0-17L5-8 15-10 11 0 14 8 4 7 0 12-5 7-14 8-11 0-15-10-5-8Z', plum, 3.2);
    line(c, '#ffb27a', 2.2, 0, -10, 0, 8);
    line(c, '#ffb27a', 1.8, -8, -4, 0, 3, 8, -4);
  });
}

function bubble(c: Brush, t: number) {
  const w = 1.2 * sin(t * 2.4);
  const film = (x: number, y: number, r: number, k: number) => at(c, x, y, 0, 1, 1, () => {
    inked(c, '#8fdcec', `M${-r - k} 0C${-r - k} ${-r * 0.56 - 2} ${-r * 0.56} ${-r + k} 0 ${-r + k}S${r + k} ${-r * 0.56} ${r + k} 0 ${r * 0.56} ${r - k} 0 ${r - k} ${-r - k} ${r * 0.56} ${-r - k} 0Z`, LINE);
    oval(c, '#c9f3f6', -r * 0.1, -r * 0.12, r * 0.74, r * 0.74);
    const bow = (ink: string, q: number, from: number, to: number, width: number) => {
      c.beginPath();
      c.arc(0, 0, r * q, from, to);
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.stroke();
    };
    bow('#ff9fc8', 0.8, 0.1, 1.3, r * 0.13);
    bow('#ffe07a', 0.8, 1.3, 2.1, r * 0.13);
    bow('#a79af0', 0.8, -0.8, 0.1, r * 0.13);
    bow('#ffffff', 0.68, PI * 1.08, PI * 1.42, r * 0.17);
    oval(c, '#ffffff', r * 0.34, r * 0.36, r * 0.1);
  });
  film(-5, 5, 34, w);
  film(31, -30 + 2 * sin(t * 1.9), 12, -w * 0.5);
}
function whistle(c: Brush, t: number) {
  at(c, -2, 2, -0.72, 1, 1, () => {
    // Cord first, so it hangs behind.
    line(c, plum, 7, -40, 6, -46, 20, -34, 26, -30, 12);
    line(c, '#e8503a', 3, -40, 6, -46, 20, -34, 26, -30, 12);
    inked(c, '#c9d6dc', 'M-46-9H34V9H-46Q-50 0-46-9Z', LINE);
    cut(c, '#f7fdfb', 'M-46-6.6H33V-2H-47Z');
    cut(c, '#8ea3b0', 'M-46 4H33V6.8H-45Z');
    for (let i = 0; i < 5; i++) oval(c, plum, -34 + i * 11, 0, 3.4, 3.6);
    inked(c, '#1f8d96', 'M24-11.4H46Q53-5 50 10L24 11.4Z', LINE);
    cut(c, '#6fd0c6', 'M26-9H44Q48-6 48.6-3H26Z');
    cut(c, plum, 'M27-3H35L33 5H27Z');
  });
  // Two notes, for anyone in earshot.
  const beat = sin(t * 3);
  for (const [r, k] of [[9, 1], [17, 0.7]]) faint(c, k * (0.75 + 0.25 * beat), () => {
    c.beginPath();
    c.arc(35, -36, r, PI * 0.95 + 2.2, PI * 0.95 + 3.6);
    c.lineWidth = 4;
    c.strokeStyle = '#c4641f';
    c.stroke();
  });
}

// Enamel cup, upside down. `lift` tips it back off whatever is underneath.
function cup(c: Brush, up: boolean, t: number) {
  oval(c, '#3b1c2630', 0, 43, up ? 26 : 42, 5);
  if (up) {
    at(c, -2, 25, 0.05 * sin(t * 3), 0.44, 0.44, () => pickups.acorn(c));
  }
  at(c, up ? 5 : 0, up ? -19 : 6, up ? 0.26 : 0, up ? 0.72 : 1, up ? 0.72 : 1, () => {
    line(c, plum, 13, 27, -16, 44, -14, 44, 6, 32, 12);
    line(c, '#1f8d96', 5, 27, -16, 44, -14, 44, 6, 32, 12);
    inked(c, '#1f8d96', 'M-37 33L-27-32Q0-42 27-32L37 33Q0 43-37 33Z', LINE);
    cut(c, '#5cc7c4', 'M-32 30L-23-29Q-16-33-10-34L-14 34Q-26 33-32 30Z');
    cut(c, '#126068', 'M34 31L25-30Q20-33 16-34L20 35Q28 34 34 31Z');
    cut(c, '#fff3d6', 'M-35.6 20Q0 30 35.6 20L37 33Q0 43-37 33Z', plum, 2.8);
    // The post office's own tree.
    cut(c, '#ffe07a', 'M0-22L11-4H5L14 12H3V18H-3V12H-14L-5-4H-11Z');
    // Its foot, which is on top just now.
    cut(c, '#7edbd4', 'M-25-31.6Q0-40 25-31.6 0-25-25-31.6Z');
    line(c, '#126068', 2.4, -14, -31.4, 0, -29.6, 14, -31.4);
  });
  if (up) glint(c, 21, 29, 9 + 2 * sin(t * 5), gold);
}

function burr(c: Brush) {
  for (const [n, long, ink, edge] of [[17, 47, '#6f8f3c', true], [13, 38, '#a9c455', false]] as const) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU + (edge ? 0 : 0.2), r = i % 2 ? (edge ? 32 : 24) : long;
      c.lineTo(cos(a) * r, 2 + sin(a) * r);
    }
    c.closePath();
    c.fillStyle = ink;
    c.fill();
    if (edge) ((c.lineWidth = LINE), (c.strokeStyle = plum), c.stroke());
  }
  // Split, with a conker looking out.
  inked(c, '#fff0c4', 'M-20-14Q0-24 20-14 26 10 0 24-26 10-20-14Z', 3.4);
  inked(c, '#8a3f22', 'M-13-9Q0-16 13-9 18 8 0 17-18 8-13-9Z', 3);
  cut(c, '#c4703a', 'M-10-7Q-3-11 3-10-5-4-6 7-13 2-10-7Z');
}
function basket(c: Brush) {
  for (const [w, ink] of [[12, plum], [5, '#c98d4a']] as const) {
    c.beginPath();
    c.moveTo(-37, 2);
    c.bezierCurveTo(-34, -58, 34, -58, 37, 2);
    c.lineWidth = w;
    c.strokeStyle = ink;
    c.stroke();
  }
  for (const [x, y, a] of [[-18, -2, -0.4], [17, -2, 0.4], [0, -7, 0]]) at(c, x, y, a, 0.44, 0.44, () => pickups.acorn(c));
  inked(c, '#c98d4a', 'M-44 4H44L34 42Q0 49-34 42Z', LINE);
  c.save();
  cutClip(c, 'M-42 6H42L33 41Q0 47-33 41Z');
  for (let row = 0; row < 4; row++) for (let i = -5; i < 6; i++) {
    const x = i * 11 + (row % 2) * 5.5, y = 12 + row * 9.6;
    cut(c, (i + row) % 3 ? '#e8b56c' : '#f6d092', `M${x - 5} ${y - 3.6}Q${x} ${y - 6} ${x + 5} ${y - 3.6}V${y + 3}Q${x} ${y + 0.6} ${x - 5} ${y + 3}Z`);
  }
  c.restore();
  inked(c, '#e8b56c', 'M-48-1H48V9H-48Z', LINE);
  for (let i = -4; i < 5; i++) line(c, '#9a6030', 2.6, i * 10 - 3, 8, i * 10 + 3, 0);
}
function cutClip(c: Brush, d: string) {
  c.clip(new Path2D(d));
}

// ── Stamps ──────────────────────────────────────────────────────────────────
// Told apart by outline first, then colour, then picture.
const teeth = (() => {
  const W = 41, H = 47, bite = 3.2, p: string[] = [`M${-W} ${-H}`];
  const run = (x0: number, y0: number, x1: number, y1: number, n: number) => {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    for (let i = 0; i < n; i++) {
      const m = ((i + 0.5) * L) / n;
      p.push(`L${x0 + ux * (m - bite)} ${y0 + uy * (m - bite)}A${bite} ${bite} 0 0 0 ${x0 + ux * (m + bite)} ${y0 + uy * (m + bite)}`);
    }
    p.push(`L${x1} ${y1}`);
  };
  run(-W, -H, W, -H, 7), run(W, -H, W, H, 8), run(W, H, -W, H, 7), run(-W, H, -W, -H, 8);
  return p.join('') + 'Z';
})();
function stamp(c: Brush, ground: string, deep: string, picture: () => void) {
  inked(c, '#fffaea', teeth, 2.8);
  cut(c, ground, 'M-33-39H33V39H-33Z', plum, 2.4);
  c.save();
  cutClip(c, 'M-32-38H32V38H-32Z');
  cut(c, deep, 'M-33 22Q-16 14 0 20T33 17V40H-33Z');
  picture();
  c.restore();
}
const stamps: ((c: Brush, t: number) => void)[] = [
  // Disc: the sun over Thimble Meadow.
  (c) => stamp(c, '#a9e2ea', '#6fae5a', () => {
    for (let i = 0; i < 12; i++) at(c, 0, -2, (i * TAU) / 12, 1, 1, () => poly(c, '#fff3bd', -4, -26, 0, -46, 4, -26));
    ring(c, '#ff9a2e', 0, -2, 24, 24, LINE);
    oval(c, '#ffd253', -3, -5, 18);
  }),
  // Square: a parcel.
  (c) => stamp(c, '#f7b0a0', '#d9705f', () => {
    inked(c, '#b9713a', 'M-24-22H24V26H-24Z', LINE);
    cut(c, '#e0a05e', 'M-22-20H10V24H-22Z');
    for (const [w, ink] of [[9, plum], [4, '#fff3d6']] as const) (line(c, ink, w, 0, -20, 0, 24), line(c, ink, w, -22, 2, 22, 2));
    ring(c, '#fff3d6', 0, 2, 6, 6, 3.4);
  }),
  // Triangle: one fir.
  (c) => stamp(c, '#ffe9a0', '#e0b04a', () => {
    line(c, plum, 11, 0, 20, 0, 31);
    line(c, '#9a6030', 5, 0, 20, 0, 31);
    inked(c, '#1f7a5c', 'M0-34L29 22H-29Z', LINE);
    cut(c, '#4fae78', 'M0-29L2 19H-24Z');
    for (const [x, y] of [[-8, 4], [9, 10], [0, -12]]) oval(c, gold, x, y, 3);
  }),
  // Diamond: the kite from Gale Run.
  (c) => stamp(c, '#c9b8f0', '#9a86cf', () => {
    line(c, plum, 3, 0, 24, 8, 30, -2, 35, 6, 40);
    inked(c, '#e8503a', 'M0-34L25-4 0 26-25-4Z', LINE);
    cut(c, '#ffd253', 'M0-30L22-4H0ZM0 22V-4H-22Z');
    line(c, plum, 2.6, 0, -32, 0, 24), line(c, plum, 2.6, -23, -4, 23, -4);
  }),
  // Cross: sails of the windmill.
  (c) => stamp(c, '#8fd6c4', '#3f9a86', () => {
    poly(c, plum, -13, 42, -6, 0, 6, 0, 13, 42);
    poly(c, '#fff3d6', -8, 42, -3, 0, 3, 0, 8, 42);
    for (let i = 0; i < 4; i++) at(c, 0, -3, (i * PI) / 2, 1, 1, () => {
      inked(c, '#fffaea', 'M-7-6H7V-34H-7Z', LINE);
      line(c, '#c98d4a', 2.4, 0, -8, 0, -32), line(c, '#c98d4a', 2, -5, -16, 5, -16), line(c, '#c98d4a', 2, -5, -25, 5, -25);
    });
    ring(c, '#e8503a', 0, -3, 7, 7, 3.6);
  }),
  // Star: something from Brinecombe Strand.
  (c) => stamp(c, '#2f6f9f', '#f0cf8a', () => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5, r = i % 2 ? 13.5 : 32;
      c.lineTo(cos(a) * r, sin(a) * r);
    }
    c.closePath();
    c.fillStyle = '#ff8a4a';
    c.lineWidth = LINE * 2;
    c.strokeStyle = plum;
    c.stroke();
    c.fill();
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + (i * TAU) / 5;
      for (const r of [9, 16, 23]) oval(c, '#ffe0a8', cos(a) * r, sin(a) * r, 3.2 - r * 0.07);
    }
  }),
];
function back(c: Brush) {
  // Face down: gum, a hinge, and the watermark.
  inked(c, '#e9d6a8', teeth, 2.8);
  cut(c, '#1f5f58', 'M-33-39H33V39H-33Z', plum, 2.4);
  c.save();
  cutClip(c, 'M-32-38H32V38H-32Z');
  for (let i = -5; i < 9; i++) (line(c, '#2f7a70', 2.4, i * 12 - 44, -40, i * 12 + 4, 40), line(c, '#2f7a70', 2.4, i * 12 + 4, -40, i * 12 - 44, 40));
  c.restore();
  ring(c, '#e9d6a8', 0, 0, 19, 19, 3);
  cut(c, '#1f5f58', 'M0-14L8-2H4L10 8H2V13H-2V8H-10L-4-2H-8Z');
}

export function token(c: Brush, name: Token, size: number, t: number) {
  c.save();
  c.translate(size / 2, size / 2);
  c.scale(size / 100, size / 100);
  c.lineJoin = c.lineCap = 'round';
  // The bag's things were drawn to be found in a level; here they fill their pocket.
  const kept = (k: number, y: number, draw: () => void) => at(c, 0, y, 0, k, k, draw);
  if (name === 'magpie') kept(0.92, 4.5, () => magpie(c, t));
  else if (name === 'mole') mole(c, t);
  else if (name === 'hedgehog') hedgehog(c, t);
  else if (name === 'honeycake') kept(0.86, 0, () => pickups.honeycake(c));
  else if (name === 'ember') kept(0.92, 3, () => pickups.emberberry(c, t));
  else if (name === 'samara') kept(0.86, 2, () => pickups.samara(c));
  else if (name === 'acorn') kept(0.96, 0, () => pickups.acorn(c));
  else if (name === 'bubble') bubble(c, t);
  else if (name === 'whistle') whistle(c, t);
  else if (name === 'cup' || name === 'cup-lifted') at(c, -4, -2, 0, 0.94, 0.94, () => cup(c, name === 'cup-lifted', t));
  else if (name === 'burr') burr(c);
  else if (name === 'basket') basket(c);
  else if (name === 'stamp-back') back(c);
  else stamps[+name.slice(6)](c, t);
  c.restore();
}
