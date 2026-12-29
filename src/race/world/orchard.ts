import { courses, lap, sample, type Sample } from '../circuit';
import { landmark as drawLandmark, roadside } from './landmarks';
import { noise, type Palette } from './valley';
import { near, type View } from './view';

export type Paint = (depth: number, draw: () => void) => void;

// Small carved silhouettes on camera-facing planes. Units are metres; foot and
// scale come from one world point, never from the distance along the spline.
function tree(v: View, p: Palette, seed: number, apple: boolean, small: boolean) {
  const [deep, mid, light] = p.leaf;
  const { c } = v;
  c.fillStyle = '#28353a40';
  c.beginPath();
  c.ellipse(0.34, 0, 1.81, 0.31, 0, 0, Math.PI * 2);
  c.fill();
  v.poly('#60373b', [-0.31, 0, -0.18, -2, 0.19, -2, 0.33, 0]);
  if (!small) v.poly('#ce7542', [-0.21, 0, -0.16, -2, -0.05, -2, -0.03, 0]);
  if (apple) {
    v.oval(deep, 0, -3.14, 1.95, 1.7);
    v.oval(mid, -0.32, -3.5, 1.72, 1.45);
    v.oval(light, -0.62, -4.25, 1.15, 0.91);
    if (!small) {
      v.oval(mid, 1.05, -3.83, 0.87, 0.85);
      v.oval(light, -1.32, -3.82, 0.68, 0.55);
      for (let i = 0; i < 7; i++) {
        const x = Math.sin(i * 2.41 + seed) * 1.36,
          y = -3.24 + Math.cos(i * 2.41 + seed) * 1.07;
        v.oval('#892738', x, y, 0.22, 0.26);
        v.oval(i % 3 ? '#ff4935' : '#ffc133', x, y - 0.065, 0.207, 0.21);
        v.oval('#fff5c4', x - 0.07, y - 0.15, 0.059);
        v.poly('#21563e', [x, y - 0.28, x + 0.07, y - 0.41, x + 0.31, y - 0.43, x + 0.19, y - 0.29]);
      }
    }
  } else {
    for (let i = 0; i < (small ? 2 : 3); i++) {
      const y = -1.1 - i * (small ? 1.65 : 1.37),
        w = 1.94 - i * 0.34;
      v.poly(deep, [
        -w,
        y - 0.15,
        -0.06,
        y - 3.31,
        w,
        y - 0.1,
        w * 0.55,
        y - 0.18,
        w * 0.62,
        y + 0.14,
        0,
        y - 0.04,
        -w * 0.61,
        y + 0.09,
        -w * 0.5,
        y - 0.19,
      ]);
      v.poly(i === 2 ? light : mid, [-w, y - 0.15, -0.06, y - 3.31, w * 0.18, y - 0.39, -w * 0.56, y - 0.67]);
      if (!small) v.poly(light, [-w * 0.73, y - 0.65, -0.06, y - 3.31, -0.35, y - 1.1, -0.63, y - 1.33]);
    }
  }
}

function mill(v: View, color: string) {
  // Whitewash, cedar shingles, little shutters, rotating four-sail pinwheel.
  v.poly('#8e4134', [-3, 0, -4, -10, 4, -10, 3, 0]);
  v.poly('#fff3c7', [-2.74, 0, -3.5, -10, 2, -10, 1.6, 0]);
  v.poly('#3e2750', [-5, -9, 0, -14.8, 5, -9, 4, -8.34, -4, -8.34]);
  v.poly(color, [-5, -9, 0, -14.8, 5, -9]);
  v.poly('#ff8862', [-5, -9, 0, -14.8, -1.32, -9]);
  v.poly('#59404a', [-1, 0, -1, -3, 1, -3, 1, 0]);
  for (const side of [-1, 1]) {
    const x = side * 1.95;
    v.poly('#26435c', [x - 0.62, -5, x - 0.62, -7, x + 0.62, -7, x + 0.62, -5]);
    v.poly('#ffb538', [x - 0.45, -5.27, x - 0.45, -6.74, x + 0.45, -6.74, x + 0.45, -5.27]);
  }
  const { c } = v;
  c.save();
  c.translate(0, -10);
  c.rotate(v.s.time * 0.53);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    v.poly('#63334a', [-0.29, 0, -0.29, -8.3, 2, -8.3, 1.24, -2.8, 0.25, -2.8, 0.25, 0]);
    v.poly('#fff9de', [0.18, -3.15, 0.18, -8, 1.67, -8, 1, -3.15]);
    v.poly('#ffc046', [0.18, -6, 0.18, -7, 1.5, -7, 1.34, -6]);
  }
  v.oval('#63334a', 0, 0, 1.23);
  v.oval('#ffd157', -0.1, -0.1, 0.82);
  c.restore();
}
function cottage(v: View, color: string) {
  v.poly('#783549', [-4, 0, -4, -5, 0, -8, 4, -5, 4, 0]);
  v.poly('#ffe4aa', [-3.7, 0, -3.7, -5, 0, -8, 3.7, -5, 3.7, 0]);
  v.poly('#923345', [2, -6, 2, -9, 3, -9, 3, -4]);
  v.poly('#522e40', [-5, -4.2, 0, -9, 5, -4.2, 4, -4, 0, -7.4, -4, -4]);
  v.poly(color, [-5, -4.6, 0, -9, 5, -4.6, 4, -4.4, 0, -8, -4, -4.4]);
  v.oval('#763642', 0, -5.24, 0.82);
  v.oval('#7ae3ec', 0, -5.24, 0.58);
  v.poly('#813f39', [-0.86, 0, -0.86, -3, 0.86, -3, 0.86, 0]);
  for (const side of [-1, 1]) {
    const x = 2.42 * side;
    v.poly('#944539', [x - 1, -1, x - 1, -3, x + 1, -3, x + 1, -1]);
    v.poly('#48b6d4', [x - 0.6, -1.23, x - 0.6, -2.8, x + 0.6, -2.8, x + 0.6, -1.23]);
    v.poly('#ff5131', [x - 1, -0.6, x - 1, -1.29, x + 1, -1.29, x + 1, -0.6]);
  }
}
function flowers(v: View, n: number) {
  for (let i = 0; i < 4; i++) {
    const x = 0.4 * i - 0.7,
      h = 0.3 + 0.4 * noise(n + i);
    v.poly('#35783e', [x - 0.33, 0, x - 0.46, -0.37, x, -0.13, x + 0.38, -0.49, x + 0.34, 0]);
    v.oval(i % 2 ? '#ffce2b' : '#fff9e4', x, -h, 0.19);
    v.oval(i % 2 ? '#fc6230' : '#ffac10', x, -h, 0.085);
  }
}

