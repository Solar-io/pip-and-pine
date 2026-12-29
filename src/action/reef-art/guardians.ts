// The three guardians. Each fills the 112 by 52 box the bubble bounces off, faces the way it
// swims, and wears every hit it has taken: `hurt` counts them, `whole` is how many it can take.
import { box, gleam, gold, ivory, line, oval, poly, type Ink } from '../kit';
import { arc, at, curve, hash, strand } from './look';

export type Guardian = 'snapper' | 'turtle' | 'queen';
export const guardianOf = (board: number): Guardian => (['snapper', 'turtle', 'queen'] as const)[Math.floor(board / 10)];
const INK = '#10202e';

/** A strip of sticking plaster, crossed. */
function plaster(c: Ink, x: number, y: number, s = 1, turn = 0.6) {
  at(c, x, y, s, () => {
    for (const a of [0, Math.PI / 2]) {
      c.save();
      c.rotate(a);
      box(c, -9, -3.4, 18, 6.8, 3, INK);
      box(c, -8, -2.5, 16, 5, 2.4, '#ffd9b0');
      c.restore();
    }
    for (const d of [-1, 1]) oval(c, d * 1.2, 0, 0.8, 0.8, '#c98d62');
  }, turn);
}
/** Eyes screwed up at the moment of a hit. */
function wince(c: Ink, x: number, y: number, r: number) {
  line(c, INK, 3, x - r, y - r * 0.8, x + r * 0.5, y, x - r, y + r * 0.8);
}

