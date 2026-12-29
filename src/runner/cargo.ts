import { hazards } from './hazards';
import { type Brush, cut, glow, line, oval, poly, wash } from './ink';
import { chevron, cross, key } from './marks';
import type { Obstacle } from './model';

export function shadow(c: Brush, x: number, y: number, w: number, h: number) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0.16, 0, 0, 1);
  g.addColorStop(0, '#230f1ac9');
  g.addColorStop(0.65, '#26111984');
  g.addColorStop(1, '#33192700');
  oval(c, g, 0, 0, 1);
  c.restore();
}

function log(c: Brush) {
  cut(c, '#6c392a', 'M14 -41L25 -75L40 -69L32 -42Z', key, 4);
  oval(c, '#ffbf61', 32, -72, 8, 4);
  cut(
    c,
    wash(c, -60, -3, '#ffc04f', '#c96a27', '#703024', '#442029'),
    'M-48 -58L38 -56Q52 -55 53 -30Q53 -4 39 -4L-48 -3Z',
    key,
    5,
  );
  cut(c, '#ffdb7e', 'M-43 -55L28 -55L3 -51L18 -50L-25 -48ZM33 -51L43 -50L47 -44Z');
  cut(
    c,
    '#6a3020',
    'M-37 -41L-8 -45L-23 -40L16 -39L-41 -34ZM-30 -16L26 -19L41 -15L-12 -16L-23 -11ZM32 -47L47 -42L28 -42Z',
  );
  for (const x of [-27, 36]) {
    for (let i = 0; i < 2; i++) {
      c.save();
      c.translate(x + i * 6, 0);
      cut(c, '#da994c', 'M0 -56Q12 -38 2 -4', '#613623', 8);
      cut(c, '#ffda81', 'M0 -56Q12 -38 2 -4', '#eaa954', 4);
      c.restore();
    }
  }
  oval(c, key, -46, -30, 14, 30);
  oval(c, '#f39943', -46, -30, 11, 26);
  oval(c, '#9d4522', -46, -30, 7, 20);
  oval(c, '#ffc56f', -46, -30, 5, 16);
  oval(c, '#ae5428', -46, -29, 2, 9);
  chevron(c, -36, true);
}

function arch(c: Brush) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    cut(c, '#843428', 'M44 0L44 -135L55 -141L56 0Z', key, 4);
    cut(c, '#ff9250', 'M45 -126H49V-6H45Z');
    cut(c, '#343039', 'M41 -22H58V1H41Z', key, 3);
    line(c, '#ffc04e', 5, 42, -20, 57, -20);
    cut(c, '#963926', 'M44 -40L25 -63L43 -68Z', key, 3);
    c.restore();
  }
  cut(c, wash(c, -118, -60, '#ff9a44', '#d94126', '#8c201e'), 'M-54 -120H54V-61H-54Z', key, 5);
  cut(c, '#ffaf37', 'M-52 -69H52V-62H-52ZM-52 -109H52V-105H-52ZM-51 -99L-36 -99L-29 -91L-51 -93ZM30 -79L52 -85V-79Z');
  cut(c, '#223039', 'M-63 -120Q-26 -119 0 -148Q29 -119 63 -120L57 -107H-57Z', key, 4);
  cut(c, '#4d8680', 'M-62 -120Q-23 -119 0 -148L-8 -121L19 -120L4 -142Q23 -122 62 -120L19 -115L-44 -115Z');
  line(c, '#ffd06a', 3, -59, -117, -29, -115, 0, -119, 25, -115, 59, -117);
  chevron(c, -87, false);
}

