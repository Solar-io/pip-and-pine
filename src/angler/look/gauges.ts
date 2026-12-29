import { stages } from '../model';
import type { Angler } from '../types';
import { at, clamp, coal, cream, cut, gold, mix, oval, poly, red, tau, veil, type Brush } from './ink';

const plate = '#0b2a2ce8',
  green = '#7ddf8b',
  amber = '#ffc94f';
const font = (size: number, weight = 850) => `${weight} ${size}px system-ui, sans-serif`;
export const heat = (v: number) => (v < 0.5 ? mix(green, amber, v * 2) : mix(amber, red, (v - 0.5) * 2));

/** A ticket with bitten corners, cut from the same die as the covers. */
export function ticket(c: Brush, x: number, y: number, w: number, h: number, ink = plate, edge = '#ffefc780') {
  const r = 6;
  for (const [d, col] of [[0, ink], [2.6, edge]] as const) {
    c.beginPath();
    c.moveTo(x + r + d, y + d);
    c.lineTo(x + w - r - d, y + d);
    c.quadraticCurveTo(x + w - r - d, y + r + d, x + w - d, y + r + d);
    c.lineTo(x + w - d, y + h - r - d);
    c.quadraticCurveTo(x + w - r - d, y + h - r - d, x + w - r - d, y + h - d);
    c.lineTo(x + r + d, y + h - d);
    c.quadraticCurveTo(x + r + d, y + h - r - d, x + d, y + h - r - d);
    c.lineTo(x + d, y + r + d);
    c.quadraticCurveTo(x + r + d, y + r + d, x + r + d, y + d);
    c.closePath();
    if (d) {
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.fillStyle = col;
      c.fill();
    }
  }
}
/** Lettering cut out with a dark rim: it reads on sky, sand and night. */
export function cutout(c: Brush, text: string, x: number, y: number, size: number, ink: string, align: CanvasTextAlign = 'left', edge = coal) {
  c.font = font(size, 900);
  c.textAlign = align;
  c.lineJoin = 'round';
  c.strokeStyle = edge;
  c.lineWidth = size * 0.3;
  c.strokeText(text, x, y);
  c.fillStyle = ink;
  c.fillText(text, x, y);
}
export function coin(c: Brush, x: number, y: number, r: number) {
  oval(c, '#7d4a12', x, y + r * 0.12, r);
  oval(c, '#ffd25a', x, y, r * 0.94);
  oval(c, '#e09a26', x, y, r * 0.68);
  at(c, x, y + r * 0.04, 0, r / 11, () => cut(c, '#fff2bb', 'M-6.4 0Q-3-4.4 2-3.4L5.6-.4 8-3.4V3.4L5.6.4Q2 4.4-3 3.6-5.6 2.2-6.4 0Z'));
}
export function barb(c: Brush, x: number, y: number, s: number, ink: string, spent = false) {
  at(c, x, y, 0, s, () => {
    c.strokeStyle = ink;
    c.lineWidth = spent ? 1.5 : 2.6;
    c.lineCap = c.lineJoin = 'round';
    if (spent) c.setLineDash([1.6, 3]);
    c.beginPath();
    c.moveTo(3, -7);
    c.lineTo(3, 2);
    c.bezierCurveTo(3, 9, -6, 9, -5.4, 1);
    if (!spent) c.lineTo(-2.8, 3.4);
    c.stroke();
    c.setLineDash([]);
    if (!spent) oval(c, ink, 3, -8.4, 1.7);
  });
}

