// Brook Hop's friends and troublemakers, drawn from above in the valley's ink.
// Each is about one 40px square, centred on the point given.
import { eyes, gleam, gold, ivory, line, mint, orange, oval, pine, poly, box, type Ink } from './kit';
import type { Friend, News } from './brook-places';

const dot = (c: Ink, x: number, y: number, r: number, ink = pine) => oval(c, x, y, r, r, ink);
const shadow = (c: Ink, rx = 15) => oval(c, 1, 12, rx, 5, '#0a292955');

function robin(c: Ink) {
  shadow(c, 12);
  poly(c, pine, -7, 3, -19, -3, -17, 10, -6, 10);
  poly(c, '#7a5137', -7, 4, -17, -1, -15, 8, -6, 9);
  oval(c, -1, 2, 12, 11, '#8a5c3c', pine);
  oval(c, 3, 4, 8, 8, orange);
  oval(c, -5, 2, 5, 8, '#6b432d', pine, 1.2, -0.5);
  oval(c, 4, -7, 8, 7, '#8a5c3c', pine);
  oval(c, 6, -5, 5, 4, orange);
  poly(c, gold, 11, -8, 18, -6, 11, -3);
  dot(c, 6, -8, 1.8);
  dot(c, 6.6, -8.6, 0.6, ivory);
  for (const x of [-2, 4]) line(c, gold, 2, x, 12, x, 15, x + 3, 15);
}
function hedgehog(c: Ink) {
  shadow(c, 17);
  const quills: number[] = [-16, 10];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI,
      r = i % 2 ? 20 : 14;
    quills.push(-2 + r * Math.cos(a), 6 + r * Math.sin(a));
  }
  quills.push(12, 10);
  poly(c, pine, ...quills);
  oval(c, -3, 3, 13, 9, '#8d6248');
  for (const [x, y] of [[-10, 2], [-6, -3], [0, -4], [-3, 3], [-9, 7]]) line(c, '#d9b48a', 1.3, x, y, x + 3, y + 4);
  oval(c, 8, 5, 8, 7, '#f2d3a8', pine, 1.5);
  poly(c, '#f2d3a8', 12, 2, 19, 7, 12, 10);
  dot(c, 18.5, 7, 2.2);
  dot(c, 9, 3, 1.7);
  oval(c, 6, -1, 2.6, 3, '#c58f6b', pine, 1);
  for (const x of [-9, 5]) oval(c, x, 12, 4, 2.6, '#f2d3a8', pine, 1);
}
function otter(c: Ink) {
  shadow(c);
  line(c, pine, 8, -8, 9, -16, 7, -17, -2);
  line(c, '#8a5a3b', 5, -8, 9, -16, 7, -17, -2);
  oval(c, -1, 5, 11, 10, '#8a5a3b', pine);
  oval(c, 0, 7, 6, 7, '#e8c9a0');
  for (const x of [-9, 9]) oval(c, x, -13, 4, 4, '#8a5a3b', pine, 1.5);
  oval(c, 0, -6, 12, 10, '#8a5a3b', pine);
  oval(c, 0, -2, 8, 5, '#e8c9a0');
  eyes(c, 0, -8, 5);
  oval(c, 0, -4, 3, 2.2, pine);
  for (const side of [-1, 1]) {
    line(c, ivory, 1, side * 4, -2, side * 13, -3);
    line(c, ivory, 1, side * 4, 0, side * 12, 2);
    oval(c, side * 5, 6, 3, 4, '#6e442c', pine, 1, side * -0.5);
  }
}
function badger(c: Ink) {
  shadow(c);
  oval(c, -3, 6, 11, 9, '#7c8791', pine);
  for (const x of [-11, 5]) oval(c, x, 12, 4, 3, pine);
  for (const x of [-11, 5]) {
    oval(c, x, -12, 4.5, 4.5, pine);
    dot(c, x, -12, 2, ivory);
  }
  oval(c, -3, -3, 11, 11, ivory, pine);
  for (const side of [-1, 1]) oval(c, -3 + side * 5, -4, 2.8, 9, pine, undefined, 0, side * -0.25);
  for (const side of [-1, 1]) dot(c, -3 + side * 5, -4, 1.2, ivory);
  oval(c, -3, 6, 3.2, 2.4, pine);
  line(c, ivory, 4, 13, 14, 13, -5);
  dot(c, 13, -10, 8, pine);
  dot(c, 13, -10, 6.4, orange);
  line(c, ivory, 2.6, 9, -10, 17, -10);
}
function beaver(c: Ink) {
  shadow(c);
  oval(c, -13, 8, 9, 6, '#4f3428', pine, 2, -0.45);
  for (const d of [-4, 2]) line(c, '#8a6148', 1, -18 + d, 6 - d / 3, -10 + d, 11 - d / 3);
  oval(c, 1, 5, 10, 9, '#a86a3d', pine);
  for (const x of [-8, 10]) oval(c, x, -12, 3.6, 3.6, '#a86a3d', pine, 1.5);
  oval(c, 1, -4, 11, 10, '#a86a3d', pine);
  oval(c, 1, 0, 7, 5, '#efc996');
  eyes(c, 1, -7, 5);
  oval(c, 1, -2, 3, 2.2, pine);
  box(c, -2, 2, 7, 7, 1, ivory);
  line(c, pine, 1, 1.5, 2, 1.5, 9);
  for (const side of [-1, 1]) oval(c, 1 + side * 7, 9, 3, 3, '#7a4a2e', pine, 1);
}
function goose(c: Ink, waddle = 0) {
  shadow(c, 16);
  for (const x of [-5, 3]) line(c, orange, 3, x, 9, x + (x < 0 ? waddle : -waddle), 15, x + 5, 15);
  poly(c, pine, -9, -2, -21, -7, -16, 8, -6, 9);
  oval(c, -3, 3, 14, 10, ivory, pine);
  oval(c, -6, 2, 9, 6, '#c9d2d6', pine, 1.2, -0.25);
  line(c, pine, 8, 6, 0, 10, -13);
  line(c, ivory, 5, 6, 0, 10, -13);
  oval(c, 11, -13, 6, 5, ivory, pine, 1.5);
  poly(c, orange, 16, -15, 23, -12, 16, -10);
  dot(c, 12, -14, 1.6);
  line(c, pine, 1.6, 8, -18, 15, -16);
}
function sheep(c: Ink, step = 0) {
  shadow(c, 18);
  for (const x of [-9, -3, 5, 11]) line(c, pine, 4, x, 7, x + (x % 2 ? step : -step), 15);
  for (const [x, y, r] of [[-9, -2, 8], [0, -6, 9], [8, -2, 8], [-9, 5, 7], [1, 6, 8], [8, 5, 6]]) oval(c, x, y, r, r, ivory, pine, 2);
  for (const [x, y, r] of [[-8, 0, 8], [0, -4, 8], [6, 0, 8], [-3, 4, 9]]) dot(c, x, y, r, ivory);
  oval(c, 14, -2, 7, 8, '#4a3d45', pine, 1.5);
  oval(c, 9, -7, 4, 2.4, '#4a3d45', pine, 1, -0.5);
  oval(c, 13, -9, 5, 3.6, ivory);
  for (const y of [-3, 2]) dot(c, 17, y - 1, 1.5, ivory);
}
// A flat, splashed puddle that fills its square, so it reads as ground and not as a thing.
function mud(c: Ink) {
  for (const [x, y, rx, ry] of [[0, 3, 20, 11], [-12, -5, 9, 6], [9, -7, 7, 5], [13, 8, 9, 6], [-13, 10, 6, 4]]) oval(c, x, y, rx, ry, '#5a3d2c');
  for (const [x, y, r] of [[-18, -12, 2.4], [18, -2, 2], [2, -13, 1.6], [-2, 17, 1.8]]) dot(c, x, y, r, '#5a3d2c');
  oval(c, -1, 3, 15, 7, '#7a5540');
  line(c, '#c7a07c', 1.6, -12, 1, -7, -2, -1, -2);
  oval(c, 7, 5, 4, 2, 'transparent', '#c7a07c', 1.2);
  oval(c, -6, 7, 2.4, 1.2, 'transparent', '#c7a07c', 1);
}
function float(c: Ink) {
  shadow(c, 19);
  box(c, -19, -12, 38, 24, 5, pine);
  box(c, -17, -10, 23, 20, 3, ivory);
  box(c, 8, -10, 9, 20, 3, '#58b6bb');
  for (let x = -13; x <= 1; x += 7) {
    dot(c, x, -3, 3.4, '#b9d7df');
    dot(c, x, 5, 3.4, '#b9d7df');
    dot(c, x, -3, 1.4, orange);
    dot(c, x, 5, 1.4, orange);
  }
}
/** A trout, nose up out of its own splash. */
function trout(c: Ink) {
  for (const side of [-1, 1]) {
    line(c, '#d9fbf4', 2.4, side * 9, 11, side * 17, 4, side * 19, 9);
    dot(c, side * 14, -3, 2, '#d9fbf4');
  }
  poly(c, pine, -10, 16, 0, 5, 10, 16, 0, 12);
  oval(c, 0, -2, 9, 15, '#5d8f7b', pine);
  oval(c, 3, -1, 4, 12, '#f4b7a0');
  for (const [x, y] of [[-3, -5], [-4, 2], [0, -8], [-1, 6]]) dot(c, x, y, 1.3);
  dot(c, -2, -11, 2.4, ivory);
  dot(c, -2, -11, 1.2);
  line(c, pine, 1.4, -1, -16, 4, -13);
}
function tide(c: Ink) {
  for (const [y, side] of [[-6, 1], [7, -1]]) {
    line(c, pine, 7, -14, y, 14, y);
    line(c, mint, 3.6, -14, y, 14, y);
    poly(c, mint, side * 9, y - 8, side * 20, y, side * 9, y + 8);
  }
}
const pictures: Record<News, (c: Ink) => void> = { robin, hedgehog, otter, badger, beaver, goose, mud, sheep, float, trout, tide };
export const friendNames: Record<Friend, string> = { robin: 'Robin', hedgehog: 'Hedgehog', otter: 'Otter', badger: 'Badger', beaver: 'Beaver' };
/** The card at the start of a level: who is new, and the one thing to know. */
export const newsCards: Record<News, readonly [title: string, tip: string]> = {
  robin: ['Robin', 'Visit for more time'],
  goose: ['Goose', 'A honk stops you'],
  hedgehog: ['Hedgehog', 'Saves one bump'],
  mud: ['Mud', 'Hops are slow here'],
  otter: ['Otter', 'Saves one splash'],
  sheep: ['Sheep', 'Wait or go round'],
  badger: ['Badger', 'Stops the road'],
  float: ['Milk float', 'It stops and starts'],
  beaver: ['Beaver', 'Holds the rafts still'],
  trout: ['Trout', 'Rings mean a leap'],
  tide: ['Turning tide', 'Watch the arrows'],
};

