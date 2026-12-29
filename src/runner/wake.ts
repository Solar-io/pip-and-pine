import { type Brush, cut, dots, glow, grain, line, oval } from './ink';
import type { View } from './land';
import type { Run } from './model';

const petal = 'M0 -9C7 -9 9 -1 3 7L0 4L-3 7C-9 -1 -7 -9 0 -9Z';
const leaf = 'M0 -11L3 -5L9 -7L7 -1L11 2L4 4L5 9L1 7L0 12L-1 7L-5 9L-4 4L-11 2L-7 -1L-9 -7L-3 -5Z';
const note = 'M-1 -11L10 -8V-3L2 -5V6C2 11 -8 12 -8 7C-8 3 -4 2 -1 3Z';
const star = 'M0 -11L3 -3L11 -3L5 2L7 10L0 5L-7 10L-5 2L-11 -3L-3 -3Z';
/** The trails there are to buy. */
const kinds = new Set(['fireflies', 'petals', 'leaves', 'bubbles', 'notes', 'stars']);
const magnet = 'M-13 -12V2A13 13 0 0 0 13 2V-12H5V2A5 5 0 0 1 -5 2V-12Z';

/** The bought trail: it streams back from the runner's heels and swings wide in a change of lane. */
export function trail(c: Brush, kind: string, t: number, x: number, y: number, size: number, swing = 0, count = 13) {
  if (!kinds.has(kind)) return;
  const lit: number[] = [],
    core: number[] = [];
  for (let i = 0; i < count; i++) {
    const u = (t * 0.052 + i / count) % 1;
    const lap = Math.floor(t * 0.052 + i / count);
    const g = grain(i * 7 + lap);
    // Out from behind the shoulders, down and past the camera.
    const wide = 20 + 58 * u;
    const px = x + (Math.sin(i * 2.4 + u * 5) * wide - swing * 74 * u) * size;
    const py = y + (-62 + 190 * u * (0.7 + 0.5 * g) + 9 * Math.sin(t * 0.7 + i)) * size;
    const s = size * (0.6 + 1.1 * u) * Math.min(1, u * 7) * Math.min(1, (1 - u) * 5);
    if (s < 0.05) continue;
    if (kind === 'petals') {
      c.save();
      c.translate(px, py);
      c.rotate(t * 0.34 * (i % 2 ? 1 : -1) + i);
      c.scale(s * 1.25, s * (0.65 + 0.6 * Math.abs(Math.sin(t * 0.3 + i))) * 1.25);
      cut(c, ['#ff9db8', '#ffd3dc', '#ff7f9f'][i % 3]!, petal, '#a83c5c', 1.6);
      c.restore();
    } else if (kind === 'leaves') {
      c.save();
      c.translate(px, py);
      c.rotate(t * 0.22 * (i % 2 ? 1 : -1) + i);
      c.scale(s * 1.35 * (0.55 + 0.45 * Math.abs(Math.sin(t * 0.25 + i))), s * 1.35);
      cut(c, ['#e8492e', '#ffb52e', '#c9731a'][i % 3]!, leaf, '#5c2418', 1.6);
      line(c, '#fff0a0', 1.2, 0, -6, 0, 9);
      c.restore();
    } else if (kind === 'bubbles') {
      const r = 8.5 * s * (0.7 + 0.5 * g);
      oval(c, '#9fe8ff55', px, py, r);
      c.strokeStyle = i % 3 ? '#e6fbff' : '#ffc9ef';
      c.lineWidth = Math.max(1, 1.8 * s);
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.stroke();
      oval(c, '#ffffff', px - r * 0.38, py - r * 0.38, r * 0.22);
    } else if (kind === 'notes') {
      c.save();
      c.translate(px, py);
      c.rotate(0.3 * Math.sin(t * 0.4 + i));
      c.scale(s * 1.4, s * 1.4);
      cut(c, ['#ffe066', '#7ff0dc', '#ff9db8', '#c9a0ff'][i % 4]!, note, '#351e29', 1.8);
      c.restore();
    } else if (kind === 'stars') {
      // Each star drags a short streak back towards where it came from.
      line(c, '#fff3b066', Math.max(1, 3 * s), px, py, px - (px - x) * 0.22, py - 20 * s);
      c.save();
      c.translate(px, py);
      c.rotate(t * 0.18 + i);
      c.scale(s, s);
      cut(c, i % 3 ? '#ffe566' : '#ffffff', star, '#c9731a', 1.4);
      c.restore();
    } else {
      const pulse = 0.72 + 0.28 * Math.sin(t * 0.9 + i * 2);
      if (i % 2 === 0) glow(c, px, py, 25 * s * pulse, '#d8ff5a');
      lit.push(px, py, 6.4 * s * pulse, 6.4 * s * pulse);
      core.push(px, py, 3.2 * s, 3.2 * s);
    }
  }
  if (lit.length) {
    dots(c, '#53701a59', lit.map((n, i) => (i % 4 > 1 ? n * 1.5 : n)));
    dots(c, '#c9f23c', lit);
    dots(c, '#fdffdc', core);
  }
}

