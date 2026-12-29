// The russet squirrel from the box, in a knitted cap and a windblown gold scarf.
import { clamp, cut, halo, line, oval, placed, poly, ring, rule, type Brush } from './ink';

const ink = '#301f23',
  fur = '#f37021',
  cream = '#fff0be';
export type Pose = {
  x: number;
  y: number; // the soles
  facing: number;
  step: number; // -1 to 1 through a stride, or a rung
  jump: number; // 0 to 1, up off the bridge
  sway: number;
  blink: boolean;
  act: 'walk' | 'climb' | 'ride' | 'swing' | 'cheer' | 'sit' | 'tumble';
  squash?: number;
  blow?: number; // a gust from the left (1) or right (-1)
};
function tail(c: Brush, turn: number) {
  placed(c, 0, 0, () => {
    cut(c, '#d7481c', 'M-4 -9C-32 1 -35 -24 -25 -30Q-19 -34 -13 -28Q-10 -22 -18 -19Q-21 -16 -12 -16Z', ink, 2.5);
    cut(c, '#ff9941', 'M-8 -10Q-27 -5 -28 -20Q-27 -30 -19 -29Q-14 -28 -15 -23Q-19 -28 -23 -22Q-26 -13 -8 -10Z');
  }, 1, 1, turn);
}
function arm(c: Brush, x0: number, y0: number, x: number, y: number) {
  rule(c, ink, 9, x0, y0, x, y);
  rule(c, '#079e8d', 5, x0, y0, x, y);
  oval(c, ink, x, y, 4.6);
  oval(c, fur, x - 0.3, y - 0.5, 3.1);
}
function cap(c: Brush) {
  cut(c, '#068578', 'M-12 -41Q-10 -57 3 -50Q9 -48 10 -42Z', ink, 2);
  oval(c, ink, -5, -51, 5.4);
  oval(c, '#ffcf42', -5, -51, 4);
  cut(c, '#27c9a5', 'M-13 -43Q-1 -46 11 -44L12 -40Q1 -41 -12 -37Z', ink, 2);
  line(c, '#b4ffcc', 1.1, 'M-10 -42L-9 -40M-6 -43L-5 -41M-2 -43L-1 -41');
}
function face(c: Brush, p: Pose) {
  cut(c, fur, 'M-11 -43L-7 -39Q6 -46 12 -37L17 -32Q12 -24 1 -25Q-16 -25 -11 -43Z', ink, 2.3);
  cut(c, cream, 'M-8 -31Q-5 -36 3 -32Q8 -35 16 -32Q11 -25 1 -26Z');
  oval(c, ink, 15, -33, 2.8, 2.1);
  if (p.act === 'cheer') line(c, ink, 2.2, 'M3 -35Q6 -39 9 -35');
  else if (p.act === 'tumble') line(c, ink, 2, 'M3 -39L9 -34M9 -39L3 -34');
  else if (p.act === 'sit') line(c, ink, 2, 'M3 -36Q6 -34 9 -36M2 -41L8 -39');
  else if (p.blink) line(c, ink, 2, 'M3 -36H8');
  else {
    oval(c, ink, 6, -36, 2.5, 3.1);
    oval(c, '#ffffff', 6.7, -37, 0.9);
  }
  if (p.act === 'cheer') cut(c, '#8a2f2a', 'M4 -31Q8 -30 11 -31Q9 -25 6 -27Z', ink, 1);
  else line(c, ink, 1.2, p.act === 'sit' ? 'M5 -28Q8 -31 10 -28' : 'M5 -30Q7 -27 10 -30');
  oval(c, '#e55124', -3, -33, 2.6, 1.5);
}
function scarf(c: Brush, lift: number) {
  poly(c, '#ffcc31', [[-5, -22], [-16, -22 + lift * 0.3], [-23, -25 + lift], [-19, -29 + lift], [-9, -27]], ink, 1.8);
  line(c, ink, 8, 'M-9 -25Q0 -22 10 -25');
  line(c, '#ffde49', 5, 'M-9 -25Q0 -22 10 -25');
}
export function pip(c: Brush, p: Pose) {
  const { jump, step, sway } = p,
    squash = p.squash ?? 0;
  c.save();
  c.translate(p.x, p.y);
  if (p.act === 'climb') return void (climbing(c, p), c.restore());
  c.scale(p.facing * (1 + squash * 0.18), 1 - squash * 0.2);
  if (p.act !== 'tumble') oval(c, '#26171ead', 0, jump * 60, 15 - jump * 7, 2.5);
  if (p.act === 'sit') {
    c.translate(0, 5);
    line(c, ink, 7, 'M2 -9L15 -6M-2 -9L12 -4');
    oval(c, '#ad4324', 16, -7, 2, 3.4);
    oval(c, '#ad4324', 13, -4, 2, 3.4);
  } else
    // Boot soles stay on the plank at rest; alternating paws follow the stride.
    for (const side of [-1, 1]) {
      const x = side * (6 + jump * 4) + (p.act === 'walk' || p.act === 'swing' ? step * side * 3.4 : 0),
        y = -3 - jump * 4 - Math.max(0, step * side * 4);
      rule(c, ink, 7, side * 4, -13, x, y);
      rule(c, ink, 7, x, y, x + 3, y);
      oval(c, '#ad4324', x + 1, y - 1, 3.3, 1.6);
    }
  c.translate(0, Math.abs(step) * -1.3 + sway * 0.55);
  const gust = (p.blow ?? 0) * p.facing;
  if (gust) c.rotate(gust * 0.09);
  tail(c, sway * 0.064 + jump * 0.24 + gust * 0.2);
  cut(c, '#008c82', 'M-9 -26L7 -26 11 -10Q2 -5 -11 -9Z', ink, 2.4);
  cut(c, '#57d0b0', 'M0 -23H6L9 -11 4 -10Z');
  line(c, '#ffe589', 1.1, 'M3 -20L5 -9');
  if (p.act === 'cheer') {
    arm(c, -7, -22, -15, -39 - sway * 2);
    arm(c, 7, -22, 17, -41 + sway * 2);
  } else if (p.act === 'sit') {
    arm(c, -7, -22, -10, -9);
    arm(c, 7, -22, 12, -13);
  } else if (p.act !== 'swing')
    for (const side of [-1, 1]) arm(c, side * 7, -22, side * 12, -15 - jump * 11 - side * step * 4 - (p.act === 'ride' ? 11 : 0));
  scarf(c, sway * 3 + (gust < 0 ? -7 : 0) + jump * 7);
  c.rotate(jump * -0.11);
  face(c, p);
  cap(c);
  c.restore();
}
/** Hand over hand, seen from behind. */
function climbing(c: Brush, p: Pose) {
  const s = p.step;
  for (const side of [-1, 1]) {
    const y = -5 - Math.max(0, s * side) * 9;
    rule(c, ink, 7.5, side * 4, -13, side * 7, y);
    oval(c, ink, side * 7.5, y + 1, 5, 3.4);
    oval(c, '#ad4324', side * 7.5, y + 1, 3.2, 1.9);
  }
  for (const side of [-1, 1]) arm(c, side * 8, -23, side * 12, -39 - s * side * 7);
  c.rotate(s * 0.05);
  cut(c, '#008c82', 'M-9 -27L9 -27 11 -10Q0 -5 -11 -10Z', ink, 2.4);
  cut(c, '#57d0b0', 'M-8 -25H-3L-4 -9 -9 -11Z');
  // From here the tail is the biggest thing about him.
  placed(c, 0, -10, () => {
    cut(c, '#d7481c', 'M-3 3C-19 1 -18 -14 -8 -17Q-14 -26 -2 -28Q11 -29 12 -18Q12 -8 6 -3Q4 4 -3 3Z', ink, 2.4);
    cut(c, '#ff9941', 'M-2 0C-14 -3 -12 -13 -5 -15Q-10 -23 -1 -25Q7 -26 8 -18Q8 -10 3 -5Q2 0 -2 0Z');
  }, 0.92, 0.92, -s * 0.16);
  cut(c, fur, 'M-13 -40Q-12 -46 0 -46T13 -40Q15 -27 0 -26T-13 -40Z', ink, 2.3);
  line(c, ink, 7, 'M-10 -26Q0 -22 10 -26');
  line(c, '#ffde49', 4.4, 'M-10 -26Q0 -22 10 -26');
  cut(c, '#ffcc31', 'M4 -26L11 -23 9 -13 3 -15Z', ink, 1.8);
  for (const side of [-1, 1]) cut(c, fur, side < 0 ? 'M-13 -41L-14 -50 -6 -46Z' : 'M13 -41L14 -50 6 -46Z', ink, 2);
  cut(c, '#068578', 'M-13 -41Q-12 -57 0 -57T13 -41Z', ink, 2);
  cut(c, '#27c9a5', 'M-14 -43Q0 -39 14 -43L13 -37Q0 -34 -13 -37Z', ink, 2);
  line(c, '#b4ffcc', 1.1, 'M-9 -40v3M-4 -39v3M1 -39v3M6 -39v3');
  oval(c, ink, 0, -57, 5.2);
  oval(c, '#ffcf42', 0, -57, 3.8);
}

