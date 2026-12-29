// Trees and small plants. Each stands with its foot at 0,0 and says how much room it takes.
import { type Pen, grain } from './ink';

type Tones = [deep: string, mid: string, light: string, rim: string];
export const LEAVES = {
  meadow: ['#4e8f3a', '#73b044', '#9ccb52', '#cfe676'],
  deep: ['#1f5b4d', '#2e7a5a', '#469a66', '#7cc77c'],
  honey: ['#8c8a26', '#b9ab33', '#ddc944', '#f7e885'],
  amber: ['#a8431f', '#d9632a', '#f08d35', '#ffc060'],
  rust: ['#7f2d2a', '#b13f2c', '#da5f36', '#f59a58'],
  gold: ['#b57a1c', '#e0a22c', '#f7c545', '#ffe68a'],
  lush: ['#2c7a55', '#46a065', '#74c274', '#b5e38b'],
  bloom: ['#c2587c', '#e5809c', '#f7a9b6', '#ffd9d6'],
  plum: ['#5d3f86', '#7f5bab', '#a481c9', '#d1b6e8'],
  night: ['#1d5a55', '#2c7d68', '#4aa37c', '#93d495'],
} satisfies Record<string, Tones>;
export type Leaf = keyof typeof LEAVES;

/** A leafy crown: big scalloped lobes, lit from the upper left. `r` is about half its width. */
export function crown(p: Pen, x: number, y: number, r: number, leaf: Leaf, seed: number) {
  const [deep, mid, light, rim] = LEAVES[leaf];
  const lobes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + grain(seed) * 2;
    const k = 0.5 + 0.16 * grain(seed + i);
    return [x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.44, r * k] as const;
  });
  for (const [lx, ly, lr] of lobes) p.oval(deep, lx + r * 0.05, ly + r * 0.1, lr, lr * 0.96);
  p.oval(mid, x, y, r * 0.7, r * 0.6);
  for (const [lx, ly, lr] of lobes) p.oval(mid, lx - r * 0.04, ly - r * 0.04, lr * 0.88, lr * 0.84);
  for (const [i, [lx, ly, lr]] of lobes.entries()) {
    if (lx > x + r * 0.42 || ly > y + r * 0.36) continue;
    p.oval(light, lx - r * 0.1, ly - r * 0.12, lr * 0.62, lr * 0.56);
    p.oval(rim, lx - r * 0.16, ly - r * 0.2, lr * 0.3, lr * 0.22);
    if (i % 2) p.oval(mid, lx + r * 0.1, ly + r * 0.02, lr * 0.2, lr * 0.14);
  }
  // Loose leaves break the edge and catch the light.
  for (let i = 0; i < 16; i++) {
    const a = grain(seed + i * 3) * Math.PI * 2;
    const k = Math.sqrt(grain(seed + i * 7));
    const dark = Math.cos(a) * k > 0.2 || Math.sin(a) * k > 0.4;
    p.at(x + Math.cos(a) * r * 0.86 * k, y + Math.sin(a) * r * 0.76 * k, r / 46, () => p.cut(dark ? deep : rim, 'M-6 0Q-1-5 6-1 1 5-6 0Z'), r / 46, a);
  }
}

export function broadleaf(p: Pen, h: number, leaf: Leaf, seed: number) {
  const r = h * 0.34;
  p.shade(h * 0.08, 2, r * 0.95, r * 0.24);
  const w = h * 0.05;
  p.cut('#6d4232', `M${-w} 1Q${-w * 0.4} ${-h * 0.3} ${-w * 0.7} ${-h * 0.5}H${w * 0.8}Q${w * 0.5} ${-h * 0.25} ${w * 1.5} 2Q0 ${h * 0.03} ${-w} 1Z`);
  p.cut('#a0694a', `M${-w * 0.6} 0Q${-w * 0.1} ${-h * 0.3} ${-w * 0.5} ${-h * 0.5}H${-w * 0.05}Q${w * 0.2} ${-h * 0.25} ${-w * 0.05} 1Z`);
  crown(p, 0, -h * 0.64, r, leaf, seed);
  if (leaf === 'bloom') for (let i = 0; i < 7; i++) p.oval('#ffe9ee', (grain(seed + i) - 0.5) * r * 1.9, grain(seed - i) * r * 0.24 - 2, 2.6, 1.6);
}

