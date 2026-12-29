import { finish, sample, type Sample } from '../circuit';
import type { Driver, Ghost, Mesh, Point, Workshop } from '../grid';
import { type Paint } from './orchard';
import { medallion } from './prizes';
import { near, offset, tau, type View } from './view';

function body(v: View, p: Sample, r: Ghost, mesh: Mesh, steer: number, slide: number, spin: number) {
  const pivot = offset(p, r.lane * p.width, r.air);
  const angle = p.heading + steer * (0.17 + 0.34 * slide) + spin;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const roll = steer * (0.044 + slide * 0.12),
    pitch = Math.atan(p.grade) + (r.air > 0 ? 0.09 * Math.sin(r.air) : 0);
  const cr = Math.cos(roll),
    sr = Math.sin(roll),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const vertices = new Map<Point, Point>();
  function transform(o: Point) {
    const cached = vertices.get(o);
    if (cached) return cached;
    const x = o.x * cr + o.y * sr,
      h = o.y * cr - o.x * sr,
      z = o.z * cp - h * sp;
    const point = v.camera({
      x: pivot.x + x * cos + z * sin,
      y: pivot.y + h * cp + o.z * sp,
      z: pivot.z + z * cos - x * sin,
    });
    vertices.set(o, point);
    return point;
  }
  // Each solid has its own local depth order, independent of the order of
  // assembly in the workshop. No winding assumption and no sorting cached faces.
  const faces = [];
  for (const f of mesh) {
    const points = f.points.map(transform);
    let sum = 0;
    for (const a of points) sum += a.z;
    faces.push({ points, color: f.color, z: sum / points.length });
  }
  faces.sort((a, b) => b.z - a.z);
  for (const f of faces) v.face(f.color, f.points);
}

function wake(v: View, p: Sample, r: Driver, x: number) {
  const t = v.s.time;
  if (r.boost > 0) {
    for (const k of [-1, 1]) {
      const jet = (a: number, z: number, h: number) =>
        v.at(
          { ...p, x: p.x - z * Math.sin(p.heading), z: p.z - z * Math.cos(p.heading) },
          x + k * a,
          h + r.air - z * p.grade,
        );
      const l = 3.89 + 0.56 * Math.sin(t * 49 + k);
      v.face('#ff442b', [jet(0.2, 1, 0.4), jet(0.67, 1, 1.1), jet(1.14, 1, 0.4), jet(0.95, l, 0.06)]);
      v.face('#ffd72e', [jet(0.3, 1, 0.4), jet(0.65, 1, 0.9), jet(0.96, 1, 0.4), jet(0.87, l - 0.46, 0.17)]);
      v.face('#ffffd0', [jet(0.45, 1, 0.4), jet(0.77, 1, 0.72), jet(0.77, l - 1.25, 0.22)]);
    }
  }
  if (r.drift > 0 && r.air === 0)
    for (const side of [-1, 1]) {
      const point = v.at(p, x + side, 0.16);
      if (point.z < near) continue;
      const pos = v.screen(point),
        col = r.drift >= 1 ? '#ffb319' : r.drift >= 0.45 ? '#54f5ff' : '#fff1cf';
      for (let i = 0; i < 7; i++) {
        const f = (t * 4 + i / 7) % 1,
          sx = pos.x + side * pos.scale * f * (1 + (i % 3) * 0.2),
          y = pos.y + pos.scale * (((0.24 * i) % 1) - 0.35) * f;
        v.poly(col, [
          sx,
          y,
          sx + pos.scale * 0.1 * side,
          y + pos.scale * 0.08,
          sx + pos.scale * 0.44 * side,
          y + pos.scale * (i % 2 ? 0.29 : -0.25),
        ]);
      }
    }
}

// The held item rides on the tail, where the chase camera and the kart behind see it.
function cargo(v: View, p: Sample, r: Driver, x: number) {
  if (!r.item) return;
  const back = { ...p, x: p.x - 1.75 * Math.sin(p.heading), z: p.z - 1.75 * Math.cos(p.heading) };
  const point = v.at(back, x, r.air + 0.95 - 1.75 * p.grade);
  if (point.z < near) return;
  const pt = v.screen(point);
  v.c.save();
  v.c.translate(pt.x, pt.y);
  v.c.scale(pt.scale * 0.52, pt.scale * 0.52);
  medallion(v, r.item);
  v.c.restore();
}