// --- Old Snapper: a scarred red fish with eyebrows and a grudge. ----------------------------
function snapper(c: Ink, hurt: number, whole: number, t: number, hit: boolean) {
  const f = hurt / whole,
    wag = Math.sin(t * 6) * 5;
  // Tail, with bites out of it as the fight goes on.
  const tail = (o: number, color: string) =>
    curve(c, color, -46, -8 - o, -58, -12 - o, -66 - o, -30 + wag - o, -80 - o, -26 + wag - o, -72 + (f > 0.5 ? 10 : 0), -8 + wag, -72 + (f > 0.5 ? 12 : 0), 8 + wag, -80 - o, 24 + wag + o, -66 - o, 28 + wag + o, -58, 12 + o, -46, 8 + o);
  tail(2.6, INK);
  tail(0, '#a62f3c');
  for (const y of [-14, 0, 14]) line(c, '#e8705a', 2.2, -56, y * 0.4, -72, y + wag);
  // The back fin: tall spines, sail between them.
  const spines = [[-34, -36], [-20, -45], [-4, -47], [12, -43], [26, -34]] as const;
  c.beginPath();
  c.moveTo(-44, -14);
  for (const [i, [x, y]] of spines.entries()) {
    const torn = f > 0.35 && i === 1;
    c.lineTo(x, torn ? y + 15 : y);
    c.lineTo(x + 7, y + (torn ? 20 : 9));
  }
  c.lineTo(36, -16);
  c.closePath();
  c.fillStyle = '#d8503f';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.4;
  c.lineJoin = 'round';
  c.stroke();
  for (const [x, y] of spines) line(c, '#ffb38a', 2, x, y + 7, x - 1, -20);
  // A body as square as the box it guards.
  const body = (o: number, color: string) => curve(c, color, -54 - o, 0, -50 - o, -24 - o, -20, -26 - o, 6, -26 - o, 34, -26 - o, 54 + o, -19 - o, 56 + o, -2, 58 + o, 16 + o, 40, 26 + o, 8, 26 + o, -20, 26 + o, -50 - o, 24 + o, -54 - o, 0);
  body(1.8, INK);
  body(-0.6, '#d8443f');
  c.save();
  body(-0.6, '#d8443f');
  c.clip();
  curve(c, '#a62f3c', -60, -30, 60, -30, 60, -30, 60, -18, 30, -20, -30, -20, -60, -4, -60, -10, -60, -20, -60, -30);
  curve(c, '#ffd9b4', -50, 30, -40, 8, 10, 14, 58, 6, 60, 10, 60, 30, 60, 30, 20, 34, -30, 34, -50, 30);
  // Scales in rows; a hit knocks some of them off for good.
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 7; i++) {
      const x = -44 + i * 9.4 + (row % 2) * 4.7,
        y = -12 + row * 7.4;
      if (x > 16) continue;
      arc(c, '#a62f3c', 1.8, x, y, 4.6, 0.3, Math.PI - 0.3);
    }
  for (let i = 0; i < hurt; i++) {
    const x = -46 + hash(i, 3) * 62,
      y = -16 + hash(i, 5) * 28;
    oval(c, x, y, 6.4, 5.2, '#ff9c86');
    oval(c, x + 1, y + 0.8, 4, 3, '#ffc2a8');
  }
  c.restore();
  // Side fin.
  curve(c, INK, -12, 2, -26, 0, -38, 12, -32, 22, -22, 26, -10, 18, -6, 10, -8, 6, -10, 3, -12, 2);
  curve(c, '#ff8a5c', -13, 4, -24, 3, -34, 13, -30, 20, -21, 23, -11, 16, -8.4, 10, -9, 7, -11, 5, -13, 4);
  // Gill, jaw and the teeth he has left.
  arc(c, '#7f2130', 2.6, 6, 0, 17, -0.9, 1.05);
  curve(c, INK, 22, 11, 36, 5, 52, 4, 60, 6, 64, 14, 58, 25, 42, 26, 30, 25, 22, 20, 22, 11);
  curve(c, '#ff9c7d', 25, 13, 36, 9, 50, 8, 57.6, 9.4, 60, 15, 55, 22.4, 42, 23.4, 31, 22.6, 25, 18, 25, 13);
  for (const [i, x] of [31, 40, 49].entries()) {
    if ((i === 1 && f > 0.45) || (i === 2 && f > 0.75)) continue;
    poly(c, INK, x - 4.4, 12, x, 0.4, x + 4.4, 11);
    poly(c, ivory, x - 2.6, 11, x, 3.6, x + 2.6, 10.4);
  }
  // One eye, and a brow like a hedge.
  const ex = 33,
    ey = -8;
  if (f > 0.6) oval(c, ex, ey, 13, 11.4, '#7a4a8e');
  if (hit) wince(c, ex, ey, 8);
  else {
    oval(c, ex, ey, 9.8, 9.8, INK);
    oval(c, ex, ey, 8, 8, '#fff3cf');
    oval(c, ex + 2.4, ey + 1.6, 3.8, 4.4, INK);
    oval(c, ex + 1.2, ey - 0.4, 1.4, 1.4, '#ffffff');
    if (f > 0.6) {
      c.save();
      c.beginPath();
      c.ellipse(ex, ey, 8, 8, 0, 0, Math.PI * 2);
      c.clip();
      box(c, ex - 10, ey - 10, 20, 9.6, 0, '#b0607a');
      c.restore();
    }
  }
  const brow = hit ? -4 : 0;
  curve(c, INK, 18, -18 + brow, 24, -28 + brow, 42, -26 + brow, 50, -12 + brow, 42, -14 + brow, 30, -12 + brow, 18, -18 + brow);
  curve(c, '#f4efe2', 21, -18.6 + brow, 26, -25.4 + brow, 40, -23.6 + brow, 46, -15 + brow, 39, -16.6 + brow, 30, -15 + brow, 21, -18.6 + brow);
  strand(c, INK, 5, 57, 12, 66, 14, 68, 22, 64, 30);
  strand(c, '#f4efe2', 2.6, 57, 12, 66, 14, 68, 22, 64, 30);
  if (f > 0.25) plaster(c, -30, -14, 1);
  if (f > 0.7) plaster(c, 0, 18, 0.8, 0.2);
}

