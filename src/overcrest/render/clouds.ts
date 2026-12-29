// The cloud sheet: puffs drawn once per place as a field, so the edge stays crisp at any size.
import { seeded } from './math';
import type { GL } from './gl';

export const CLOUD_TOP = 0.62; // sine of the angle the sheet reaches up to
const W = 2048, H = 256;

export interface Clouds {
  many: number; // banks round the horizon
  base: number; // where they stand
  big: number;
  flat: number; // 1 = round heads, less = long and low
  high: number; // small ones further up
}
export function cloudTexture(gl: GL, look: Clouds, seed: number, sunAt: number) {
  const data = new Uint8Array(W * H * 4), rnd = seeded(seed), per = (Math.PI * 2) / W;
  const bank = (az: number, base: number, wide: number, tall: number, tone: number) => {
    const n = Math.max(4, Math.round((wide / tall) * 5.5)), sunny = Math.sin(sunAt - az) >= 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5 + (rnd() - 0.5) * 0.06, hump = Math.sqrt(Math.max(0.04, 1 - (t * 2) ** 2)), r = tall * (0.28 + 0.34 * rnd()) * (0.45 + 0.65 * hump);
      const cx = az + t * wide, cy = base + r * 0.3 + rnd() * tall * 0.62 * hump * hump;
      const x0 = Math.floor((cx - r / look.flat) / per), x1 = Math.ceil((cx + r / look.flat) / per);
      for (let y = Math.max(0, Math.floor((cy - r + 0.02) / CLOUD_TOP * H)); y < H && y <= ((cy + r + 0.02) / CLOUD_TOP) * H; y++) {
        const h = ((y + 0.5) / H) * CLOUD_TOP - 0.02, v = (h - cy) / r, foot = (h - base + 0.004) / (tall * 0.1);
        for (let x = x0; x <= x1; x++) {
          const u = ((x * per - cx) * look.flat) / r, d = Math.hypot(u, v);
          if (d >= 1) continue;
          const inside = Math.min(1 - d, foot * 0.4) * Math.min(1, r / 0.03);
          if (inside <= 0) continue;
          const o = (y * W + (((x % W) + W) % W)) * 4, f = Math.min(255, 24 + inside * 420);
          if (f <= data[o]) continue;
          data[o] = f;
          data[o + 1] = 255 * Math.max(0, Math.min(1, 0.5 + (v * 0.62 + u * 0.34 * sunny) * 0.62 * look.flat + ((h - base) / tall - 0.4) * (0.4 + 0.5 * (1 - look.flat))));
          data[o + 2] = tone * 255;
        }
      }
    }
  };
  for (let i = 0; i < look.many; i++) {
    const tall = look.big * (0.45 + rnd() * 0.75);
    bank(((i + rnd() * 0.8) / look.many) * Math.PI * 2, look.base + rnd() * 0.03, (tall * (1.9 + rnd() * 1.7)) / look.flat, tall, 0.35 + rnd() * 0.3);
  }
  for (let i = 0; i < look.high; i++) {
    const tall = look.big * (0.16 + rnd() * 0.24), h = 0.19 + rnd() * 0.27;
    bank(((i + rnd()) / look.high) * Math.PI * 2, h, (tall * (2.6 + rnd() * 2)) / look.flat, tall, 0.7 + rnd() * 0.3);
  }
  const id = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return id;
}
