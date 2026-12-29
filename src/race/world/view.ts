import type { Bleed } from '../../contract';
import { sample, type Sample } from '../circuit';
import type { Grid, Point } from '../grid';

export const tau = Math.PI * 2;
export const near = 1;
export function offset(p: Sample, across: number, up = 0): Point {
  return { x: p.x + across * Math.cos(p.heading), y: p.y + up, z: p.z - across * Math.sin(p.heading) };
}

// All depths, including painter keys, are in pitched camera space. Keep x,y
// there until after clipping: a shoulder can straddle the eye on a hairpin.
export class View {
  readonly eye: Point;
  readonly yaw: number;
  readonly focal: number;
  readonly pitch: number;
  readonly horizon: number;
  readonly mid: number;
  private readonly right: number;
  private readonly forward: number;
  private readonly up: number;
  private readonly down: number;
  /** Everything painted, including what runs on behind the notch and the home bar. */
  readonly width: number;
  readonly top: number;
  readonly base: number;
  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly s: Grid,
    clear: number,
    bleed: Bleed = { side: 0, top: 0, bottom: 0 },
  ) {
    this.width = clear + 2 * bleed.side;
    this.top = -bleed.top;
    this.base = 640 + bleed.bottom;
    const p = sample(s.course, s.distance),
      ahead = sample(s.course, s.distance + 12);
    const target = offset(p, p.width * s.lane);
    const turn = Math.sin(ahead.heading - p.heading);
    this.yaw = p.heading + turn * 0.38;
    this.right = Math.cos(this.yaw);
    this.forward = Math.sin(this.yaw);
    // Raise the chase camera and widen its lens together on a tall screen.
    // The driver stays above the thumbs and the road ahead remains visible.
    const upright = clear <= 640;
    const lens = upright ? Math.min(460, Math.max(325, clear)) : 616;
    this.focal = lens - 31 * Math.min(1, s.boost * 4);
    this.mid = this.width / 2;
    // Track the grade, not every bump or metre of jump. The landing stays in sight.
    this.pitch = (upright ? 0.27 : 0.218) - Math.atan(0.7 * p.grade + 0.3 * ahead.grade);
    this.horizon = 320 - this.focal * Math.tan(this.pitch);
    this.up = Math.cos(this.pitch);
    this.down = Math.sin(this.pitch);
    // Rotate the chase boom with the road normal, not just its vertical component.
    const rise = upright ? 7.5 : 5.61;
    const grade = Math.atan(p.grade),
      arm = 10.04 * Math.cos(grade) + rise * Math.sin(grade);
    const height = rise * Math.cos(grade) - 10.04 * Math.sin(grade);
    this.eye = {
      x: target.x - arm * this.forward,
      y: p.y + height + s.air * 0.46,
      z: target.z - arm * this.right,
    };
  }
  camera(p: Point): Point {
    const x = p.x - this.eye.x,
      y = p.y - this.eye.y,
      z = p.z - this.eye.z;
    const d = x * this.forward + z * this.right;
    return {
      x: x * this.right - z * this.forward,
      y: y * this.up + d * this.down,
      z: d * this.up - y * this.down,
    };
  }
  at(p: Sample, across: number, up = 0) {
    return this.camera(offset(p, across, up));
  }
  visible(p: Point, radius: number) {
    return (
      p.z + radius > near &&
      Math.abs(p.x) < (this.mid / this.focal) * (p.z + radius) + radius &&
      Math.abs(p.y) < (Math.max(320 - this.top, this.base - 320) / this.focal) * (p.z + radius) + radius
    );
  }
  screen(p: Point) {
    const scale = this.focal / p.z;
    return { x: this.mid + p.x * scale, y: 320 - p.y * scale, scale };
  }
  face(color: string, points: Point[], seal = false) {
    if (points.some((p) => p.z < near)) {
      const cut: Point[] = [];
      let a = points[points.length - 1];
      for (const b of points) {
        if (a.z < near !== b.z < near) {
          const t = (near - a.z) / (b.z - a.z);
          cut.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: near });
        }
        if (b.z >= near) cut.push(b);
        a = b;
      }
      if (cut.length < 3) return;
      points = cut;
    }
    let left = true,
      right = true,
      top = true,
      bottom = true;
    const xy: number[] = [];
    for (const p of points) {
      const scale = this.focal / p.z,
        x = this.mid + p.x * scale,
        y = 320 - p.y * scale;
      if (x >= 0) left = false;
      if (x <= this.width) right = false;
      if (y >= this.top) top = false;
      if (y <= this.base) bottom = false;
      xy.push(x, y);
    }
    if (!left && !right && !top && !bottom) this.poly(color, xy, seal);
  }
  poly(color: string, xy: number[], seal = false) {
    const c = this.c;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fill();
    if (seal) {
      c.strokeStyle = color;
      c.lineWidth = 0.65;
      c.stroke();
    }
  }
  oval(color: string, x: number, y: number, rx: number, ry = rx) {
    const c = this.c;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    c.fill();
  }
  shadow(p: Sample, across: number, w: number, l: number, color = '#49223555') {
    const points = [];
    for (let i = 0; i < 12; i++) {
      const angle = (tau * i) / 12,
        z = l * Math.sin(angle);
      points.push(
        this.at(
          { ...p, x: p.x + z * Math.sin(p.heading), z: p.z + z * Math.cos(p.heading) },
          across + w * Math.cos(angle),
          z * p.grade + 0.02,
        ),
      );
    }
    this.face(color, points);
  }
}
