import { oval, poly, type Pen } from '../art';
import { islands, size, type Point } from './world';

const tau = 2 * Math.PI;
const pine = '#123f39';

// Stable world-space registration: the pebbles, cuts and paper grain scroll with the river.
function noise(i: number) {
  let n = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function sprig(c: Pen, x: number, y: number, a: number, h: number, light: string, dark: string) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  for (let j = -1; j <= 1; j++) {
    c.rotate(j === -1 ? -0.65 : 0.65);
    const l = j ? h * 0.77 : h;
    oval(c, dark, 0, -l / 2, l * 0.19, l / 2, 0);
    poly(c, light, 0, 0, -l * 0.16, -l * 0.49, 0, -l);
  }
  c.restore();
}

function riverbed(c: Pen, p: Point, w: number, h: number, t: number) {
  const x0 = p.x - w / 2, y0 = p.y - h / 2;
  c.fillStyle = '#135669';
  c.fillRect(x0, y0, w, h);
  // Block-printed bands. Use the same cubic control points on either side of a camera cut.
  for (let j = Math.floor((y0 - 230) / 82); j < (y0 + h + 160) / 82; j++) {
    const y = j * 82, x = j * 41;
    c.beginPath();
    c.moveTo(-600, y);
    for (let k = -1; k < 9; k++) {
      const a = 520 * k;
      c.bezierCurveTo(a + 180, y + Math.sin(x + k) * 160,
        a + 300, y - Math.cos(x + k) * 130, a + 520, y);
    }
    c.lineTo(9 * 520, y + 110);
    for (let k = 8; k >= -1; k--) {
      const a = 520 * k;
      c.bezierCurveTo(a + 300, y + 110 - Math.cos(x + k) * 100,
        a + 180, y + 110 + Math.sin(x + k) * 120, a, y + 110);
    }
    c.fillStyle = ['#309b912c', '#0a384d33', '#39b7a429', '#2a9baf2c'][j & 3];
    c.fill();
  }
  for (let i = Math.floor((x0 - 120) / 150); i < (x0 + w + 120) / 150; i++) {
    for (let j = Math.floor((y0 - 110) / 132); j < (y0 + h + 110) / 132; j++) {
      const id = 13451 + i * 4283 + j * 83;
      const x = (i + noise(id)) * 150, y = (j + noise(id + 1)) * 132;
      const kind = noise(id + 2);
      if (kind < 0.34) {
        // A low-contrast layer of river stones and eelgrass below the surface.
        oval(c, '#062d411f', x, y, 72, 29, -0.36);
        for (let k = 0; k < 11; k++) {
          const a = x + 48 * Math.sin(id + k * 27), b = y - 0.3 * (a - x) + 17 * Math.cos(id + k * 15);
          const r = 15 - k;
          oval(c, '#0a374a59', a + 1, b + 3, r, r * 0.62, k);
          oval(c, k % 2 ? '#70a9a442' : '#829c9545', a, b, r, r * 0.62, k);
          oval(c, '#a1c9b633', a - 2, b - 3, r * 0.45, r * 0.18, k);
        }
        sprig(c, x - 21, y + 12, 0.6, 35, '#428c82', '#155f62');
      } else if (kind < 0.44) {
        for (let k = 0; k < 4; k++) {
          const a = x + 33 * Math.cos(id + k * 5) + Math.sin(t + k) * 5, b = y + 13 * k;
          const wag = 3 * Math.sin(t * 4 + k);
          poly(c, '#07394d73', a - 8, b, a - 21, b - 5 + wag, a - 19, b + 5 + wag);
          oval(c, '#08394e7a', a, b, 13, 4.6, -0.04);
          oval(c, '#8dccbb54', a + 2, b - 2, 8, 1.5);
        }
      }
      for (let k = 0; k < 4; k++) {
        const phase = id + 13 * k, pulse = Math.sin(t * 1.8 + phase);
        const a = x + 66 * Math.sin(phase * 67) + pulse * 4, b = y + 56 * Math.cos(phase * 41);
        oval(c, '#a6efdf35', a, b, 13 + pulse * 7, 1.4);
        oval(c, '#b8eddc42', a + 12, b - 5, 5 + pulse * 3, 1.2);
        if (k === 0) oval(c, '#d6f6d99e', a - 8, b + 5, 5 + pulse * 4, 1.4);
      }
    }
  }
}

