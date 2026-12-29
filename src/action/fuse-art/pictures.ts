// Small pictures for the page around the canvas: a window onto each yard, a face, a pot. They
// are the same drawings as in play. Each yard is drawn once and then moved from card to card.
import { YARDS } from '../fuse-yards';
import { border } from '../grid';
import type { Ink } from '../kit';
import { badge, type Mood, type Who } from './folk';
import { firepot } from './things';
import { crateAt, printYard } from './yard';

function sheet(w: number, h: number, scale: number, draw: (c: Ink) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.scale(scale, scale);
  draw(c);
  return canvas;
}
/** The corner of each yard that looks least like the others, in field units. */
const corners = [[88, 62], [168, 118], [122, 46], [36, 132], [62, 58], [100, 44], [130, 128], [156, 176]] as const;
const yards = new Map<number, HTMLCanvasElement>();
export function yardPicture(n: number) {
  let picture = yards.get(n);
  if (!picture) {
    const [x, y] = corners[n]!;
    picture = sheet(210, 132, 1.7, (c) => {
      c.translate(-x, -y);
      printYard(c, n, false);
      for (let i = 0; i < 169; i++) if (YARDS[n]!.map[i] === '+' && !border(i)) crateAt(c, n, i, false);
    });
    yards.set(n, picture);
  }
  return picture;
}
export const facePicture = (who: Who, n: number, mood: Mood = 'calm') => sheet(48, 52, 3, (c) => badge(c, who, n, 24, 28, 21, mood));
export const potPicture = (n: number) => sheet(48, 52, 3, (c) => firepot(c, 23, 32, n, 1, false, 0, 0, 0.001));