function effects(v: View, p: Sample, r: Driver, x: number) {
  const { c, s } = v,
    point = v.at(p, x, r.air + 1.38);
  if (point.z < near) return;
  const pt = v.screen(point);
  c.save();
  c.translate(pt.x, pt.y);
  c.scale(pt.scale, pt.scale);
  if (r.shield > 0) {
    v.oval('#0defff24', 0, 0, 2.17, 2.08);
    c.strokeStyle = '#64fcff';
    c.lineWidth = 0.068;
    c.beginPath();
    c.arc(0, 0, 2.12, 0, tau);
    c.stroke();
    c.strokeStyle = '#e7ffff';
    c.lineWidth = 0.13;
    c.beginPath();
    c.arc(0, 0, 1.93, 3.52, 4.26);
    c.stroke();
    v.oval('#e7ffff', -1.86, -0.28, 0.11);
  }
  if (r.stun > 0)
    for (let j = 0; j < 4; j++) {
      const a = (tau * j) / 4 + s.time * 8;
      const x = Math.sin(a) * 1.4,
        y = -1.82 + Math.cos(a) * 0.37;
      v.poly('#ffcf20', [
        x - 0.39,
        y,
        x - 0.1,
        y - 0.1,
        x,
        y - 0.48,
        x + 0.1,
        y - 0.1,
        x + 0.39,
        y,
        x + 0.11,
        y + 0.1,
        x,
        y + 0.44,
        x - 0.11,
        y + 0.1,
      ]);
    }
  if (r.threat > 0) {
    const y = -2.42 + Math.sin(s.time * 23) * 0.1;
    for (const side of [-1, 1]) {
      const a = side * 0.6;
      v.poly('#fff4d9', [
        a - 0.52,
        y - 0.38,
        a,
        y,
        a + 0.52,
        y - 0.38,
        a + 0.52,
        y - 0.05,
        a,
        y + 0.43,
        a - 0.52,
        y - 0.05,
      ]);
      v.poly('#f0323c', [
        a - 0.4,
        y - 0.21,
        a,
        y + 0.09,
        a + 0.4,
        y - 0.21,
        a + 0.4,
        y - 0.04,
        a,
        y + 0.31,
        a - 0.4,
        y - 0.04,
      ]);
    }
  }
  c.restore();
}

export function karts(v: View, w: Workshop, queue: Paint, ghost?: Ghost) {
  const { s, c } = v;
  function enter(r: Driver | Ghost, id: number) {
    if (id !== 0 && r.distance >= finish) return;
    const p = sample(s.course, r.distance),
      x = r.lane * p.width;
    const center = v.at(p, x, r.air + 1.4);
    if (center.z < 1 || center.z > 144 || !v.visible(center, 2.8)) return;
    const driver = 'steer' in r ? r : undefined;
    // A pursuing kart crossing the chase boom must not blind the player.
    const alpha = id === 8 ? 0.36 : id === 0 ? 1 : Math.max(0.12, Math.min(1, (center.z - 4) * 0.27));
    queue(center.z, () => {
      c.save();
      c.globalAlpha = alpha;
      if (driver) {
        v.shadow(p, x + 0.27, 1.57, 1.92, '#46213f4a');
        v.shadow(p, x, 1.24, 1.54, '#20132c80');
        wake(v, p, driver, x);
      }
      body(
        v,
        p,
        r,
        w.kart(id, id === 0 || (id !== 8 && center.z < 29)),
        driver?.steer ?? 0,
        driver?.drift ?? 0,
        (driver?.stun ?? 0) * tau * 1.3,
      );
      if (driver) cargo(v, p, driver, x);
      if (driver && (driver.shield || driver.stun || driver.threat)) effects(v, p, driver, x);
      c.restore();
    });
  }
  enter(s, 0);
  s.rivals.forEach((r, i) => enter(r, i + 1));
  if (ghost) enter(ghost, 8);
}
