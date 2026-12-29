// Things that grow, sink and float around the reefs. Each stands on its foot at 0,0 and is
// about 40 units tall, cut from flat paper: a shaded side, a face and one line of light.
import { box, ivory, line, oval, poly, type Ink } from '../kit';
import { arc, at, curve, strand } from './look';

export function branch(c: Ink, color: string, tip: string, w = 6) {
  const arms = [[0, 2, 0, -16, 1, -26, -1, -40], [0, -8, -10, -12, -14, -20, -14, -32], [0, -14, 10, -16, 14, -24, 13, -36], [-12, -20, -20, -20, -23, -24, -23, -30], [13, -22, 21, -22, 24, -28, 23, -33]];
  for (const p of arms) strand(c, color, w, ...(p as [number, number, number, number, number, number, number, number]));
  for (const [x, y] of [[-1, -40], [-14, -32], [13, -36], [-23, -30], [23, -33]]) oval(c, x, y, w * 0.6, w * 0.7, tip);
}
export function fan(c: Ink, color: string, light: string) {
  curve(c, color, 0, 2, -30, -8, -32, -42, -8, -46, 4, -50, 30, -46, 28, -20, 26, -8, 10, 0, 0, 2);
  for (const [a, b, u, w] of [[-10, -14, -22, -30], [-6, -20, -10, -42], [2, -22, 4, -44], [8, -18, 18, -36], [10, -10, 24, -20]]) strand(c, light, 2, 0, 0, a * 0.4, b * 0.6, a, b, u, w);
  for (const [r, a] of [[16, 0.2], [27, 0.24], [38, 0.3]]) arc(c, light + '80', 1.5, 0, 0, r, Math.PI * (1 + a), Math.PI * (2 - a));
}
export function brain(c: Ink, color: string, light: string, dark: string) {
  curve(c, dark, -24, 3, -28, -26, 28, -26, 24, 3, 12, 6, -12, 6, -24, 3);
  curve(c, color, -22, 0, -25, -26, 25, -26, 22, 0, 10, 3, -10, 3, -22, 0);
  for (const [x, y] of [[-15, -8], [-6, -14], [4, -9], [13, -13]]) strand(c, light, 2.4, x - 5, y, x - 3, y - 6, x + 1, y + 6, x + 5, y - 1);
  strand(c, light, 2.4, -14, -1, -8, -6, -2, 3, 4, -2);
}
export function table(c: Ink, color: string, light: string, dark: string) {
  curve(c, dark, -6, 3, -4, -10, -16, -20, -30, -24, 0, -20, 30, -24, 30, -24, 16, -20, 5, -10, 7, 3, 3, 4, -3, 4, -6, 3);
  oval(c, 0, -25, 34, 6.4, dark);
  oval(c, 0, -27, 33, 5.6, color);
  for (let i = -4; i <= 4; i++) oval(c, i * 7, -29 + (i % 2), 3, 3.4, light);
}
export function tubes(c: Ink, color: string, light: string, dark: string) {
  for (const [x, h, w] of [[-13, 26, 9], [12, 32, 9.6], [0, 42, 11]]) {
    curve(c, dark, x - w * 0.6, 3, x - w * 0.5, -h * 0.5, x - w * 0.9, -h * 0.8, x - w * 0.8, -h, x + w * 0.8, -h, x + w * 0.8, -h, x + w * 0.8, -h, x + w * 0.9, -h * 0.8, x + w * 0.5, -h * 0.5, x + w * 0.6, 3);
    curve(c, color, x - w * 0.5, 3, x - w * 0.4, -h * 0.5, x - w * 0.8, -h * 0.8, x - w * 0.7, -h, x + w * 0.2, -h, x + w * 0.2, -h, x + w * 0.1, -h * 0.6, x, -h * 0.3, x, 3);
    oval(c, x, -h, w * 0.82, w * 0.36, light);
    oval(c, x, -h + 0.6, w * 0.56, w * 0.22, dark);
  }
}
export function star(c: Ink, color: string, light: string) {
  for (const [r, ink] of [[13, '#00000022'], [12, color]] as const) {
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2,
        b = a + Math.PI / 5,
        dy = r > 12 ? 2 : 0;
      if (!i) c.moveTo(r * Math.cos(a - Math.PI / 5) * 0.46, r * Math.sin(a - Math.PI / 5) * 0.46 + dy);
      c.quadraticCurveTo(r * 1.36 * Math.cos(a), r * 1.36 * Math.sin(a) + dy, r * 0.46 * Math.cos(b), r * 0.46 * Math.sin(b) + dy);
    }
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    oval(c, 5.4 * Math.cos(a), 5.4 * Math.sin(a), 1.2, 1.2, light);
  }
}
/** Blades of sea grass, all leaning the same way. */
export function grass(c: Ink, color: string, light: string, lean = 0) {
  for (const [x, h, k] of [[-9, 22, -5], [-4, 34, -2], [2, 42, 3], [7, 28, 6], [12, 18, 9]]) {
    const u = x + k + lean * h * 0.6;
    curve(c, k > 2 ? light : color, x - 2.4, 2, x - 2 + lean * 4, -h * 0.4, u - 4, -h * 0.7, u + lean * 6, -h, u + 1, -h * 0.6, x + 3 + lean * 4, -h * 0.4, x + 2.4, 2);
  }
}
/** A tall frond of kelp from its foot up to `h`, with leaves that swing in pairs. */
export function frond(c: Ink, h: number, color: string, light: string, sway: number, w = 1) {
  const x = (y: number) => sway * Math.sin((y / h) * 4.2) * (y / h);
  c.beginPath();
  c.moveTo(0, 4);
  for (let y = 0; y <= h; y += h / 8) c.lineTo(x(y), -y);
  c.strokeStyle = color;
  c.lineWidth = 4 * w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  const n = Math.max(3, Math.round(h / (34 * w)));
  for (let i = 1; i <= n; i++) {
    const y = (h * i) / n,
      d = i % 2 ? 1 : -1,
      u = x(y),
      long = 26 * w,
      dip = 5 * w * Math.sin(i + sway * 0.2);
    oval(c, u + d * 4 * w, -y, 3.6 * w, 4.6 * w, light);
    curve(c, i % 3 ? color : light, u + d * 4 * w, -y, u + d * long * 0.4, -y - 11 * w + dip, u + d * long * 0.8, -y - 9 * w + dip, u + d * long * 1.2, -y + 2 * w + dip, u + d * long * 0.8, -y + 6 * w + dip, u + d * long * 0.4, -y + 4 * w, u + d * 4 * w, -y);
  }
}
export function boulder(c: Ink, face: string, light: string, dark: string) {
  curve(c, dark, -28, 4, -32, -12, -18, -28, 0, -27, 20, -27, 30, -12, 27, 4, 14, 8, -14, 8, -28, 4);
  curve(c, face, -26, 1, -29, -12, -17, -26, -1, -25, 16, -25, 22, -14, 18, -3, 6, 3, -14, 5, -26, 1);
  curve(c, light, -20, -10, -18, -19, -10, -24, 0, -23, 6, -21, 2, -17, -6, -16, -12, -15, -16, -13, -20, -10);
}
/** An urchin asleep on a rock. */
export function sleeper(c: Ink, spine: string, body: string, light: string) {
  for (let i = 0; i < 15; i++) {
    const a = Math.PI + (i * Math.PI) / 14,
      r = i % 2 ? 26 : 21;
    line(c, spine, 3, 0, -8, r * Math.cos(a), -8 + r * Math.sin(a));
  }
  oval(c, 0, -8, 15, 13, body);
  oval(c, -3, -13, 9, 5, light);
  for (const d of [-1, 1]) arc(c, '#ffd9c0', 1.7, d * 5, -8, 2.7, 0.3, Math.PI - 0.3);
}
/** Garden eels looking out of their holes. */
export function eels(c: Ink, color: string, light: string) {
  for (const [x, h, d] of [[-12, 26, 1], [2, 36, -1], [14, 22, 1]]) {
    oval(c, x, 2, 6, 2.4, '#00000030');
    strand(c, color, 5.4, x, 2, x - d * 3, -h * 0.4, x + d * 4, -h * 0.7, x, -h);
    oval(c, x + d * 2.4, -h - 1, 5, 3.8, color);
    oval(c, x + d * 3.6, -h - 2, 1.5, 1.7, '#fff3d6');
    oval(c, x + d * 4, -h - 1.8, 0.8, 1, '#1d1230');
    for (let i = 1; i < 4; i++) oval(c, x - d * 0.6, -h * (0.2 + i * 0.18), 1.5, 1.5, light);
  }
}
/** A garden lantern of stone, lit. */
export function toro(c: Ink, stone = '#9aaca8', shade = '#5f7a7a', light = '#ffd77e') {
  oval(c, 0, -33, 26, 26, light + '26');
  box(c, -13, -4, 26, 7, 2, shade);
  box(c, -5, -22, 10, 20, 1.6, stone);
  box(c, 0, -22, 5, 20, 1.6, shade);
  poly(c, stone, -13, -22, 13, -22, 9, -26, -9, -26);
  box(c, -9, -40, 18, 15, 2, shade);
  box(c, -6, -38, 12, 11, 1.6, light);
  line(c, shade, 2, 0, -38, 0, -28);
  curve(c, stone, -20, -38, -11, -42, -8, -49, 0, -52, 8, -49, 11, -42, 20, -38, 11, -41, -11, -41, -20, -38);
  curve(c, shade, 0, -52, 8, -49, 11, -42, 20, -38, 12, -40, 6, -41, 2, -41, 2, -45, 1, -49, 0, -52);
  oval(c, 0, -53, 3, 3.4, stone);
}
/** A round stone gate, with whatever is behind it showing through. */
export function moongate(c: Ink, stone: string, shade: string, moss: string) {
  for (const [r, w, ink] of [[38, 17, shade], [37, 13, stone]] as const) arc(c, ink, w, 0, -38, r, Math.PI * 0.66, Math.PI * 2.34);
  box(c, -46, -8, 28, 12, 3, shade);
  box(c, 18, -8, 28, 12, 3, shade);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.74 + i * 0.19);
    line(c, shade, 2, 31 * Math.cos(a), -38 + 31 * Math.sin(a), 43 * Math.cos(a), -38 + 43 * Math.sin(a));
  }
  for (const [a, r] of [[-2.2, 9], [-1.9, 7], [-1.2, 8], [-2.6, 6]]) oval(c, 44 * Math.cos(a), -38 + 44 * Math.sin(a), r, r * 0.55, moss, undefined, 0, a + 1.57);
}
/** A bonsai of soft coral in blossom. */
export function blossom(c: Ink, bark = '#7a5a52', pink = '#ff9f9c', light = '#ffd3c4') {
  strand(c, bark, 7, 0, 3, -4, -12, 10, -16, 4, -30);
  strand(c, bark, 4, 2, -14, -10, -18, -14, -22, -18, -30);
  strand(c, bark, 4, 6, -22, 16, -24, 18, -28, 22, -34);
  for (const [x, y, r] of [[-20, -34, 11], [22, -38, 11], [3, -42, 15], [-9, -40, 10], [14, -44, 10]]) oval(c, x, y, r, r * 0.66, pink);
  for (const [x, y, r] of [[-23, -37, 6], [19, -41, 6], [0, -47, 8], [-10, -43, 5]]) oval(c, x, y, r, r * 0.5, light);
}
/** A manta, seen from above, banking. */
export function manta(c: Ink, back: string, light: string) {
  curve(c, back, 0, -14, 10, -16, 20, -8, 46, -20, 36, 2, 18, 12, 4, 14, 3, 24, 3, 32, 6, 42, 0, 34, -2, 24, -4, 14, -18, 12, -36, 2, -46, -20, -20, -8, -10, -16, 0, -14);
  for (const d of [-1, 1]) curve(c, back, d * 4, -13, d * 5, -20, d * 9, -22, d * 10, -18, d * 9, -15, d * 7, -13, d * 4, -13);
  for (const d of [-1, 1]) curve(c, light, d * 5, -8, d * 12, -8, d * 20, -4, d * 30, -10, d * 22, 0, d * 12, 2, d * 5, -8);
}
/** A lantern jelly, drifting. */
export function jelly(c: Ink, body: string, light: string, glow: string, drift = 0) {
  oval(c, 0, -26, 34, 30, glow + '1c');
  oval(c, 0, -26, 24, 21, glow + '26');
  for (let i = -2; i <= 2; i++) strand(c, light + '9c', 2, i * 7, -22, i * 8 + drift, -10, i * 5 - drift, 2, i * 7 + drift, 14 - Math.abs(i) * 4);
  curve(c, body, -20, -20, -22, -46, 22, -46, 20, -20, 10, -15, -10, -15, -20, -20);
  curve(c, light, -15, -26, -14, -40, -4, -42, 0, -41, -8, -38, -10, -32, -15, -26);
  oval(c, 0, -26, 8, 7, glow);
  oval(c, 0, -27, 4, 3.6, '#fffbe0');
  for (let i = -2; i <= 2; i++) oval(c, i * 8, -18.4, 4.6, 3.4, light);
}
/** The bow of a lost ship, still with a light in it. */
export function wreck(c: Ink, wood: string, dark: string, light: string) {
  curve(c, dark, -64, 6, -58, -20, -52, -34, -46, -44, -20, -34, 20, -36, 66, -60, 62, -30, 48, -4, 26, 6);
  curve(c, wood, -58, 4, -54, -18, -48, -30, -43, -39, -18, -30, 22, -32, 60, -53, 56, -28, 44, -6, 24, 4);
  for (const k of [0, 1, 2]) strand(c, dark, 2, -54 + k * 3, -28 + k * 11, -20, -20 + k * 10, 14, -21 + k * 10, 52 - k * 9, -38 + k * 13);
  line(c, dark, 5, -14, -32, -22, -86);
  line(c, dark, 3.4, -36, -66, -4, -74);
  poly(c, light + '30', -34, -64, -6, -71, -10, -44, -30, -42);
  for (const [x, y] of [[-32, -17], [-8, -14], [16, -16]]) oval(c, x, y, 10, 10, '#ffcf6b20'), oval(c, x, y, 5.6, 5.6, dark), oval(c, x, y, 3.8, 3.8, '#ffd77e');
  curve(c, dark, 4, 6, 6, -6, 14, -8, 18, 6);
}
export function crystals(c: Ink, face: string, light: string, dark: string) {
  for (const [x, h, w, k] of [[-14, 24, 8, -0.3], [13, 28, 8, 0.28], [0, 44, 10, 0]]) {
    const u = x + k * h * 0.5;
    poly(c, dark, x - w, 3, u - w, -h + w, u, -h - 3, u + w, -h + w, x + w, 3);
    poly(c, face, x - w * 0.8, 3, u - w * 0.8, -h + w, u, -h, u, 3);
    poly(c, light, u - w * 0.5, -h + w * 1.2, u, -h, u - 1, -h * 0.4, u - w * 0.4, -h * 0.3);
  }
}
/** Tube worms: glowing plumes in pale cases. */
export function worms(c: Ink, plume: string, stem: string, light: string) {
  for (const [x, h] of [[-12, 20], [-4, 32], [5, 26], [13, 16]]) {
    box(c, x - 3, -h, 6, h + 3, 2.6, stem);
    line(c, light + '60', 1.4, x - 1, -h + 4, x - 1, 0);
    oval(c, x, -h - 3, 11, 9, plume + '26');
    curve(c, plume, x - 2.6, -h, x - 9, -h - 6, x - 6, -h - 14, x, -h - 14, x + 6, -h - 14, x + 9, -h - 6, x + 2.6, -h);
    line(c, light, 1.5, x, -h - 2, x, -h - 11);
  }
}
/** A jar somebody dropped, long ago. */
export function jar(c: Ink) {
  at(c, 0, -12, 1, () => {
    oval(c, 1, 2, 26, 15, '#7a3c33');
    oval(c, 0, 0, 25, 14, '#b9653f');
    oval(c, -4, -4, 18, 7, '#d98a5b');
    box(c, 20, -7, 14, 14, 3, '#b9653f');
    oval(c, 35, 0, 4.4, 10, '#7a3c33');
    line(c, '#ffd9a0', 2.4, -10, -12.6, -10, 12.6);
    line(c, '#ffd9a0', 2.4, -3, -13.6, -3, 13.6);
    for (const y of [-6, 1, 8]) line(c, '#ffd9a0', 1.8, -9, y, -4, y - 3);
  }, -0.36);
}
/** A hermit crab who has found a teapot. */
export function hermit(c: Ink, pot = '#e9f1ea', trim = '#4f8fb0') {
  for (const x of [-12, -4, 6, 14]) line(c, '#d9573f', 3.4, x, -5, x + (x < 0 ? -6 : 6), 2);
  curve(c, '#8fb3b8', -20, -8, -22, -34, 18, -34, 17, -8, 10, -2, -12, -2, -20, -8);
  curve(c, pot, -18, -9, -20, -32, 15, -32, 14, -9, 8, -4, -10, -4, -18, -9);
  arc(c, pot, 4, -21, -19, 7, 1.7, 4.8);
  curve(c, pot, 13, -14, 20, -14, 22, -24, 28, -27, 27, -20, 24, -9, 13, -7);
  oval(c, -2, -29, 9, 2.8, trim);
  oval(c, -2, -33, 3, 3, trim);
  for (const [x, y] of [[-10, -17], [-2, -14], [7, -18]]) oval(c, x, y, 2.6, 2.6, trim);
  oval(c, 2, -5, 9, 6, '#f0745a');
  for (const d of [-1, 1]) line(c, '#f0745a', 2, 2 + d * 3, -8, 2 + d * 4, -13), oval(c, 2 + d * 4, -14, 2.8, 3, '#fff8e6'), oval(c, 2 + d * 4.4, -13.6, 1.3, 1.6, '#1d2b38');
  oval(c, -11, -2, 5, 4, '#f0745a');
  oval(c, 16, -2, 5, 4, '#f0745a');
}
/** A sea otter asleep on its back, with a shell on its tummy. Its waterline is at 0. */
export function otter(c: Ink) {
  curve(c, '#5a3a2a', -46, 0, -44, -12, -30, -16, -18, -12, 0, -18, 26, -14, 40, -4, 46, -10, 54, -8, 52, 0, 40, 6, -40, 6, -46, 0);
  curve(c, '#8a5b3d', -20, -8, -4, -15, 20, -13, 34, -2, 20, 2, -10, 2, -20, -8);
  oval(c, -32, -8, 13, 11.6, '#8a5b3d');
  oval(c, -32, -5.6, 9, 7.4, '#e6c49c');
  for (const d of [-1, 1]) oval(c, -32 + d * 10, -16, 3, 3, '#5a3a2a'), arc(c, '#3a241c', 1.7, -32 + d * 4.4, -8, 2.4, 0.3, Math.PI - 0.3);
  oval(c, -32, -5, 2.2, 1.7, '#3a241c');
  for (const d of [-1, 1]) line(c, '#5a3a2a', 4.4, 2 + d * 9, -9, 2 + d * 3, -15);
  oval(c, 2, -17, 7, 5, '#ff9d92');
  for (const k of [-3, 0, 3]) line(c, '#ffe0d2', 1.4, 2 + k, -13.6, 2 + k * 1.6, -20.4);
  oval(c, 44, -6, 4, 6, '#5a3a2a', undefined, 0, 0.5);
}
/** A little boat; `lamp` hangs a paper lantern from its mast. Its waterline is at 0. */
export function boat(c: Ink, sail: string, second: string, hull: string, lamp = false) {
  if (lamp) oval(c, 16, -24, 26, 26, '#ffcf6b2c');
  poly(c, sail, 2, -10, 2, -58, 32, -12);
  poly(c, second, -2, -12, -2, -48, -22, -14);
  line(c, hull, 2.4, 0, -4, 0, -62);
  poly(c, '#ff7a45', 0, -62, 12, -58, 0, -54);
  curve(c, hull, -28, -9, -10, -6, 14, -6, 34, -10, 28, 0, 22, 4, 0, 4, -18, 4, -24, 0, -28, -9);
  line(c, ivory, 2, -23, -5, 28, -5);
  if (!lamp) return;
  line(c, hull, 2, 0, -34, 18, -34);
  box(c, 11, -34, 12, 15, 5, '#ffb84d');
  oval(c, 17, -26, 3.6, 5, '#fff3c4');
}
/** A palm on a small island. */
export function palm(c: Ink, trunk: string, leaf: string, light: string) {
  strand(c, trunk, 4.4, 0, 2, 2, -12, 6, -24, 12, -36);
  for (const [a, b] of [[-26, -34], [-18, -50], [6, -56], [32, -48], [36, -30]]) curve(c, a < 6 ? leaf : light, 12, -37, 12 + (a - 12) * 0.4, b - 12, 12 + (a - 12) * 0.8, b - 8, a, b, 12 + (a - 12) * 0.7, b + 2, 12 + (a - 12) * 0.3, -38, 12, -37);
  oval(c, 10, -34, 2.6, 2.6, '#8a4b2c');
  oval(c, 14, -34, 2.6, 2.6, '#8a4b2c');
}
/** A cresting wave, curling to the right. */
export function breaker(c: Ink, body: string, light: string, foam: string) {
  curve(c, body, -70, 4, -40, 2, -34, -50, 8, -54, 38, -54, 46, -30, 34, -20, 36, -34, 18, -38, 10, -26, 2, -12, 16, 2, 40, 4);
  curve(c, light, -44, 4, -24, -4, -20, -42, 8, -46, -8, -34, -12, -12, 4, 4);
  for (const [x, y, r] of [[0, -53, 6], [12, -55, 7], [25, -51, 7.4], [36, -42, 7], [40, -31, 6], [34, -21, 5]]) oval(c, x, y, r, r * 0.86, foam);
  for (const [x, y, r] of [[52, -40, 2.6], [48, -54, 2], [34, -62, 2.4]]) oval(c, x, y, r, r, foam);
}
export function gull(c: Ink, color = ivory) {
  strand(c, color, 3, -16, -4, -10, -12, -4, -8, 0, 0);
  strand(c, color, 3, 0, 0, 4, -8, 10, -12, 16, -4);
}
