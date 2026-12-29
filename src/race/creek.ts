import {
  bloom,
  cycle,
  pools,
  stream,
  cols,
  dashTicks,
  rocks,
  rows,
  stepTicks,
  type Creek,
  type Snake,
} from './coil';
import { cream, ink, oval, poly, wash, type Pen } from './art';

const cell = 24,
  bank = 48;
const x = (p: number) => bank + cell * ((p % cols) + 0.5);
const y = (p: number) => bank + cell * (Math.floor(p / cols) + 0.5);
const colors = [
  ['#1a9361', '#a1fa50'],
  ['#b84030', '#ff884d'],
  ['#7e439a', '#ec8fe5'],
  ['#b87224', '#ffd454'],
];
// Layer the shallows below the playing grid. Reeds, tadpoles and courtship
// fish belong to the bank, never to the collision layer.
function shallows(c: Pen, t: number) {
  for (let j = 0; j < 6; j++) {
    const a = 84 + j * 157,
      b = j % 2 ? 620 : 109;
    for (let i = 0; i < 32; i++) {
      const x = a + 59 * Math.sin(i * 43),
        y = b + 40 * Math.cos(i * 18);
      oval(c, '#09283e45', x, y + 3, 6 + (i % 8), 4 + (i % 4), i);
      oval(c, i % 2 ? '#5fada758' : '#89ad8a46', x, y, 6 + (i % 8), 4 + (i % 4), i);
    }
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(480 + side * 249, 360 + side * 15);
    c.rotate(side * 0.5 + 0.08 * Math.sin(t));
    // Deep channel and submerged koi with split fins, seen through two washes.
    for (let j = -1; j <= 1; j++) {
      c.save();
      c.translate(49 * j, 75 * j);
      c.rotate(j * 1.4 + side * 0.48);
      const swing = 7 * Math.sin(t * 2 + j);
      poly(c, '#07273960', -37, 0, -69, -14 + swing, -62, swing, -68, 21 + swing, -29, 6);
      for (const k of [-1, 1]) poly(c, '#4aada454', 6, 7 * k, -6, 24 * k, -22, 28 * k, -18, 13 * k);
      oval(c, '#082c4652', 0, 4, 46, 16);
      oval(c, '#74c9b041', 0, 0, 43, 14);
      oval(c, '#eebd7635', 16, 0, 18, 12);
      oval(c, '#eebd7635', -19, -5, 12, 8);
      oval(c, '#09273b70', 32, -6, 3, 3);
      c.restore();
    }
    c.restore();
  }
  for (let j = 0; j < 12; j++) {
    const x = 56 + j * 74,
      y = 220 + 155 * Math.sin(j * 3.5 + t * 0.2);
    poly(c, '#beffe809', x - 20, 48, x + 10, 48, x + 160, y + 100, x + 80, y + 100);
  }
}
function reeds(c: Pen) {
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i === 1 || i === 2 ? 960 : 0, i >= 2 ? 720 : 0);
    c.rotate((i * Math.PI) / 2);
    for (let k = 0; k < (i % 2 ? 6 : 9); k++) {
      const a = 37 + k * 102;
      c.save();
      c.translate(a, 18);
      for (let j = -2; j <= 2; j++) {
        const x = j * 9;
        poly(c, '#073b34', x - 6, -9, x + 6, -9, x * 2, 20 + Math.sin(k + j) * 12);
        poly(c, j % 2 ? '#e2cc55' : '#8fc743', x - 4, -9, x + 1, -9, x * 2, 18 + Math.sin(k + j) * 11);
      }
      if (k % 3 === 0) {
        for (let j = 0; j < 6; j++)
          oval(
            c,
            '#bf78a3',
            8 * Math.cos((j * Math.PI) / 3),
            8 * Math.sin((j * Math.PI) / 3),
            6,
            10,
            (j * Math.PI) / 3,
          );
        oval(c, cream, 0, 0, 8, 8);
        oval(c, '#ffbd46', 0, 0, 5, 5);
      } else {
        poly(c, ink, -12, -12, -10, -12, -4, 20, -6, 20);
        oval(c, '#773636', -7, 13, 6, 11, -0.25);
        oval(c, '#dda350', -8, 13, 3, 9, -0.25);
      }
      c.restore();
    }
    c.restore();
  }
}
function rapids(c: Pen, t: number) {
  for (const [p, dir] of stream) {
    const w = dir % 2 ? 12 : 13,
      h = dir % 2 ? 13 : 12;
    c.fillStyle = '#1acde85e';
    c.fillRect(x(p) - w, y(p) - h, w * 2, h * 2);
    c.save();
    c.translate(x(p), y(p));
    c.rotate((dir * Math.PI) / 2);
    for (const side of [-1, 1]) {
      c.fillStyle = '#73e9f786';
      c.fillRect(-12, side * 10, 24, 1.5);
      oval(c, '#efffff85', ((t * 29 + p * 11) % 23) - 11, 8 * side, 2, 1);
    }
    poly(c, '#052b51', -8, -9, 0, -9, 10, 0, 0, 9, -8, 9, 0, 0);
    poly(c, '#92effe', -6, -8, -1, -8, 8, 0, -1, 8, -6, 8, 2, 0);
    c.restore();
  }
}
function garden(c: Pen, s: Creek, t: number) {
  const zone = s.pool?.zone ?? 0,
    remaining = s.pool?.ticks ?? cycle;
  for (const [i, p] of pools.entries()) {
    const a = x(p),
      b = y(p),
      live = p === bloom(s),
      next = i === (zone + 1) % pools.length;
    oval(c, live ? '#12968d60' : '#0d29405a', a, b, 46, 43);
    for (let j = 0; j < 12; j++) {
      const angle = j * 0.524 + t * 0.1;
      oval(
        c,
        live ? '#97eed952' : '#67bdc143',
        a + Math.cos(angle) * 36,
        b + Math.sin(angle) * 36,
        9,
        2,
        angle + 1.57,
      );
    }
    if (!live && !next) {
      oval(c, '#12343d', a, b + 3, 13, 9);
      oval(c, '#428c70', a, b, 13, 9);
      poly(c, '#165363', a, b, a + 14, b - 4, a + 14, b + 2);
      continue;
    }
    oval(c, ink, a, b, 22, 22);
    oval(c, live ? '#e55b31' : '#73c9cb', a, b, 20, 20);
    oval(c, '#134458', a, b, 17, 17);
    for (let j = 0; j < 10; j++) {
      const angle = j * 0.628 - Math.PI / 2;
      if (live && j >= Math.ceil((10 * remaining) / cycle)) continue;
      oval(c, live ? cream : '#a0fff4', a + Math.cos(angle) * 19, b + Math.sin(angle) * 19, 4.2, 2.7, angle);
    }
    if (next) continue;
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4;
      oval(c, '#ffb02d', a + Math.cos(angle) * 8, b + Math.sin(angle) * 8, 9, 5, angle);
      oval(c, '#ffed76', a + Math.cos(angle) * 7, b + Math.sin(angle) * 7, 7, 3, angle);
    }
    oval(c, '#ed561c', a, b, 8, 8);
    oval(c, cream, a - 2, b - 2, 4, 4);
    for (const side of [-1, 1]) {
      const dx = a + side * 26,
        dy = b - 18 - 3 * Math.cos(t * 3);
      poly(
        c,
        cream,
        dx - 6,
        dy,
        dx - 1,
        dy - 2,
        dx,
        dy - 10,
        dx + 2,
        dy - 2,
        dx + 6,
        dy,
        dx + 2,
        dy + 1,
        dx,
        dy + 8,
        dx - 1,
        dy + 1,
      );
    }
  }
}
function creek(c: Pen, t: number) {
  wash(c, 0, 720, '#155752', '#227666', '#154447');
  c.fillStyle = '#bb823e';
  c.fillRect(36, 36, 888, 648);
  c.fillStyle = '#ffdda0';
  c.fillRect(40, 40, 880, 640);
  c.fillStyle = '#0f414d';
  c.fillRect(45, 45, 870, 630);
  wash(c, 48, 672, '#186575', '#124458', '#165d67');
  shallows(c, t);
  for (let row = 0; row < rows; row++)
    for (let col = row % 2; col < cols; col += 2) {
      c.fillStyle = '#96ffef0c';
      c.fillRect(bank + cell * col, bank + cell * row, cell, cell);
    }
  c.fillStyle = '#132f4260';
  c.fillRect(48, 48, 864, 9);
  for (let i = 0; i < 84; i++) {
    const px = 63 + ((i * 89 + t * 12) % 830),
      py = 70 + ((i * 281) % 583) + 4 * Math.cos(t * 2 + i);
    oval(c, '#73cfce36', px, py, 8, 1.6);
    oval(c, '#9ad6cc32', px - 9, py + 4, 5, 1.3);
  }
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i === 1 || i === 2 ? 960 : 0, i >= 2 ? 720 : 0);
    c.rotate((i * Math.PI) / 2);
    for (let j = 0; j < (i % 2 ? 18 : 24); j++) {
      const px = 20 + j * 40,
        py = 9 + 12 * Math.cos(j * i + j);
      oval(c, '#0b4442', px, py, 30, 19, -0.5);
      oval(c, j % 3 ? '#358951' : '#61ac50', px, py, 26, 15, -0.5);
      poly(c, '#a7c644', px - 22, py + 12, px + 12, py - 13, px + 2, py + 1);
      if (j % 4 === 1) {
        oval(c, '#ea6742', px + 12, py + 12, 9, 9);
        oval(c, '#ffe073', px + 12, py + 12, 4, 4);
      }
    }
    c.restore();
  }
  reeds(c);
  rapids(c, t);
  for (const p of rocks)
    if (!rocks.has(p - 1) && !rocks.has(p - cols)) {
      c.save();
      c.translate(x(p) + 12, y(p) + 12);
      oval(c, '#8eeadd55', -1, 4, 33 + Math.sin(t * 3 + p) * 2, 24);
      poly(c, ink, -24, -12, -8, -24, 15, -24, 24, -10, 24, 16, 16, 24, -17, 24, -24, 14);
      poly(c, '#749299', -22, -11, -7, -22, 12, -22, 21, -9, 21, 10, 14, 17, -16, 17, -22, 11);
      poly(c, '#b5cab1', -22, -11, -7, -22, 12, -22, 21, -9, -3, -5, -13, 10);
      poly(c, '#9bc844', -22, -11, -7, -23, 13, -23, 18, -14, 6, -15, -1, -9, -8, -14);
      oval(c, '#3e5c70', 10, 5, 6, 4, -0.7);
      oval(c, cream, -14, -16, 4, 3);
      c.restore();
    }
}
function berry(c: Pen, p: number, t: number) {
  const a = x(p),
    b = y(p) + 1.5 * Math.sin(p + t * 4);
  oval(c, '#fff48726', a, b, 15, 15);
  oval(c, ink, a, b + 2, 11, 11);
  oval(c, '#ff642c', a, b, 10, 10);
  oval(c, '#ffca3c', a, b - 2, 9, 8);
  oval(c, '#fffbdc', a - 3, b - 4, 4, 3, -0.4);
  oval(c, '#7bcc47', a + 5, b - 10, 7, 3.5, -0.6);
  if (Math.sin(t * 4 + p) > 0.45)
    poly(
      c,
      cream,
      a - 10,
      b - 16,
      a - 8,
      b - 10,
      a - 3,
      b - 8,
      a - 8,
      b - 7,
      a - 10,
      b - 1,
      a - 11,
      b - 7,
      a - 17,
      b - 8,
      a - 11,
      b - 10,
    );
}
// Follow the committed path, never a prediction of a turn or collision. Quadratic
// corners share a tangent at each midpoint, even through successive opposite bends.
function stroke(r: Snake) {
  const duration = r.dash && r.wait <= dashTicks ? dashTicks : stepTicks;
  const u = r.alive ? 1 - r.wait / duration : 1;
  const path = r.body.map((p) => ({ x: x(p), y: y(p) }));
  const tail = path.at(-1)!,
    before = path.at(-2)!;
  // A legacy path has no previous tip; extend its last tangent for one stroke.
  if (r.tip === undefined) path.push({ x: 2 * tail.x - before.x, y: 2 * tail.y - before.y });
  else if (r.tip !== null) path.push({ x: x(r.tip), y: y(r.tip) });
  const t = u < 0.5 ? u + 0.5 : u - 0.5;
  const behind = (1 - t) ** 2 / 2,
    ahead = t ** 2 / 2;
  return r.body.map((_, j) => {
    const k = u < 0.5 ? j + 1 : j;
    if (r.tip === null && j === r.body.length - 1) return tail;
    const center = path[k],
      back = path[k + 1],
      front = path[k - 1];
    function mix(axis: 'x' | 'y') {
      // No bend beyond the endpoints. A growing tail holds still for this step.
      if (!front || !back || j === r.body.length - 1)
        return path[j + 1][axis] + (path[j][axis] - path[j + 1][axis]) * u;
      return center[axis] + (back[axis] - center[axis]) * behind + (front[axis] - center[axis]) * ahead;
    }
    return { x: mix('x'), y: mix('y') };
  });
}
function swim(c: Pen, r: Snake, i: number, t: number) {
  const [dark, light] = colors[i];
  const body = stroke(r);
  // Overlapping lobes give each link a beveled edge without seams at right angles.
  for (let j = body.length - 1; j >= 0; j--) {
    const { x: a, y: b } = body[j];
    oval(c, ink, a, b + 2, 13, 13);
    if (j) oval(c, ink, (a + body[j - 1].x) / 2, (b + body[j - 1].y) / 2 + 2, 12, 12);
  }
  for (let j = body.length - 1; j > 0; j--) {
    const { x: a, y: b } = body[j];
    const dx = body[j - 1].x - a,
      dy = body[j - 1].y - b;
    oval(c, dark, a + dx * 0.5, b + dy * 0.5, 10.5, 10.5);
    oval(c, light, a + dx * 0.5 - 1, b + dy * 0.5 - 2, 8.5, 7.5);
    oval(c, dark, a, b, 11, 11);
    oval(c, i === 0 && j % 2 ? cream : light, a - 1, b - 2, 10, 8);
    oval(c, i ? '#ffffff70' : dark, a, b - 3, i ? 4 : 3, 3);
    if (r.dash && j % 2 === 0) oval(c, cream, a + dy * 0.54, b - dx * 0.54, 3, 3);
  }
  c.save();
  const [head, neck] = body;
  c.translate(head.x, head.y);
  c.rotate(Math.atan2(head.y - neck.y, head.x - neck.x));
  if (!r.alive) {
    poly(c, '#ff7c4f', -25, -20, -4, -15, 14, -27, 15, -10, 32, 1, 14, 8, 10, 26, -4, 14, -23, 21, -16, 3);
  } else if (Math.sin(t * 7) > 0.15 || r.dash) {
    poly(c, '#ff6855', 11, -2, 24, -2, 30, -7, 28, 0, 30, 7, 24, 2, 11, 2);
  }
  oval(c, ink, 0, 0, 16, 15);
  oval(c, light, 0, 0, 14, 13);
  oval(c, cream, 9, 0, 5, 9);
  for (const side of [-1, 1]) {
    oval(c, ink, 4, side * 8, 7, 7);
    oval(c, 'white', 4, side * 8, 5, 5);
    oval(c, ink, 6, side * 8, 3.5, 3.5);
  }
  if (i === 0) poly(c, cream, -13, -7, -4, 0, -13, 7, -9, 0);
  c.restore();
}
export function paintCreek(c: Pen, s: Creek) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = reduced ? 0 : s.frame / 60;
  creek(c, t);
  garden(c, s, t);
  const prize = bloom(s);
  for (const p of s.fruit) if (p !== prize) berry(c, p, t);
  for (let i = 3; i >= 0; i--) {
    const r = s.snakes[i];
    if (!i || r.alive) swim(c, r, i, t);
  }
}
