// Ladders go up, chutes go down: warm wood against cold blue, so neither needs reading twice.
import type { Brush } from '../../runner/ink';
import { grain, oval } from '../../runner/ink';
import type { Tone, Trail } from './land';
import { along, anchor, curve, type Point } from './ground';

function path(c: Brush, points: Point[], ink: string, width: number, dx = 0, dy = 0) {
  c.beginPath();
  for (const p of points) c.lineTo(p.x + dx, p.y + dy);
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = width;
  c.strokeStyle = ink;
  c.stroke();
}

function chute(c: Brush, l: Tone, top: number, bottom: number) {
  const points = curve(top, bottom);
  const snow = top > 48; // starts in the snow; the others carry meltwater
  const end = points[32];
  const start = points[0];
  c.save();
  c.globalAlpha = 0.24;
  path(c, points, '#10222e', 39, 6, 9);
  c.restore();
  // A pool or drift to land in.
  oval(c, l('#23465c'), end.x, end.y + 6, 41, 23);
  oval(c, l(snow ? '#ffffff' : '#bfe9ea'), end.x, end.y + 6, 37, 19.5);
  path(c, points, l('#23465c'), 41);
  path(c, points, l(snow ? '#ffffff' : '#d8f1ea'), 35.5);
  path(c, points, l(snow ? '#6fb4d6' : '#2f8fb6'), 25);
  path(c, points, l(snow ? '#a9dcee' : '#58b9d3'), 19, 0, 2);
  // Two bright lines keep to the inside of every bend.
  for (const [shift, width] of [[-4.4, 3.4], [4.4, 2.2]]) {
    c.save();
    c.setLineDash([34, 22, 12, 26]);
    path(c, points.slice(2, -2), l(snow ? '#f3fdff' : '#c4f1f0'), width, shift, -2);
    c.restore();
  }
  oval(c, l('#23465c'), start.x, start.y, 30, 22);
  oval(c, l(snow ? '#ffffff' : '#d8f1ea'), start.x, start.y, 26.5, 18.5);
  oval(c, l(snow ? '#4f97c2' : '#246f97'), start.x, start.y, 19.5, 12.5);
  oval(c, l(snow ? '#8ccbe5' : '#3fa3c4'), start.x, start.y + 3, 15.5, 8.6);
  oval(c, l(snow ? '#d7eef6' : '#7fd0dd'), end.x, end.y + 6, 25, 11);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    oval(c, l('#ffffff'), end.x + Math.cos(a) * 32, end.y + 6 + Math.sin(a) * 15, 5 + 4 * grain(i + top));
  }
}

function ladder(c: Brush, l: Tone, foot: number, top: number) {
  const a = anchor(foot);
  const b = anchor(top);
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  const from = -16;
  const to = long + 18;
  const rail = (y: number, ink: string, width: number, dx = 0, dy = 0) => path(c, [{ x: from + dx, y: y + dy }, { x: to + dx, y: y + dy }], ink, width);
  const steps = Math.round((long - 8) / 27);
  const rungs = Array.from({ length: steps + 1 }, (_, i) => 5 + ((long - 10) * i) / steps);
  const half = 17;
  c.save();
  c.globalAlpha = 0.26;
  c.rotate(-Math.atan2(b.y - a.y, b.x - a.x));
  c.translate(7, 9);
  c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  for (const y of [-half, half]) rail(y, '#10222e', 11);
  for (const x of rungs) path(c, [{ x, y: -half }, { x, y: half }], '#10222e', 8);
  c.restore();
  for (const x of rungs) {
    path(c, [{ x, y: -half }, { x, y: half }], l('#3b2320'), 11.5);
    path(c, [{ x, y: -half }, { x, y: half }], l('#e2a45c'), 6.5);
    path(c, [{ x: x + 1.6, y: -half + 4 }, { x: x + 1.6, y: half - 4 }], l('#ffd596'), 1.8);
  }
  for (const y of [-half, half]) {
    rail(y, l('#3b2320'), 14);
    rail(y, l('#c47c3e'), 8.6);
    path(c, [{ x: from + 4, y: y - 1.8 }, { x: to - 4, y: y - 1.8 }], l('#efb670'), 2.2);
  }
  // Rope where the first and last rungs are tied on.
  for (const x of [rungs[0], rungs[rungs.length - 1]])
    for (const y of [-half, half]) {
      path(c, [{ x: x - 4, y: y - 6 }, { x: x + 4, y: y + 6 }], l('#fff0c8'), 3);
      path(c, [{ x: x + 4, y: y - 6 }, { x: x - 4, y: y + 6 }], l('#fff0c8'), 3);
    }
  c.restore();
}

export function ways(c: Brush, l: Tone, trail: Trail) {
  c.save();
  for (const [top, bottom] of trail.chutes) chute(c, l, top, bottom);
  for (const [foot, top] of trail.ladders) ladder(c, l, foot, top);
  c.restore();
}
/** Bright flecks running down each chute, so the way down is plain. */
export function flow(c: Brush, runs: Point[][], time: number) {
  for (const points of runs)
    for (let i = 0; i < 4; i++) {
      const part = (time * 0.16 + i / 4) % 1;
      const p = along(points, 0.06 + part * 0.88);
      c.globalAlpha = 0.9 * Math.sin(part * Math.PI);
      oval(c, '#ffffff', p.x, p.y, 4.4, 3.2);
    }
  c.globalAlpha = 1;
}