/** Everything the angler checks at a glance: coins, daylight, hooks. */
export function instruments(c: Brush, s: Angler, u: number, corner: number, night: boolean) {
  const stage = stages[s.stage - 1] ?? stages[0],
    all = Math.max(s.hooks, stage.hooks + s.upgrades.hooks),
    room = (s.w - corner) / u - 8,
    { left, day } = s,
    time = Math.ceil(left),
    met = s.takings >= s.goal;
  c.save();
  c.scale(u, u);
  c.textBaseline = 'alphabetic';
  // One line only where the stage's name, after the hooks, stops short of the Pause corner.
  c.font = font(16, 900);
  const wide = (s.w - corner) / u > 420 && 8 + 142 + 6 + 176 + 6 + all * 17 + 14 + 9 + c.measureText(stage.name).width <= room;
  // Coins against the goal.
  const w1 = wide ? 142 : Math.max(112, room * 0.47);
  ticket(c, 8, 7, w1, 40, plate, met ? '#ffd25a' : undefined);
  coin(c, 27, 24, 10.5);
  c.textAlign = 'left';
  c.font = font(18, 900);
  c.fillStyle = met ? gold : cream;
  const got = String(s.takings);
  c.fillText(got, 42, 27.6);
  const after = 42 + c.measureText(got).width + 4;
  c.font = font(12.5, 700);
  c.fillStyle = '#c9d8c6';
  c.fillText(met ? 'goal met' : `of ${s.goal}`, after, 27.4, 8 + w1 - 8 - after);
  bar(c, 42, 33.6, w1 - 46, 4.6, clamp(s.takings / Math.max(1, s.goal)), gold);
  // Daylight: a strip from morning gold to dark, with the sun part way along it.
  const x2 = 8 + w1 + 6,
    w2 = wide ? 176 : room - w1 - 6,
    hurry = left <= 10 && s.phase === 'fishing',
    throb = hurry ? 0.5 + 0.5 * Math.sin(s.clock * 6) : 0;
  ticket(c, x2, 7, w2, 40, hurry ? mix('#0b2a2c', '#8f2419', throb * 0.8) + 'f0' : plate, hurry ? '#ffb49a' : undefined);
  const a = x2 + 16,
    b = x2 + w2 - (day > 99 ? 56 : 46),
    gone = clamp(1 - left / Math.max(1, day)),
    g = c.createLinearGradient(a, 0, b, 0);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(0.6, '#f08a45');
  g.addColorStop(1, '#3f5a86');
  c.lineCap = 'round';
  c.lineWidth = 7;
  c.strokeStyle = '#ffffff24';
  track(c, a, b, 27);
  c.strokeStyle = g;
  const p = a + (b - a) * gone;
  track(c, p, b, 27);
  if (night) {
    oval(c, coal, p, 27, 11.6);
    at(c, p, 27, -0.5, 1, () => cut(c, '#fff3cf', 'M3-9.4A9.6 9.6 0 1 0 3 9.4 7.6 7.6 0 0 1 3-9.4Z'));
  } else {
    c.fillStyle = coal;
    c.beginPath();
    c.arc(p, 27, 12.4, 0, tau);
    c.fill();
    for (let i = 0; i < 8; i++) at(c, p, 27, (i / 8) * tau + s.clock * 0.1, 1, () => poly(c, gold, -2, -7.4, 0, -11.4, 2, -7.4));
    oval(c, gold, p, 27, 6.8);
    oval(c, '#fff2bb', p - 1, 26, 4);
  }
  c.textAlign = 'right';
  c.font = font(16, 900);
  c.fillStyle = hurry ? '#fff3d3' : cream;
  c.fillText(String(time), x2 + w2 - 17, 32.6);
  c.font = font(11, 700);
  c.fillStyle = '#c9d8c6';
  c.fillText('s', x2 + w2 - 9, 32.6);
  // Hooks, then where we are.
  const x3 = wide ? x2 + w2 + 6 : 8,
    y3 = wide ? 7 : 52,
    h3 = wide ? 40 : 28,
    w3 = all * 17 + 14;
  ticket(c, x3, y3, w3, h3, s.hooks === 1 ? '#5a1f1ae8' : plate, s.hooks === 1 ? '#ff9a80' : undefined);
  for (let i = 0; i < all; i++) barb(c, x3 + 16 + i * 17, y3 + h3 / 2 + 0.5, 0.94, i < s.hooks ? (s.hooks === 1 ? '#ffcf9f' : cream) : '#ffefc760', i >= s.hooks);
  cutout(c, stage.name, x3 + w3 + 9, y3 + h3 / 2 + 5, wide ? 16 : 14.5, cream);
  c.restore();
}
function track(c: Brush, a: number, b: number, y: number) {
  c.beginPath();
  c.moveTo(a, y);
  c.lineTo(Math.max(a, b), y);
  c.stroke();
}
function bar(c: Brush, x: number, y: number, w: number, h: number, v: number, ink: string) {
  c.lineCap = 'round';
  c.lineWidth = h;
  c.strokeStyle = '#ffffff26';
  track(c, x + h / 2, x + w - h / 2, y + h / 2);
  if (!v) return;
  c.strokeStyle = ink;
  track(c, x + h / 2, x + h / 2 + (w - h) * v, y + h / 2);
}

