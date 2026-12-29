// Everything the wheels throw about, and the ruts they leave behind.
import type { Vec } from '../trucks';
import { type Brush, LIFT, TAU, disc, oval, sheet, smudge } from './ink';
import type { View } from './layout';

type Kind = 'puff' | 'clod' | 'drop' | 'spark' | 'plank' | 'paper' | 'ring' | 'glint';
interface Bit {
  kind: Kind;
  x: number; // metres, on the field, so that turning the phone moves nothing
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  ink: string;
  turn: number;
  spin: number;
}
const MOST = 420;
const gravity: Partial<Record<Kind, number>> = { clod: 24, drop: 22, spark: 12, plank: 24, paper: 5 };

export class Spray {
  bits: Bit[] = [];
  /** `thin` is for reduced motion: the marks stay, most of the flying about goes. */
  constructor(private thin = false) {}
  add(kind: Kind, x: number, y: number, ink: string, size: number, life: number, more: Partial<Bit> = {}) {
    if (this.thin && kind !== 'ring' && Math.random() < 0.7) return;
    if (this.bits.length >= MOST) this.bits.shift();
    this.bits.push({ kind, x, y, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life, size, ink, turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 9, ...more });
  }
  /** Throw `count` bits out from a point. */
  burst(kind: Kind, at: Vec & { z?: number }, inks: string[], count: number, speed: number, size: number, life: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU,
        v = speed * (0.35 + Math.random() * 0.65);
      this.add(kind, at.x + Math.cos(a), at.y + Math.sin(a), inks[i % inks.length], size * (0.6 + Math.random() * 0.7), life * (0.6 + Math.random() * 0.5), {
        z: at.z ?? 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: kind === 'puff' ? 0.8 : speed * (0.4 + Math.random() * 0.7),
      });
    }
  }
  step(dt: number) {
    let kept = 0;
    for (const b of this.bits) {
      b.age += dt;
      if (b.age >= b.life) continue;
      const g = gravity[b.kind] ?? 0;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0, b.z + b.vz * dt);
      b.vz -= g * dt;
      const drag = b.kind === 'puff' ? 3.2 : b.kind === 'paper' ? 1.6 : 0.6;
      b.vx -= b.vx * drag * dt;
      b.vy -= b.vy * drag * dt;
      if (b.kind === 'puff') b.vz -= b.vz * 1.5 * dt;
      if (b.kind === 'paper') b.vz = Math.max(b.vz, -2.4);
      b.turn += b.spin * dt;
      if (g && !b.z && b.vz < 0) {
        // Landed: clods bounce once and lie still, drops are gone.
        if (b.kind === 'drop' || b.kind === 'spark') continue;
        b.vz *= -0.25;
        b.vx *= 0.3;
        b.vy *= 0.3;
        b.spin *= 0.3;
      }
      this.bits[kept++] = b;
    }
    this.bits.length = kept;
  }
  /**
   * `low` draws what hangs about the ground, the rest is in the air above the trucks.
   * Around `you` (on the glass) it thins out: other people's dust must not hide your own truck.
   */
  draw(c: Brush, view: View, low: boolean, you?: Vec | null) {
    const k = view.k;
    for (const b of this.bits) {
      if ((b.kind === 'ring' || (b.kind === 'puff' && b.size < 0)) !== low) continue;
      const t = b.age / b.life;
      const x = view.x(b),
        y = view.y(b) - b.z * LIFT * k;
      const r = Math.abs(b.size) * k;
      const thin = (reach: number, least: number) => (you ? Math.min(1, Math.max(least, (Math.hypot(x - you.x, y - you.y) - reach) / (3 * k))) : 1);
      if (b.kind === 'puff') {
        const grown = r * (0.7 + 1.5 * Math.sqrt(t));
        c.globalAlpha = 0.72 * (1 - t) * Math.min(1, t * 9) * thin(1.4 * k + grown * 0.6, 0.16);
        c.drawImage(smudge(b.ink), x - grown, y - grown, grown * 2, grown * 2);
      } else if (b.kind === 'ring') {
        c.globalAlpha = 0.6 * (1 - t);
        c.strokeStyle = b.ink;
        c.lineWidth = Math.max(0.8, 0.22 * k);
        c.beginPath();
        c.ellipse(x, y, r * (0.4 + t), r * (0.4 + t) * 0.8, 0, 0, TAU);
        c.stroke();
      } else if (b.kind === 'glint') {
        c.globalAlpha = 1 - t;
        c.fillStyle = b.ink;
        const s = r * (1 - t * 0.5);
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.2,
            d = i % 2 ? s * 0.32 : s;
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        }
        c.fill();
      } else if (b.kind === 'plank' || b.kind === 'paper') {
        c.globalAlpha = Math.min(1, (1 - t) * 3);
        c.fillStyle = b.ink;
        const dx = Math.cos(b.turn) * r,
          dy = Math.sin(b.turn) * r;
        const slim = b.kind === 'plank' ? 0.3 : 0.5 * Math.cos(b.turn * 2.3);
        c.beginPath();
        c.moveTo(x - dx, y - dy);
        c.lineTo(x - dy * slim, y + dx * slim);
        c.lineTo(x + dx, y + dy);
        c.lineTo(x + dy * slim, y - dx * slim);
        c.fill();
      } else {
        c.globalAlpha = b.kind === 'clod' ? Math.min(1, (1 - t) * 2.5) * thin(1.2 * k, 0.35) : 1 - t * 0.6;
        if (b.kind === 'spark') {
          c.strokeStyle = b.ink;
          c.lineWidth = Math.max(1, r * 0.7);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - view.x({ x: b.vx, y: b.vy }) * 0.05 + view.x({ x: 0, y: 0 }) * 0.05, y - (view.y({ x: b.vx, y: b.vy }) - view.y({ x: 0, y: 0 })) * 0.05);
          c.stroke();
        } else if (b.kind === 'drop') oval(c, x, y, r * 0.8, r, b.ink);
        else disc(c, x, y, r, b.ink);
      }
    }
    c.globalAlpha = 1;
  }
}