export function wake(c: Brush, s: Run, x: number, y: number, size: number) {
  trail(c, s.wake, s.distance, x, y, size, s.lane - s.x);
  if (!s.owned.includes('magnet')) return;
  // The magnet hovers at the runner's shoulder, tugging.
  c.save();
  c.translate(x + (46 + 3 * Math.sin(s.distance * 0.21)) * size, y - (s.slide ? 62 : 118) * size + 4 * Math.sin(s.distance * 0.33));
  c.scale(size, size);
  c.rotate(0.35 + 0.1 * Math.sin(s.distance * 0.4));
  badge(c);
  c.restore();
}

export function badge(c: Brush) {
  cut(c, '#e0402c', magnet, '#351e29', 5);
  cut(c, '#ff8a5a', 'M-11 -8V2A11 11 0 0 0 -4 12A15 15 0 0 1 -7 2V-8Z');
  cut(c, '#f6f1df', 'M-13 -12H-5V-6H-13ZM5 -12H13V-6H5Z', '#351e29', 2);
}

/** Splinters and stars where something was hit. `u` runs from 0 to 1. */
export function burst(c: Brush, x: number, y: number, size: number, u: number) {
  if (u >= 1) return;
  const out = 1 - (1 - u) ** 3;
  c.save();
  c.translate(x, y - 58 * size);
  c.scale(size, size);
  c.globalAlpha = Math.min(1, (1 - u) * 2.2);
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + 0.3 * grain(i),
      r = 34 + (74 + 46 * grain(i + 3)) * out;
    c.save();
    c.translate(Math.cos(a) * r, Math.sin(a) * r * 0.8 + 46 * u * u);
    c.rotate(a + u * 5);
    const s = 1.3 - 0.8 * u;
    c.scale(s, s);
    if (i % 3) cut(c, i % 2 ? '#d98e51' : '#8e4d2f', 'M-13 -4L10 -6L14 1L-8 6Z', '#351e29', 3);
    else cut(c, '#fff0a0', 'M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z', '#e2722c', 3);
    c.restore();
  }
  c.lineWidth = 7 * (1 - u);
  c.strokeStyle = '#fff6cf';
  c.beginPath();
  c.arc(0, 0, 30 + 74 * out, 0, 7);
  if (u < 0.95) c.stroke();
  c.restore();
  c.globalAlpha = 1;
}

/** Whatever the place's wind carries past the camera. */
export function sparks(c: Brush, v: View, speed: number, ink: string) {
  for (let i = 0; i < 34; i++) {
    const u = (grain(i) + v.t * 0.009) % 1;
    const dx = (v.half + 6) * u;
    const x = (i % 2 ? 1 : -1) * dx;
    const y = 241 + (grain(4 * i) * 622 - 116) * u;
    if (dx < (y - 196) * 0.45) continue;
    const len = u * u * (speed - 8);
    line(c, ink, 1 + u * 2, x, y, x + Math.sign(x) * len * 0.6, y + len);
  }
}
