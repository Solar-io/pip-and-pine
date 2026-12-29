import type { Bleed } from '../../contract';
import { kings, powers, words, type Drop } from './depth';
import { oval, poly, type Pen } from '../art';
import { river } from './river';
import { cry, swimmers, swatch } from './swimmers';
import { bloom, bloomRadius, islands, names, order, rank, season, size, type Arena, type Seed } from './world';

const tau = 2 * Math.PI;
const ink = '#133d38';
const paper = '#fff3cf';
const gold = '#ffc45e';

function flower(c: Pen, x: number, y: number, r: number, a: number) {
  for (let j = 0; j < 7; j++) {
    const b = a + j * tau / 7;
    oval(c, j % 2 ? '#ff95a1' : '#ffced1', x + Math.cos(b) * r * 0.6, y + Math.sin(b) * r * 0.6,
      r * 0.48, r * 0.26, b);
  }
  oval(c, '#ffb443', x, y, r * 0.36, r * 0.36);
}

function harvest(c: Pen, s: Arena, t: number) {
  const { x, y } = bloom(s);
  const r = bloomRadius;
  oval(c, '#85e86823', x, y, r, r);
  oval(c, '#77ffd326', x, y, r * 0.88, r * 0.88);
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.strokeStyle = '#fff6ab9e';
  c.lineWidth = 2;
  c.stroke();
  for (let k = 0; k < 48; k++) {
    const a = k * tau / 48 + t * 0.032;
    const d = r - 9 + Math.sin(5 * a + t) * 4;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (k % 8 === 0) flower(c, px, py, 12, a + t * 0.2);
    else oval(c, '#d6f49bbd', px, py, 3, 8, a + 0.4);
  }
  // Small flower seal: the inner line unwinds until this cove moves.
  flower(c, x, y, 32, t * 0.12);
  oval(c, ink, x, y, 22, 22);
  c.beginPath();
  c.arc(x, y, 20, -tau / 4, tau * (0.75 - (s.tick % season) / season));
  c.strokeStyle = gold;
  c.lineWidth = 3;
  c.stroke();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 20px system-ui, sans-serif';
  c.fillStyle = paper;
  c.fillText('2×', x, y);
}

function seed(c: Pen, f: Seed, t: number) {
  const phase = f.x * 3 + f.y * 5;
  const wave = Math.sin(3 * t + phase);
  const x = f.x, y = f.y + 1.3 * wave;
  const rich = f.value > 1, r = rich ? 10 : 8;
  oval(c, '#ffeb7d29', x, y, r + 7 + wave * 2, r + 7 + wave * 2);
  oval(c, '#072c3c92', x, y + 4, r + 2, r);
  oval(c, '#ffed94', x, y, r + 0.7, r + 0.7);
  oval(c, rich ? '#de394c' : '#e9601f', x, y + 0.6, r - 0.4, r - 0.6);
  oval(c, rich ? '#ff9390' : '#ffc724', x - 0.7, y - 1.3, r - 1.1, r - 2.1);
  oval(c, '#fffdeb', x - 2.5, y - 3, r * 0.46, r * 0.3, -0.6);
  oval(c, '#b9ed54', x + 4, y - r - 1, 6, 2.8, -0.62 + wave * 0.12);
  if (rich) oval(c, '#e3f671', x - 3, y - r - 2, 5, 2.5, 0.7);
}

function tag(c: Pen, x: number, y: number, w: number, h: number, fill: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, 10);
  c.fillStyle = fill;
  c.fill();
}

function standings(c: Pen, s: Arena, rows: number) {
  const sorted = order(s);
  const ids = sorted.slice(0, rows);
  if (!ids.includes(0)) ids[rows - 1] = 0;
  tag(c, 0, 3, 166, rows * 25 + 9, '#092c34aa');
  tag(c, 0, 0, 166, rows * 25 + 9, paper);
  c.font = '800 17px system-ui, sans-serif';
  ids.forEach((id, j) => {
    const y = 17 + j * 25;
    const length = s.swimmers[id].length;
    const place = id ? sorted.findIndex(i => s.swimmers[i].length === length) + 1 : rank(s);
    if (!id) tag(c, 4, y - 12.5, 158, 25, ink);
    c.fillStyle = id ? ink : paper;
    c.textAlign = 'right';
    c.fillText(String(place), 27, y);
    c.fillText(String(length), 155, y, 42);
    oval(c, ink, 40, y, 7, 7);
    oval(c, swatch(s, id), 40, y, 5.5, 5.5);
    c.fillStyle = id ? ink : '#d2ff75';
    c.textAlign = 'left';
    c.fillText(id ? names[id] : 'YOU', 51, y, 64);
  });
}