function rail(v: View, p: Palette, a: Sample, b: Sample, side: number, i: number) {
  const x = side * (a.width + 1.35),
    y = x + 0.39 * side;
  const quad = (color: string, lo: number, hi: number) =>
    v.face(color, [v.at(a, x, lo), v.at(b, x, lo), v.at(b, x, hi), v.at(a, x, hi)], true);
  quad('#263444', -0.09, 0.91);
  quad(i % 12 ? p.rail : '#fff4cb', 0.19, 0.87);
  v.face('#fff1b2', [v.at(a, x, 0.91), v.at(a, y, 0.91), v.at(b, y, 0.91), v.at(b, x, 0.91)], true);
  if (i % 12 === 0) {
    const q = sample(v.s.course, i + 2);
    v.face('#ed493c', [v.at(a, x, 0.19), v.at(a, x, 0.87), v.at(q, x, 0.87), v.at(q, x, 0.19)]);
  }
}
function sign(v: View, turn: number) {
  v.poly('#703548', [-0.16, 0, -0.16, -2, 0.16, -2, 0.16, 0]);
  v.poly('#273249', [-1.83, -1.1, -1.83, -3.16, 1.83, -3.16, 1.83, -1.1]);
  for (const x of [-0.84, 0.64]) {
    v.poly('#ffdf26', [
      x - 0.86 * turn,
      -2.96,
      x,
      -2.96,
      x + 0.82 * turn,
      -2.13,
      x,
      -1.3,
      x - 0.86 * turn,
      -1.3,
      x - 0.04 * turn,
      -2.13,
    ]);
  }
}

