// Everybody who moves: the little ray who is your wings, the bubble, what falls, and the net.
import { box, clamp, gold, ivory, line, mint, oval, poly, type Ink } from '../kit';
import { launch, resting, type Ball, type Power, type Sea } from '../reef-model';
import { arc, curve, strand } from './look';

const INK = '#10283a';
export const tint: Record<Power, string> = { multi: '#ffc9d6', wide: mint, catch: '#ffa07a', drill: gold, shield: '#8fdcff', slow: '#c3e86b' };

// --- Power-ups --------------------------------------------------------------------------
/** One picture for each power, about 26 units across: on what falls, on the counters and on cards. */
export const icon: Record<Power, (c: Ink) => void> = {
  // Three pearls.
  multi(c) {
    for (const [x, y] of [[0, -6.4], [-7, 5], [7, 5]]) {
      oval(c, x, y, 6.6, 6.6, INK);
      oval(c, x, y, 5.4, 5.4, ivory);
      oval(c, x + 1.2, y + 1.4, 3.4, 3.2, '#ff9fb6');
      oval(c, x - 1.8, y - 1.8, 1.7, 1.7, '#ffffff');
    }
  },
  // Wings pulled out to both sides.
  wide(c) {
    for (const d of [-1, 1]) {
      line(c, INK, 8, d * 3, 0, d * 11, 0);
      poly(c, INK, d * 7, -9.4, d * 17.4, 0, d * 7, 9.4);
      line(c, mint, 4.4, d * 2, 0, d * 10, 0);
      poly(c, mint, d * 8.4, -6, d * 14.8, 0, d * 8.4, 6);
    }
    oval(c, 0, 0, 5.2, 5.2, '#ff7a45', INK, 1.8);
  },
  // A cradle with suckers at its tips, and a pearl that will not roll away.
  catch(c) {
    for (const [w, color] of [[10.4, INK], [7, '#ff7f5c']] as const) strand(c, color, w, -9.4, -7, -11, 14, 11, 14, 9.4, -7);
    for (const d of [-1, 1]) oval(c, d * 9.4, -8, 4.2, 3, ivory, INK, 1.6);
    oval(c, 0, -1.4, 6, 6, ivory, INK, 1.8);
    oval(c, 1.4, -0.2, 3, 2.8, mint);
  },
  // A narwhal's horn.
  drill(c) {
    poly(c, INK, -9, 12, 0, -16.4, 9, 12);
    poly(c, gold, -6.6, 10, 0, -12.6, 6.6, 10);
    for (const y of [-5, 0.4, 5.8]) line(c, '#b4631f', 2.2, -3 - (y + 5) * 0.26, y + 3, 3 + (y + 5) * 0.2, y - 0.6);
    box(c, -8, 8.6, 16, 5.6, 2.6, INK);
    box(c, -6.4, 9.8, 12.8, 3.2, 1.6, '#ff7a45');
  },
  // A net with cork floats.
  shield(c) {
    curve(c, INK, -14, -7, -13, 14, 13, 14, 14, -7, 8, -5, -8, -5, -14, -7);
    curve(c, '#2d7ea8', -12, -6, -11, 11.6, 11, 11.6, 12, -6, 8, -4, -8, -4, -12, -6);
    for (const x of [-6, 0, 6]) line(c, '#d8f4ff', 1.6, x, -5, x * 0.5, 9.4 - Math.abs(x) * 0.3);
    for (const y of [-0.6, 4.2]) line(c, '#d8f4ff', 1.6, -10.4 + y * 0.5, y, 10.4 - y * 0.5, y);
    for (const x of [-12, -4, 4, 12]) oval(c, x, -7, 3.6, 3.2, '#ffd27a', INK, 1.5);
  },
  // Nobody is slower than a snail.
  slow(c) {
    curve(c, INK, -15, 11, -15, 5, 6, 8, 8, -4, 9, -10, 17, -9, 16, -2, 16, 6, 14, 12, 8, 12, -15, 11, -15, 11, -15, 11);
    curve(c, '#fff0c4', -12, 9.6, -8, 6, 8, 9, 10, -3, 11, -7, 15, -6, 14, -2, 14, 5, 12, 10, 8, 10, -12, 9.6, -12, 9.6, -12, 9.6);
    line(c, INK, 1.8, 12, -7, 11, -12);
    line(c, INK, 1.8, 14, -6, 16, -11);
    oval(c, -3, -1, 10, 9.6, INK);
    oval(c, -3, -1, 8.4, 8, '#9ccf47');
    arc(c, '#4f7d22', 2.2, -3, -1, 4.6, 0.2, 5.2);
    oval(c, -2.4, -0.6, 1.6, 1.6, '#4f7d22');
    oval(c, 12.6, -2, 1.1, 1.4, INK);
  },
};
/** The picture in its own bubble. */
export function token(c: Ink, kind: Power, r = 19) {
  oval(c, 0, 0, r + 2, r + 2, INK);
  oval(c, 0, 0, r, r, tint[kind]);
  oval(c, 0, 0, r - 3.4, r - 3.4, '#164a63');
  oval(c, 0, r * 0.24, r - 6.4, r - 7.6, '#1f6480');
  icon[kind](c);
  arc(c, '#ffffffd0', 2.4, 0, 0, r - 1.6, 3.5, 4.5);
}
/** A gift on its way down: its picture, and its name on a ribbon under it. */
export function gift(c: Ink, kind: Power, name: string) {
  token(c, kind);
  c.font = '800 16px system-ui,sans-serif';
  const w = Math.max(44, 14 + name.length * 11.5);
  box(c, -w / 2 - 1.6, 18.4, w + 3.2, 24.2, 9, INK);
  box(c, -w / 2, 20, w, 21, 7.6, tint[kind]);
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(name.toUpperCase(), 0, 31.2, w - 8);
}
/** An urchin on its way down. Spikes, a scowl and no ribbon: nobody takes it for a gift. */
export function urchin(c: Ink, turn: number) {
  c.save();
  c.rotate(turn);
  for (const [w, r, color] of [[5.4, 17, '#ffdfe3'], [3.4, 16.4, '#e8385a']] as const)
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI) / 5.5;
      line(c, color, w, 7 * Math.cos(a), 7 * Math.sin(a), r * Math.cos(a), r * Math.sin(a));
    }
  c.restore();
  oval(c, 0, 0, 11, 10.6, '#ffdfe3');
  oval(c, 0, 0, 9.8, 9.4, '#3a1140');
  oval(c, -1, -2.6, 6.8, 4.6, '#5b2263');
  for (const d of [-1, 1]) {
    oval(c, d * 3.7, 0.4, 2.9, 3, ivory);
    oval(c, d * 3.2, 1.2, 1.4, 1.7, INK);
    line(c, '#3a1140', 2.4, d * 7, -4, d * 1.4, -1.2);
  }
  arc(c, '#ff9aa8', 1.5, 0, 7.4, 2.6, 3.6, 5.8);
}