function fir(c: Pen, x: number, y: number, h: number, sunny: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(h / 80, h / 80);
  oval(c, '#163d3280', 5, 0, 26, 7, 0.1);
  poly(c, '#542f23', -4, 3, -3, -30, 4, -30, 6, 3);
  poly(c, '#ed9d51', -2, 2, -2, -20, 1, -18, 1, 1);
  for (let j = 0; j < 3; j++) {
    const r = 30 - j * 6, b = -10 - j * 18;
    poly(c, pine, -r, b, 0, b - 39, r, b, 9, b - 5, 11, b, -5, b - 3, -15, b + 1, -13, b - 5);
    poly(c, sunny ? '#52a15a' : '#288462', -r + 4, b - 4, 0, b - 38, r - 6, b - 6, 0, b - 12);
    poly(c, sunny ? '#b3d556' : '#80ba5a', -r + 4, b - 4, 0, b - 38, -4, b - 15, -10, b - 12, -8, b - 17);
  }
  c.restore();
}

function boulder(c: Pen, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  oval(c, '#27453485', 0.1, 0.25, 1.12, 0.66);
  poly(c, '#43564f', -1, 0.3, -0.68, -0.59, 0.2, -0.93, 0.82, -0.52, 1, 0.4, 0.52, 0.71, -0.56, 0.62);
  poly(c, '#94a394', -1, 0.3, -0.68, -0.59, 0.2, -0.93, 0.82, -0.52, 0.5, 0.2, -0.47, 0.52);
  poly(c, '#dee0af', -1, 0.3, -0.68, -0.59, 0.2, -0.93, 0.45, -0.6, -0.41, -0.21);
  c.restore();
}

function mushroom(c: Pen, x: number, y: number, r: number) {
  oval(c, pine, x, y + r, r * 0.85, r * 0.28);
  oval(c, '#fff0bb', x, y + r * 0.45, r * 0.34, r * 0.65);
  oval(c, '#9a4127', x, y, r, r * 0.56);
  oval(c, '#ed6535', x, y - r * 0.26, r, r * 0.61);
  oval(c, '#ffebb6', x - r * 0.4, y - r * 0.45, r * 0.22, r * 0.18);
  oval(c, '#ffebb6', x + r * 0.32, y - r * 0.24, r * 0.14, r * 0.12);
}

function wood(c: Pen, r: number, id: number) {
  const variant = id % 4;
  for (let k = 0; k < 25; k++) {
    const x = Math.sin(k * 74 + id) * r * 0.73, y = Math.cos(k * 30) * r * 0.72;
    oval(c, k % 3 ? '#477c3f' : '#bace63', x, y, 4, 2, -0.4);
  }
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4 + id;
    const x = Math.cos(a) * r * 0.69, y = Math.sin(a) * r * 0.69;
    if (k % 4 === 0) boulder(c, x, y, 9 + k);
    else sprig(c, x, y, a + 1.6, 15 + noise(k + id) * 19, '#c2d75d', '#337747');
  }
  const side = id % 2 ? 1 : -1;
  fir(c, -side * 0.38 * r, 0.14 * r, r * 0.68, true);
  if (variant === 2) boulder(c, 0, 0, r * 0.38);
  else fir(c, 0.04 * r, r * 0.24, r * 0.97, false);
  if (variant === 1) boulder(c, side * r * 0.35, 0.18 * r, r * 0.29);
  else fir(c, side * 0.37 * r, r * 0.37, r * 0.74, true);
  sprig(c, -r * 0.31, r * 0.42, -0.3, r * 0.28, '#a9ca45', pine);
  mushroom(c, -0.1 * r, 0.39 * r, r * 0.13);
  mushroom(c, 0.09 * r, 0.47 * r, r * 0.09);
}

