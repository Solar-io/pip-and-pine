// Dust, clods, sparks, flames, confetti and tyre marks. Fixed pools, no garbage while racing.
import { MAX_SKIDS, MAX_SPECKS, SPECK } from './scene';
import { rgb, type V3 } from './math';

const PUFF = 0,
  CLOD = 1,
  GLOW = 2,
  PAPER = 3;
interface Speck {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  grow: number;
  life: number;
  age: number;
  kind: number;
  add: number;
  alpha: number;
  fall: number; // gravity
  drag: number;
  turn: number;
  twist: number;
  r: number;
  g: number;
  b: number;
}
type Make = Partial<Omit<Speck, 'age' | 'r' | 'g' | 'b'>> & { x: number; y: number; z: number };

export function createFx() {
  const live: Speck[] = [];
  const data = new ArrayBuffer(MAX_SPECKS * SPECK),
    floats = new Float32Array(data),
    bytes = new Uint8Array(data);
  const skids = { data: new Float32Array(MAX_SKIDS * 6 * 4), count: 0, dirty: false };
  let slot = 0;
  let limit = MAX_SPECKS - 60; // the rest is kept for lamps
  const r = Math.random;
  function add(c: V3, m: Make) {
    if (live.length >= limit) live.shift();
    live.push({ vx: 0, vy: 0, vz: 0, size: 1, grow: 0, life: 1, kind: PUFF, add: 0, alpha: 1, fall: 0, drag: 1, turn: r(), twist: 0, ...m, age: 0, r: c[0], g: c[1], b: c[2] });
  }
  const shade = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

  return {
    skids,
    limit: (n: number) => void (limit = n),
    clear() {
      live.length = 0;
      skids.count = slot = 0;
    },
    dust(at: V3, dirt: V3, vx: number, vz: number, size: number, alpha = 0.34) {
      const k = 1.02 + r() * 0.22;
      add(shade(dirt, k), { x: at[0] + r() - 0.5, y: at[1] + 0.25, z: at[2] + r() - 0.5, vx: vx + r() * 2 - 1, vy: 0.8 + r() * 1.6, vz: vz + r() * 2 - 1, size: size * (0.6 + r() * 0.6), grow: 2.1, life: 0.55 + r() * 0.6, alpha, drag: 2.2 });
    },
    clods(at: V3, rut: V3, vx: number, vz: number, n: number, up = 5) {
      for (let i = 0; i < n; i++)
        add(shade(rut, 0.7 + r() * 0.5), { x: at[0], y: at[1] + 0.3, z: at[2], vx: vx * (0.5 + r()) + r() * 4 - 2, vy: up * (0.4 + r() * 0.9), vz: vz * (0.5 + r()) + r() * 4 - 2, size: 0.07 + r() * 0.13, life: 0.9, kind: CLOD, fall: 19, drag: 0.2, twist: r() * 3 });
    },
    burst(at: V3, dirt: V3, power: number) {
      const n = Math.round(7 + power * 9);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.4,
          v = 3 + power * 6 * r();
        add(shade(dirt, 1 + r() * 0.2), { x: at[0] + Math.cos(a), y: at[1] + 0.3, z: at[2] + Math.sin(a), vx: Math.cos(a) * v, vy: 0.8 + r() * 1.6, vz: Math.sin(a) * v, size: 0.75 + r() * 0.8, grow: 2.6, life: 0.6 + r() * 0.5, alpha: 0.42, drag: 2.6 });
      }
    },
    splash(at: V3, n: number) {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.3,
          v = 2 + r() * 4;
        add([0.86, 0.93, 0.95], { x: at[0], y: at[1] + 0.2, z: at[2], vx: Math.cos(a) * v, vy: 3 + r() * 4, vz: Math.sin(a) * v, size: 0.12 + r() * 0.2, grow: 0.3, life: 0.6, fall: 14, alpha: 0.7 });
      }
    },
    sparks(at: V3, n: number) {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.3,
          v = 4 + r() * 8;
        add([1, 0.78, 0.36], { x: at[0], y: at[1], z: at[2], vx: Math.cos(a) * v, vy: 2 + r() * 6, vz: Math.sin(a) * v, size: 0.16 + r() * 0.14, life: 0.3 + r() * 0.35, kind: GLOW, add: 1, fall: 16, drag: 0.4 });
      }
    },
    flame(at: V3, vx: number, vy: number, vz: number, boost: boolean) {
      add(boost ? [1, 0.72, 0.3] : [1, 0.55, 0.2], { x: at[0], y: at[1], z: at[2], vx, vy, vz, size: 0.3 + r() * 0.16, grow: -0.9, life: 0.13 + r() * 0.1, kind: GLOW, add: 1, alpha: 0.8 });
    },
    scraps(at: V3, color: string) {
      const c = rgb(color);
      for (let i = 0; i < 16; i++) {
        const a = r() * 6.3,
          v = 2 + r() * 6;
        const glass = i % 3 === 0;
        add(glass ? [0.85, 0.94, 0.96] : shade(c, 0.7 + r() * 0.5), { x: at[0] + r() - 0.5, y: 0.8, z: at[2] + r() - 0.5, vx: Math.cos(a) * v, vy: 4 + r() * 6, vz: Math.sin(a) * v, size: glass ? 0.07 : 0.12 + r() * 0.16, life: 1.1, kind: glass ? CLOD : PAPER, fall: 17, twist: 2 + r() * 3 });
      }
    },
    /** Bits of truck: panels, a tyre or two and black smoke. */
    parts(at: V3, color: string, vx: number, vz: number) {
      const c = rgb(color);
      for (let i = 0; i < 14; i++) {
        const a = r() * 6.3,
          v = 3 + r() * 7,
          tyre = i < 3;
        add(tyre ? [0.1, 0.09, 0.08] : shade(c, 0.75 + r() * 0.45), { x: at[0], y: at[1] + 1.2, z: at[2], vx: vx * 0.4 + Math.cos(a) * v, vy: 5 + r() * 8, vz: vz * 0.4 + Math.sin(a) * v, size: tyre ? 0.55 : 0.2 + r() * 0.22, life: 1.5, kind: tyre ? CLOD : PAPER, fall: 18, drag: 0.3, twist: 3 + r() * 3 });
      }
    },
    smoke(at: V3, dark: number) {
      add([dark, dark, dark], { x: at[0] + r() - 0.5, y: at[1] + 1.4, z: at[2] + r() - 0.5, vx: r() - 0.5, vy: 2.4 + r() * 1.4, vz: r() - 0.5, size: 0.6 + r() * 0.4, grow: 2.2, life: 0.9 + r() * 0.5, alpha: 0.5, drag: 1.2 });
    },
    confetti(at: V3, n: number) {
      const colors: V3[] = [[0.95, 0.72, 0.24], [0.82, 0.28, 0.17], [0.98, 0.95, 0.86], [0.16, 0.5, 0.42]];
      for (let i = 0; i < n; i++)
        add(colors[i % 4], { x: at[0] + (r() - 0.5) * 14, y: at[1] + 5 + r() * 6, z: at[2] + (r() - 0.5) * 14, vx: r() * 3 - 1.5, vy: r() * 2, vz: r() * 3 - 1.5, size: 0.12 + r() * 0.1, life: 2.6 + r(), kind: PAPER, fall: 3.2, drag: 1.1, twist: 1 + r() * 2 });
    },
    flashbulb(at: V3) {
      add([1, 0.98, 0.9], { x: at[0], y: at[1], z: at[2], size: 2.4, life: 0.14, kind: GLOW, add: 1, alpha: 0.9 });
    },
    /** Lay one length of tyre mark from the last point to this one. */
    mark(from: V3, to: V3, half: number, alpha: number, before = alpha) {
      const dx = to[0] - from[0],
        dz = to[2] - from[2];
      const d = Math.hypot(dx, dz) || 1;
      const nx = (-dz / d) * half,
        nz = (dx / d) * half;
      const o = slot * 24;
      const a = [from[0] + nx, from[1], from[2] + nz],
        b = [from[0] - nx, from[1], from[2] - nz],
        c = [to[0] - nx, to[1], to[2] - nz],
        e = [to[0] + nx, to[1], to[2] + nz];
      [a, b, c, a, c, e].forEach((p, i) => {
        for (let k = 0; k < 3; k++) skids.data[o + i * 4 + k] = p[k] + (k === 1 ? 0.03 : 0);
        skids.data[o + i * 4 + 3] = i < 2 || i === 3 ? before : alpha;
      });
      slot = (slot + 1) % MAX_SKIDS;
      skids.count = Math.max(skids.count, Math.min(MAX_SKIDS, slot === 0 ? MAX_SKIDS : slot) * 6);
      skids.dirty = true;
    },
    /** Move everything on and pack it for the card. Lamps are steady glows, drawn with the rest. */
    pack(dt: number, lamps: { at: V3; size: number; color: V3; alpha: number }[]) {
      let n = 0;
      const write = (x: number, y: number, z: number, size: number, cr: number, cg: number, cb: number, alpha: number, kind: number, more: number, turn: number) => {
        if (n >= MAX_SPECKS) return;
        const f = n * 6,
          o = n * SPECK;
        floats[f] = x;
        floats[f + 1] = y;
        floats[f + 2] = z;
        floats[f + 3] = size;
        bytes[o + 16] = Math.min(255, cr * 255);
        bytes[o + 17] = Math.min(255, cg * 255);
        bytes[o + 18] = Math.min(255, cb * 255);
        bytes[o + 19] = Math.max(0, Math.min(255, alpha * 255));
        bytes[o + 20] = kind;
        bytes[o + 21] = more * 255;
        bytes[o + 22] = (((turn % 1) + 1) % 1) * 255;
        n++;
      };
      let keep = 0;
      for (const p of live) {
        p.age += dt;
        if (p.age >= p.life) continue;
        live[keep++] = p;
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag;
        p.vz *= drag;
        p.vy = p.vy * drag - p.fall * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.06 && p.fall) {
          p.y = 0.06;
          p.vy *= -0.3;
          p.vx *= 0.5;
          p.vz *= 0.5;
        }
        p.size = Math.max(0.02, p.size + p.grow * dt);
        p.turn += p.twist * dt;
        const k = p.age / p.life;
        write(p.x, p.y, p.z, p.size, p.r, p.g, p.b, p.alpha * (p.kind === PUFF ? Math.min(1, k * 9) * (1 - k) : k > 0.75 ? (1 - k) * 4 : 1), p.kind, p.add, p.turn);
      }
      live.length = keep;
      for (const l of lamps) write(l.at[0], l.at[1], l.at[2], l.size, l.color[0], l.color[1], l.color[2], l.alpha, GLOW, 1, 0);
      return { data, count: n };
    },
  };
}
export type Fx = ReturnType<typeof createFx>;
