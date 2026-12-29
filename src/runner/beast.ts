import { type Brush, cut, dots, glow, line, oval } from './ink';
import type { View } from './land';
import { CHASE, type Run } from './model';
import { clamp } from './road';

// The Grumble. We look down on it from behind, as we do on the runner: horns, brow, and a
// great wide muzzle reaching for the runner's heels. All teeth, and no harm in it.
const key = '#1a1626';
const back =
  'M-230 260Q-236 120 -186 64L-206 44L-168 46L-176 14L-138 28L-136 -8L-104 18L-92 -12L-70 14L-52 -8L-34 16L0 -6L34 16L52 -8L70 14L92 -12L104 18L136 -8L138 28L176 14L168 46L206 44L186 64Q236 120 230 260Z';
const tufts =
  'M-206 44L-168 46L-176 14L-138 28L-136 -8L-104 18L-92 -12L-76 24L-100 48L-112 26L-128 58L-140 40L-158 76L-172 62ZM206 44L168 46L176 14L138 28L136 -8L104 18L92 -12L76 24L100 48L112 26L128 58L140 40L158 76L172 62ZM-40 60L-24 34L-8 62L0 38L10 62L26 34L40 60L22 96L0 78L-22 96Z';
const skull =
  'M-74 66Q-92 22 -72 -14Q-70 -48 -58 -72Q-46 -106 0 -108Q46 -106 58 -72Q70 -48 72 -14Q92 22 74 66Q40 92 0 90Q-40 92 -74 66Z';
const muzzle = 'M-56 -34Q-70 -60 -52 -84Q-36 -108 0 -108Q36 -108 52 -84Q70 -60 56 -34Q30 -18 0 -22Q-30 -18 -56 -34Z';
const horn = 'M56 10Q92 14 116 -14Q134 -38 128 -78Q152 -44 140 -2Q122 42 72 46Z';
const hornLit = 'M62 16Q96 18 120 -12Q134 -36 129 -70Q142 -42 128 -8Q108 26 66 28Z';
const ear = 'M70 40Q104 26 136 48Q150 66 142 84Q104 86 74 66Z';
const paw = 'M-34 80Q-44 20 -34 -14Q-36 -34 -20 -38Q-10 -52 4 -44Q18 -50 26 -36Q42 -30 36 -10Q44 24 36 80Z';

function foot(c: Brush, x: number, y: number, side: number) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  cut(c, '#fff1cc', 'M-28 -30L-24 -58L-12 -36ZM-8 -40L2 -68L12 -40ZM18 -36L32 -58L32 -28Z', key, 4.5);
  cut(c, '#2c4a5a', paw, key, 6);
  cut(c, '#467382', 'M-30 60Q-38 20 -29 -12Q-30 -30 -18 -33Q-10 -46 2 -39Q-8 -26 -10 -8Q-20 14 -18 60Z');
  line(c, key, 4, -11, -30, -8, -10);
  line(c, key, 4, 14, -34, 13, -12);
  c.restore();
}