function rock(c: Brush) {
  cut(c, '#4c4854', 'M-51 -13L-56 -47L-36 -91L-12 -103L22 -100L53 -67L50 -19L31 -3L-16 1Z', '#211f2b', 5);
  cut(c, '#81798a', 'M-54 -47L-35 -90L-12 -101L21 -98L38 -77L7 -67L-22 -40Z');
  cut(c, '#c9ac96', 'M-54 -47L-35 -90L-12 -101L21 -98L-4 -93L-1 -88L-26 -83Z');
  cut(c, '#322f40', 'M7 -67L38 -77L53 -66L49 -21L29 -3L-15 1L15 -24L26 -55ZM-48 -16L-22 -39L-34 -10Z');
  cut(c, '#9ca449', 'M-45 -72L-35 -93L-11 -106L21 -101L32 -90L11 -94L5 -80L-4 -88L-23 -77L-26 -84Z');
  cut(c, '#ffdf78', 'M-37 -90L-11 -106L21 -101L-14 -99Z');
  cross(c, 0, -49.5);
  poly(c, '#625562', -55, -1, -48, -19, -32, -17, -20, -1, -30, 5);
  poly(c, '#b2a39b', -55, -1, -48, -19, -32, -17, -42, -12);
}

/** The plate every hole wears at its near lip: the same arrow as on a log. */
export function warning(c: Brush) {
  for (const x of [-24, 24]) cut(c, '#8d5a3c', `M${x - 5} 0V-34H${x + 5}V0Z`, key, 4);
  chevron(c, -40, true);
}

export function hazard(c: Brush, kind: Obstacle, t = 0, lean = 0) {
  if (kind === 'log') log(c);
  else if (kind === 'arch') arch(c);
  else if (kind === 'rock') rock(c);
  else hazards[kind]?.(c, t, lean);
}

export function ember(c: Brush, t: number) {
  const y = -44 + Math.sin(t * 0.46) * 4;
  glow(c, 0, y, 42, '#ffcf24eb');
  c.translate(0, y);
  c.scale(0.9 + 0.1 * Math.cos(t), 1);
  cut(
    c,
    '#ff9820',
    'M0 21C-13 21 -24 7 -13 -9L-10 -3Q2 -16 -3 -27Q11 -21 11 -6L16 -11C24 2 15 21 0 21Z',
    '#994619',
    4,
  );
  cut(
    c,
    '#ffda16',
    'M0 21C-13 21 -24 7 -13 -9L-10 -3Q2 -16 -3 -27Q11 -21 11 -6L16 -11C24 2 15 21 0 21Z',
    '#fff48b',
    2,
  );
  cut(c, '#fffbd1', 'M0 16Q-15 13 -8 0L-6 6L3 -14Q13 2 8 10Z');
  cut(c, '#fffde4', 'M15 -24L17 -18L22 -16L17 -15L15 -9L13 -15L8 -16L13 -18Z');
}

/** `toShield` counts the Groves still to take for a shield: the left sign shows it. */
export function waymark(c: Brush, left: boolean, chosen: boolean, toShield = 1) {
  line(c, key, 10, 0, -3, 0, -94);
  line(c, '#de9451', 4, -2, -3, -2, -94);
  c.translate(0, -67);
  c.scale(left ? -1 : 1, 1);
  const shape = 'M-54 -25H33L56 0L33 25H-54Z';
  cut(c, key, shape, key, 9);
  cut(c, left ? '#08624e' : '#932c21', shape, chosen ? '#ffe060' : '#fff5ce', chosen ? 6 : 3);
  cut(c, '#fff8db', 'M29 -11L41 0L29 11V5L33 0L29 -5Z');
  if (left) c.scale(-1, 1);
  const x = left ? 8 : -9;
  if (left && toShield > 1) {
    // Not this one: three beads fill up towards the shield.
    for (let i = 0; i < 3; i++) oval(c, i < 3 - toShield ? '#81e8ad' : '#03332a', x - 16 + i * 16, -9, 6);
  } else if (left) {
    cut(c, '#81e8ad', 'M-3 -16L8 -20L19 -16V-9Q19 -2 8 3Q-3 -2 -3 -9Z', '#fff6cb', 2);
    cut(c, '#178760', 'M8 -17L16 -14V-9Q16 -4 8 0Z');
  }
  c.fillStyle = '#fff7d9';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (!left) {
    c.font = 'bold 23px system-ui, sans-serif';
    c.fillText('×2', x, -8);
  }
  c.font = '900 17px system-ui, sans-serif';
  c.fillText(left ? 'GROVE' : 'RIDGE', x, 13);
}
