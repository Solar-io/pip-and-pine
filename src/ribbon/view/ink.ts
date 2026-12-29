// One painting, three lights. Scenery names its daytime colors only; the pen turns each into its
// dusk or moonlit shade. Lamps and windows keep their own light, so they come on by themselves.
import { type Brush, type Ink, grain, line, oval, poly } from '../../runner/ink';

export { grain };
export type Hour = 0 | 1 | 2; // day, dusk, night

const LIGHT: ([number, number, number, number, number, number] | null)[] = [
  null,
  [0.96, 0.78, 0.7, 14, 4, 24],
  [0.42, 0.55, 0.68, 0, 6, 30],
];
const mixed = new Map<string, string>();
export function tone(ink: string, hour: Hour): string {
  const light = LIGHT[hour];
  if (!light) return ink;
  const key = hour + ink;
  let out = mixed.get(key);
  if (!out) {
    out = '#';
    for (let i = 0; i < 3; i++) {
      const v = Number.parseInt(ink.slice(1 + i * 2, 3 + i * 2), 16) * light[i] + light[i + 3];
      out += Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
    }
    out += ink.slice(7);
    mixed.set(key, out);
  }
  return out;
}

// Not the runner's cached `cut`: these shapes are drawn once and most of them never repeat.
function cut(c: Brush, ink: Ink, d: string, edge?: string, width = 1) {
  const p = new Path2D(d);
  c.fillStyle = ink;
  c.fill(p);
  if (!edge) return;
  c.lineWidth = width;
  c.strokeStyle = edge;
  c.stroke(p);
}

export function penFor(c: Brush, hour: Hour) {
  const t = (ink: string) => tone(ink, hour);
  c.lineCap = c.lineJoin = 'round';
  const pen = {
    c,
    hour,
    tone: t,
    cut: (ink: string, d: string, edge?: string, w = 2.4) => cut(c, t(ink), d, edge && t(edge), w),
    /** Straight from the palette, whatever the hour. */
    raw: (ink: Ink, d: string, edge?: string, w = 2.4) => cut(c, ink, d, edge, w),
    stroke(ink: string, w: number, d: string) {
      c.lineWidth = w;
      c.strokeStyle = t(ink);
      c.stroke(new Path2D(d));
    },
    oval: (ink: string, x: number, y: number, rx: number, ry = rx) => oval(c, t(ink), x, y, rx, ry),
    ring(ink: string, w: number, x: number, y: number, rx: number, ry = rx) {
      c.lineWidth = w;
      c.strokeStyle = t(ink);
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.stroke();
    },
    line: (ink: string, w: number, ...p: number[]) => line(c, t(ink), w, ...p),
    poly: (ink: string, ...p: number[]) => poly(c, t(ink), ...p),
    wash(top: number, bottom: number, ...inks: string[]) {
      const g = c.createLinearGradient(0, top, 0, bottom);
      inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), t(ink)));
      return g;
    },
    at(x: number, y: number, sx: number, run: () => void, sy = Math.abs(sx), turn = 0) {
      c.save();
      c.translate(x, y);
      if (turn) c.rotate(turn);
      c.scale(sx, sy);
      run();
      c.restore();
    },
    /** A pool of light that only shows after sunset. */
    lamp(x: number, y: number, r: number, ink = '#ffc85a', power = 1) {
      if (!hour) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const a = (hour === 1 ? 0.5 : 0.8) * power;
      g.addColorStop(0, ink + hex(a));
      g.addColorStop(0.35, ink + hex(a * 0.4));
      g.addColorStop(1, ink + '00');
      c.save();
      c.globalCompositeOperation = 'lighter';
      oval(c, g, x, y, r);
      c.restore();
    },
    /** Window glass: dark by day, lit after sunset. */
    pane: (d: string, edge = '#5a3440', w = 2.4) => cut(c, hour ? '#ffd873' : '#8cc3bd', d, t(edge), w),
    /** Soft contact shadow. */
    shade: (x: number, y: number, rx: number, ry: number, a = 0.22) => oval(c, `rgba(${hour === 2 ? '3,10,34' : '40,30,60'},${a})`, x, y, rx, ry),
  };
  return pen;
}
export type Pen = ReturnType<typeof penFor>;
const hex = (a: number) => Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
