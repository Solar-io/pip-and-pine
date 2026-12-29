// Everything the yard says: the score over the gate, what each courier is carrying, a word when a
// prize is picked up, who took the match and who took the cup. It all hangs on the wall or waits
// until play has stopped, so no lane is ever covered.
import { HOLD, PRIZE_NAMES, WINS, champion, gearOf, players, sides, yardOf, type Kind, type Yard } from '../fuse-model';
import { box, clamp, gleam, gold, ivory, line, oval, type Ink } from '../kit';
import { apple, bell } from './dress';
import { badge, cast, pair, portrait, type Mood, type Who } from './folk';
import { at, facet, form, hash, stamp, strand, team } from './look';
import { token } from './things';

const INK = '#24152c';
const PLATE = '#33203f';
/** Who stands for number `i`: the couriers first, then the rivals. */
export const whoIs = (s: Yard, i: number): Who => (players(s) === 2 ? pair : cast)[i]!;

function words(c: Ink, text: string, x: number, y: number, size: number, ink: string, room: number, align: CanvasTextAlign = 'center') {
  c.font = `800 ${size}px system-ui,sans-serif`;
  c.fillStyle = ink;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y, room);
}
function plate(c: Ink, x: number, y: number, w: number, h: number, r: number, rim = gold, fill = PLATE) {
  box(c, x - 2.4, y - 1.6, w + 4.8, h + 6, r + 2, '#1a0f2059');
  box(c, x - 2, y - 2, w + 4, h + 4, r + 2, INK);
  box(c, x, y, w, h, r, rim);
  box(c, x + 1.8, y + 1.8, w - 3.6, h - 3.6, r - 1.6, fill);
}

/** One match won, or the place for it. */
function prizeApple(c: Ink, x: number, y: number, r: number, won: boolean) {
  if (won)
    stamp(c, 'fuse:golden', x, y, 12, (pen) => {
      apple(pen, 0, 1, 8.6, '#ffc53a', '#5a2d10');
      gleam(pen, 4, -3, 3.4, '#ffffff');
    }, r / 8.6, 6);
  else {
    oval(c, x, y, r * 0.78, r * 0.78, '#1d1026', '#7b6486', r * 0.16);
    oval(c, x, y, r * 0.2, r * 0.2, '#7b6486');
  }
}

/** The board over the gate: who, three apples to win, the time, three apples and who. */
export function scoreboard(c: Ink, s: Yard) {
  const low = s.spare <= 10,
    late = s.spare <= 30;
  if (!s.v) {
    // A one-yard round has no cup. It shows who is still standing.
    plate(c, 160, 3, 200, 31, 11);
    for (const i of [0, 1, 2, 3]) {
      c.globalAlpha = s.crew[i] ? 1 : 0.3;
      badge(c, cast[i]!, i, [178, 300, 322, 344][i]!, 18, i ? 10.5 : 13, s.crew[i] ? 'calm' : 'glum');
    }
    c.globalAlpha = 1;
  } else {
    plate(c, 108, 3, 304, 31, 11);
    for (const n of [0, 1] as const) {
      const side = n ? 1 : -1;
      for (let j = 0; j < WINS; j++) prizeApple(c, 260 + side * (108 - j * 23), 18.6, 8.6, s.wins![n] > j);
      badge(c, whoIs(s, n), n, 260 + side * 135, 18, 15.5);
    }
  }
  box(c, 229, 0, 62, 39, 10, INK);
  box(c, 231, 2, 58, 35, 8.4, low ? '#e03a32' : late ? gold : ivory);
  words(c, String(Math.ceil(s.spare)), 260, 20.4, 26, low ? ivory : INK, 52);
}

/** What a courier carries, buckled to the wall at its own corner of the yard. */
export function satchel(c: Ink, s: Yard, i: number) {
  const g = gearOf(s, i);
  if (!g) return;
  const has: Kind[] = [];
  for (const k of ['guard', 'reach', 'kick', 'toss'] as const) if (g[k]) has.push(k);
  for (let j = 0; j < (g.pots ?? 0); j++) has.push('pots');
  if (g.speed) has.push('speed');
  if (!has.length) return;
  const h = has.length * 31 + 7,
    x = i ? 484 : 2,
    y = i ? 470 - h : 50;
  box(c, x - 1, y, 36, h + 3, 11, '#1a0f2059');
  box(c, x - 1, y - 1, 36, h + 2, 11, INK);
  box(c, x + 1, y + 1, 32, h - 2, 9.4, team[i][2]);
  box(c, x + 2.8, y + 2.8, 28.4, h - 5.6, 8, team[i][0]);
  has.forEach((k, j) => token(c, k, x + 17, y + 19 + j * 31, 0.8));
}

