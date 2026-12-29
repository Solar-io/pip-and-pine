// What comes out of the air: the owl, the wind and each peak's own weather.
import { bend, clamp, cut, ease, line, outline, oval, placed, ring, rnd, rule, type Brush } from './ink';
import type { Dress, Weather } from './lands';
import type { Scene } from './stage';

function geeseWing(c: Brush, ink: string, wing: number) {
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-9, wing);
  c.quadraticCurveTo(-4, -2, 0, 3);
  c.quadraticCurveTo(4, -2, 9, wing - 2);
  c.stroke();
}
/** Distant geese keep clear of the track and move only on the game's own clock. */
export function geese(c: Brush, ink: string, t: number) {
  for (const [x, y, size] of [[0, 0, 1], [-17, -6, 0.7], [-31, -11, 0.52], [-21, 6, 0.66]])
    placed(c, 141 + x + 24 * Math.sin(t * 0.23), 149 + y + 3 * Math.sin(t * 0.74), () => geeseWing(c, ink, 3 * Math.sin(t * 3 + x)), size);
}
/** Light things adrift. A gust takes hold of all of them at once. */
export function weather(c: Brush, kind: Weather, t: number, blow: number, drift: number) {
  if (kind === 'none') return;
  const many = { motes: 16, flakes: 34, embers: 26, spray: 14, leaves: 15, blizzard: 62 }[kind];
  for (let i = 0; i < many; i++) {
    const seed = rnd(i, 19),
      fall = { motes: -6, flakes: 20, embers: -34, spray: 9, leaves: 24, blizzard: 46 }[kind] * (0.6 + seed);
    const x = (((rnd(i, 23) * 560 + Math.sin(t * (0.5 + seed) + i) * 14 + drift * (0.6 + seed * 0.7) + (kind === 'blizzard' ? -t * 40 : 0)) % 560) + 560) % 560 - 30;
    const y = (((rnd(i, 29) * 600 + t * fall) % 600) + 600) % 600;
    const edge = clamp(Math.min(x - 4, 496 - x) / 26);
    if (!edge) continue;
    c.globalAlpha = edge * (kind === 'motes' ? 0.45 + 0.4 * Math.sin(t * 2 + i * 1.7) : 0.86);
    if (kind === 'leaves')
      placed(c, x, y, () => cut(c, ['#ffc64a', '#e8762c', '#d14a2c'][i % 3], 'M-6 0Q-1 -6 6 0Q-1 5 -6 0Z', outline, 0.9), 1, 0.5 + 0.5 * Math.sin(t * 3 + i), t * 1.5 + i + blow);
    else if (kind === 'embers') oval(c, i % 3 ? '#ff9a42' : '#ffe08a', x, y, 1 + seed * 1.5);
    else if (kind === 'motes') oval(c, '#fff3ae', x, y, 1 + seed);
    else if (kind === 'spray') oval(c, '#ffffff', x, y, 0.9 + seed * 1.6);
    else oval(c, '#ffffff', x, y, 0.9 + seed * (kind === 'blizzard' ? 2.6 : 1.8));
  }
  c.globalAlpha = 1;
}