export function orchard(v: View, p: Palette, queue: Paint) {
  const course = v.s.course;
  const { line } = courses[course];
  const start = Math.floor(v.s.distance / 4) * 4 - 40;
  for (let d = start; d <= start + 208; d += 4) {
    const i = ((d % lap) + lap) % lap,
      a = line[i],
      b = line[(i + 4) % lap];
    const center = v.camera(a);
    if (!v.visible(center, 43)) continue;
    for (const side of [-1, 1]) {
      const outside = a.bend * side < -0.38;
      if (outside || i < 32 || i >= lap - 32 || (i >= 480 && i <= 596)) {
        const foot = v.at(a, side * (a.width + 1.35));
        if (v.visible(foot, 5))
          queue((foot.z + v.at(b, side * (b.width + 1.35)).z) / 2, () => rail(v, p, a, b, side, i));
      }
      // Two staggered rows of apple trees and firs with gaps for the village.
      const n = i + side,
        r = noise(n),
        turn = a.bend * side;
      // The seaward side needs open water; tall silhouettes stay outside
      // turns. Stagger the opposite bank to leave a sight line to the tower.
      const bank = Math.abs(a.bend) > 0.1 ? -Math.sign(a.bend) : i % 160 < 80 ? 1 : -1;
      // Once per 240 m shift the landmark clear of a chevron station.
      const station = i % 240 === 52 || i % 240 === 136 || i % 240 === 212;
      const landmark = course === 0 ? i % 160 === (side === 1 ? 52 : 132) : station && side === bank;
      const board = outside && i % 12 === 0;
      const flower = i % 8 === 4 && !board && !landmark;
      if (course && !landmark && !board) {
        if (flower) {
          if (i % 16 !== 4 || (course === 3 && turn > 0.24)) continue;
        } else {
          if (turn > 0.25 || (i % 80 >= 32 && i % 80 <= 56)) continue;
          if (course === 1 && (i % 48 !== (side > 0 ? 0 : 24) || turn > 0.1)) continue;
        }
      }
      if (flower && center.z > (course === 3 ? 80 : 32)) continue;
      if (center.z > 62 && i % 8 !== 0 && !landmark && !board) continue;
      if (turn > 0.52 && !board && !flower) continue;
      const x =
        side * (board ? 11.35 : flower ? 11.16 + r : landmark ? 23 : course === 1 ? 20 + 6 * r : 14 + 5 * r);
      const foot = v.at(a, x, board || flower ? 0.2 : course && (landmark || course === 1) ? 1.65 : 0.79);
      if (foot.z < 2 || !v.visible(foot, landmark ? 18 : flower ? 2 : 9)) continue;
      const pt = v.screen(foot);
      if (pt.y > v.base + 80 || Math.abs(pt.x - v.mid) > v.mid + pt.scale * (landmark ? 9 : 4)) continue;
      queue(foot.z, () => {
        const { c } = v,
          scale = pt.scale * (landmark || board || flower ? 1 : 0.84 + 0.68 * noise(i + side * 7));
        c.save();
        c.translate(pt.x, pt.y);
        c.scale(scale, scale);
        if (board) sign(v, -side);
        else if (course && landmark) drawLandmark(v, i);
        else if (course) roadside(v, i, side, flower);
        else if (landmark) {
          if (i % 320 === 52) mill(v, '#dc3336');
          else cottage(v, i % 320 === 132 ? '#f84626' : p.rail);
        } else if (flower) flowers(v, i);
        else tree(v, p, n, i % 96 < 48 !== side < 0, foot.z > 48);
        c.restore();
      });
      if (course || flower || board || landmark || turn > 0.2 || foot.z > 69) continue;
      const far = v.at(a, side * (24 + 9 * r), 2.36);
      if (far.z <= near || !v.visible(far, 5)) continue;
      const pt2 = v.screen(far);
      queue(far.z, () => {
        const { c } = v;
        c.save();
        c.translate(pt2.x, pt2.y);
        c.scale(pt2.scale * 1.83, pt2.scale * 1.83);
        tree(v, p, n, false, true);
        c.restore();
      });
    }
  }
  // A timber bridge at the seam, with a gold apple and pennant bunting.
  const stripe = line[0],
    cam = v.camera(stripe);
  if (!v.visible(cam, 15) || cam.z < 2) return;
  queue(cam.z, () => {
    const pt = (x: number, h: number) => v.at(stripe, x, h);
    const panel = (color: string, x: number, y: number, w: number, h: number) =>
      v.face(color, [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)]);
    for (const side of [-1, 1]) {
      const x = side * 10;
      panel('#713343', x - 0.66, 0, 1.32, 10);
      panel('#d77036', x - 0.42, 0, 0.7, 9);
      panel('#ffbd35', x - 0.9, 0, 1.8, 1.9);
      panel('#ffefbf', x - 0.82, 2, 1.64, 0.46);
      v.face('#853c35', [pt(x, 5.5), pt(x, 7.5), pt(x - 2.5 * side, 7.5)]);
    }
    panel('#64263c', -11, 7.32, 22, 2.4);
    panel('#e23732', -11, 7.6, 22, 2.3);
    panel('#ffe49a', -11.25, 9.7, 22.5, 0.34);
    for (let j = -10; j < 10; j++) {
      if (j < -2 || j >= 2) panel(j % 2 ? '#fffce4' : '#26394c', j, 8.04, 1, 0.94);
      v.face(j % 2 ? '#ffd53a' : '#039591', [pt(j, 7.41), pt(j + 1, 7.41), pt(j + 0.5, 6.51)]);
    }
    const badge = v.at(stripe, 0, 8.94);
    if (badge.z >= near) {
      const { x, y, scale: r } = v.screen(badge);
      v.oval('#742941', x, y, 2.26 * r);
      v.oval('#ffc13b', x, y, 2 * r);
      if (course) {
        v.oval(p.rail, x, y, 1.67 * r);
        v.poly('#fff9df', [
          x - r,
          y + r,
          x - r,
          y - 1.16 * r,
          x + 1.32 * r,
          y - 0.56 * r,
          x - 0.68 * r,
          y,
          x - 0.68 * r,
          y + r,
        ]);
        return;
      }
      for (const sign of [-1, 1]) v.oval('#df2e33', x + sign * 0.46 * r, y + 0.27 * r, 0.82 * r, 1.03 * r);
      v.oval('#19735d', x + 0.47 * r, y - 1.08 * r, 0.66 * r, 0.32 * r);
      v.oval('#fff3b4', x - 0.74 * r, y - 0.12 * r, 0.2 * r, 0.28 * r);
    }
  });
}