// --- The bubble ----------------------------------------------------------------------------
export function bubble(c: Ink, s: Sea, b: Ball, t: number, calm: boolean) {
  const v = Math.hypot(b.dx, b.dy),
    drill = s.pierce > 0;
  if (v && !calm) {
    // A wake that narrows to nothing, in the colour of what the bubble can do.
    const nx = -b.dy / v,
      ny = b.dx / v,
      long = s.slow ? 0.05 : 0.085;
    for (const [r, k, color] of [[9, 1, drill ? '#ffab2e66' : s.slow ? '#c3e86b66' : '#d9fff266'], [5, 0.62, drill ? '#ffe08a99' : '#ffffff80']] as const)
      poly(c, color, b.x + nx * r, b.y + ny * r, b.x - nx * r, b.y - ny * r, b.x - b.dx * long * k, b.y - b.dy * long * k);
  }
  if (drill) {
    // The horn points where it is going.
    c.save();
    c.translate(b.x, b.y);
    c.rotate(v ? Math.atan2(b.dx, -b.dy) : 0);
    poly(c, INK, -9, -5, 0, -29, 9, -5);
    poly(c, gold, -6.4, -6, 0, -24.4, 6.4, -6);
    for (const y of [-19, -14, -9]) line(c, '#b4631f', 2, -1.8 - (y + 19) * 0.24, y + 2, 1.8 + (y + 19) * 0.24, y - 1);
    c.restore();
  }
  oval(c, b.x, b.y, 11.4, 11.4, INK);
  oval(c, b.x, b.y, 9.8, 9.8, ivory);
  c.save();
  c.translate(b.x, b.y);
  curve(c, drill ? '#ffb52e' : s.slow ? '#a8d84e' : '#53d8bb', 8.6, -4.4, 10.4, 4, 4, 10.4, -4.4, 8.6, 2.4, 6.6, 7, 2.4, 8.6, -4.4);
  c.restore();
  oval(c, b.x - 3.4, b.y - 3.6, 2.8, 2.4, '#ffffff', undefined, 0, -0.7);
  if (s.slow && !calm) for (const k of [0, 2.1, 4.2]) oval(c, b.x + 17 * Math.cos(t * 2 + k), b.y + 17 * Math.sin(t * 2 + k), 2.4, 2.4, '#c3e86b', INK, 1);
}
/** Where a resting bubble will go: a string of small ones, fading out. */
export function aim(c: Ink, s: Sea, b: Ball) {
  const dx = launch(s, s.vx > 30 ? 1 : s.vx < -30 ? -1 : 0),
    dy = Math.sqrt(1 - dx * dx);
  for (let i = 1; i <= 8; i++) {
    c.globalAlpha = 1 - i * 0.085;
    oval(c, b.x + dx * (8 + i * 17), b.y - dy * (8 + i * 17), 4.6 - i * 0.24, 4.6 - i * 0.24, ivory, INK, 1.6);
  }
  c.globalAlpha = 1;
  if (!s.hold) return;
  arc(c, INK, 7, b.x, b.y, 17, -Math.PI / 2, 1.5 * Math.PI);
  arc(c, tint.catch, 4, b.x, b.y, 17, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI * s.hold) / 3);
}