export function birch(p: Pen, h: number, leaf: Leaf, seed: number) {
  p.shade(h * 0.07, 2, h * 0.26, h * 0.07);
  for (const [x, k] of [[-h * 0.05, 1], [h * 0.07, 0.84]]) {
    p.poly('#f4ead2', x - 3.4, 1, x - 2, -h * 0.62 * k, x + 2, -h * 0.62 * k, x + 3.8, 1);
    p.poly('#c9b99b', x + 1.2, 1, x + 1, -h * 0.62 * k, x + 2, -h * 0.62 * k, x + 3.8, 1);
    for (let i = 0; i < 4; i++) p.line('#5d4a48', 1.6, x - 3, -h * (0.08 + i * 0.12), x + 0.6, -h * (0.085 + i * 0.12));
  }
  crown(p, 0, -h * 0.68, h * 0.29, leaf, seed);
}

export function pine(p: Pen, h: number, snow: boolean, seed: number) {
  const ink = snow ? ['#1f5560', '#2f7378', '#4f9893', '#f4fbf8'] : ['#1c4f44', '#2a6e55', '#46946a', '#86c983'];
  p.shade(h * 0.08, 1, h * 0.25, h * 0.065);
  p.poly('#5d3a34', -h * 0.03, 1, -h * 0.03, -h * 0.2, h * 0.03, -h * 0.2, h * 0.04, 1);
  for (let i = 0; i < 4; i++) {
    const y = -h * (0.12 + i * 0.2);
    const w = h * (0.27 - i * 0.053);
    const top = y - h * (0.33 - i * 0.02);
    const lean = (grain(seed + i) - 0.5) * h * 0.02;
    const skirt = `C${-w * 0.2} ${y - h * 0.1} ${-w * 0.8} ${y - h * 0.02} ${-w} ${y}Q${-w * 0.78} ${y + h * 0.035} ${-w * 0.56} ${y + h * 0.005}Q${-w * 0.3} ${y + h * 0.05} 0 ${y + h * 0.012}Q${w * 0.3} ${y + h * 0.05} ${w * 0.56} ${y + h * 0.005}Q${w * 0.78} ${y + h * 0.035} ${w} ${y}C${w * 0.8} ${y - h * 0.02} ${w * 0.2} ${y - h * 0.1} ${lean} ${top}Z`;
    p.cut(ink[i ? 1 : 0], `M${lean} ${top}${skirt}`);
    p.cut(ink[2], `M${lean} ${top}C${-w * 0.2} ${y - h * 0.1} ${-w * 0.8} ${y - h * 0.02} ${-w} ${y}Q${-w * 0.78} ${y + h * 0.03} ${-w * 0.56} ${y + h * 0.002}Q${-w * 0.3} ${y - h * 0.02} ${-w * 0.16} ${y - h * 0.09}Z`);
    p.cut(ink[0], `M${w * 0.2} ${y - h * 0.07}Q${w * 0.3} ${y + h * 0.02} ${w * 0.56} ${y + h * 0.004}Q${w * 0.78} ${y + h * 0.03} ${w} ${y}C${w * 0.7} ${y - h * 0.02} ${w * 0.4} ${y - h * 0.06} ${w * 0.2} ${y - h * 0.07}Z`);
    if (snow) {
      p.cut(ink[3], `M${lean} ${top}C${-w * 0.2} ${y - h * 0.12} ${-w * 0.7} ${y - h * 0.04} ${-w * 0.92} ${y - h * 0.01}Q${-w * 0.6} ${y - h * 0.045} ${-w * 0.42} ${y - h * 0.03}Q${-w * 0.2} ${y - h * 0.1} 0 ${y - h * 0.075}Q${w * 0.16} ${y - h * 0.09} ${w * 0.26} ${y - h * 0.1}Q${w * 0.1} ${y - h * 0.16} ${lean} ${top}Z`);
      p.cut('#bcd6e2', `M${w * 0.02} ${y - h * 0.09}Q${w * 0.18} ${y - h * 0.1} ${w * 0.26} ${y - h * 0.1}Q${w * 0.1} ${y - h * 0.16} ${lean} ${top}Z`);
    } else p.cut(ink[3], `M${lean} ${top}C${-w * 0.16} ${y - h * 0.12} ${-w * 0.6} ${y - h * 0.05} ${-w * 0.86} ${y - h * 0.02}Q${-w * 0.4} ${y - h * 0.06} ${lean - w * 0.08} ${top + h * 0.09}Z`);
  }
}