// --- The owl -------------------------------------------------------------------------------------
function owlBody(c: Brush, wing: number, dive: boolean, t: number) {
  // Barred wings: spread and beating on the watch, swept back in the stoop.
  for (const d of [-1, 1])
    placed(c, d * 9, -4, () => {
      if (dive) {
        cut(c, '#6d4632', 'M-3 -6Q18 -26 34 -34Q28 -20 24 -14L29 -14 18 -4 21 -3Q8 10 -2 9Z', outline, 2.6);
        line(c, '#d9a26a', 2.2, 'M9 -9L24 -24M10 -2L20 -11M6 4L14 -2');
      } else {
        cut(c, '#6d4632', 'M-3 -7Q16 -20 38 -14L31 -8 34 -4 25 -2 27 3 17 3 17 8Q6 11 -3 9Z', outline, 2.6);
        line(c, '#d9a26a', 2.2, 'M10 -8L28 -11M10 -2L23 -4M8 4L15 3');
      }
    }, d, 1, d * wing);
  cut(c, '#8a5a3c', 'M-14 -8Q-15 -22 0 -21T14 -8Q16 14 0 19T-14 -8Z', outline, 2.8);
  cut(c, '#f0d3a4', 'M-8 -1Q0 -5 8 -1Q9 12 0 16Q-9 12 -8 -1Z');
  line(c, '#a8764a', 1.7, 'M-5 3l2.500 2.500 2.500 -2.500 2.500 2.500 2.500 -2.500M-4 8l2 2.500 2 -2.500 2 2.500 2 -2.500');
  if (dive) line(c, '#ffb641', 3, 'M-6 17l-3 8M-6 17l1 9M6 17l-1 9M6 17l3 8');
  // Ear tufts and a face like two dinner plates.
  cut(c, '#6d4632', 'M-13 -14L-17 -27 -5 -20ZM13 -14L17 -27 5 -20Z', outline, 2.2);
  const blink = !dive && t % 1 > 0.92;
  for (const d of [-6.5, 6.500]) {
    oval(c, outline, d, -10, 7.6);
    oval(c, '#ffe48a', d, -10, 6);
    if (blink) rule(c, outline, 2.4, d - 5, -10, d + 5, -10);
    else {
      oval(c, outline, d, -9.500, dive ? 2.4 : 3.5);
      oval(c, '#ffffff', d + 1.2, -11, 1.2);
    }
  }
  line(c, outline, 3, 'M-14 -18L-3 -14M14 -18L3 -14');
  cut(c, '#ffb641', 'M-3 -8H3L0 -1Z', outline, 1.6);
}
export function owl(c: Brush, { owl: o }: Scene, t: number, still: boolean) {
  if (!o) return;
  const { target } = o,
    from = { x: target.x - o.dir * 60, y: target.y - 218 },
    // Its perch may be off the top of the field. It is never out of sight.
    y = Math.max(o.y, 30);
  if (o.phase === 'tell') {
    const p = o.progress,
      beat = still ? 0 : Math.sin(t * 16);
    // The line it will take, dotted in from its eyes to the mark.
    for (let i = 1; i < 11; i++) {
      const q = (i / 11) * 0.5,
        px = target.x + o.dir * (q - 0.5) * 120,
        py = Math.max(target.y - 18 - 200 * (2 * q - 1) ** 2, 34);
      if (i / 11 > p * 1.6) break;
      oval(c, outline, px, py, 3.8);
      oval(c, '#ffe366', px, py, 2.4);
    }
    // Its shadow gathers on the boards inside a ring that closes.
    c.save();
    c.globalAlpha = 0.25 + p * 0.5;
    placed(c, target.x, target.y - 1, () => cut(c, '#140b12', 'M-30 0Q-16 -6 0 -3Q16 -6 30 0Q14 3 5 2L0 5 -5 2Q-14 3 -30 0Z'), 0.6 + p * 0.5);
    c.restore();
    const r = 40 - p * 15;
    for (const [w, ink] of [[6, outline], [3.4, p > 0.6 ? '#ff6a3d' : '#ffe366']] as const) {
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.beginPath();
      c.ellipse(target.x, target.y - 2, r, r * 0.26, 0, 0, Math.PI * 2);
      c.stroke();
    }
    placed(c, target.x, target.y - 72 + beat * 2, () => cut(c, p > 0.6 ? '#ff6a3d' : '#ffe366', 'M-4 -15H4V-2H11L0 11 -11 -2H-4Z', outline, 2.4));
    placed(c, from.x, y + beat * 1.5, () => owlBody(c, beat * 0.42, false, t), 1.06);
    // Hoot, hoot.
    for (let i = 0; i < 2; i++) {
      const a = still ? 0.5 + i * 0.3 : (p * 2 + i * 0.5) % 1;
      c.save();
      c.globalAlpha = 1 - a;
      ring(c, '#fff4d9', 2.4, from.x, y - 6, 26 + a * 22, o.dir > 0 ? -0.6 : Math.PI - 0.6, o.dir > 0 ? 0.6 : Math.PI + 0.6);
      c.restore();
    }
    return;
  }
  const falling = o.progress < 0.5,
    lean = o.dir * (falling ? 0.62 - o.progress * 0.8 : -0.3);
  if (!still)
    for (const [dx, w] of [[-10, 2.4], [0, 3.4], [10, 2.4]]) {
      const back = 34 + Math.abs(dx);
      bend(c, '#fff4d9a8', w, o.x + dx, y - 16, o.x + dx - o.dir * 12, y - back, o.x + dx - o.dir * (falling ? 22 : 44), y - (falling ? back + 26 : 6));
    }
  placed(c, o.x, y, () => owlBody(c, falling ? 0 : -0.5 + Math.sin(o.progress * 22) * 0.4, falling, t), 1.06, 1.06, lean);
}