// --- Your wings ------------------------------------------------------------------------------
type Mood = 'play' | 'glad' | 'lost';
/** A small ray, wings spread. The top edge of the wings is the line the bubble meets. */
export function ray(c: Ink, s: Sea, r: number, t: number, mood: Mood) {
  const balls = [s.ball, ...s.extra].filter((b) => !resting(b)),
    next = balls.sort((a, b) => b.y - a.y)[0] ?? s.ball;
  const flap = 1.6 * Math.sin(t * 5),
    lean = clamp(s.vx / 410, -1, 1);
  // The tail trails behind the way it swims.
  const tail = [2, 26, -lean * 14 + 4, 30, 14 - lean * 20 + 3 * Math.sin(t * 4), 36] as const;
  strand(c, INK, 7, 0, 14, ...tail);
  strand(c, gold, 3.6, 0, 14, ...tail);
  const skin = s.narrow ? '#e26a78' : '#ff7a45',
    fold = s.narrow ? '#b03a52' : '#cf4a2e';
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    // One long sweep in front; behind it the wing hangs in three scallops, like a sail.
    const wing = (color: string, w: number) => {
      c.beginPath();
      c.moveTo(0, -11);
      c.bezierCurveTo(r * 0.4, -12.6, r * 0.8, -11.6, r + 1, -7.4 + flap);
      c.quadraticCurveTo(r * 0.9, 1 + flap, r * 0.8, 7 + flap * 0.7);
      c.quadraticCurveTo(r * 0.68, 1.4, r * 0.56, 11.4);
      c.quadraticCurveTo(r * 0.45, 3.4, 13, 14);
      c.lineTo(0, 14);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      if (!w) return;
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineJoin = 'round';
      c.stroke();
    };
    wing(INK, 4.4);
    wing(skin, 0);
    line(c, fold, 2, r * 0.3, -5, r * 0.55, 8.4);
    line(c, fold, 2, r * 0.46, -6, r * 0.78, 4.4 + flap * 0.7);
    // The leading edge is the part that counts, so it is the brightest.
    curve(c, s.narrow ? '#ffc2bd' : gold, 0, -11, r * 0.4, -12.4, r * 0.78, -11.2, r - 0.6, -7.4 + flap, r * 0.8, -4.6, r * 0.4, -5.4, 0, -4);
    line(c, '#fff8df', 2.6, 14, -10, r * 0.5, -10.4, r - 5, -7.8 + flap * 0.8);
    if (s.wide) {
      // The feathers it borrowed.
      for (const [x, y] of [[r - 7, 0], [r - 17, 2], [r - 27, 3]]) {
        curve(c, INK, x - 9, -11.6, x + 2, -12, x + 9, -11, x + 10, -7 + flap, x + 9, 3 + flap, x + 1, 11 + y + flap, x - 6, 12 + y, x - 9, 6, x - 10, -4, x - 9, -11.6);
        curve(c, mint, x - 7, -9.8, x + 2, -10.2, x + 7.4, -9.4, x + 8, -6.6 + flap, x + 7, 2 + flap, x + 0.6, 8.4 + y + flap, x - 5, 9.4 + y, x - 7, 5, x - 8, -4, x - 7, -9.8);
        line(c, '#1c8f86', 1.8, x + 2, -4 + flap, x - 3, 6);
      }
      line(c, '#eafff7', 2.4, r - 32, -9.6, r - 4, -8.4 + flap * 0.8);
    }
    if (s.catches) for (let x = 17; x < r - 3; x += 9) oval(c, x, -12 + (x / r) * 2.4 + (flap * x) / r, 3.6, 3.4, tint.catch, INK, 1.4);
    c.restore();
  }
  if (s.narrow)
    // The urchin's spines are still in.
    for (const [x, a] of [[-r + 5, -2.4], [-r + 9, -1.9], [r - 5, -0.7], [r - 9, -1.2]]) line(c, '#5b2263', 2.6, x, -4, x + 11 * Math.cos(a), -4 + 11 * Math.sin(a));
  oval(c, 0, 5, 21, 17, INK);
  oval(c, 0, 5, 19, 15, '#ff7a45');
  oval(c, 0, 8.4, 15.4, 10.6, ivory);
  const look = Math.hypot(next.x - s.x, next.y - 511) || 1,
    px = mood === 'play' ? (2.1 * (next.x - s.x)) / look : 0,
    py = mood === 'play' ? (2.1 * (next.y - 511)) / look : 0;
  // It blinks now and then, and squeezes its eyes shut when it hurts or when it is over.
  const shut = mood !== 'play' || (t % 3.7 > 3.58 && !s.hold);
  for (const d of [-1, 1]) {
    if (shut) arc(c, INK, 2.4, d * 7, mood === 'glad' ? 5.4 : 2.6, 3.4, mood === 'glad' ? Math.PI + 0.2 : 0.2, mood === 'glad' ? -0.2 : Math.PI - 0.2);
    else {
      oval(c, d * 7, 3.4, 5.2, 5.8, '#ffffff', INK, 1.5);
      oval(c, d * 7 + px, 3.6 + py, 2.8, 3.2, INK);
      oval(c, d * 7 + px - 0.9, 2.4 + py, 1, 1, '#ffffff');
    }
    oval(c, d * 12, 9.8, 2.6, 1.7, '#ff9d83');
  }
  if (s.narrow || mood === 'lost') arc(c, INK, 1.9, 0, 15, 3, 3.6, 5.8);
  else arc(c, INK, 1.9, 0, 9.8, 3.4, 0.25, Math.PI - 0.25);
}