export function willow(p: Pen, h: number, seed: number) {
  p.shade(h * 0.05, 2, h * 0.36, h * 0.08);
  p.cut('#6b4a37', `M${-h * 0.06} 2C${-h * 0.02} ${-h * 0.2} ${-h * 0.1} ${-h * 0.4} ${-h * 0.12} ${-h * 0.6}H${h * 0.1}C${h * 0.02} ${-h * 0.4} ${h * 0.03} ${-h * 0.2} ${h * 0.09} 2Z`);
  crown(p, 0, -h * 0.7, h * 0.34, 'lush', seed);
  for (let i = 0; i < 17; i++) {
    const x = (i / 16 - 0.5) * h * 0.92;
    const top = -h * (0.86 - 0.5 * Math.abs(i / 16 - 0.5) ** 1.6 * 2);
    const drop = h * (0.42 + 0.22 * grain(seed + i));
    p.stroke(['#46a065', '#74c274', '#a9dc84'][i % 3], h * 0.035, `M${x * 0.8} ${top}Q${x * 1.05} ${top + drop * 0.4} ${x} ${top + drop}`);
  }
}

/** Wild toadstools, from thumb size to tree size. */
export function toadstool(p: Pen, h: number, ink: string, seed: number) {
  const w = h * (0.42 + grain(seed) * 0.12);
  p.shade(h * 0.06, 1, w * 0.7, w * 0.17);
  p.cut('#f3dfb9', `M${-h * 0.09} 1Q${-h * 0.03} ${-h * 0.3} ${-h * 0.07} ${-h * 0.62}H${h * 0.08}Q${h * 0.05} ${-h * 0.3} ${h * 0.13} 1Q0 ${h * 0.05} ${-h * 0.09} 1Z`);
  p.cut('#caa27c', `M${h * 0.02} 2Q${h * 0.03} ${-h * 0.3} ${h * 0.03} ${-h * 0.62}H${h * 0.08}Q${h * 0.05} ${-h * 0.3} ${h * 0.13} 1Z`);
  p.cut('#e9c79f', `M${-w} ${-h * 0.56}Q0 ${-h * 0.4} ${w} ${-h * 0.56}Q0 ${-h * 0.7} ${-w} ${-h * 0.56}Z`);
  const cap = `M${-w} ${-h * 0.55}C${-w} ${-h * 0.86} ${-w * 0.5} ${-h} 0 ${-h}S${w} ${-h * 0.86} ${w} ${-h * 0.55}Q0 ${-h * 0.68} ${-w} ${-h * 0.55}Z`;
  p.cut(ink, cap);
  p.cut('#2b183833', `M${w} ${-h * 0.55}C${w} ${-h * 0.86} ${w * 0.5} ${-h} 0 ${-h}Q${w * 0.55} ${-h * 0.82} ${w * 0.45} ${-h * 0.61}Z`);
  p.cut('#ffffff55', `M${-w * 0.84} ${-h * 0.68}C${-w * 0.7} ${-h * 0.86} ${-w * 0.4} ${-h * 0.95} ${-w * 0.1} ${-h * 0.95}Q${-w * 0.6} ${-h * 0.86} ${-w * 0.84} ${-h * 0.68}Z`);
  for (const [x, y, r] of [[-0.42, 0.75, 0.13], [0.12, 0.84, 0.16], [0.58, 0.7, 0.11], [-0.08, 0.68, 0.07]]) p.oval('#fff4dc', x * w, -y * h, r * w, r * w * 0.78);
}