function heart(c: Pen, x: number, alive: boolean) {
  c.beginPath();
  c.moveTo(x, 32);
  c.bezierCurveTo(x - 26, 16, x - 7, 4, x, 14);
  c.bezierCurveTo(x + 7, 4, x + 26, 16, x, 32);
  c.fillStyle = alive ? '#ff745a' : ink;
  c.fill();
  c.strokeStyle = alive ? paper : '#8ab3a0';
  c.lineWidth = 1.8;
  c.stroke();
  if (alive) oval(c, '#ffe6b3', x - 6, 15, 3, 1.8, -0.56);
}

function crown(c: Pen, s: Arena) {
  const won = s.lead >= 600;
  tag(c, 0, 0, 112, 84, ink);
  poly(c, gold, 10, 13, 18, 20, 23, 9, 29, 20, 37, 13, 34, 28, 13, 28);
  c.fillStyle = gold;
  c.fillRect(13, 30, 21, 3);
  oval(c, '#d94d2f', 23, 23, 2.6, 3);
  heart(c, 58, s.lives > 0);
  heart(c, 89, s.lives > 1);
  c.textAlign = 'center';
  c.fillStyle = paper;
  c.font = '800 17px system-ui, sans-serif';
  const label = won ? 'Crowned' : s.lead ? `1st · ${Math.floor(s.lead / 60)}/10s` : 'Lead 10s';
  c.fillText(label, 56, 51, 100);
  if (won) {
    c.fillStyle = gold;
    c.font = '800 15px system-ui, sans-serif';
    c.fillText(s.lives ? 'Keep going' : 'Run over', 56, 70, 96);
  } else {
    tag(c, 10, 66, 92, 8, '#092721');
    if (s.lead > 0) tag(c, 10, 66, 92 * s.lead / 600, 8, '#d78920');
  }
}

// Each power-up has its own colour, picture and word.
function token(c: Pen, f: Drop, t: number) {
  const { name, color } = powers[f.kind];
  const y = f.y + 3 * Math.sin(3 * t + f.x);
  oval(c, `${color}45`, f.x, y, 34, 34);
  oval(c, ink, f.x, y, 25, 25);
  oval(c, color, f.x, y, 21, 21);
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.beginPath();
  if (f.kind === 0) {
    c.arc(f.x, y, 12, 0, tau);
    c.stroke();
    oval(c, '#ffffff', f.x - 5, y - 5, 4, 3);
  } else if (f.kind === 1) {
    c.arc(f.x, y - 1, 10, 0, Math.PI);
    c.moveTo(f.x - 10, y - 1);
    c.lineTo(f.x - 10, y - 12);
    c.moveTo(f.x + 10, y - 1);
    c.lineTo(f.x + 10, y - 12);
    c.stroke();
  } else if (f.kind === 2) {
    poly(c, ink, f.x + 3, y - 16, f.x - 10, y + 3, f.x - 1, y + 3, f.x - 4, y + 16, f.x + 10, y - 4, f.x + 1, y - 4);
  } else {
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI) / 3;
      c.moveTo(f.x - 13 * Math.cos(a), y - 13 * Math.sin(a));
      c.lineTo(f.x + 13 * Math.cos(a), y + 13 * Math.sin(a));
    }
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 17px system-ui, sans-serif';
  c.lineWidth = 5;
  c.strokeStyle = ink;
  c.strokeText(name, f.x, y + 38);
  c.fillStyle = paper;
  c.fillText(name, f.x, y + 38);
}

// News in plain words, then the power-ups still running.
function notices(c: Pen, s: Arena, w: number, top: number) {
  const d = s.depth;
  if (!d) return top;
  c.textAlign = 'center';
  let y = top;
  const news = words(d.note.id);
  if (news) {
    const wide = Math.min(560, w - 24);
    c.font = '700 17px system-ui, sans-serif';
    const lines: string[] = [];
    for (const word of news[1].split(' ')) {
      const last = lines.length - 1;
      if (last >= 0 && c.measureText(`${lines[last]} ${word}`).width <= wide - 24) lines[last] += ` ${word}`;
      else lines.push(word);
    }
    const tall = 34 + lines.length * 21;
    tag(c, (w - wide) / 2, y, wide, tall, '#092c34e8');
    c.fillStyle = gold;
    c.font = '900 20px system-ui, sans-serif';
    c.fillText(news[0], w / 2, y + 18, wide - 20);
    c.fillStyle = paper;
    c.font = '700 17px system-ui, sans-serif';
    lines.forEach((line, j) => c.fillText(line, w / 2, y + 40 + j * 21, wide - 20));
    y += tall + 6;
  }
  const running = powers.map((p, i) => ({ ...p, left: d.buffs[i] })).filter((p) => p.left);
  running.forEach((p, i) => {
    const x = w / 2 + (i - (running.length - 1) / 2) * 118;
    tag(c, x - 56, y, 112, 28, p.color);
    c.fillStyle = ink;
    c.font = '900 15px system-ui, sans-serif';
    c.fillText(`${p.name} ${Math.ceil(p.left / 60)}s`, x, y + 14, 104);
  });
  return running.length ? y + 28 : y;
}

