// Reads the world and asks the art for each thing in it. Changes nothing.
import { TILE, type View } from '../art';
import { cellAt, edgesAt } from '../tiles';
import type { Boss } from './boss';
import type { GunActor, GunArt, GunKind, GunTile } from './contract';
import { crew, lead, riding, type Hero, type World } from './world';

const actor = (kind: GunKind, b: { x: number; y: number; w: number; h: number }, pose: string, extra: Partial<GunActor> = {}): GunActor => ({
  kind,
  x: b.x,
  y: b.y,
  w: b.w,
  h: b.h,
  face: 1,
  pose,
  vx: 0,
  vy: 0,
  ...extra,
});

function warning(ctx: CanvasRenderingContext2D, x: number, from: number, to: number) {
  ctx.save();
  ctx.strokeStyle = '#ffe27acc';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x, from);
  ctx.lineTo(x, to);
  ctx.stroke();
  ctx.restore();
}

// The line itself, and a board before each thing on it that says what to do.
function rails(ctx: CanvasRenderingContext2D, art: GunArt, w: World, view: View) {
  const track = w.grid.rows - 3;
  const from = Math.max(0, Math.floor(view.x / TILE) - 1),
    to = Math.min(w.map.arena.col, Math.floor((view.x + view.w) / TILE) + 1);
  for (let col = from; col <= to; col++) {
    if (!cellAt(w.grid, col, track)) continue;
    const x = col * TILE,
      y = track * TILE;
    ctx.fillStyle = '#3b1c26';
    ctx.fillRect(x + 4, y - 3, 8, 6);
    ctx.fillRect(x + 20, y - 3, 8, 6);
    ctx.fillRect(x, y - 7, TILE, 5);
    ctx.fillStyle = '#c3cfc9';
    ctx.fillRect(x, y - 6, TILE, 2.4);
  }
  const sign = (at: number, pose: 'jump' | 'duck') => {
    const x = at - TILE * 3.5;
    if (x > view.x - TILE && x < view.x + view.w) art.actor(ctx, actor('sign', { x, y: track * TILE - 58, w: 24, h: 58 }, pose), view.t);
  };
  for (const thing of w.map.hazards) sign(thing.x, thing.kind === 'beam' ? 'duck' : 'jump');
  for (let col = from; col <= to + 4; col++) if (!cellAt(w.grid, col, track) && cellAt(w.grid, col - 1, track) && col < w.map.arena.col) sign(col * TILE, 'jump');
}

function drawBoss(ctx: CanvasRenderingContext2D, art: GunArt, b: Boss, t: number) {
  const hook = b.parts.find((p) => p.role === 'hook');
  if (hook) {
    ctx.fillStyle = '#1c1c22';
    ctx.fillRect(hook.x + hook.w / 2 - 2, b.floor - 288, 4, hook.y - b.floor + 288);
    ctx.fillRect(hook.x, b.floor - 292, b.x + 20 - hook.x, 8);
    if (b.state === 'warn' && b.attack === 'drop') warning(ctx, hook.x + hook.w / 2, hook.y + hook.h, b.floor);
  }
  const mood = b.state === 'dead' ? 'dead' : b.state === 'warn' ? 'warn' : b.state === 'attack' ? 'attack' : 'idle';
  for (const p of b.parts) {
    if (p.max > 0 && p.hp <= 0 && p.role !== 'weak') continue;
    const pose = p.role === 'weak' ? (p.open ? 'open' : 'shut') : p.flash > 0 ? 'hurt' : mood;
    art.actor(ctx, actor(p.kind, p, pose, { face: -1, flash: p.flash > 0, ...(p.role === 'gun' && { aim: p.aim, firing: b.attack === 'volley' && b.state === 'attack' }) }), t);
  }
}

const kinds = ['juniper', 'rowan'] as const;

function ranger(ctx: CanvasRenderingContext2D, art: GunArt, w: World, h: Hero, seat: number, view: View) {
  const cart = riding(w);
  const pose = w.status === 'dead' || h.inv > 1.35 ? 'hurt' : h.duck ? 'duck' : !h.ground ? (cart ? 'jump' : h.vx ? 'flip' : 'jump') : cart ? 'idle' : h.vx ? 'run' : 'idle';
  art.actor(ctx, actor(kinds[seat], h, pose, { face: h.face, vx: h.vx, vy: h.vy, aim: h.aim, firing: h.firing > 0, flash: h.inv > 0 }), view.t);
  if (cart) art.actor(ctx, actor('cart', { x: h.x - 5, y: h.y + h.h - 22, w: 34, h: 22 }, h.ground ? 'roll' : 'air', { vx: h.vx }), view.t);
}