export interface Cue {
  word: string;
  ink: string;
  hot: boolean; // stop reeling now
}
/** What the fish is doing, in the words of what to do about it. */
export function cue(s: Angler, bait: boolean, tempted: boolean): Cue | null {
  if (!s.held) return null;
  if (bait) return tempted ? { word: 'Hold still', ink: gold, hot: false } : { word: 'Live bait', ink: '#a8efe0', hot: false };
  switch (s.fight) {
    case 'run':
      return { word: s.run > 0 ? 'Follow it →' : '← Follow it', ink: amber, hot: true };
    case 'dive':
      return { word: 'Let it dive', ink: '#ff9a5c', hot: true };
    case 'still':
      return { word: 'Wait…', ink: '#fff3d3', hot: false };
    case 'bolt':
      return { word: 'Let go!', ink: '#ff7a5c', hot: true };
    default:
      return { word: 'Reel in', ink: green, hot: false };
  }
}
/** The strain gauge hangs beside the fish, where the eyes already are. */
export function strain(c: Brush, x: number, y: number, u: number, v: number, note: Cue, gauge: boolean, t: number) {
  const w = 104,
    h = gauge ? 44 : 27,
    beat = note.hot ? 0.5 + 0.5 * Math.sin(t * 11) : 0;
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  if (v > 0.72) c.translate(Math.sin(t * 71) * (v - 0.7) * 5, Math.sin(t * 57) * (v - 0.7) * 4);
  ticket(c, -w / 2, -h / 2, w, h, note.hot ? mix('#0b2a2c', '#7a2418', 0.35 + beat * 0.5) + 'f2' : '#0b2a2cf2', note.ink + 'c0');
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = font(15, 900);
  c.fillStyle = note.ink;
  c.fillText(note.word, 0, gauge ? -4 : 5.2, w - 14);
  if (gauge) {
    const a = -w / 2 + 12,
      span = w - 24,
      g = c.createLinearGradient(a, 0, a + span, 0);
    g.addColorStop(0, green);
    g.addColorStop(0.52, amber);
    g.addColorStop(0.82, red);
    c.lineCap = 'butt';
    // Eight teeth fill from slack to snapping.
    for (let i = 0; i < 9; i++) {
      const on = v * 9 > i + 0.12;
      c.fillStyle = on ? g : '#ffffff24';
      const px = a + (i * span) / 9;
      c.fillRect(px, 4 + (on ? 0 : 1.4), span / 9 - 2, on ? 11 : 8.2);
    }
    poly(c, cream, a + span * v - 4.6, 20, a + span * v, 13.4, a + span * v + 4.6, 20);
  }
  c.restore();
}
export function mark(c: Brush, x: number, y: number, r: number, ink: string, sign: string) {
  oval(c, coal, x, y, r + 2.6);
  oval(c, ink, x, y, r);
  c.font = font(r * 1.6, 900);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = coal;
  c.fillText(sign, x, y + r * 0.56);
}
/** A ring that closes while the hook is held still enough to interest a shy fish. */
export function patience(c: Brush, x: number, y: number, r: number, v: number) {
  c.lineCap = 'round';
  for (const [ink, w, end] of [[coal + veil(0.5), 6.4, 1], ['#ffffff3d', 3, 1], [gold, 3.6, clamp(v)]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r, -tau / 4, -tau / 4 + tau * end);
    c.stroke();
  }
}