// Where the hunt is when the king is out of sight.
function pointer(c: Pen, s: Arena, w: number, h: number, card: { x: number; y: number }) {
  const k = s.depth?.king;
  if (!k) return;
  const p = s.swimmers[0];
  const dx = k.body.x - p.x, dy = k.body.y - p.y;
  if (Math.abs(dx) < w / 2 && Math.abs(dy) < h / 2) return;
  const edge = Math.min((w / 2 - 34) / Math.abs(dx || 1), (h / 2 - 96) / Math.abs(dy || 1));
  const x = w / 2 + dx * edge;
  let y = h / 2 + dy * edge;
  // Never over the standings: slide down beneath them.
  if (x < card.x + 28 && y < card.y + 28) y = card.y + 28;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(dy, dx));
  poly(c, ink, 24, 0, -12, -20, -5, 0, -12, 20);
  poly(c, gold, 18, 0, -7, -13, -1, 0, -7, 13);
  c.restore();
}

function map(c: Pen, s: Arena) {
  const scale = 100 / size;
  tag(c, -4, -4, 108, 108, paper);
  tag(c, -1, -1, 102, 102, '#114858');
  for (const { x, y, r } of islands) oval(c, '#aac27a', x * scale, y * scale, r * scale, r * scale);
  const b = bloom(s);
  flower(c, b.x * scale, b.y * scale, 9, 0);
  for (let i = 1; i < s.swimmers.length; i++) {
    const r = s.swimmers[i];
    oval(c, '#ff8f78', r.x * scale, r.y * scale, 1.8, 1.8);
  }
  for (const f of s.depth?.drops ?? []) {
    oval(c, ink, f.x * scale, f.y * scale, 3.6, 3.6);
    oval(c, powers[f.kind].color, f.x * scale, f.y * scale, 2.6, 2.6);
  }
  const k = s.depth?.king;
  if (k) {
    const x = k.body.x * scale, y = k.body.y * scale;
    oval(c, ink, x, y, 6, 6);
    poly(c, gold, x - 5, y + 3, x - 5, y - 4, x - 2, y - 1, x, y - 5, x + 2, y - 1, x + 5, y - 4, x + 5, y + 3);
  }
  const p = s.swimmers[0];
  c.translate(p.x * scale, p.y * scale);
  c.rotate(p.angle);
  oval(c, ink, 0, 0, 6.7, 6.7);
  poly(c, '#ffffff', 8, 0, -5, 5.6, -3, 0, -5, -5.6);
}

function hud(c: Pen, s: Arena, w: number, h: number) {
  c.save();
  // On tall phones drop the map below Pause instead of shrinking the lettering.
  const narrow = w < 690;
  const scale = narrow ? Math.min(1.3, (w - 110) / 314) : h < 620 ? 1.17 : 1.04;
  c.scale(scale, scale);
  c.textBaseline = 'middle';
  c.translate(12, 12);
  const rows = h < 620 ? 3 : 4;
  standings(c, s, rows);
  c.translate(narrow ? 176 : Math.min(w / scale / 2 - 68, (w - 110) / scale - 256), 0);
  crown(c, s);
  c.restore();
  c.save();
  const mapScale = narrow ? 1 : scale;
  c.translate(w - (narrow ? 0 : 110) - 120 * mapScale, narrow ? 96 : 16 * scale);
  c.scale(mapScale, mapScale);
  map(c, s);
  c.restore();
  pointer(c, s, w, h, { x: (12 + 166) * scale, y: (12 + rows * 25 + 9) * scale });
  cry(c, s, w, h, notices(c, s, w, narrow ? 216 : 140));
}

export function paintArena(ctx: CanvasRenderingContext2D, s: Arena, bleed: Bleed = { side: 0, top: 0, bottom: 0 }): void {
  // The swimmer sits in the middle of the clear glass; the river runs on past it.
  const { side, top, bottom } = bleed;
  const clear = ctx.canvas?.width / 2 - 2 * side || 960, tall = ctx.canvas?.height / 2 - top - bottom || 720;
  const w = clear + 2 * side, h = tall + 2 * Math.max(top, bottom);
  const player = s.swimmers[0];
  const t = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 0 : s.tick / 60;
  ctx.save();
  ctx.save();
  ctx.translate(w / 2 - player.x, tall / 2 - player.y);
  river(ctx, player, w, h, t);
  const b = bloom(s);
  if (Math.abs(b.x - player.x) < w / 2 + 200 && Math.abs(b.y - player.y) < h / 2 + 200)
    harvest(ctx, s, t);
  for (const f of s.food) {
    if (Math.abs(f.x - player.x) < w / 2 + 22 && Math.abs(f.y - player.y) < h / 2 + 22)
      seed(ctx, f, t);
  }
  for (const f of s.depth?.drops ?? []) token(ctx, f, t);
  swimmers(ctx, s, w, h, t, clear < 720 || tall < 620 ? 19 : 16);
  ctx.restore();
  ctx.translate(side, 0);
  hud(ctx, s, clear, tall);
  ctx.restore();
}