export function bush(p: Pen, r: number, leaf: Leaf, seed: number, berries?: string) {
  const [deep, mid, light, rim] = LEAVES[leaf];
  p.shade(r * 0.1, 1, r * 1.15, r * 0.24);
  for (const [x, k] of [[-0.55, 0.58], [0.55, 0.56], [0, 0.78]]) {
    p.oval(deep, x * r, -r * k * 0.62, r * k, r * k * 0.76);
    p.oval(mid, x * r - r * 0.05, -r * k * 0.7, r * k * 0.88, r * k * 0.66);
    p.oval(light, x * r - r * 0.16, -r * k * 0.9, r * k * 0.5, r * k * 0.36);
    p.oval(rim, x * r - r * 0.22, -r * k * 1.04, r * k * 0.24, r * k * 0.14);
  }
  if (berries) for (let i = 0; i < 7; i++) p.oval(berries, (grain(seed + i) - 0.5) * r * 1.7, -r * (0.14 + grain(seed - i * 3) * 0.75), r * 0.1);
}

export function sunflower(p: Pen, h: number, seed: number) {
  const lean = (grain(seed) - 0.5) * h * 0.2;
  p.stroke('#5f8a2c', h * 0.05, `M0 0Q${-lean} ${-h * 0.5} ${lean} ${-h * 0.8}`);
  p.cut('#7fae3a', `M0 ${-h * 0.25}Q${h * 0.24} ${-h * 0.42} ${h * 0.3} ${-h * 0.26}Q${h * 0.14} ${-h * 0.14} 0 ${-h * 0.25}ZM0 ${-h * 0.42}Q${-h * 0.22} ${-h * 0.56} ${-h * 0.27} ${-h * 0.4}Q${-h * 0.12} ${-h * 0.3} 0 ${-h * 0.42}Z`);
  p.at(lean, -h * 0.82, h / 60, () => {
    for (let i = 0; i < 11; i++) p.at(0, 0, 1, () => p.cut(i % 2 ? '#ffd23e' : '#f7ae24', 'M-4-7Q-5-16 0-19 5-16 4-7Z'), 1, (i / 11) * Math.PI * 2);
    p.oval('#7a4322', 0, 0, 8.5);
    p.oval('#a8632e', -1.5, -1.5, 5);
  });
}

export function reeds(p: Pen, h: number, seed: number) {
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * h * 0.11;
    const lean = (i - 2) * h * 0.07 + (grain(seed + i) - 0.5) * h * 0.2;
    const tall = h * (0.7 + 0.3 * grain(seed + i * 5));
    p.stroke(i % 2 ? '#5d9a4a' : '#3f7f4c', h * 0.045, `M${x} 0Q${x} ${-tall * 0.5} ${x + lean} ${-tall}`);
    if (i % 2 === 0) p.at(x + lean, -tall, h / 50, () => p.cut('#8a4b2a', 'M-3 6V-8Q0-13 3-8V6Q0 9-3 6Z'));
  }
}

export function wheat(p: Pen, h: number, seed: number) {
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * h * 0.13;
    const lean = (i - 2) * h * 0.06 + (grain(seed + i) - 0.4) * h * 0.2;
    p.stroke('#c98f2b', h * 0.05, `M${x} 0Q${x} ${-h * 0.5} ${x + lean} ${-h * 0.72}`);
    p.at(x + lean, -h * 0.72, h / 40, () => p.cut('#f7cf5c', 'M0 2Q-5-3 0-14 5-3 0 2Z'), h / 40, lean / h);
  }
}

export function fern(p: Pen, h: number, seed: number) {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.48 + (grain(seed + i) - 0.5) * 0.2;
    p.at(0, 0, h / 40, () => p.cut(i % 2 ? '#4f9b5d' : '#2f7a57', 'M0-3Q14-13 38-1 14 6 0 3Z'), h / 40, a);
  }
}

export function tuft(p: Pen, h: number, ink: string, seed: number) {
  const n = grain(seed);
  p.cut(ink, `M${-h * 0.5} 0Q${-h * 0.5} ${-h * 0.5} ${-h * (0.6 + n * 0.3)} ${-h * 0.8}Q${-h * 0.2} ${-h * 0.5} ${-h * 0.14} ${-h * 0.2}Q${-h * 0.1} ${-h * 0.8} ${h * (n - 0.5) * 0.4} ${-h}Q${h * 0.16} ${-h * 0.6} ${h * 0.16} ${-h * 0.2}Q${h * 0.24} ${-h * 0.6} ${h * (0.5 + n * 0.3)} ${-h * 0.72}Q${h * 0.44} ${-h * 0.3} ${h * 0.5} 0Z`);
}