// --- The wind ------------------------------------------------------------------------------------
/** How hard it blows, from -1 to 1: a flutter of warning, then the full push. */
export function force(w: Scene['wind']) {
  if (!w || w.phase === 'calm') return 0;
  if (w.phase === 'tell') return w.dir * 0.42 * ease(clamp(w.progress * 2));
  return w.dir * ease(clamp(Math.min(w.progress * 6, (1 - w.progress) * 5)));
}
/** Bunting under the bridges: limp, then lifting, then straight out. */
export function bunting(c: Brush, spots: readonly (readonly [number, number])[], w: Scene['wind'], t: number, still: boolean) {
  const f = force(w),
    hard = Math.abs(f);
  spots.forEach(([x, y], i) => {
    const flap = still ? 0 : Math.sin(t * (2 + hard * 26) + i * 1.3) * (0.07 + hard * 0.16);
    placed(c, x, y, () => {
      cut(c, ['#f0563a', '#ffcf4a', '#3fc2ae'][i % 3], 'M-8 -1H8L1 21Z', outline, 2.2);
      line(c, '#fff4d9', 1.6, 'M-5 4H5');
    }, 1, 1, -f * 1.35 + flap);
  });
}
/** A cloud with a face draws breath on the side the wind will come from, and lets go. */
export function puffer(c: Brush, w: Scene['wind'], clear: (dir: number) => number, t: number, still: boolean) {
  if (!w || w.phase === 'calm') return;
  const gust = w.phase === 'gust',
    p = w.progress,
    show = gust ? clamp((1 - p) * 5) : ease(clamp(p * 3)),
    full = gust ? 1 - clamp(p * 1.6) * 0.55 : p;
  if (show <= 0.02) return;
  const x = w.dir > 0 ? 38 : 462,
    shake = gust && !still ? Math.sin(t * 44) * 0.8 : 0;
  c.save();
  c.globalAlpha = Math.min(1, show * 1.2);
  placed(c, x + shake, clear(w.dir), () => {
    cut(c, '#f7fbff', 'M-30 12Q-39 0 -27 -8Q-27 -24 -11 -23Q-2 -34 11 -25Q26 -26 27 -12Q38 -4 29 8Q26 19 12 16Q0 23 -11 17Q-23 21 -30 12Z', outline, 2.8);
    cut(c, '#c9dcea', 'M-30 12Q-34 6 -31 0Q-24 9 -10 8Q4 14 16 7Q26 6 30 -1Q32 4 29 8Q26 19 12 16Q0 23 -11 17Q-23 21 -30 12Z');
    // Cheeks fill, eyes screw up.
    line(c, outline, 2.6, gust ? 'M-9 -11L-2 -8 -9 -5M9 -12L16 -9 9 -6' : 'M-9 -9Q-5 -13 -1 -9M9 -10Q13 -14 17 -10');
    oval(c, '#ffb3a6', 2, 3, 5 + full * 3.6);
    oval(c, '#ffb3a6', 21, 2, 3.4 + full * 2.8);
    oval(c, outline, 14, 6, gust ? 4.6 : 2.6, gust ? 5 : 2.4);
    if (gust) oval(c, '#8a3b46', 14, 6, 2.8, 3.2);
  }, w.dir * (0.72 + show * 0.24 + full * 0.1));
  c.restore();
}
/** Long curling strokes, drawn whole inside the field so no edge cuts them. */
export function wind(c: Brush, w: Scene['wind'], t: number, still: boolean) {
  if (!w || w.phase === 'calm') return;
  const gust = w.phase === 'gust',
    n = gust ? 13 : 6;
  for (let i = 0; i < n; i++) {
    const speed = gust ? 1.5 + rnd(i, 3) * 0.9 : 0.55,
      a = still ? 0.2 + rnd(i, 4) * 0.5 : (t * speed + rnd(i, 4)) % 1,
      len = gust ? 74 + rnd(i, 5) * 66 : 34 + rnd(i, 5) * 20,
      x = w.dir > 0 ? a * (500 - len) + len : 500 - len - a * (500 - len),
      y = 36 + ((i * 97) % 520),
      fade = Math.sin(a * Math.PI) * (gust ? 0.95 : 0.6 * clamp(w.progress * 3));
    c.save();
    c.globalAlpha = fade;
    placed(c, x, y, () => {
      for (const [ink, wide] of [['#24344a66', gust ? 6.4 : 4.6], ['#ffffff', gust ? 3.4 : 2.4]] as const) {
        c.strokeStyle = ink;
        c.lineWidth = wide;
        c.beginPath();
        c.moveTo(-len, 4);
        c.bezierCurveTo(-len * 0.66, -8, -len * 0.3, 8, 0, 0);
        if (i % 2 === 0) c.bezierCurveTo(12, -4, 13, -17, 3, -16);
        if (i % 2 === 0) c.bezierCurveTo(-4, -15, -3, -6, 3, -8);
        c.stroke();
      }
    }, w.dir, 1);
    c.restore();
  }
}
/** Bits and pieces a gust tears off this peak. */
export function debris(c: Brush, dress: Dress, w: Scene['wind'], t: number, still: boolean) {
  if (still || !w || w.phase !== 'gust') return;
  for (let i = 0; i < 10; i++) {
    const a = (t * (1 + rnd(i, 7) * 0.7) + rnd(i, 8)) % 1,
      x = w.dir > 0 ? a * 500 : 500 - a * 500,
      y = 50 + ((i * 131) % 490) + Math.sin(a * 9 + i) * 20;
    c.save();
    c.globalAlpha = Math.sin(a * Math.PI);
    if (dress === 'snow') oval(c, '#ffffff', x, y, 2.4 + rnd(i, 9) * 2.4);
    else placed(c, x, y, () => cut(c, dress === 'leaf' ? ['#ffc64a', '#e8762c', '#d14a2c'][i % 3] : ['#ffd9b0', '#fff3ae'][i % 2], 'M-7 0Q-1 -7 7 0Q-1 6 -7 0Z', outline, 1.1), 1, 1, t * 9 + i);
    c.restore();
  }
}
