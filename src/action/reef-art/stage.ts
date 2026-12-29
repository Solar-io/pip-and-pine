// What tells you how the round is going: the sign, the guardian's health, the tide, the rows
// that drift, and the splash when something breaks.
import { box, clamp, gleam, gold, ivory, line, oval, poly, type Ink } from '../kit';
import {
  boards, cellY, floor, linksOf, patience, SHORE, type Links, type Sea,
} from '../reef-model';
import { arc, hash, type Look } from './look';

const INK = '#10283a';
const commas = (n: number) => n.toLocaleString('en-US');
function words(c: Ink, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', room = 999) {
  c.font = `800 ${size}px system-ui,sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y, room);
}

// --- The tide ---------------------------------------------------------------------------------
/** How far the reef sinks each time the bubble comes back. */
const step = (s: Sea) => (SHORE - (82 + boards[s.board].rows.length * 32 - 3)) / patience(s);
/** How many more returns until the reef is on the shore; 0 where there is no tide. */
export const returnsLeft = (s: Sea) => (patience(s) && floor(s) ? Math.max(0, Math.ceil((SHORE - 0.01 - floor(s)) / step(s))) : 0);
/**
 * The reef sinks a step at the moment the bubble leaves the wings. The picture lets it settle
 * there over the next third of a second, which this reads from the splash the wings just made.
 */
export function settling(s: Sea) {
  if (!patience(s) || !s.sink) return 0;
  let life = 0;
  for (const f of s.fx) if (f.y === 500 && !f.hot) life = Math.max(life, f.life);
  const left = clamp(life / 0.42, 0, 1);
  return -step(s) * left * left * (3 - 2 * left);
}
export function tide(c: Ink, s: Sea, t: number, lift: number) {
  const left = returnsLeft(s);
  if (!patience(s) || s.stage === 'clear' || s.stage === 'done') return;
  const near = left <= 3,
    soon = left <= 7,
    color = near ? '#ff8f7a' : soon ? '#ffd25e' : '#fff6dc';
  // Wet sand below the line, foam along it.
  const g = c.createLinearGradient(0, SHORE, 0, SHORE + 40);
  g.addColorStop(0, '#fff6dc38');
  g.addColorStop(1, '#fff6dc00');
  c.fillStyle = g;
  c.fillRect(5, SHORE, 470, 40);
  const wave = (dy: number, high: number, ink: string, w: number) => {
    c.beginPath();
    for (let x = 6; x <= 474; x += 9) c.lineTo(x, SHORE + dy + high * Math.sin(x / 15 + t * 1.8 + dy));
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.stroke();
  };
  wave(7, 1.8, '#ffffff3c', 2);
  wave(0, 2.6, `${INK}90`, 6.4);
  wave(0, 2.6, color, 3.4);
  if (!s.lives || s.stage !== 'play') return;
  // One bead for each return that is left, strung between the reef and the shore.
  const from = floor(s),
    gap = step(s);
  for (const x of [13, 467]) {
    line(c, `${INK}70`, 2, x, from + lift + 4, x, SHORE);
    for (let i = 1; i <= left; i++) {
      const y = Math.min(SHORE, from + i * gap),
        last = i === left;
      const r = last ? 5 : Math.min(3.3, gap * 0.4);
      oval(c, x, y, r, r, i <= 3 && near ? '#ff8f7a' : color, INK, 1.4);
    }
  }
  const pulse = near ? 1 + 0.05 * Math.sin(t * 7) : 1,
    text = near ? `${left} ${left === 1 ? 'return' : 'returns'} to shore!` : soon ? `${left} returns to shore` : `${left} returns`,
    w = (near ? 176 : soon ? 164 : 92) * pulse,
    h = (soon ? 28 : 22) * pulse,
    x = 240;
  box(c, x - w / 2 - 1.8, SHORE - h / 2 - 1.8, w + 3.6, h + 3.6, h / 2 + 1.8, INK);
  box(c, x - w / 2, SHORE - h / 2, w, h, h / 2, color);
  words(c, text, x, SHORE + 1, soon ? 16 * pulse : 13.5, INK, 'center', w - 14);
}
/** After a lost round the water is all the way in, and it is calm. */
export function flooded(c: Ink, k: Look, t: number) {
  const top = 300;
  for (const [dy, a, high] of [[0, 0.22, 7], [26, 0.26, 6], [58, 0.3, 5]] as const) {
    c.beginPath();
    c.moveTo(4, 560);
    for (let x = 4; x <= 484; x += 12) c.lineTo(x, top + dy + high * Math.sin(x / 40 + t * 0.9 + dy));
    c.lineTo(476, 560);
    c.closePath();
    c.fillStyle = `rgba(${k.veil},${a})`;
    c.fill();
    if (dy) continue;
    c.beginPath();
    for (let x = 4; x <= 476; x += 12) c.lineTo(x, top + high * Math.sin(x / 40 + t * 0.9));
    c.strokeStyle = '#ffffffb0';
    c.lineWidth = 4;
    c.stroke();
  }
}

// --- Rows that drift ------------------------------------------------------------------------------
export function streams(c: Ink, s: Sea, t: number, lift: number) {
  for (const row of boards[s.board].drift ?? []) {
    const cells = s.coral.slice(row * 8, row * 8 + 8);
    if (!/[^.]/.test(cells)) continue;
    const y = cellY(s, row * 8) + 14.5 + lift,
      // The way this row is going now, from the same sum that moves it.
      way = Math.cos(s.time * 0.9 + row * 1.7),
      dir = way < 0 ? -1 : 1;
    box(c, 7, y - 9, 466, 18, 9, '#ffffff1c');
    c.globalAlpha = 0.24 + 0.5 * Math.abs(way);
    for (let i = 0; i < 12; i++) {
      const x = 14 + (((i * 39 + dir * t * 30) % 452) + 452) % 452;
      line(c, '#ffffff', 2.6, x - 4 * dir, y - 5, x + 2 * dir, y, x - 4 * dir, y + 5);
    }
    c.globalAlpha = 1;
  }
}

// --- Signs -------------------------------------------------------------------------------------------
function serve(c: Ink, x: number, y: number, full: boolean) {
  oval(c, x, y, 7, 7, full ? ivory : '#ffffff1c', full ? undefined : '#ffffff40', 1.4);
  if (!full) return;
  oval(c, x + 1.6, y + 1.8, 4, 3.8, '#53d8bb');
  oval(c, x - 2.2, y - 2.4, 1.9, 1.7, '#ffffff');
}
const linkWords: Record<Links, string> = { across: 'Suns link across', slant: 'Suns link slantwise', both: 'Suns link both ways' };
/** Which way the suns reach, drawn rather than said. */
function compass(c: Ink, x: number, y: number, links: Links) {
  const ends = links === 'across' ? [[-9, 0], [9, 0]] : links === 'slant' ? [[-8, -6], [8, -6], [-8, 6], [8, 6]] : [[-9, 0], [9, 0], [0, -8], [0, 8]];
  for (const [u, w] of ends) line(c, '#ffe083', 2, x, y, x + u, y + w), oval(c, x + u, y + w, 2.4, 2.4, gold);
  oval(c, x, y, 4.4, 4.4, '#fb6a3a', '#ffe083', 1.6);
}
export function signs(c: Ink, s: Sea, k: Look, maxLives: number) {
  const { name, boss } = boards[s.board],
    panel = `rgba(${k.veil},.93)`;
  box(c, 9, 8, 462, 30, 13, panel);
  words(c, `${s.board + 1} · ${name}`, 21, 24, 17, ivory, 'left', 200);
  for (let i = 0; i < Math.max(4, s.lives); i++) if (i < maxLives) serve(c, 258 + i * 18, 23, i < s.lives);
  words(c, commas(s.score), 460, 24, 18, gold, 'right', 104);
  if (s.stage !== 'play') return;
  if (boss && s.boss) {
    // One pip for each hit it can still take.
    const w = 462 / boss;
    box(c, 9, 41, 462, 13, 6.5, panel);
    for (let i = 0; i < boss; i++) box(c, 12 + i * (456 / boss), 43.4, w - 3.4, 8.2, 4, i < s.boss ? (s.boss <= boss * 0.34 ? '#ff7a5c' : gold) : '#ffffff22');
    return;
  }
  const links = linksOf(s.board);
  // Before the first serve the card is over this corner, and says it at more length.
  if (s.time && s.coral.includes('o')) {
    box(c, 9, 45, 190, 26, 13, panel);
    compass(c, 27, 58, links);
    words(c, linkWords[links], 43, 59, 14.5, '#ffe9b0', 'left', 148);
  }
  if (s.combo > 1) {
    const hit = Math.max(0, ...s.fx.filter((f) => f.y !== 500).map((f) => f.life)) / 0.42,
      w = 118 + 10 * hit;
    box(c, 471 - w, 45 - hit, w, 26 + 2 * hit, 14, '#ffd25e');
    words(c, `Combo ×${Math.min(8, s.combo)}`, 471 - w / 2, 59, 15.5 + 1.5 * hit, INK, 'center', w - 12);
  }
}
/** A line on a dark ribbon: what to do now. */
export function prompt(c: Ink, k: Look, x: number, y: number, text: string, w: number) {
  box(c, x - w / 2, y - 16, w, 32, 16, `rgba(${k.veil},.93)`);
  words(c, text, x, y + 1, 16, ivory, 'center', w - 18);
}

// --- Splashes -------------------------------------------------------------------------------------------
export function splashes(c: Ink, s: Sea, calm: boolean) {
  for (const { x, y, life, hot } of s.fx) {
    const f = life / 0.42,
      r = calm ? 15 : 38 - 28 * f * f;
    c.globalAlpha = calm ? 1 : Math.min(1, f * 1.5);
    arc(c, hot ? '#ffb14a' : '#ffffff', 1.5 + 3 * f, x, y, r, 0, Math.PI * 2);
    if (calm) continue;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898 + x,
        u = x + r * 1.2 * Math.cos(a),
        w = y + r * 1.2 * Math.sin(a) + 14 * (1 - f) ** 2;
      if (hot && i % 2) gleam(c, u, w, 8 * f, '#ffe083');
      else oval(c, u, w, 3.8 * f, 3.8 * f, hot ? '#ff8f5c' : i % 2 ? '#ffd9cf' : '#d9fff2', INK, 1);
    }
  }
  c.globalAlpha = 1;
  // The score a break is worth climbs out of it while a combo runs.
  const last = s.fx.at(-1);
  if (!last || s.combo < 2 || last.y > SHORE || calm) return;
  const f = last.life / 0.42,
    text = `×${Math.min(8, s.combo)}`,
    x = clamp(last.x, 26, 454),
    y = last.y - 14 - 20 * (1 - f);
  c.globalAlpha = Math.min(1, f * 2);
  c.font = '900 23px system-ui,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.strokeText(text, x, y);
  c.fillStyle = '#ffd25e';
  c.fillText(text, x, y);
  c.globalAlpha = 1;
}
/** Pearls and stars, let go for a reef that is clear. They hang where they are: the clock has stopped. */
export function party(c: Ink, seed: number) {
  for (let i = 0; i < 40; i++) {
    // Five loose columns by eight, each thrown a little off its place.
    const x = 34 + ((i % 8) + hash(i, seed) * 0.9) * 54,
      y = 66 + (Math.floor(i / 8) + hash(i, seed + 40) * 0.9) * 78,
      r = 3 + hash(i, 7) * 4;
    if (i % 3 === 0) gleam(c, x, y, r * 2.1, i % 2 ? '#ffe083' : '#fff6dc');
    else if (i % 3 === 1) oval(c, x, y, r, r, i % 2 ? '#ffb0b8' : '#fff6dc', INK, 1.2);
    else poly(c, i % 2 ? '#75edc6' : '#ff9d6b', x - r, y, x + r * 0.4, y - r * 1.2, x + r, y + r * 0.7);
  }
}
