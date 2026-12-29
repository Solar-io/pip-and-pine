// A little picture of each finisher, for the button that asks for it.
import type { FighterId } from './contract';
import { at, bee, cord, curve, cut, disc, g, GOLD, INK, oval, P, PAPER, pop } from './press';
import { AMBER, balloon, boater, bow, brass, carrot, flower, heart, moon, NAVY, note, pail, pancake, partyHat, RED, ROSE, SNOW, star, strawberry, TEAL } from './props';
import { garland } from './show';

// Each about 0, 0 and inside 48 of it.
export const EMBLEMS: Record<FighterId, () => void> = {
  marlow() {
    note(-27, -20, 13, '#8fe0c8', -0.2);
    note(25, -24, 13, '#ff9fae', 0.16, true);
    at(0, 26, -0.14, 0.58, 0.58, boater);
  },
  tika() {
    pop(ROSE[0], P('M-31-8H31V40H-31Z'), 2.6);
    for (const [x, y] of [[-20, 4], [20, 4], [-20, 32], [20, 32]]) star(x, y, 5, AMBER[0], 0.3, 0);
    cut(ROSE[1], 'M-30-6H-23V39H-30Z');
    pop(ROSE[0], P('M-36-16H36V-3H-36Z'), 2.6);
    pop(TEAL[0], P('M-6-16H6V40H-6Z'), 1.8);
    bow(0, -18, 1.3, TEAL);
  },
  bo() {
    balloon(-29, -26, 12, ROSE, 0, -20, 42);
    balloon(29, -18, 12, NAVY, 1, 20, 42);
    at(0, 38, 0.06, 0.42, 0.42, partyHat);
  },
  yew() {
    at(0, 12, 0, 0.72, 0.9, () => garland(46, 0));
    flower(0, 28, 11, '#ff8a5c', GOLD, 0.4);
    bee(-18, -28, 2, 0.2, 1);
    bee(20, -30, 2, 0.5, -1);
  },
  rook() {
    // Out it comes.
    for (const front of [false, true]) for (let i = 0; i < 5; i++) { const q = new Path2D(); q.ellipse(0, 6 - i * 7, 13, 4, front ? 0.14 : -0.14, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); cord(front ? '#d8e6e6' : '#7d909a', 3.4, q, 1.8); }
    star(0, -32, 18, GOLD, 0.1, 2.6);
    pop(RED[0], P('M-31 10H31V42H-31Z'), 2.6);
    for (const x of [-31, -6, 19]) { g.fillStyle = AMBER[0]; g.fillRect(x, 10, 12, 32); }
    pop(NAVY[0], P('M-35 3H35V12H-35Z'), 2.2);
    oval(PAPER, 0, 27, 9, 9, 2);
    heart(0, 28, 6, RED[0]);
  },
  pepper() {
    for (let i = 0; i < 4; i++) pancake(i % 2 ? 3 : -3, 30 - i * 12, 36, 1);
    pop('#a5521c', P('M-28-10C-24-20 24-20 28-10C30 2 24 6 20-4C16-6 14 14 6 14-1 14 0-2-6-4-10-6-10 24-18 22-26 20-18-2-24-4-30-4-30-6-28-10Z'), 2.4);
    curve('#e8a052', 2.4, 'M-18-13Q-4-17 12-14');
    at(4, -24, 0.16, 0.95, 0.95, strawberry);
  },
  nils() {
    pop(SNOW[1], disc(0, 14, 27), 2.6);
    oval(SNOW[0], 3, 11, 24);
    for (const x of [-9, 10]) oval(INK, x, 6, 3.6, 4.6);
    curve(INK, 2.6, 'M-9 25Q2 33 14 24');
    at(3, 14, 0.06, 0.4, 0.4, carrot);
    at(0, -8, 0.14, 0.52, 0.52, pail);
  },
  warden() {
    at(-7, 4, -0.1, 1.5, 1.5, moon);
    star(28, 22, 9, brass[2]);
    for (const [x, y, k] of [[14, -10, 1], [28, -28, 1.4]] as const) at(x, y, 0.14, k, k, () => pop('#d8f3ff', P('M-7-8H7V-3L-1 4H7V9H-8V4L0-3H-7Z'), 2));
  },
};