/** Close behind for as long as the chase lasts; it lets the runner see it drop back. */
export function beast(c: Brush, s: Run, lane: number, v: View) {
  const since = CHASE - s.chase;
  const near = s.crash ? 1.2 : clamp(since / 0.45 + 0.25) * clamp(s.chase / 0.9) - 0.16 * clamp((5 - s.chase) / 4);
  const gait = v.t * 0.62;
  const size = Math.min(1.08, lane / 97);
  const step = Math.sin(gait);
  c.save();
  c.translate(s.x * lane * 0.62, 788 + 190 * (1 - near) + (s.crash ? 0 : 5 * Math.sin(gait * 2)));
  c.scale(size, size);
  // Dust from its feet, then the feet themselves, one after the other.
  if (!s.crash) {
    dots(c, '#fff3d659', [-140, 10 - 22 * step, 30, 12, -112, 24 - 22 * step, 24, 10, 140, 10 + 22 * step, 30, 12, 112, 24 + 22 * step, 24, 10]);
  }
  foot(c, -124, s.crash ? -22 : -26 * step - 4, -1);
  foot(c, 124, s.crash ? -22 : 26 * step - 4, 1);
  cut(c, '#20364a', back, key, 6);
  cut(c, '#38606e', tufts);
  // Embers glow along its spine.
  glow(c, 0, 70, 90, '#ff8a2a');
  for (const [y, w] of [[104, 17], [74, 14], [48, 11]] as const) {
    cut(c, '#ff8a2a', y === 104 ? 'M0 82L17 108L0 128L-17 108Z' : y === 74 ? 'M0 56L14 77L0 94L-14 77Z' : 'M0 34L11 51L0 64L-11 51Z', key, 4);
    oval(c, '#ffe07a', 0, y + 2, w * 0.36, w * 0.6);
  }
  c.save();
  c.scale(1.04, 0.9);
  c.rotate(s.crash ? 0 : 0.045 * Math.sin(gait) - s.x * 0.06);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    cut(c, '#2c4a5a', ear, key, 5);
    cut(c, '#e58a7c', 'M88 48Q110 40 130 54Q136 66 132 74Q106 74 88 62Z');
    cut(c, '#e2c48e', horn, key, 5.5);
    cut(c, '#fff1cc', hornLit);
    line(c, '#a8835c', 3.5, 86, 12, 94, 38);
    line(c, '#a8835c', 3.5, 108, -2, 124, 18);
    line(c, '#a8835c', 3.5, 122, -24, 140, -12);
    c.restore();
  }
  // Teeth first: they stick out from under the lip.
  if (s.crash) {
    // Caught! It only wanted to say hello.
    cut(c, '#ff7d8a', 'M-24 -92Q-30 -132 -16 -158Q0 -172 16 -158Q30 -132 24 -92Z', key, 5);
    cut(c, '#ffb0b0', 'M-14 -100Q-18 -132 -8 -152Q-2 -156 0 -150Q-6 -126 -4 -100Z');
  }
  cut(c, '#fff6da', 'M-62 -44L-84 -66L-58 -68ZM62 -44L84 -66L58 -68ZM-56 -76L-66 -104L-40 -96ZM56 -76L66 -104L40 -96ZM-34 -98L-30 -124L-14 -104ZM34 -98L30 -124L14 -104Z', key, 4.5);
  cut(c, '#2c4a5a', skull, key, 6);
  cut(c, '#467382', 'M-70 58Q-86 20 -66 -14Q-64 -48 -52 -72Q-42 -98 -8 -102Q-34 -84 -40 -50Q-54 -20 -50 10Q-60 40 -54 74Z');
  cut(c, '#3b6272', muzzle);
  cut(c, '#6a9a9c', 'M-52 -44Q-62 -64 -47 -84Q-34 -103 0 -104Q26 -104 40 -92Q10 -96 -12 -86Q-40 -76 -52 -44Z');
  cut(c, '#171323', 'M-24 -92Q-26 -106 0 -107Q26 -106 24 -92Q12 -76 0 -76Q-12 -76 -24 -92Z', key, 3);
  cut(c, '#7d8fa0', 'M-17 -96Q-14 -103 0 -103Q10 -103 14 -99Q-4 -99 -17 -96Z');
  for (const x of [-34, 34]) dots(c, '#20364a', [x, -58, 3.4, 3.4, x * 1.15, -48, 2.8, 2.8, x * 0.8, -47, 2.8, 2.8]);
  // Freckles of ember across the brow.
  dots(c, '#ff8a2a', [0, 6, 6, 8, 0, 26, 7, 9, -15, 40, 4, 5, 15, 40, 4, 5]);
  dots(c, '#ffe07a', [0, 6, 2.6, 4, 0, 26, 3, 4.6]);
  const wink = !s.crash && Math.sin(v.t * 0.17) > 0.985;
  for (const side of [-1, 1]) {
    const x = side * 37;
    oval(c, key, x, -16, 26, 27);
    if (s.crash || wink) {
      oval(c, '#467382', x, -16, 21, 22);
      c.lineWidth = 6;
      c.strokeStyle = key;
      c.beginPath();
      c.arc(x, -10, 12, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      continue;
    }
    oval(c, '#ffcf2e', x, -16, 21, 22);
    dots(c, '#fff3a8', [x - 5, -9, 12, 11]);
    // It has eyes for the runner only.
    const px = x + clamp(0.5 + (s.x * 0.38 - side * 0.12)) * 12 - 6;
    oval(c, key, px, -26, 8.5, 10);
    oval(c, '#fffdf0', px - 3, -30, 3, 3.4);
    // A heavy lid, drawn down towards the nose.
    c.save();
    c.translate(x, -16);
    c.scale(side, 1);
    cut(c, '#2c4a5a', 'M-22 -10Q-14 0 24 14Q18 25 0 25Q-24 23 -24 2Z', key, 4.5);
    cut(c, '#5b8c94', 'M-20 -2Q-12 6 16 15Q8 21 -2 20Q-18 18 -20 -2Z');
    c.restore();
  }
  if (!s.crash) {
    // Two puffs of breath.
    for (const side of [-1, 1]) {
      const u = (v.t * 0.055 + (side > 0 ? 0.5 : 0)) % 1;
      oval(c, `rgba(255,246,226,${(0.55 * (1 - u)).toFixed(2)})`, side * (20 + 26 * u), -108 - 16 * u, 5 + 9 * u);
    }
  }
  c.restore();
  c.restore();
}