export function flower(p: Pen, r: number, ink: string, heart = '#ffd23e') {
  p.line('#4c8a3a', r * 0.4, 0, 0, 0, -r * 2.4);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    p.oval(ink, Math.cos(a) * r * 0.75, -r * 3 + Math.sin(a) * r * 0.62, r * 0.62, r * 0.55);
  }
  p.oval(heart, 0, -r * 3, r * 0.48, r * 0.42);
}

export function tulip(p: Pen, h: number, ink: string) {
  p.line('#4c8a3a', h * 0.09, 0, 0, 0, -h * 0.6);
  p.cut('#6cab4a', `M0 0Q${-h * 0.3} ${-h * 0.2} ${-h * 0.26} ${-h * 0.46}Q0 ${-h * 0.3} 0 0Z`);
  p.cut(ink, `M${-h * 0.2} ${-h * 0.62}V${-h}L${-h * 0.07} ${-h * 0.86} 0 ${-h * 1.04} ${h * 0.07} ${-h * 0.86} ${h * 0.2} ${-h}V${-h * 0.62}Q0 ${-h * 0.42} ${-h * 0.2} ${-h * 0.62}Z`);
}

export function rock(p: Pen, r: number, snow: boolean) {
  p.shade(r * 0.14, 1, r * 1.1, r * 0.26);
  p.cut('#8d8a94', `M${-r} 0C${-r * 1.05} ${-r * 0.6} ${-r * 0.5} ${-r * 0.95} ${-r * 0.05} ${-r * 0.9}S${r} ${-r * 0.5} ${r} 0Q0 ${r * 0.2} ${-r} 0Z`);
  p.cut('#b9b5b8', `M${-r * 0.9} ${-r * 0.2}C${-r * 0.8} ${-r * 0.7} ${-r * 0.4} ${-r * 0.88} ${-r * 0.05} ${-r * 0.86}Q${r * 0.2} ${-r * 0.7} ${-r * 0.1} ${-r * 0.5}T${-r * 0.9} ${-r * 0.2}Z`);
  if (snow) p.cut('#f7fcfb', `M${-r * 0.88} ${-r * 0.44}C${-r * 0.7} ${-r * 0.95} ${-r * 0.3} ${-r * 1.02} 0 ${-r}S${r * 0.8} ${-r * 0.8} ${r * 0.86} ${-r * 0.4}Q${r * 0.6} ${-r * 0.62} ${r * 0.34} ${-r * 0.5}T${-r * 0.2} ${-r * 0.56}T${-r * 0.88} ${-r * 0.44}Z`);
}

/** Tall bell flowers that glow after dark. */
export function bells(p: Pen, h: number, ink: string, seed: number) {
  const side = grain(seed) < 0.5 ? -1 : 1;
  p.stroke('#3f8a6c', h * 0.045, `M0 0C${side * h * 0.06} ${-h * 0.5} ${side * h * 0.02} ${-h * 0.86} ${side * h * 0.3} ${-h * 0.9}`);
  p.cut('#56a87c', `M0 0Q${-side * h * 0.32} ${-h * 0.12} ${-side * h * 0.34} ${-h * 0.42}Q${-side * h * 0.06} ${-h * 0.26} 0 0Z`);
  for (const [x, y, k] of [[0.3, 0.9, 1], [0.13, 0.86, 0.8], [0.02, 0.66, 0.62]]) {
    p.lamp(side * x * h, -y * h + h * 0.12, h * 0.36 * k, ink, 0.7);
    p.at(side * x * h, -y * h, (h / 60) * k, () => {
      const d = 'M0-2C8-2 9 8 12 17 6 14 4 20 0 16-4 20-6 14-12 17-9 8-8-2 0-2Z';
      if (p.hour) p.raw(ink, d);
      else p.cut(ink, d);
      p.oval('#fff6cf', 0, 15, 3, 3.6);
    });
  }
}
