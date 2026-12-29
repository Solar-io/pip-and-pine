// Everything that is written or counted on the field itself.
import { floors } from '../climb-model';
import { clamp, cut, line, outline, oval, placed, rule, type Brush } from './ink';
import { goatFace } from './goat';
import { mallet } from './pip';
import { lamp } from './route';
import type { Scene } from './stage';

const face = 'system-ui, sans-serif';
export function write(c: Brush, text: string, x: number, y: number, size: number, ink: string, align: CanvasTextAlign = 'center', wide?: number) {
  c.font = `800 ${size}px ui-rounded, ${face}`;
  c.textBaseline = 'middle';
  c.textAlign = align;
  c.fillStyle = ink;
  c.fillText(text, x, y, wide);
}
/** Lettering that has to stand on scenery. */
function carved(c: Brush, text: string, x: number, y: number, size: number, ink: string, edge = 6) {
  c.font = `800 ${size}px ui-rounded, ${face}`;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.strokeStyle = outline;
  c.lineWidth = edge;
  c.strokeText(text, x, y, 470);
  c.fillStyle = ink;
  c.fillText(text, x, y, 470);
}
export function shout(c: Brush, text: string, x: number, y: number, size: number, turn: number, ink = '#fff27a') {
  placed(c, x, y, () => carved(c, text, 0, 0, size, ink, 8), 1, 1, turn);
}
const heart = 'M0 7C-13 -3 -7 -12 0 -5C7 -12 13 -3 0 7Z';
/** The goat's plaque hangs under the top bridge, clear of every ladder on the three fight peaks. */
export function plaque(c: Brush, { goat: g }: Scene, hurt: number) {
  if (!g.fight) return;
  const wide = 40 + g.max * 21,
    x = 170 - wide / 2,
    y = floors[4] + 32;
  for (const d of [14, wide - 14]) {
    line(c, outline, 4, `M${x + d} ${y - 14}V${y + 2}`);
    line(c, '#ffd885', 1.6, `M${x + d} ${y - 14}V${y + 2}`);
  }
  placed(c, x, y, () => {
    cut(c, '#7a3f2a', `M3 0H${wide - 3}L${wide} 4V26L${wide - 4} 30H4L0 26V4Z`, outline, 3);
    line(c, '#b5663a', 2, `M5 3H${wide - 5}M8 26H${wide - 30}`);
    goatFace(c, 18, 17, 0.6, !g.hp);
    for (let i = 0; i < g.max; i++) {
      const full = i < g.hp,
        fresh = i === g.hp && hurt < 0.5;
      placed(c, 48 + i * 21, 16, () => cut(c, fresh ? '#ffffff' : full ? '#ff4d5e' : '#3c2229', heart, full || fresh ? '#fff1d6' : '#a06a50', 1.8), fresh ? 1.5 - hurt : 1);
      if (full) oval(c, '#ffc2c2', 44 + i * 21, 12, 2, 1.5);
    }
  });
}
/** Peak, ropes, lamps, and the one clock that matters now: the next rock, or the hammer. */
export function strip(c: Brush, now: { part: string; name: string; level: number; total: number; medals: number; hp: number; lanterns: number; cool: number; fights: readonly boolean[]; quiet: boolean }, scene: Scene) {
  placed(c, 10, 578, () => {
    cut(c, '#102c33', 'M10 0H470L480 8V32L470 40H10L0 32V8Z', '#eaba72', 2.4);
    line(c, '#2a5a5f', 1.4, 'M12 4H468');
    write(c, now.name, 14, now.part ? 14 : 21, now.part ? 18 : 19, '#ffedbf', 'left', 76);
    if (now.part) write(c, now.part, 14, 31, 12, '#ffd35c', 'left', 76);
    // The whole climb in a row; the taller summits are the goat's.
    const step = now.total > 3 ? 14.5 : 24;
    for (let j = 0; j < now.total; j++) {
      const x = 98 + j * step,
        here = j === now.level - 1,
        done = j < now.level - 1,
        gold = !!(now.medals & (1 << j));
      placed(c, x, 28, () => {
        cut(c, gold ? '#ffe45c' : here ? '#ff8a4a' : done ? '#8cdbba' : '#2c525b', now.fights[j] ? 'M-7.500 0L-4 -10 -5 -16 -1 -12 0 -15 1 -12 5 -16 4 -10 7.500 0Z' : 'M-7.500 0L0 -12 7.500 0Z', here ? '#fff4d9' : '#7aa39a', here ? 1.8 : 1);
      });
      if (here) cut(c, '#fff4d9', `M${x - 4} 32h8l-4 -3.500Z`);
    }
    // Ropes left, as coils.
    for (let j = 0; j < 4; j++) {
      const x = 240 + j * 17,
        on = j < now.hp;
      oval(c, on ? '#0a1925' : '#0d2229', x, 20, 8.4, 9.4);
      c.strokeStyle = on ? '#f2b65c' : '#33565d';
      c.lineWidth = on ? 2.8 : 1.6;
      c.beginPath();
      c.ellipse(x, 20, 5.600, 6.800, 0, 0, Math.PI * 2);
      c.moveTo(x + 2.500, 20);
      c.ellipse(x, 20, 2.400, 3.400, 0, 0, Math.PI * 2);
      c.stroke();
      if (on) rule(c, '#7a3f2a', 2.400, x - 7, 20, x + 7, 20);
    }
    // The lanterns hang on the upper part only.
    if (now.part !== 'Lower part') for (let j = 0; j < 2; j++) lamp(c, 323 + 27 * j, 23, !!(now.lanterns & (1 << j)), 0.9);
    if (now.quiet) return;
    const { hammer } = scene;
    const share = hammer.left ? hammer.left / hammer.full : clamp(now.cool / 3),
      soon = !hammer.left && now.cool < 0.8;
    line(c, '#0a1925', 13, 'M394 20H460');
    if (share > 0) rule(c, hammer.left ? '#ffd35c' : soon ? '#ff6a3d' : '#d9dfe0', 7.500, 394, 20, 394 + 66 * share, 20);
    oval(c, '#0a1925', 385, 20, 12.500);
    if (hammer.left) placed(c, 383, 32, () => mallet(c, 0.5), 1, 1, 0.24);
    else {
      oval(c, soon ? '#ff6a3d' : '#77808f', 385, 20, 9.500);
      cut(c, '#c6d5dc', 'M377 19L382 12 389 14 384 18Z');
      line(c, '#323142', 1.500, 'M381 25L386 21 390 24');
    }
  });
}
/** A ribbon over the top of the field for the first moments of each try. */
export function banner(c: Brush, title: string, sub: string, clock: number, still: boolean) {
  const show = still ? 1 : clamp(Math.min(clock * 5, (2.5 - clock) * 3));
  if (show <= 0) return;
  c.save();
  c.globalAlpha = show;
  placed(c, 250, 250 - (1 - show) * 10, () => {
    cut(c, '#8f2440', 'M-180 -10L-154 8 -180 28H-120V-10ZM180 -10L154 8 180 28H120V-10Z', outline, 3);
    cut(c, '#c23a52', 'M-146 -30H146V24H-146Z', outline, 3);
    line(c, '#ffd35c', 1.800, 'M-140 -24H140M-140 18H140');
    write(c, title, 0, sub ? -10 : -2, sub ? 22 : 26, '#fff4d9', 'center', 264);
    if (sub) write(c, sub, 0, 9, 14.500, '#ffe3a0', 'center', 272);
  });
  c.restore();
}
