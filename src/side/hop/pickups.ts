// Things worth picking up, four times life size, origin at the centre of the box. The same
// drawings serve the levels and the bag.
import { type Brush, cut, line, oval } from '../../runner/ink';
import { at, inked, plum, ring } from './press';

const { sin, PI } = Math;
const TAU = PI * 2;

export function acorn(c: Brush) {
  inked(c, '#f5a62e', 'M-30-9C-34 18-22 34-5 38L0 46 5 38C22 34 34 18 30-9Z');
  cut(c, '#ffd253', 'M-25-8C-28 14-18 28-6 33-14 14-12 2-10-8Z');
  cut(c, '#cf6f22', 'M28-9C32 18 20 32 4 36L0 42Q16 22 17-9Z');
  line(c, '#fff3bd', 5, -18, 0, -15, 11, -10, 18);
  line(c, plum, 12, 1, -36, 5, -46);
  line(c, '#a9693a', 5, 1, -36, 5, -46);
  inked(c, '#9a4f2a', 'M-36-10C-38-32-18-38 0-38 20-38 38-32 36-10 18-3-18-3-36-10Z');
  cut(c, '#c77a3c', 'M-31-14C-32-28-16-33 0-33 10-33 18-31 24-28 6-26-12-22-31-14Z');
  for (const [x, y] of [[-18, -14], [-2, -12], [14, -14], [-10, -23], [7, -23], [25, -19]]) line(c, '#6f3323', 3.4, x - 5, y, x, y + 4, x + 5, y);
}
export function honeycake(c: Brush) {
  oval(c, '#ffffff', 0, 40, 50, 8);
  inked(c, '#fff8e4', 'M-54 33Q0 47 54 33 48 48 28 49H-28Q-48 48-54 33Z', 5);
  inked(c, '#e39a45', 'M-42-6H42V32Q0 43-42 32Z');
  cut(c, '#c6712e', 'M16-6H42V32Q30 37 16 37Z');
  cut(c, '#fff0c4', 'M-42 9Q0 20 42 9V17Q0 28-42 17Z');
  inked(c, '#ffb52e', 'M-46-8C-46-30-22-36 0-36 24-36 47-29 46-8 46 6 36 8 34-2 32 18 20 18 19 4 16-2 8-2 6 6 4 24-10 22-11 5-14-2-22 0-24 8-28 16-38 12-37 0Q-46 4-46-8Z');
  cut(c, '#ffdc72', 'M-39-10C-38-26-18-31 0-31 16-31 28-28 34-22 14-24-14-24-26-14L-28 0Q-34-10-39-10Z');
  line(c, '#fff6cf', 5, -28, -20, -14, -26, 2, -27);
  // A blossom, not a cherry.
  for (let i = 0; i < 5; i++) at(c, 4, -36, (i * TAU) / 5, 1, 1, () => ring(c, '#fff8e4', 0, -9, 7, 8, 3.6));
  oval(c, '#e8932b', 4, -36, 5.5);
}
export function emberberry(c: Brush, t: number) {
  inked(c, '#2e7d4c', 'M-2-22Q-30-52-46-34-34-20-10-18Z', 5);
  cut(c, '#7cb84c', 'M-8-24Q-28-42-40-33-26-30-8-24Z');
  const lick = 1 + 0.12 * sin(t * 9);
  at(c, 8, -20, 0.12 * sin(t * 7), 1, lick, () => {
    inked(c, '#ff8a22', 'M-13 6C-22-12-6-18-7-36 8-28 10-22 11-16L18-24C26-6 18 8 0 9Z', 5);
    cut(c, '#ffe26a', 'M-6 5C-10-6 0-10 0-21 8-12 8-7 10-6 14 4 6 8-6 5Z');
  });
  for (const [x, y, r] of [[-19, 2, 19], [18, 0, 20], [0, 23, 21]]) {
    ring(c, '#d32a26', x, y, r, r);
    oval(c, '#ff5a2c', x - 3, y - 3, r * 0.68);
    oval(c, '#ffb03c', x - 5, y - 5, r * 0.36);
    oval(c, '#fff6cf', x - 7, y - 8, 3.4, 2.6);
  }
}
export function samara(c: Brush) {
  for (const side of [1, -1]) {
    at(c, 0, 10, side * 0.34, side, 1, () => {
      inked(c, side > 0 ? '#e2762c' : '#ef9b38', 'M-2 14C-4-4 6-22 22-40 34-54 52-48 48-28 42 0 24 18 8 22Z');
      cut(c, '#ffd06a', 'M4 6C8-10 18-24 28-36 36-44 45-40 43-30 32-28 16-12 4 6Z');
      line(c, '#a8451f', 3, 8, 8, 24, -14, 40, -34);
      line(c, '#a8451f', 2.4, 16, -2, 30, -8);
      line(c, '#a8451f', 2.4, 24, -14, 38, -16);
    });
  }
  ring(c, '#8dbb3f', -9, 22, 13, 12);
  ring(c, '#6f9f34', 9, 23, 13, 12);
  oval(c, '#d3e67c', -12, 17, 4.5, 3.4);
  line(c, plum, 10, 0, 12, 0, -2);
  line(c, '#a8692f', 4, 0, 12, 0, -2);
}