// --- The hammer ----------------------------------------------------------------------------------
/** A camp mallet: brass-bound oak, far too big for him. Drawn up from the grip. */
export function mallet(c: Brush, k = 1) {
  c.save();
  c.scale(k, k);
  line(c, ink, 7.5, 'M0 3V-24');
  line(c, '#e2a45a', 4, 'M0 3V-24');
  line(c, '#b7304f', 4.4, 'M0 2V-4');
  cut(c, '#a5552c', 'M-17 -41Q0 -44 17 -41L16 -21Q0 -19 -16 -21Z', ink, 2.8);
  cut(c, '#d98a45', 'M-15 -39Q0 -42 15 -39L15 -34Q0 -36 -15 -34Z');
  for (const x of [-12, 8]) cut(c, '#ffd35c', `M${x} -41.500h5V-20.500h-5Z`, ink, 1.6);
  line(c, '#7a3a22', 1.4, 'M-4 -31Q0 -33 5 -30M-3 -26H4');
  c.restore();
}
export function hanging(c: Brush, x: number, y: number, t: number, still: boolean) {
  const bob = still ? 0 : Math.sin(t * 3.2) * 2.6;
  halo(c, x, y - 26, 40, '#fff27acc');
  placed(c, x, y - 26, () => {
    for (let i = 0; i < 8; i++) if (i % 2) line(c, '#fff6b8', 2.4, 'M0 -29V-36');
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      line(c, i % 2 ? '#fff6b8' : '#ffd35c', 2.4, 'M0 -30V-37');
    }
  }, 1, 1, still ? 0.2 : t * 0.5);
  oval(c, '#1a0f1690', x, y, 13 - bob, 2.4);
  placed(c, x - 4, y - 9 + bob, () => mallet(c, 0.92), 1, 1, 0.24);
}
/** The swing, and a dial over his head that runs down with it. */
export function swinging(c: Brush, x: number, y: number, facing: number, left: number, full: number, t: number, still: boolean) {
  const going = left < 1.2,
    beat = still ? 0.42 : (Math.sin(t * 15) + 1) / 2,
    turn = -0.85 + beat * beat * 2.4;
  placed(c, x, y, () => {
    if (!still && beat > 0.45) {
      c.save();
      c.globalAlpha = (beat - 0.45) * 1.1;
      c.beginPath();
      c.arc(7, -20, 47, -Math.PI / 2 - 0.4, -Math.PI / 2 + turn - 0.1);
      c.arc(7, -20, 27, -Math.PI / 2 + turn - 0.1, -Math.PI / 2 - 0.1, true);
      c.closePath();
      c.fillStyle = '#fff3c0';
      c.fill();
      c.restore();
    }
    // It blinks as it wears out.
    if (still || !going || Math.floor(left * 9) % 2) placed(c, 9, -20, () => mallet(c, 0.95), 1, 1, turn);
    arm(c, -5, -22, 7 + turn * 2, -24 + turn * 3);
    arm(c, 6, -22, 10 + turn * 2, -19 + turn * 3);
  }, facing, 1);
  // High on the top bridge there is no headroom, so the dial slips down beside him.
  const dx = y < 118 ? -facing * 33 : 0,
    dy = y < 118 ? -44 : -74,
    share = clamp(left / full);
  placed(c, x + dx, y + dy, () => {
    oval(c, ink, 0, 0, 12.5);
    oval(c, '#53394a', 0, 0, 10);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
    c.closePath();
    c.fillStyle = going ? '#ff6a3d' : '#ffd35c';
    c.fill();
    ring(c, '#fff4d9', 1.4, 0, 0, 10.4);
    placed(c, -0.5, 7, () => mallet(c, 0.34), 1, 1, 0.3);
  });
}
/** Two lit lamps: a ring that takes one blow. */
export function shield(c: Brush, x: number, y: number, t: number) {
  halo(c, x, y, 58, '#41ffd6a0');
  ring(c, '#0f3d3c', 5, x, y, 34);
  ring(c, '#c5ffdb', 2.8, x, y, 34);
  for (let i = 0; i < 3; i++) ring(c, '#ffffff', 3.6, x, y, 34, t * 1.4 + i * 2.09, t * 1.4 + i * 2.09 + 0.5);
}
