// Where the field sits on the screen. An upright phone turns the whole circuit a quarter
// clockwise, so its long side always runs down the longer side of the glass.
import { type Track, type Vec, project } from '../trucks';
import { FIELD } from './tracks';

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface View {
  w: number; // CSS pixels
  h: number;
  k: number; // pixels to the metre
  turned: boolean;
  left: number; // the field's own box on screen
  top: number;
  wide: number;
  tall: number;
  wings: boolean; // room beside the field for the score and the thumbs
  covered: number[][]; // [x, y, w, h] under the score and the thumbs: no place for a showpiece
  x(p: Vec): number;
  y(p: Vec): number;
  /** A direction on the field, as it looks on the glass, and back again. */
  shown(angle: number): number;
  world(angle: number): number;
  back(sx: number, sy: number): Vec;
}
const SCORE = 54; // the score row, when it has to sit above the field
const WING = 92; // the narrowest column that holds the score and a thumb, notch included
const THUMBS = (w: number) => (w < 600 ? 92 : 112); // bare ground below an upright field for thumbs to rest on

export function frame(w: number, h: number, inset: Insets, touch: boolean): View {
  const turned = h > w * 1.04;
  const [across, down] = turned ? [FIELD.h, FIELD.w] : [FIELD.w, FIELD.h];
  const above = Math.max(4, inset.top),
    beside = Math.max(inset.left, inset.right);
  // Two ways to make room for the score: beside the field, or in a row above it. Take the bigger field.
  const free = h - above - Math.max(4, inset.bottom * 0.6);
  const winged = turned ? 0 : Math.min((w - 2 * Math.max(WING, beside + 62)) / across, free / down);
  const foot = touch ? inset.bottom + (turned ? THUMBS(w) : 4) : Math.max(8, inset.bottom);
  const rowed = Math.min((w - 4 - 2 * (turned ? 0 : beside)) / across, (h - above - SCORE - foot) / down);
  const wings = !turned && (touch || winged >= rowed);
  const k = Math.max(1, wings ? winged : rowed);
  const room = wings ? free : h - above - SCORE - foot;
  let top = wings ? above : above + SCORE;
  const width = across * k,
    height = down * k;
  const left = (w - width) / 2;
  // Any slack goes mostly under the field, where the thumbs are.
  top += (room - height) * (turned && touch ? 0.35 : 0.5);
  const covered = wings
    ? [[0, 0, left, touch ? h : 260], [w - left, 0, left, touch ? h : 170]]
    : [[0, top - SCORE, 320, SCORE], [w - 240, top - SCORE, 240, SCORE], ...(touch ? [[0, h - inset.bottom - THUMBS(w), w, THUMBS(w) + inset.bottom]] : [])];
  const quarter = turned ? Math.PI / 2 : 0;
  return {
    w, h, k, turned, left, top, wide: width, tall: height, wings, covered,
    x: turned ? (p) => left + (FIELD.h - p.y) * k : (p) => left + p.x * k,
    y: turned ? (p) => top + p.x * k : (p) => top + p.y * k,
    shown: (angle) => angle + quarter,
    world: (angle) => angle - quarter,
    back: turned
      ? (sx, sy) => ({ x: (sy - top) / k, y: FIELD.h - (sx - left) / k })
      : (sx, sy) => ({ x: (sx - left) / k, y: (sy - top) / k }),
  };
}

/** Where a sign this big hides the least racing: the middle of the clearest patch, in pixels. */
export function clearing(view: View, track: Track, wide: number, tall: number): { x: number; y: number } {
  const margin = 4;
  let best = { x: view.w / 2, y: view.h / 2 },
    score = -Infinity;
  const low = view.top,
    high = view.top + view.tall + (view.turned ? 16 : 0);
  const from = (view.wings ? view.left : margin) + wide / 2,
    to = view.w - from;
  for (let i = 0; i <= 16; i++)
    for (let j = 0; j <= 28; j++) {
      const x = to > from ? from + ((to - from) * i) / 16 : view.w / 2,
        y = low + tall / 2 + ((high - low - tall) * j) / 28;
      // How much lane is under it, over a grid of sample points.
      let hidden = 0;
      for (let a = 0; a <= 8; a++)
        for (let b = 0; b <= 2; b++) {
          const over = track.width / 2 + 1.2 - project(track, view.back(x + (a / 8 - 0.5) * wide, y + (b / 2 - 0.5) * tall)).dist;
          if (over > 0) hidden += 1 + over * 0.2;
        }
      const s = -hidden - Math.hypot((x - view.w / 2) / view.w, (y - view.h / 2) / view.h) * 0.6;
      if (s > score) [best, score] = [{ x, y }, s];
    }
  return best;
}
