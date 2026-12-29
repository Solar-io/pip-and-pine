import { courses, lap, sample, type Feature, type Sample } from '../circuit';
import type { Point } from '../grid';
import { type View } from './view';
import { noise, type Palette } from './valley';

// Bind strips to integer stations, never the moving eye. The same pair of
// vertices belongs to both neighbouring strips, including across lap zero.
export function track(v: View, p: Palette) {
  const { line, features } = courses[v.s.course];
  const start = Math.floor(v.s.distance / 2) * 2 - 20;
  const ground: { depth: number; a: Sample; b: Sample; i: number; step: number }[] = [];
  let step = 2;
  for (let d = start; d < start + 218; d += step) {
    const i = ((d % lap) + lap) % lap,
      a = line[i];
    step = i === 0 ? 2 : d - start >= 100 && i % 8 === 0 ? 8 : d - start >= 60 && i % 4 === 0 ? 4 : 2;
    const b = line[(i + step) % lap];
    const cam = v.camera(a);
    if (v.visible(cam, 37)) ground.push({ a, b, i, step, depth: cam.z });
  }
  ground.sort((a, b) => b.depth - a.depth);
  for (const { a, b, i, depth } of ground) {
    const w = a.width;
    const verge = (q: Sample, sign: number) => {
      // Grow terraces on the outside; don't invert the ribbon inside a tight bend.
      const extent = sign * q.bend > 0.4 ? 14 : sign * q.bend > 0.1 ? 23 : 37;
      return v.at(q, sign * extent, Math.min(3, (extent - 10) * 0.14));
    };
    for (const side of [-1, 1]) {
      const l = v.at(a, side * w),
        r = v.at(b, side * w);
      v.face(p.grass, [l, r, verge(b, side), verge(a, side)], true);
      if (depth > 48) continue;
      const x = side * (w + 1.6 + noise(i) * 2.8);
      v.face(i % 4 ? p.meadow : p.shade, [l, r, v.at(b, x, 0.16), v.at(a, side * (w + 1.4), 0.1)]);
    }
  }
  for (const { a, b, i, depth, step } of ground) {
    const w = a.width;
    function strip(col: string, x: number, y: number, h = 0) {
      v.face(col, [v.at(a, x, h), v.at(b, x, h), v.at(b, y, h), v.at(a, y, h)], true);
    }
    strip(depth > 82 ? p.dirt[2] : p.dirt[(i / 2) % 3], -w, w);
    if (depth < 41) {
      // Twin worn racing lines and short dry-brush flecks move under the wheels.
      for (const k of [-1, 1]) {
        const line = k * 2.4 + 1.8 * Math.sin((i * Math.PI) / 40);
        const end = k * 2.4 + 1.8 * Math.sin(((i + step) * Math.PI) / 40);
        const r = noise(i + k);
        v.face('#7c3b2521', [
          v.at(a, line - 0.55),
          v.at(a, line + 0.62),
          v.at(b, end + 0.61),
          v.at(b, end - 0.53),
        ]);
        if (depth < 28 && i % 4 === 0) {
          const x = k * (0.6 + 7 * r);
          v.face('#88462739', [v.at(a, x), v.at(a, x + 0.17), v.at(b, x + 0.13)]);
          v.face('#ffecad70', [v.at(b, x - 0.2), v.at(b, x + 0.02), v.at(a, x - 0.32)]);
        }
      }
      if (i % 8 === 0) strip('#ffefbf', -0.1, 0.1);
    }
    for (const sign of [-1, 1]) {
      const edge = sign * w;
      if (step === 2) strip('#fff4c8', edge, edge - sign * 0.23);
      const curb = sign * (w + 0.81);
      v.face(
        i % (step * 2) ? '#fff9df' : '#e83932',
        [v.at(a, edge, 0.1), v.at(a, curb, 0.19), v.at(b, curb, 0.19), v.at(b, edge, 0.1)],
        true,
      );
      if (depth < 38)
        v.face(i % 4 ? '#b99685' : '#9b2d36', [
          v.at(a, edge),
          v.at(b, edge),
          v.at(b, edge, 0.11),
          v.at(a, edge, 0.11),
        ]);
    }
    if (i === 0 && depth < 69) {
      const middle = sample(v.s.course, 1);
      for (let k = -9; k < 9; k++)
        for (let j = 0; j < 2; j++) {
          const q = j ? middle : a,
            r = j ? b : middle;
          v.face(
            (j + k) % 2 ? '#173042' : '#fffbed',
            [v.at(q, k), v.at(q, k + 1), v.at(r, k + 1), v.at(r, k)],
            true,
          );
        }
    }
    if (i >= lap - 40 && i % 6 === 0 && step === 2) {
      const x = i % 12 === 0 ? -4.7 : 1.7;
      const q = sample(v.s.course, i + 0.18);
      v.face('#fff5c6', [
        v.at(b, x),
        v.at(a, x),
        v.at(a, x + 3),
        v.at(b, x + 3),
        v.at(b, x + 2.8),
        v.at(q, x + 2.8),
        v.at(q, x + 0.2),
        v.at(b, x + 0.2),
      ]);
    }
  }
  for (const f of features) if (f.kind === 'ramp' || f.kind === 'pad') runway(v, f);
}

function runway(v: View, f: Feature) {
  const p = sample(v.s.course, f.at);
  const depth = v.camera(p);
  if (!v.visible(depth, 14) || depth.z > 100) return;
  const ramp = f.kind === 'ramp',
    x = f.lane * p.width,
    w = p.width * 0.23;
  // Both take off at the station; the long chevrons are on the approach.
  const stations = Array.from({ length: 7 }, (_, i) => sample(v.s.course, f.at - 6 + i));
  function pt(i: number, l: number, h = 0): Point {
    return v.at(stations[i], x + l, 0.04 + (ramp ? i * 0.17 : 0) + h);
  }
  for (let j = 6; j > 0; j--) {
    for (const k of [-1, 1]) {
      if (ramp)
        v.face('#783245', [
          pt(j, k * w),
          pt(j - 1, k * w),
          v.at(stations[j - 1], x + k * w),
          v.at(stations[j], x + k * w),
        ]);
      v.face('#fff5ac', [pt(j, k * w), pt(j, k * (w - 0.19)), pt(j - 1, k * (w - 0.19)), pt(j - 1, k * w)]);
    }
    v.face(
      ramp ? '#ff8123' : '#03d2da',
      [pt(j, w - 0.19), pt(j, 0.19 - w), pt(j - 1, 0.19 - w), pt(j - 1, w - 0.19)],
      true,
    );
  }
  for (let i = 1; i < 6; i += 2)
    for (const k of [-1, 1]) {
      v.face(ramp ? '#fffaab' : '#fffef3', [
        pt(i - 1, k * 1.56, 0.02),
        pt(i, k * 1.56, 0.02),
        pt(i + 1, 0, 0.02),
        pt(i, 0, 0.02),
      ]);
    }
}