// A fallen partner waits in a bubble beside the one still standing, counting down.
function bubbles(ctx: CanvasRenderingContext2D, art: GunArt, w: World, view: View) {
  if (!w.mate) return;
  const up = lead(w);
  for (const [seat, h] of crew(w).entries()) {
    if (h.down <= 0) continue;
    const x = Math.max(view.x + 20, up.x - 26),
      y = up.y - 24 + Math.sin(view.t * 3) * 3;
    ctx.save();
    ctx.fillStyle = seat ? '#2f6db8cc' : '#1f7d66cc';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // In a great machine's arena the long wait does not run: asleep until it is over.
    ctx.fillText(w.locked && h.down > 3 ? 'z' : String(Math.ceil(h.down)), x, y + 1);
    ctx.restore();
  }
}

export function drawWorld(ctx: CanvasRenderingContext2D, art: GunArt, w: World, view: View) {
  const { theme, rows } = w.stage;
  const wide = w.grid.cols;
  // The far country runs past while the cars are moving.
  art.backdrop(ctx, theme, { ...view, x: view.x + w.ridden }, rows * TILE);

  const shake = new Set(w.cracking.map((c) => c.at));
  for (let row = Math.floor(view.y / TILE); row <= Math.floor((view.y + view.h) / TILE); row++) {
    if (row < 0) continue;
    for (let col = Math.floor(view.x / TILE); col <= Math.floor((view.x + view.w) / TILE); col++) {
      // The country carries on past the edges of the map.
      const c = Math.max(0, Math.min(wide - 1, col)),
        r = Math.min(rows - 1, row);
      const kind = cellAt(w.grid, c, r);
      if (!kind) continue;
      const jolt = shake.has(r * wide + c) ? Math.sin(w.t * 70 + col) * 2.5 : 0;
      art.tile(ctx, theme, kind as GunTile, col * TILE, row * TILE + jolt, edgesAt(w.grid, c, row), view.t);
    }
  }

  if (w.stage.ride) {
    rails(ctx, art, w, view);
    for (const thing of w.map.hazards)
      if (thing.x < view.x + view.w + 32 && thing.x + thing.w > view.x - 32) art.actor(ctx, actor(thing.kind, thing, 'idle'), view.t);
  }

  for (const g of w.girders) {
    if (g.wait > 0) {
      if (Math.floor(g.wait * 10) % 2) art.actor(ctx, actor('enemyshot', { x: view.x + view.w - 26, y: g.y + 6, w: 18, h: 18 }, 'bolt', { vx: -1, flash: false }), view.t);
      continue;
    }
    for (let x = 0; x < g.w; x += TILE) art.tile(ctx, theme, 'block', g.x + x, g.y, { up: false, down: false, left: x > 0, right: x + TILE < g.w }, view.t);
  }

  if (w.boss) drawBoss(ctx, art, w.boss, view.t);

  for (const f of w.foes) {
    if (f.kind === 'wave' || (f.kind === 'handcar' && !f.awake) || f.x > view.x + view.w + 64 || f.x + f.w < view.x - 64) continue;
    const pose =
      f.kind === 'scuttler' || f.kind === 'handcar' ? 'run' : f.kind === 'trooper' ? (f.state === 'aim' ? 'aim' : 'walk') : f.kind === 'hopper' ? (f.ground ? 'idle' : 'jump') : f.state === 'aim' ? 'warn' : 'idle';
    const aimed = f.kind === 'trooper' || f.kind === 'turret';
    art.actor(ctx, actor(f.kind, f, pose, { face: f.face, vx: f.vx, vy: f.vy, flash: f.flash > 0, ...(aimed && { aim: f.aim }) }), view.t);
  }
  for (const p of w.pickups) art.actor(ctx, actor('pickup', p, p.weapon, { vy: p.vy }), view.t);

  if (w.status !== 'dead') for (const [seat, h] of crew(w).entries()) if (h.down <= 0) ranger(ctx, art, w, h, seat, view);
  if (w.status !== 'dead') bubbles(ctx, art, w, view);

  for (const s of w.shots) art.actor(ctx, actor('shot', s, s.kind, { vx: s.vx, vy: s.vy }), view.t);
  for (const o of w.orbs) {
    if (o.wait > 0) {
      // Falling things show where they will fall before they do.
      if (o.pose === 'bolt' && !o.vx) warning(ctx, o.x + o.w / 2, Math.max(view.y, o.y), Math.min(view.y + view.h, w.boss ? w.boss.floor : lead(w).y + lead(w).h));
      if (Math.floor(o.wait * 12) % 2) continue;
    }
    art.actor(ctx, actor('enemyshot', { x: o.x, y: Math.max(view.y + 4, o.y), w: o.w, h: o.h }, o.pose, { vx: o.vx, vy: o.vy }), view.t);
  }
  for (const b of w.blasts) art.actor(ctx, actor('blast', b, b.big ? 'big' : 'small', { age: Math.min(1, b.t) }), view.t);
}