/** A short line on the bottom wall. */
export function note(c: Ink, text: string, tone: string = ivory, ring = false) {
  const w = Math.min(430, text.length * 9.4 + (ring ? 74 : 34));
  plate(c, 260 - w / 2, 483, w, 29, 11);
  words(c, text, 260, 498.4, 17, tone, w - (ring ? 66 : 20));
  if (ring) for (const m of [-1, 1]) bell(c, 260 + m * (w / 2 - 19), 499, 0.68, true, m * 0.16);
}
/** The bells at the ends of every lane that is about to burn. */
export function lanes(c: Ink, rows: number[], cols: number[], t: number) {
  const swing = t ? Math.sin(t * 13) * 0.34 : 0.2;
  for (const r of rows) for (const x of [20, 500]) bell(c, x, r * 40 + 21, 0.98, true, swing);
  for (const u of cols) for (const y of [48, 500]) if (y < 60 || Math.abs(u - 6) > 4) bell(c, u * 40 + 20, y, 0.86, true, swing);
}
/** The name of a prize, said once where it was picked up. `k` runs from 0 to 1. */
export function shout(c: Ink, kind: Kind, x: number, y: number, k: number) {
  const text = PRIZE_NAMES[kind],
    w = text.length * 9.8 + 46,
    a = clamp(x - w / 2, 44, 476 - w),
    b = Math.max(44, y - 62 - 12 * Math.min(1, k * 5));
  c.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
  plate(c, a, b, w, 28, 10, gold, INK);
  token(c, kind, a + 17, b + 14, 0.72);
  words(c, text, a + 33, b + 14.8, 17, ivory, w - 40, 'left');
  c.globalAlpha = 1;
}

