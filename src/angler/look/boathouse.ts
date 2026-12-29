// The boathouse wall: painted boards, a lamp, and the plaques the big ones hang on.
import type { Species } from '../types';
import { cuts, fish, lantern } from './fish';
import { coal, dice, glow, line, oval, poly, stipple, veil, type Brush } from './ink';
import { girth } from './prize';

/** Tongue-and-groove boards in the boat's own green, with a skirting along the floor. */
export function boards(c: Brush, w: number, h: number) {
  const roll = dice(11),
    foot = h - Math.min(54, h * 0.07),
    wide = w < 560 ? 46 : 64,
    lampX = w / 2;
  for (let x = 0; x < w; x += wide) {
    c.fillStyle = ['#1a5049', '#1d564f', '#184a44', '#1b524c'][Math.floor(roll() * 4)];
    c.fillRect(x, 0, wide, h);
    // A few long strokes of grain under the paint, cut with a knife.
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const gx = x + 8 + roll() * (wide - 16),
        gy = roll() * h;
      line(c, '#123d39', 1.4, gx, gy, gx + roll(-2, 2), gy + 40 + roll() * 130);
    }
    if (roll() < 0.4) {
      const kx = x + wide * roll(0.3, 0.7),
        ky = roll() * foot;
      oval(c, '#123d39', kx, ky, 4, 6.4);
      oval(c, '#1f5c55', kx, ky, 1.6, 3);
    }
    line(c, '#0c2f2d', 2.6, x, 0, x, h);
    line(c, '#2b6f66', 1.2, x + 2.4, 0, x + 2.4, h);
  }
  // Lamplight pools at the top and gives out in dots.
  glow(c, lampX, -h * 0.05, Math.max(w * 0.62, h * 0.5), '#ffd98a' + veil(0.34));
  c.save();
  c.translate(0, h * 0.02);
  stipple(c, '#ffe2a0' + veil(0.16), w * 0.08, w * 0.92, 0, h * 0.42, roll, 0.7);
  c.restore();
  // The skirting.
  c.fillStyle = '#0f3a37';
  c.fillRect(0, foot, w, h - foot);
  c.fillStyle = '#8a5530';
  c.fillRect(0, foot - 7, w, 9);
  c.fillStyle = '#c08a4c';
  c.fillRect(0, foot - 7, w, 2.6);
  line(c, coal, 2, 0, foot + 3, w, foot + 3);
}

/** A board with bitten corners, from the same die as the tickets. */
function die(c: Brush, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w - r, y + r, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w - r, y + h - r, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x + r, y + h - r, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x + r, y + r, x + r, y);
  c.closePath();
}
/** The fish as one flat shape. It is cut at the size it hangs, where the sea's own stamps would blur. */
function shade(c: Brush, kind: Species, ink: string) {
  const { box: [l, t, r, b], pose } = cuts[kind],
    fine = c.getTransform().a,
    sheet = document.createElement('canvas');
  sheet.width = Math.ceil((r - l) * fine);
  sheet.height = Math.ceil((b - t) * fine);
  const s = sheet.getContext('2d');
  if (!s || !sheet.width || !sheet.height) return;
  s.scale(fine, fine);
  s.translate(-l, -t);
  pose(s, 0.1);
  s.globalCompositeOperation = 'source-atop';
  s.fillStyle = ink;
  s.fillRect(l, t, r - l, b - t);
  c.drawImage(sheet, l, t, sheet.width / fine, sheet.height / fine);
}
/** One plaque, `w` by `h`, with its fish above the last `foot` pixels, where the plate goes. */
export function plaque(c: Brush, kind: Species, w: number, h: number, foot: number, weight: number) {
  const roll = dice(cuts[kind].box[2] + 3),
    landed = weight > 0,
    m = 7,
    r = Math.min(17, w * 0.08),
    [edge, wood, grain, bevel] = landed ? ['#d99c58', '#ad6b38', '#935528', '#7b4420'] : ['#8d6a45', '#6f4d31', '#614127', '#523520'];
  die(c, m + 3, m + 6, w - 2 * m, h - 2 * m, r);
  c.fillStyle = '#04181c9c';
  c.fill();
  die(c, m, m, w - 2 * m, h - 2 * m, r);
  c.fillStyle = coal;
  c.fill();
  die(c, m + 2.6, m + 2.6, w - 2 * m - 5.2, h - 2 * m - 5.2, r);
  c.fillStyle = edge;
  c.fill();
  die(c, m + 6.6, m + 7.4, w - 2 * m - 13.2, h - 2 * m - 14, r);
  c.fillStyle = bevel;
  c.fill();
  c.save();
  die(c, m + 8, m + 9.4, w - 2 * m - 16, h - 2 * m - 17.4, r);
  c.clip();
  c.fillStyle = wood;
  c.fillRect(0, 0, w, h);
  c.lineCap = 'round';
  for (let y = m + 14; y < h - m; y += 9 + roll() * 7) {
    const x = m + 8 + roll() * w * 0.5;
    c.strokeStyle = grain;
    c.lineWidth = 1.3 + roll() * 1.5;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w * 0.2, y + roll(-5, 5), x + w * (0.25 + roll() * 0.35), y + roll(-2, 2));
    c.stroke();
  }
  c.restore();
  for (const [x, y] of [[m + 17, m + r + 9], [w - m - 17, m + r + 9]]) {
    oval(c, coal, x, y, 3.7);
    oval(c, landed ? '#ffd25a' : '#b39a6a', x, y, 2.6);
    line(c, coal, 1, x - 1.6, y + 0.8, x + 1.6, y - 0.8);
  }
  const { box } = cuts[kind],
    [l, t, right, b] = box,
    long = right - l,
    tall = b - t,
    roomy = h - foot - m - 12,
    // Kinds keep their order of size, though a minnow at true scale would be lost. Records grow the fish.
    scale = Math.min(((w * 0.76) / 146) * (146 / long) ** 0.6 * (landed ? girth(kind, weight) : 1), (w * (kind === 'oldtom' ? 0.86 : 0.93)) / long, (roomy * 0.98) / tall);
  function mount() {
    c.translate(w / 2, m + 7 + roomy / 2);
    c.scale(scale, scale);
    c.translate(-(l + right) / 2, -(t + b) / 2);
  }
  c.save();
  mount();
  if (landed) {
    // A shadow on the wood: the fish stands proud of its board.
    c.save();
    c.translate(3 / scale, 6 / scale);
    c.globalAlpha = 0.5;
    shade(c, kind, '#3a1e0e');
    c.restore();
    cuts[kind].pose(c, 0.1);
  } else shade(c, kind, '#432b1a');
  c.restore();
  if (!landed || kind !== 'lanternfish') return;
  // Its lamp lights the wood and stops at the frame.
  c.save();
  die(c, m + 8, m + 9.4, w - 2 * m - 16, h - 2 * m - 17.4, r);
  c.clip();
  mount();
  lantern(c, 34, -24, 1);
  c.restore();
}
/** The picture on the button that opens the wall. */
export function badge(c: Brush, size: number) {
  c.scale(size / 32, size / 32);
  die(c, 1, 3, 30, 26, 5);
  c.fillStyle = '#ad6b38';
  c.fill();
  c.strokeStyle = '#ffc94f';
  c.lineWidth = 1.8;
  c.stroke();
  c.save();
  c.translate(16.5, 13.5);
  c.scale(0.4, 0.4);
  fish(c, 'minnow', 0.1);
  c.restore();
  poly(c, '#ffc94f', 9, 21.5, 23, 21.5, 23, 25.5, 9, 25.5);
}