// --- The Stone Turtle: a walking shrine. ------------------------------------------------------
function turtle(c: Ink, hurt: number, whole: number, t: number, hit: boolean) {
  const f = hurt / whole,
    step = Math.sin(t * 3) * 3;
  // Feet and tail under the shell.
  for (const [x, d] of [[-36, 1], [30, -1]] as const) {
    curve(c, INK, x - 13, 14, x - 20 + d * step, 26, x - 14 + d * step, 36, x + d * step, 35, x + 14 + d * step, 34, x + 14, 24, x + 13, 14, x + 6, 10, x - 6, 10, x - 13, 14);
    curve(c, '#7fa58e', x - 10, 14, x - 16 + d * step, 25, x - 11 + d * step, 32, x + d * step, 31.4, x + 10 + d * step, 31, x + 10, 24, x + 10, 14, x + 4, 12, x - 4, 12, x - 10, 14);
    for (const k of [-6, 0, 6]) oval(c, x + k + d * step, 31, 2, 1.8, '#e6ecd2');
  }
  poly(c, INK, -50, 8, -70, 15, -50, 18);
  poly(c, '#7fa58e', -51, 10.4, -63, 14.6, -51, 16);
  // Head, out in front.
  const hx = hit ? -7 : 0;
  c.save();
  c.translate(hx, 0);
  curve(c, INK, 40, -8, 50, -20, 78, -20, 80, -2, 81, 12, 66, 18, 44, 16, 40, 10, 38, 0, 40, -8);
  curve(c, '#8fb59b', 43, -7, 51, -16.6, 75, -17, 77, -2, 78, 9.6, 65, 15, 46, 13.4, 43, 8, 42, 0, 43, -7);
  curve(c, '#b9d3b4', 60, 2, 66, -1, 76, -1, 77, 0, 77.6, 9, 66, 14, 56, 12.6, 56, 8, 57, 4, 60, 2);
  if (hit) wince(c, 65, -6, 5);
  else {
    oval(c, 65, -7, 5.4, 6, ivory, INK, 1.8);
    oval(c, 66.8, -6, 2.6, 3.2, INK);
    // Heavy, patient lids; they droop as it tires.
    c.save();
    c.beginPath();
    c.ellipse(65, -7, 5.4, 6, 0, 0, Math.PI * 2);
    c.clip();
    box(c, 58, -14, 14, 4.6 + f * 5, 0, '#6d9280');
    c.restore();
  }
  arc(c, INK, 2, 70, f > 0.6 ? 11 : 3, 4.6, f > 0.6 ? 3.7 : 0.5, f > 0.6 ? 5.7 : Math.PI - 0.7);
  if (f > 0.55) plaster(c, 55, -10, 0.62);
  c.restore();
  // The shell is one carved boulder.
  const dome = (o: number, color: string) => curve(c, color, -56 - o, 18 + o, -58 - o, -10, -44, -27 - o, -2, -27 - o, 40, -27 - o, 56 + o, -10, 54 + o, 18 + o, 40, 27 + o, -40, 27 + o, -56 - o, 18 + o);
  dome(1.8, INK);
  dome(-0.6, '#93a1ab');
  c.save();
  dome(-0.6, '#93a1ab');
  c.clip();
  curve(c, '#c0cace', -52, 2, -46, -22, -20, -26, 2, -26, 30, -26, 46, -16, 50, -2, 30, -17, -26, -18, -52, 2);
  box(c, -60, 13, 120, 20, 0, '#6b7a86');
  for (let x = -50; x < 56; x += 15) line(c, INK, 1.8, x, 14, x - 2, 28);
  // Six carved plates with a ring on each.
  for (const [x, y, r] of [[-34, -2, 11], [-1, -8, 14], [32, -2, 11]]) {
    c.beginPath();
    for (let i = 0; i < 6; i++) c.lineTo(x + r * 1.15 * Math.cos((i * Math.PI) / 3), y + r * Math.sin((i * Math.PI) / 3));
    c.closePath();
    c.fillStyle = '#a9b6be';
    c.fill();
    c.strokeStyle = '#5d6b78';
    c.lineWidth = 2.4;
    c.stroke();
    arc(c, '#5d6b78', 2, x, y, r * 0.46, 0.4, 5.6);
  }
  line(c, '#5d6b78', 2.4, -21, -3, -16, -6);
  line(c, '#5d6b78', 2.4, 14, -6, 20, -3);
  // Every hit is a crack, and light comes out of it.
  for (let i = 0; i < hurt; i++) {
    const x = -46 + ((i * 41) % 94),
      y = -20 + hash(i, 8) * 30,
      a = hash(i, 9) * 6.3,
      p = [x, y];
    for (let j = 1; j < 4; j++) p.push(x + j * 6.4 * Math.cos(a + (j % 2 ? 0.7 : -0.5)), y + j * 5.4 * Math.sin(a + (j % 2 ? 0.7 : -0.5)));
    line(c, INK, 5, ...p);
    line(c, '#ffc763', 2.2, ...p);
  }
  if (f > 0.5) for (const [x, y] of [[-54, -14], [44, -24]]) oval(c, x, y, 13, 11, INK), oval(c, x - Math.sign(x) * -2, y - 2, 10, 8, '#ffb14a');
  c.restore();
  // A garden on its back: moss, a small pine and a lantern that has seen better days.
  for (const [x, r] of [[-26, 10], [-13, 12], [3, 12], [18, 10]]) oval(c, x, -25, r + 1.8, 6.4, INK);
  for (const [x, r] of [[-26, 10], [-13, 12], [3, 12], [18, 10]]) oval(c, x, -25, r, 4.6, '#5f9a5a');
  for (const [x, r] of [[-24, 6], [-6, 8], [13, 6]]) oval(c, x, -27, r, 2.4, '#9cc873');
  if (f < 0.75) {
    strand(c, INK, 5.4, -20, -26, -20, -34, -14, -36, -15, -42);
    strand(c, '#8a5a3a', 2.8, -20, -26, -20, -34, -14, -36, -15, -42);
    for (const [x, y, r] of [[-26, -37, 8], [-15, -46, 10], [-7, -38, 7]]) oval(c, x, y, r + 1.6, r * 0.62 + 1.6, INK), oval(c, x, y, r, r * 0.62, '#3f7d56'), oval(c, x - 1, y - 1.6, r * 0.7, r * 0.3, '#7db76c');
  }
  at(c, 12, -27, 1, () => {
    box(c, -6.4, -15, 12.8, 16, 2, INK);
    box(c, -4.6, -13, 9.2, 13, 1.4, '#a9b6be');
    box(c, -3, -11, 6, 7, 1, f > 0.85 ? '#44525e' : '#ffd675');
    poly(c, INK, -12, -13.4, 0, -25, 12, -13.4);
    poly(c, '#7b8a96', -8, -15, 0, -22, 8, -15);
  }, f > 0.35 ? 0.34 : 0);
}