function island(c: Pen, id: number) {
  const { r } = islands[id];
  for (let i = 0; i < 18; i++) {
    const a = id + i * 2.4, x = Math.cos(a) * (r + 29), y = Math.sin(a) * (r + 29);
    oval(c, '#0c3b4b66', x, y + 4, 12, 8, a);
    if (i % 3) oval(c, '#648e8673', x, y, 11, 7, a);
    else {
      c.fillStyle = '#4d9c68';
      c.beginPath();
      c.moveTo(x, y);
      c.ellipse(x, y, 15, 12, a, 0.28, tau - 0.28);
      c.fill();
      oval(c, '#97c65f', x - 4, y - 4, 6, 2, -0.4);
    }
  }
  // Solid contour is exactly the physics circle. Clip *all* opaque canopy to its inside.
  oval(c, '#082e3e87', 2, 6, r + 4, r + 4);
  oval(c, pine, 0, 0, r + 1, r + 1);
  oval(c, '#fff0b2', 0, 0, r - 2, r - 2);
  oval(c, '#b97743', 0, 0, r - 6, r - 6);
  oval(c, '#edba67', 0, -3, r - 9, r - 9);
  c.save();
  c.beginPath();
  c.arc(0, 0, r - 7, 0, tau);
  c.clip();
  oval(c, '#81ad48', 0, -3, r - 19, r - 19);
  for (let i = 0; i < r / 2; i++) {
    const a = i * 2.4, x = (r - 25) * Math.cos(a), y = (r - 25) * Math.sin(a);
    oval(c, i % 3 ? '#81ad48' : '#a0bd4d', x, y, 10 + 6 * Math.sin(i + id), 18, a);
    oval(c, '#92582b', x + 14 * Math.cos(a), y + 14 * Math.sin(a), 1.5, 3, a);
  }
  wood(c, r - 14, id);
  c.restore();
}

// Only rasterize static print plates, on demand. Keep the cache bounded even after a long run.
const plates = new Map<number, HTMLCanvasElement>();
function plate(c: Pen, id: number, x: number, y: number, half: number) {
  const draw = (pen: Pen) => id < islands.length ? island(pen, id) : wood(pen, 96, id);
  if (!c.canvas?.ownerDocument) {
    c.save();
    c.translate(x, y);
    draw(c);
    c.restore();
    return;
  }
  let tile = plates.get(id);
  if (!tile) {
    tile = c.canvas.ownerDocument.createElement('canvas');
    tile.width = tile.height = half * 4;
    const pen = tile.getContext('2d')!;
    pen.setTransform(2, 0, 0, 2, half * 2, half * 2);
    pen.lineJoin = 'round';
    draw(pen);
    if (plates.size >= 10) plates.delete(plates.keys().next().value!);
    plates.set(id, tile);
  }
  c.drawImage(tile, x - half, y - half, half * 2, half * 2);
}

function banks(c: Pen, p: Point, w: number, h: number) {
  const x0 = p.x - w / 2, y0 = p.y - h / 2;
  if (Math.min(x0, y0, size - x0 - w, size - y0 - h) > 28) return;
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.rect(0, 0, size, size);
  c.clip('evenodd');
  c.fillStyle = '#639049';
  c.fillRect(x0, y0, w, h);
  for (let i = Math.floor((x0 - 110) / 144); i < (x0 + w + 110) / 144; i++) {
    for (let j = Math.floor((y0 - 110) / 120); j < (y0 + h + 110) / 120; j++) {
      const x = i * 144 + 72 * (j & 1), y = j * 120;
      if (Math.min(x, y, size - x, size - y) > 110) continue;
      const id = islands.length + ((i + j * 3) & 3);
      plate(c, id, x, y, 112);
    }
  }
  c.restore();
  c.strokeStyle = '#ff70452b';
  c.lineWidth = 50;
  c.strokeRect(0, 0, size, size);
  c.strokeStyle = pine;
  c.lineWidth = 22;
  c.strokeRect(-8, -8, size + 16, size + 16);
  c.strokeStyle = '#fff0ba';
  c.lineWidth = 16;
  c.strokeRect(-8, -8, size + 16, size + 16);
  c.setLineDash([16, 12]);
  c.strokeStyle = '#d6492e';
  c.strokeRect(-8, -8, size + 16, size + 16);
  c.setLineDash([]);
}

export function river(c: Pen, p: Point, w: number, h: number, t: number) {
  riverbed(c, p, w, h, t);
  banks(c, p, w, h);
  islands.forEach(({ x, y, r }, id) => {
    if (Math.abs(p.x - x) > w / 2 + r + 60 || Math.abs(p.y - y) > h / 2 + r + 60) return;
    oval(c, '#52cdb031', x, y, r + 44, r + 44);
    oval(c, '#8cdba62e', x, y, r + 21, r + 21);
    c.strokeStyle = '#a3ead889';
    c.lineWidth = 2;
    for (let k = 0; k < 9; k++) {
      const a = id + k * tau / 9 + 0.05 * Math.sin(t);
      c.beginPath();
      c.arc(x, y, r + 11 + 3 * Math.sin(k + t * 2), a, a + 0.36);
      c.stroke();
    }
    plate(c, id, x, y, r + 48);
  });
}