/** Tracks pressed into the dirt. They stay for the whole race, and turn with the phone. */
export class Ruts {
  private canvas: HTMLCanvasElement;
  private c: Brush;
  constructor(private view: View, private ratio: number, old?: Ruts) {
    [this.canvas, this.c] = sheet(view.w * ratio, view.h * ratio);
    this.c.lineCap = 'round';
    if (old) this.copy(old);
  }
  private copy(old: Ruts) {
    const { c, view, ratio } = this,
      was = old.view;
    // Where the old sheet's corner and edges fall on the new one.
    const at = (x: number, y: number) => {
      const p = was.back(x, y);
      return [view.x(p) * ratio, view.y(p) * ratio];
    };
    const [ox, oy] = at(0, 0),
      [ax, ay] = at(1, 0),
      [bx, by] = at(0, 1);
    c.save();
    c.setTransform(ax - ox, ay - oy, bx - ox, by - oy, ox, oy);
    c.drawImage(old.canvas, 0, 0, was.w, was.h);
    c.restore();
  }
  /** One wheel's stretch of ground, `dug` from 0 to 1. */
  press(from: Vec, to: Vec, ink: string, lit: string, wide: number, dug: number) {
    const { c, view, ratio } = this;
    const k = view.k * ratio;
    const x0 = view.x(from) * ratio,
      y0 = view.y(from) * ratio,
      x1 = view.x(to) * ratio,
      y1 = view.y(to) * ratio;
    const line = (ox: number, oy: number, width: number, style: string, alpha: number) => {
      c.globalAlpha = alpha;
      c.strokeStyle = style;
      c.lineWidth = Math.max(1, width * k);
      c.beginPath();
      c.moveTo(x0 + ox * k, y0 + oy * k);
      c.lineTo(x1 + ox * k, y1 + oy * k);
      c.stroke();
    };
    // The far lip of a groove catches the light, the near one is in shade.
    line(0.34, 0.32, wide * 0.5, lit, dug * 0.55);
    line(0, 0, wide, ink, dug);
  }
  /** Thrown earth that settles for good. */
  spot(at: Vec, r: number, ink: string, alpha: number) {
    const { c, view, ratio } = this;
    c.globalAlpha = alpha;
    disc(c, view.x(at) * ratio, view.y(at) * ratio, Math.max(0.7, r * view.k * ratio), ink);
  }
  free() {
    this.canvas.width = this.canvas.height = 0;
  }
  draw(c: Brush) {
    c.drawImage(this.canvas, 0, 0, this.view.w, this.view.h);
  }
}