// --- The Lantern Queen: a jelly with a crown, and a lantern on every arm. ---------------------
function queen(c: Ink, hurt: number, whole: number, t: number, hit: boolean) {
  const f = hurt / whole;
  // Three hits put out a lantern, from the outside in.
  const order = [0, 5, 1, 4, 2, 3];
  for (let i = 0; i < 6; i++) {
    const x = -45 + i * 18,
      sway = 5 * Math.sin(t * 1.5 + i * 0.9),
      long = [28, 40, 34, 36, 42, 27][i],
      left = Math.min(3, Math.max(0, whole - hurt - (5 - order.indexOf(i)) * 3)),
      lx = x + sway,
      ly = 28 + long;
    const arm = [x, 20, x - 6, 28 + long * 0.3, x + 7 + sway, 28 + long * 0.6, lx, ly - 7] as const;
    strand(c, INK, 5, ...arm);
    strand(c, left ? '#ffb0b8' : '#8d7fa6', 2.4, ...arm);
    if (left) oval(c, lx, ly, 17, 17, '#ffc45c' + ['', '24', '34', '4a'][left]);
    box(c, lx - 8, ly - 8.4, 16, 17, 6.4, INK);
    box(c, lx - 6, ly - 6.6, 12, 13.4, 4.8, left === 3 ? '#ffc648' : left === 2 ? '#f2a03e' : left ? '#b8693a' : '#3b4358');
    if (left > 1) oval(c, lx, ly, 3, 4.4, '#fff6cf');
    else line(c, INK, 1.8, lx - 4, ly - 4, lx, ly, lx - 2, ly + 4);
    box(c, lx - 5, ly - 10, 10, 3.6, 1.6, left ? gold : '#6a7186');
  }
  // The bell.
  const bell = (o: number, color: string) => curve(c, color, -56 - o, 16 + o, -58 - o, -14, -38, -27 - o, 0, -27 - o, 38, -27 - o, 58 + o, -14, 56 + o, 16 + o, 40, 22 + o, -40, 22 + o, -56 - o, 16 + o);
  bell(1.8, INK);
  bell(-0.6, '#e8748f');
  c.save();
  bell(-0.6, '#e8748f');
  c.clip();
  curve(c, '#b9466e', -60, 26, -48, 4, 48, 4, 60, 26, 60, 30, -60, 30, -60, 26);
  curve(c, '#ffb3bd', -50, -2, -46, -20, -24, -25, 0, -25, 14, -25, 24, -23, 30, -20, 4, -21, -34, -18, -50, -2);
  for (const [x, y, r] of [[-38, -6, 4], [-27, -15, 3], [37, -7, 4], [27, -15.4, 3], [44, 2, 2.6], [-45, 3, 2.6]]) oval(c, x, y, r, r, '#ffe0a0');
  // Tears, stitched up again.
  for (let i = 0; i < Math.floor(hurt / 2); i++) {
    const x = [-32, 30, -16, 41, -44, 17, 4, -26, 34][i],
      y = [6, -17, -18, 6, -8, 9, -21, -8, -4][i];
    line(c, INK, 2.6, x - 7, y - 3, x, y + 2, x + 7, y - 1);
    for (const k of [-4, 1, 5]) line(c, INK, 1.7, x + k, y - 3.6, x + k + 1, y + 4);
  }
  c.restore();
  // Lace.
  for (let i = 0; i < 9; i++) oval(c, -48 + i * 12, 20, 7.6, 7.4, INK);
  for (let i = 0; i < 9; i++) oval(c, -48 + i * 12, 19.4, 6, 5.8, i % 2 ? '#fff0d8' : '#ffd6cf'), oval(c, -48 + i * 12, 20.4, 2, 2, '#e8748f');
  // Her face: bored, then cross, then very tired.
  for (const d of [-1, 1]) {
    const x = d * 15;
    if (hit) wince(c, x * 1, -4, d * -6);
    else if (f < 0.34) {
      arc(c, INK, 3, x, -6, 6, 0.15, Math.PI - 0.15);
      for (const k of [-5, 0, 5]) line(c, INK, 2, x + k, -1 + (k ? 0 : 1.4), x + k * 1.5, 3.4 + (k ? 0 : 1.6));
    } else {
      oval(c, x, -3, 6, 6.8, ivory, INK, 2);
      oval(c, x, -1.6, 2.9, 3.6, INK);
      line(c, INK, 3.4, x - 7 * d, f < 0.7 ? -8 : -13, x + 6 * d, f < 0.7 ? -13 : -8);
    }
    oval(c, d * 26, 4.6, 5, 3, '#ff9aa8');
  }
  if (hit) oval(c, 0, 9, 3.6, 4.4, INK);
  else if (f < 0.34) arc(c, INK, 2.4, 0, 5, 4, 0.4, Math.PI - 0.4);
  else arc(c, INK, 2.4, 0, 11, 4, 3.6, 5.8);
  // The crown slips.
  at(c, f > 0.5 ? 12 : 0, -25, 1, () => {
    const crown = [-17, 0, -20, -17, -9, -9, 0, -23, 9, -9, 20, -17, 17, 0] as const;
    line(c, INK, 6, ...crown, -17, 0);
    poly(c, gold, ...crown);
    line(c, '#fff0b8', 2, -14, -2.4, 14, -2.4);
    if (f < 0.8) oval(c, 0, -7.4, 3, 3.6, '#ff5f6d');
    for (const [x, y] of [[-20, -18], [0, -24], [20, -18]]) oval(c, x, y, 3.2, 3.2, ivory, INK, 1.6);
  }, f > 0.5 ? 0.3 : 0);
  if (f > 0.75) plaster(c, -36, -13, 0.9);
}

const draw: Record<Guardian, typeof snapper> = { snapper, turtle, queen };
/** Paint a guardian around its middle. `side` is the way it swims, from -1 to 1. */
export function guardian(c: Ink, who: Guardian, hurt: number, whole: number, t: number, side = 1, hit = false) {
  c.save();
  if (hit) c.scale(1.05, 0.92);
  // The queen looks straight at you; the others turn round.
  if (who !== 'queen') c.scale(side, 1);
  draw[who](c, hurt, whole, t, hit);
  c.restore();
  if (hit) for (const [x, y] of [[-66, -26], [66, -30], [0, 44]]) gleam(c, x, y, 9, '#fff3b8');
}