// --- After a match -----------------------------------------------------------------------------------
function rays(c: Ink, x: number, y: number, dark: string, light: string, n = 16) {
  box(c, 0, 0, 520, 520, 0, dark);
  c.beginPath();
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n - 0.1,
      b = a + Math.PI / n;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * 560, y + Math.sin(a) * 560);
    c.lineTo(x + Math.cos(b) * 560, y + Math.sin(b) * 560);
    c.closePath();
  }
  c.fillStyle = light;
  c.fill();
}
function ribbon(c: Ink, y: number, w: number, text: string, tone: readonly [string, string] = ['#fff1cf', '#e0b25c']) {
  for (const m of [-1, 1]) {
    const a = 260 + m * (w / 2 - 16);
    facet(c, tone[1], INK, 2, a, y - 14, a + m * 44, y - 14, a + m * 32, y + 6, a + m * 44, y + 26, a, y + 26);
    facet(c, '#8a5a24', INK, 1.4, a + m * 16, y + 26, a, y + 26, a, y + 19);
  }
  box(c, 260 - w / 2 - 2.4, y - 24.4, w + 4.8, 48.8, 8, INK);
  box(c, 260 - w / 2, y - 22, w, 44, 6, tone[0]);
  for (const v of [-17, 17]) line(c, tone[1], 1.8, 260 - w / 2 + 8, y + v, 260 + w / 2 - 8, y + v);
  words(c, text, 260, y + 1.4, 25, INK, w - 26);
}
/** Both sides' apples, large: three wins take the cup. */
function tally(c: Ink, s: Yard, y: number) {
  box(c, 74, y - 27, 372, 56, 28, INK);
  box(c, 76.4, y - 24.6, 367.2, 51.2, 25.6, gold);
  box(c, 78.6, y - 22.4, 362.8, 46.8, 23.4, PLATE);
  for (const n of [0, 1] as const) {
    const m = n ? 1 : -1;
    badge(c, whoIs(s, n), n, 260 + m * 156, y, 27, s.over?.winner === n ? 'glad' : 'calm');
    for (let j = 0; j < WINS; j++) prizeApple(c, 260 + m * (108 - j * 36), y + 1, 14.5, s.wins![n] > j);
  }
  words(c, '–', 260, y, 24, ivory, 30);
}
function someone(c: Ink, who: Who, n: number, x: number, y: number, size: number, mood: Mood) {
  oval(c, x, y + 17 * size, 15 * size, 4 * size, '#1a0f2070');
  stamp(c, `fuse:big:${who}:${n}:${mood}`, x, y, 47, (pen) => portrait(pen, who, n, mood), size, 10);
}
/** The winner of the match, or all of them, with the losers left out of it. */
function winners(c: Ink, s: Yard, x: number, y: number, size: number) {
  const w = s.over!.winner;
  if (w === -1) {
    const [a, b] = players(s) === 2 ? (['fox', 'hare'] as const) : (['fox', 'badger'] as const);
    someone(c, a, 0, x - 62, y + 10, size * 0.8, 'glum');
    someone(c, b, 1, x + 62, y + 10, size * 0.8, 'glum');
    for (let j = 0; j < 9; j++) oval(c, x - 128 + j * 32, y + size * 17 - (j % 3) * 7, 21, 13, j % 2 ? '#d9cdd6' : '#b9abb8');
  } else if (w === 1 && players(s) === 1) {
    if (s.level !== 'easy') someone(c, 'mole', 3, x + 84, y + 14, size * 0.78, 'glad');
    someone(c, 'stoat', 2, x - 84, y + 14, size * 0.78, 'glad');
    someone(c, 'badger', 1, x, y + 4, size * 0.98, 'glad');
  } else {
    // The hare needs headroom for her ears.
    const hare = whoIs(s, w) === 'hare';
    someone(c, whoIs(s, w), w, x, y + (hare ? 16 : 0), size * (hare ? 0.84 : 1), 'glad');
  }
}
function confetti(c: Ink, k: number) {
  const tones = ['#ffc53a', '#ff8a6b', '#5cb4ff', '#7fdc8c', '#fff1cf', '#c493ff'];
  for (let j = 0; j < 46; j++)
    at(c, 44 + hash(j, 1) * 432, 40 + ((hash(j, 2) * 440 + k * 130 * (0.5 + hash(j, 4))) % 440), 1, () => box(c, -5, -2.6, 10, 5.2, 1, tones[j % 6]!), hash(j, 3) * 6 + k * 3);
}
function trophy(c: Ink, x: number, y: number, size: number) {
  at(c, x, y, size, () => {
    for (const m of [-1, 1]) {
      strand(c, INK, 9, m * 15, -21, m * 34, -26, m * 32, 0, m * 11, 2);
      strand(c, '#e59a2c', 5, m * 15, -21, m * 34, -26, m * 32, 0, m * 11, 2);
    }
    box(c, -15, 22, 30, 13, 2.4, INK);
    box(c, -13.2, 24, 26.4, 9.2, 1.6, '#7a3f26');
    form(c, '#e59a2c', INK, 1.8, -4, 6, -4, 15, -10, 16, -10, 22, -4, 23, 4, 23, 10, 22, 10, 16, 4, 15, 4, 6);
    form(c, '#ffc53a', INK, 2, -19, -28, -19, -8, -14, 8, 0, 10, 14, 8, 19, -8, 19, -28, 8, -26, -8, -26, -19, -28);
    form(c, '#ffe28a', INK, 0, -15, -25, -15, -8, -12, 2, -7, 5, -10, -4, -10, -14, -9, -25, -11, -25.4, -13, -25.4, -15, -25);
    oval(c, 0, -28, 19, 4.6, '#8a4a18', INK, 1.8);
    apple(c, 1.6, -8, 9.4, '#ea442c');
  });
}
/** Who took the match, inside the walls. `k` opens it, 0 to 1. The cup's last match gets the cup. */
export function verdict(c: Ink, s: Yard, k: number) {
  if (k <= 0) return;
  const w = s.over!.winner,
    n = Math.max(0, w),
    name = yardOf(s).name,
    cup = champion(s) >= 0,
    ease = 1 - (1 - k) ** 3,
    tone = w === -1 ? (['#3a2f45', '#4a3d56'] as const) : ([team[n][0], team[n][1]] as const);
  c.save();
  c.beginPath();
  // It opens like a curtain from the middle of the yard.
  c.roundRect(38, 38 + 220 * (1 - ease), 444, 440 * ease, 12);
  c.clip();
  rays(c, 260, 210, tone[0], tone[1]);
  oval(c, 260, 212, 116, 116, `${w === -1 ? '#8c7c97' : team[n][2]}66`);
  if (w >= 0) confetti(c, ease);
  if (cup) {
    oval(c, 260, 296, 172, 27, INK);
    oval(c, 260, 292, 168, 24, '#8e4a2b');
    oval(c, 260, 288, 160, 19, '#c87943');
    winners(c, s, w === 1 && players(s) === 1 ? 186 : 196, 218, w === 1 && players(s) === 1 ? 3 : 4);
    trophy(c, 344, 232, 1.75);
  } else {
    winners(c, s, 260, 208, 4.5);
  }
  const who = sides(s)[n],
    one = players(s) === 2 || w === 1;
  const text = cup
    ? w ? (players(s) === 2 ? 'Red wins the cup!' : 'The rivals win the cup') : players(s) === 2 ? 'Blue wins the cup!' : 'You win the cup!'
    : w === -1 ? `Nobody takes ${name}` : one ? `${who} take${players(s) === 2 ? 's' : ''} ${name}!` : `You take ${name}!`;
  ribbon(c, 331, cup ? 340 : 364, text);
  tally(c, s, 390);
  c.restore();
}
/** How far the verdict has opened. The last blast is left alone for a third of a second first. */
export const opened = (s: Yard, calm: boolean) => {
  if (!s.over) return 0;
  const since = HOLD - s.over.hold - 0.35;
  return calm ? Number(since >= 0) : clamp(since / 0.4, 0, 1);
};