export function creature(c: Ink, kind: News, x: number, y: number, face = 1, step = 0) {
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  if (kind === 'goose') goose(c, step);
  else if (kind === 'sheep') sheep(c, step);
  else pictures[kind](c);
  c.restore();
}
/** A waiting friend sits in a ring of light, so it reads as something to visit. */
export function welcome(c: Ink, kind: Friend, x: number, y: number, pulse: number) {
  oval(c, x, y + 1, 19 + pulse, 19 + pulse, '#fff5d93d', gold, 2);
  creature(c, kind, x, y);
  gleam(c, x + 16, y - 13, 4 + pulse, gold);
}
/** The stop sign a badger's friends put out along a held road. */
export function halt(c: Ink, x: number, y: number) {
  line(c, ivory, 4, x, y + 17, x, y);
  dot(c, x, y - 5, 11, pine);
  dot(c, x, y - 5, 9, orange);
  line(c, ivory, 3, x - 5, y - 5, x + 5, y - 5);
}
/** A beaver's little dam of sticks at the end of a calmed channel. */
export function dam(c: Ink, x: number, y: number) {
  for (const [dx, dy, a] of [[-2, -10, 0.3], [2, -3, -0.3], [-1, 4, 0.2], [1, 11, -0.25]]) {
    oval(c, x + dx, y + dy, 11, 3.6, '#a5713f', pine, 1.5, a);
    dot(c, x + dx + 8, y + dy + 8 * a, 2, '#e8c38d');
  }
}
/** Spines curled round the rabbit while the hedgehog shields it. */
export function shield(c: Ink, fade: number) {
  c.globalAlpha = fade;
  oval(c, 0, 0, 24, 24, '#fff5d92b', ivory, 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    poly(c, pine, 23 * Math.cos(a - 0.16), 23 * Math.sin(a - 0.16), 31 * Math.cos(a), 31 * Math.sin(a), 23 * Math.cos(a + 0.16), 23 * Math.sin(a + 0.16));
  }
  c.globalAlpha = 1;
}
/** A companion riding along beside the rabbit. */
export function companion(c: Ink, kind: Friend, x: number, y: number) {
  c.save();
  c.translate(x, y);
  dot(c, 0, 0, 10, '#fff5d9cc');
  c.scale(0.5, 0.5);
  pictures[kind](c);
  c.restore();
}
export function dizzy(c: Ink, time: number) {
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + i * 2.1;
    gleam(c, 15 * Math.cos(a), -18 + 4 * Math.sin(a), 5, gold);
  }
}
export function say(c: Ink, words: string, x: number, y: number) {
  c.font = '800 13px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  box(c, x - 22, y - 10, 44, 19, 9, ivory);
  c.fillStyle = pine;
  c.fillText(words, x, y);
}
export function card(c: Ink, kind: News, place: string) {
  const [title, tip] = newsCards[kind];
  box(c, 8, 354, 464, 82, 16, pine);
  box(c, 11, 357, 458, 76, 14, ivory);
  c.save();
  c.translate(46, 395);
  c.scale(1.8, 1.8);
  creature(c, kind, 0, 0);
  c.restore();
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = '800 24px system-ui, sans-serif';
  c.fillStyle = pine;
  c.fillText(`${title} · ${place}`, 86, 380, 372);
  c.font = '600 21px system-ui, sans-serif';
  c.fillText(tip, 86, 411, 372);
}
export function banner(c: Ink, words: string) {
  box(c, 110, 214, 260, 56, 16, pine);
  box(c, 113, 217, 254, 50, 14, ivory);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '800 30px system-ui, sans-serif';
  c.fillStyle = pine;
  c.fillText(words, 240, 243, 240);
}
