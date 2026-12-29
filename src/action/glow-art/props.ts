// Things that grow and stand in the groves. Each is drawn upward from its foot at 0,0, about
// 30 units tall, so the same toadstool sits on a hedge, in the scenery and on the map.
import { box, gold, ivory, line, oval, poly, type Ink } from '../kit';
import { arc, curve, strand } from './look';

export function toadstool(c: Ink, cap = '#ee5f4b', rim = '#a5343c') {
  curve(c, '#ffe9c6', -4, 1, -3, -8, -4, -12, -3, -15, 0, -16, 3, -16, 3, -15, 4, -12, 3, -8, 5, 1, 2, 3, -2, 3, -4, 1);
  curve(c, '#d9b48f', 1, -15, 4, -11, 3, -6, 5, 1, 3, 2, 2, 2, 1, 2, 2, -5, 0, -10, 1, -15);
  curve(c, rim, -14, -13, -12, -7, 12, -7, 14, -13, 10, -17, -10, -17, -14, -13);
  curve(c, cap, -14, -14, -13, -31, 13, -31, 14, -14, 8, -10, -8, -10, -14, -14);
  for (const [x, y, r] of [[-6, -20, 2.6], [2, -24, 2.2], [7, -17, 2.4], [-1, -15, 1.7]]) oval(c, x, y, r, r * 0.8, ivory);
}
export function foxglove(c: Ink, bell = '#ff8f9f', dark = '#c4506e', stem = '#5fb58a') {
  strand(c, stem, 2, 0, 2, 1, -14, -2, -24, 1, -38);
  for (const d of [-1, 1]) curve(c, stem, 0, 0, d * 6, -8, d * 13, -7, d * 14, -11, d * 8, -1, d * 4, 2, 0, 0);
  for (let i = 0; i < 5; i++) {
    const d = i % 2 ? 1 : -1,
      y = -9 - i * 6,
      r = 5.4 - i * 0.7;
    curve(c, dark, d, y - 3, d * r, y - 4, d * (r + 4), y, d * (r + 3), y + 4, d * r, y + 6, d * 2, y + 4, d, y - 3);
    curve(c, bell, d, y - 3, d * r, y - 4, d * (r + 3), y - 1, d * (r + 2.4), y + 2.4, d * r, y + 3, d * 2, y + 3, d, y - 3);
  }
}
export function topiary(c: Ink, dark: string, face: string, tip: string, pot = '#d8734f') {
  poly(c, '#8f3f38', -7, -6, 7, -6, 5, 3, -5, 3);
  poly(c, pot, -8, -8, 8, -8, 7, -4, -7, -4);
  oval(c, 0, -18, 13, 12.5, dark);
  oval(c, -0.6, -19, 11.6, 11, face);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 2.8 * Math.sqrt(i);
    oval(c, r * Math.cos(a) - 1, -19.5 + r * Math.sin(a), 1.7, 3.2, tip, undefined, 0, a);
  }
}
/** A stone lantern with a warm window. */
export function lamp(c: Ink, stone = '#7d8c94', shade = '#4f5d6b', light = '#ffd675') {
  oval(c, 0, -16, 17, 17, light + '2b');
  box(c, -8, -3, 16, 6, 2, shade);
  box(c, -3, -9, 6, 8, 1, stone);
  box(c, -7, -21, 14, 13, 2, shade);
  box(c, -5, -20, 10, 10, 2, light);
  line(c, shade, 1.5, 0, -20, 0, -10);
  curve(c, stone, -12, -20, -6, -24, -4, -29, 0, -31, 4, -29, 6, -24, 12, -20, 6, -22, -6, -22, -12, -20);
}
/** A round door in the bank with a lit window beside it. */
export function burrow(c: Ink, door = '#3f8f7c', frame = '#c98d52', dark = '#23120c') {
  oval(c, 0, -13, 17, 17, dark);
  oval(c, 0, -13, 15, 15, frame);
  oval(c, 0, -13, 11.6, 11.6, dark);
  oval(c, 0, -13, 10.6, 10.6, door);
  for (const x of [-5, 0, 5]) line(c, dark + '70', 1, x, -21.5 + Math.abs(x) * 0.4, x, -4.5 - Math.abs(x) * 0.4);
  oval(c, 0, -16, 3.6, 3.6, '#ffdf8a', frame, 1.4);
  oval(c, 6, -11, 1.4, 1.4, gold);
  box(c, -11, 0, 22, 4, 2, frame);
}
export function stump(c: Ink, bark = '#5a331d', wood = '#dcae72', ring = '#a8713f') {
  curve(c, bark, -15, 4, -13, -6, -14, -10, -12, -14, 0, -20, 0, -20, 12, -14, 14, -10, 13, -6, 15, 4, 6, 1, 4, 7, 0, 4, -5, 7, -8, 1, -15, 4);
  oval(c, 0, -13, 12.4, 7.6, wood, bark, 1.6);
  oval(c, 0.5, -13, 8.4, 4.9, 'transparent', ring, 1.3);
  oval(c, 1, -13, 4.4, 2.4, 'transparent', ring, 1.3);
}
/** Shelf fungus that shines by itself. */
export function fungus(c: Ink, light = '#6ff0d4', dark = '#1f8b7c') {
  oval(c, 0, -7, 15, 12, light + '24');
  for (const [x, h, r] of [[-6, 7, 4.6], [5, 9, 5.4], [0, 14, 6.4]]) {
    line(c, '#e9ffe9', 2.4, x * 0.6, 2, x, -h + 1);
    curve(c, dark, x - r, -h, x - r * 0.6, -h + 3, x + r * 0.6, -h + 3, x + r, -h, x, -h - 1, x, -h - 1, x - r, -h);
    curve(c, light, x - r, -h, x - r * 0.8, -h - r * 1.5, x + r * 0.8, -h - r * 1.5, x + r, -h, x, -h + 1, x, -h + 1, x - r, -h);
  }
}
export function cog(c: Ink, r: number, teeth = 8, metal = '#e5a94a', dark = '#8d5528') {
  for (const [color, dy, q] of [[dark, 1.8, r], [metal, 0, r]] as const) {
    c.beginPath();
    for (let i = 0; i < teeth * 4; i++) {
      const a = ((i - 0.5) * Math.PI) / (teeth * 2),
        k = i % 4 < 2 ? q : q * 0.78;
      c.lineTo(k * Math.cos(a), k * Math.sin(a) + dy);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  oval(c, 0, 0, r * 0.5, r * 0.5, dark);
  oval(c, 0, 0.8, r * 0.38, r * 0.38, metal);
  oval(c, 0, 0, r * 0.15, r * 0.15, dark);
  arc(c, '#ffe3a0', Math.max(1, r * 0.07), 0, 0, r * 0.66, 3.4, 4.9);
}
export function clock(c: Ink, hand = 0.9, metal = '#e5a94a') {
  oval(c, 0, 1.4, 13, 13, '#7a4526');
  oval(c, 0, 0, 13, 13, metal);
  oval(c, 0, 0, 10, 10, '#fff1cf');
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    oval(c, 8 * Math.sin(a), 8 * Math.cos(a), i % 3 ? 0.6 : 1.1, i % 3 ? 0.6 : 1.1, '#6b3b32');
  }
  line(c, '#4a2430', 1.8, 0, 0, 6.6 * Math.sin(hand), -6.6 * Math.cos(hand));
  line(c, '#4a2430', 2.2, 0, 0, 4.4 * Math.sin(hand * 12), -4.4 * Math.cos(hand * 12));
}
/** A white bell hanging its head. */
export function snowdrop(c: Ink, stem = '#5a9a80', bell = '#ffffff') {
  strand(c, stem, 1.8, 0, 2, 0, -10, -1, -22, 6, -22);
  strand(c, stem, 1.4, 6, -22, 9, -22, 9, -20, 9, -18);
  for (const d of [-1, 1]) curve(c, stem, 0, 2, d * 3, -5, d * 7, -9, d * 9, -10, d * 7, -3, d * 3, 1, 0, 2);
  curve(c, '#c8dfe4', 9, -18, 14, -15, 14, -9, 12, -7, 10, -5, 8, -5, 6, -7, 4, -9, 4, -15, 9, -18);
  curve(c, bell, 9, -18, 12, -14, 11, -8, 9, -5, 7, -8, 5, -12, 9, -18);
  oval(c, 9, -18, 2.2, 2, '#7cc48f');
}
/** A big bud fast asleep: closed petals, closed eyes. */
export function sleeper(c: Ink, petal = '#f58ba6', shade = '#cf5f86', stem = '#4f9079') {
  strand(c, stem, 3, 0, 4, 0, -6, 0, -10, 0, -16);
  for (const d of [-1, 1]) curve(c, stem, 0, 2, d * 6, -8, d * 13, -8, d * 15, -14, d * 14, -2, d * 6, 3, 0, 2);
  curve(c, shade, 0, -14, -15, -16, -12, -34, 0, -44, 12, -34, 15, -16, 0, -14);
  curve(c, petal, -1, -15, -14, -18, -11, -32, -4, -39, 2, -30, 4, -20, -1, -15);
  curve(c, petal, 1, -15, 14, -18, 11, -32, 4, -39, -2, -30, -4, -20, 1, -15);
  for (const d of [-1, 1]) arc(c, '#6d2f4d', 1.5, d * 4.6, -25, 2.5, 0.3, Math.PI - 0.3);
  oval(c, 0, -20.5, 1.2, 1, '#6d2f4d');
  for (const d of [-1, 1]) curve(c, stem, 0, -13, d * 5, -15, d * 9, -18, d * 9, -22, d * 11, -14, d * 5, -11, 0, -13);
}
/** A round cushion with a button. */
export function bolster(c: Ink, cloth = '#b9b4e2') {
  oval(c, 0, 2.4, 13, 11.4, '#24485a60');
  oval(c, 0, 0, 13, 11, cloth);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    line(c, '#ffffff90', 1.3, 4 * Math.cos(a), 3.4 * Math.sin(a), 9.6 * Math.cos(a), 8 * Math.sin(a));
  }
  oval(c, 0, 0, 3, 2.7, '#fffbe6');
}
export function candle(c: Ink, wax = '#efe3c8', shade = '#a99a86', flame = '#ffb547') {
  oval(c, 0, -22, 17, 17, flame + '22');
  oval(c, 0, -22, 9, 9, flame + '3a');
  oval(c, 0, 1, 8, 3, shade);
  curve(c, shade, -5, 1, -5, -6, -5, -10, -5, -14, -2, -16, 2, -16, 5, -14, 5, -10, 5, -6, 5, 1, 2, 3, -2, 3, -5, 1);
  curve(c, wax, -5, 0, -5, -6, -5, -10, -5, -14, -3, -16, 0, -16, 2, -14, 2, -10, 1, -6, 2, 1, 0, 2, -3, 2, -5, 0);
  curve(c, flame, 0, -15, -5, -18, -2, -23, 0, -29, 2, -23, 5, -18, 0, -15);
  curve(c, '#fff4c2', 0, -16, -2.4, -18, -1, -21, 0, -24, 1, -21, 2.4, -18, 0, -16);
}
export function owl(c: Ink, body = '#3c4c6d', face = '#6f86ad', eye = '#ffd25e') {
  curve(c, body, 0, 3, -13, 3, -14, -9, -12, -20, -13, -24, -12, -27, -11, -28, -7, -24, 7, -24, 11, -28, 12, -27, 13, -24, 12, -20, 14, -9, 13, 3, 0, 3);
  oval(c, 0, -5, 7, 7, face + '80');
  for (const d of [-1, 1]) {
    oval(c, d * 5, -16, 5.4, 5.4, face);
    oval(c, d * 5, -16, 3.7, 3.7, eye);
    oval(c, d * 5, -16, 1.8, 2.4, '#0a0f1c');
  }
  poly(c, '#f29a4a', -2, -13, 2, -13, 0, -8);
}
export function crystal(c: Ink, face = '#d9fbf4', side = '#79c7d8', edge = '#2c6d8c', warm = '#ff9cc2') {
  for (const [x, h, w, lean] of [[-7, 17, 4.4, -3], [7, 14, 4, 3], [0, 27, 5.6, 0]]) {
    poly(c, edge, x - w - 1, 3, x - w - 1 + lean, -h + 5, x + lean, -h - 2, x + w + 1 + lean, -h + 5, x + w + 1, 3);
    poly(c, side, x - w, 2, x - w + lean, -h + 6, x + lean, -h, x + w + lean, -h + 6, x + w, 2);
    poly(c, face, x - w, 2, x - w + lean, -h + 6, x + lean, -h, x + lean * 0.6, 2);
    line(c, warm, 1, x + w * 0.45 + lean * 0.5, -h * 0.35, x + w * 0.45 + lean * 0.8, -h * 0.65);
  }
}
/** A five-point flower like a fallen star. */
export function starflower(c: Ink, petal = '#ff7fae', heart = '#fff3b8') {
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    oval(c, 5.4 * Math.cos(a), 5.4 * Math.sin(a), 5, 2.6, petal, undefined, 0, a);
  }
  oval(c, 0, 0, 2.6, 2.6, heart);
}
export function pebble(c: Ink, stone = '#8b6a52', light = '#b89272') {
  oval(c, 0, 0, 9, 6.4, stone, undefined, 0, -0.2);
  oval(c, -2, -1.6, 4.6, 2.6, light, undefined, 0, -0.3);
}
export function shell(c: Ink, light = '#e9c694', dark = '#8c5a37') {
  oval(c, 0, 0, 10, 9.4, dark);
  oval(c, -0.6, -0.6, 9, 8.4, light);
  for (const [r, from, to] of [[6.6, 0.4, 5.6], [4.2, 1.6, 6.6], [2, 2.6, 7.4]]) arc(c, dark, 1.4, 0, 0, r, from, to);
}
/** A mill whose sails turn with `turn`. */
export function windmill(c: Ink, body: string, sail: string, window = '#ffd880', turn = 0.5) {
  poly(c, body, -22, 0, -13, -74, 13, -74, 22, 0);
  curve(c, body, -16, -72, -13, -92, 13, -92, 16, -72, 8, -70, -8, -70, -16, -72);
  for (const y of [-52, -26]) curve(c, window, -4, y + 7, -4, y - 5, 4, y - 5, 4, y + 7, 4, y + 7, -4, y + 7, -4, y + 7);
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(0, -76);
    c.rotate(turn + (i * Math.PI) / 2);
    line(c, sail, 3, 0, 0, 0, -62);
    c.globalAlpha = 0.72;
    poly(c, sail, 2, -14, 15, -18, 13, -62, 2, -60);
    c.globalAlpha = 1;
    for (const y of [-26, -38, -50]) line(c, body, 1.4, 1, y, 13, y - 2);
    c.restore();
  }
  oval(c, 0, -76, 4.6, 4.6, window);
}
/** Pointed leaves in a fan. */
export function tuft(c: Ink, dark: string, light: string, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.9,
      x = 13 * Math.sin(a),
      y = -17 * Math.cos(a);
    curve(c, i % 2 ? light : dark, -2, 2, x - 3, y * 0.5, x - 1, y * 0.8, x, y, x + 2, y * 0.6, 3, 0, -2, 2);
  }
}