/** The net across the floor, hung from cork floats. */
export function net(c: Ink, y: number, t: number) {
  const sag = (x: number) => y + 2 * Math.sin(x / 38 + t * 1.6);
  c.beginPath();
  for (let x = 6; x <= 474; x += 12) c.lineTo(x, sag(x));
  c.strokeStyle = INK;
  c.lineWidth = 6.4;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = tint.shield;
  c.lineWidth = 3.4;
  c.stroke();
  c.beginPath();
  for (let x = 12; x < 470; x += 12) c.moveTo(x, sag(x) + 2), c.lineTo(x + 7, y + 13), c.moveTo(x + 12, sag(x + 12) + 2), c.lineTo(x + 5, y + 13);
  c.strokeStyle = '#8fdcff9c';
  c.lineWidth = 1.5;
  c.stroke();
  for (let x = 24; x < 470; x += 48) oval(c, x, sag(x), 6.6, 5, '#ffd27a', INK, 1.8);
}

/** How long each power has left: a picture in a ring that runs down, or a count. */
export function counters(c: Ink, s: Sea, x: number, y: number, dir: number) {
  const list: [Power | 'pinch', number, string][] = [];
  if (s.pierce) list.push(['drill', 1, `${s.pierce}`]);
  if (s.catches) list.push(['catch', 1, `${s.catches}`]);
  if (s.wide) list.push(['wide', s.wide / 10, `${Math.ceil(s.wide)}`]);
  if (s.narrow) list.push(['pinch', s.narrow / 7, `${Math.ceil(s.narrow)}`]);
  if (s.slow) list.push(['slow', s.slow / 10, `${Math.ceil(s.slow)}`]);
  for (const [i, [kind, part, n]] of list.entries()) {
    c.save();
    c.translate(x + i * dir * 47, y);
    oval(c, 0, 0, 20, 20, '#0a2536e8');
    const color = kind === 'pinch' ? '#ff8497' : tint[kind];
    arc(c, color, 4, 0, 0, 17, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, part) - 0.001);
    c.save();
    c.scale(0.78, 0.78);
    if (kind === 'pinch') urchin(c, 0);
    else icon[kind](c);
    c.restore();
    oval(c, 13, 13, 9, 9, color, INK, 1.8);
    c.font = '800 13px system-ui,sans-serif';
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, 13, 13.8);
    c.restore();
  }
}
