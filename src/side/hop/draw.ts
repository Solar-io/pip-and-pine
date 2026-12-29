// Turns a world into calls on the art contract. Only what the camera sees is drawn.
import { TILE, type Actor, type ActorKind, type SideArt, type View } from '../art';
import { cellAt, edgesAt } from '../tiles';
import { perched } from './heron';
import { BOSS_HP, phase, spouting, type World } from './world';

export function heroKind(w: World): ActorKind {
  const power = w.hero.power;
  return power === 'small' ? 'tansy' : power === 'big' ? 'tansy-big' : power === 'ember' ? 'tansy-ember' : 'tansy-glide';
}
export function heroPose(w: World) {
  const h = w.hero;
  if (w.status === 'dead') return 'hurt';
  if (h.swim) return 'swim';
  if (!h.ground) return h.vy < 0 ? 'jump' : h.glide > 0 || h.flight > 0 ? 'glide' : 'fall';
  const speed = Math.abs(h.vx);
  return speed > 180 ? 'run' : speed > 12 ? 'walk' : 'idle';
}
// Old Grumblemoss: idle, walk, paw, run, jump, stunned, hurt, and thorn while his back is up.
export function boarPose(w: World) {
  const b = w.boss!;
  if (b.state === 'dead') return 'hurt';
  if (b.kind === 'heron') {
    if (b.state === 'perch') return perched(w.scenes[0], b) ? 'perch' : 'fly';
    return b.state === 'sleep' || b.state === 'rest' ? 'idle' : b.state === 'stunned' ? 'stuck' : b.state;
  }
  if (phase(b) === 2 && (b.state === 'walk' || b.state === 'rest')) return 'thorn';
  return b.state === 'sleep' ? 'idle' : b.state === 'rest' ? 'idle' : b.state;
}

export function drawWorld(ctx: CanvasRenderingContext2D, art: SideArt, w: World, view: View) {
  const scene = w.scenes[w.at];
  const grid = scene.grid;
  const theme = w.level.theme;
  art.backdrop(ctx, theme, view, grid.rows * TILE);
  const first = Math.max(0, Math.floor(view.x / TILE) - 1),
    last = Math.min(grid.cols - 1, Math.ceil((view.x + view.w) / TILE));
  const top = Math.max(0, Math.floor(view.y / TILE) - 1),
    bottom = Math.ceil((view.y + view.h) / TILE);
  for (let row = top; row <= bottom; row++)
    for (let col = first; col <= last; col++) {
      // Earth and water carry on below the last row, under the thumbs.
      let kind = cellAt(grid, col, Math.min(row, grid.rows - 1));
      if (row >= grid.rows && kind !== 'ground' && kind !== 'water') kind = kind === 'block' ? 'block' : '';
      if (!kind) continue;
      const bump = w.bumps.find((b) => b.col === col && b.row === row);
      const lift = bump ? Math.sin((1 - bump.t / 0.18) * Math.PI) * 8 : 0;
      const edges = edgesAt(grid, col, row);
      if (kind === 'water') edges.up = cellAt(grid, col, row - 1) === 'water';
      art.tile(ctx, theme, kind, col * TILE, row * TILE - lift, edges, view.t);
    }
  const actor = (kind: ActorKind, box: { x: number; y: number; w: number; h: number }, more: Partial<Actor> = {}) => {
    if (box.x > view.x + view.w + 40 || box.x + box.w < view.x - 40) return;
    art.actor(ctx, { kind, x: box.x, y: box.y, w: box.w, h: box.h, face: 1, pose: 'idle', vx: 0, vy: 0, ...more }, view.t);
  };
  for (const p of scene.posts) actor('post', p, { pose: p.lit ? 'lit' : 'idle' });
  const boss = w.boss;
  for (const g of scene.goals) actor('goal', g, { pose: g.secret ? 'secret' : 'idle' });
  for (const s of scene.springs) actor('spring', s, { pose: s.squash > 0 ? 'squashed' : 'idle' });
  for (const l of scene.lifts) actor('lift', l);
  for (const p of scene.spouts) actor('spout', { x: p.x, y: p.y - 4 * TILE, w: p.w, h: 4 * TILE }, { pose: spouting(p, w.t) });
  for (const p of scene.planks) actor('plank', p, { pose: p.gone > 0 ? 'gone' : p.t > 0 ? 'shaking' : 'idle' });
  for (const i of scene.items) actor(i.kind, i);
  for (const f of scene.foes)
    if (f.h > 0)
      actor(f.kind, f, {
        face: f.face,
        vx: f.vx,
        vy: f.vy,
        pose:
          f.kind === 'gannet'
            ? f.state
            : f.state === 'shell' || f.state === 'slide'
              ? 'shell'
              : f.state === 'bite'
                ? 'bite'
                : f.ground || f.kind === 'crow' || f.kind === 'jelly'
                  ? 'walk'
                  : 'jump',
      });
  for (const s of w.shots) actor('spark', s, { vx: s.vx, vy: s.vy });
  if (boss && w.at === 0)
    actor(boss.kind, boss, { face: boss.face, pose: boarPose(w), vx: boss.vx, vy: boss.vy, flash: boss.state === 'hurt' && Math.floor(view.t * 12) % 2 === 0 });
  const h = w.hero;
  actor(heroKind(w), h, { face: h.face, vx: h.vx, vy: h.vy, pose: heroPose(w), flash: h.inv > 0 && Math.floor(view.t * 12) % 2 === 0 });
  if (h.shield) actor('bubble', h);
  for (const f of w.fx) actor(f.kind === 'feather' ? 'feather' : 'poof', f, { pose: f.kind === 'wave' ? 'wave' : 'idle', vx: f.vx, face: f.vx < 0 ? -1 : 1 });
  if (h.power === 'glide' && (h.meter > 0.02 || h.flight > 0)) {
    ctx.fillStyle = '#153e35';
    ctx.fillRect(h.x - 5, h.y - 12, 34, 7);
    ctx.fillStyle = h.meter >= 1 || h.flight > 0 ? '#ffc45e' : '#faf5e9';
    ctx.fillRect(h.x - 3, h.y - 10, 30 * Math.min(1, h.meter), 3);
  }
  if (w.level.scroll && w.at === 0) {
    // The storm's edge.
    ctx.fillStyle = 'rgba(40, 52, 82, .5)';
    ctx.fillRect(view.x, view.y, Math.max(0, w.scroll - view.x) + 10, view.h);
  }
  // The heron off to one side: an arrow at that edge, level with him.
  if (boss?.kind === 'heron' && boss.state !== 'sleep' && boss.state !== 'dead' && w.at === 0) {
    const x = boss.x + boss.w / 2;
    if (x < view.x || x > view.x + view.w) {
      const way = x < view.x ? -1 : 1;
      const tip = way < 0 ? view.x + 6 : view.x + view.w - 6;
      const y = Math.max(view.y + view.h * 0.18, Math.min(view.y + view.h * 0.6, boss.y + boss.h / 2));
      ctx.beginPath();
      ctx.moveTo(tip, y);
      ctx.lineTo(tip - way * 22, y - 16);
      ctx.lineTo(tip - way * 22, y + 16);
      ctx.closePath();
      ctx.fillStyle = '#f36533';
      ctx.strokeStyle = '#faf5e9';
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
    }
  }
  if (boss && boss.state !== 'sleep' && w.at === 0) {
    const width = BOSS_HP * 16;
    ctx.fillStyle = '#153e35';
    ctx.fillRect(boss.x + boss.w / 2 - width / 2 - 2, boss.y - 18, width + 4, 10);
    for (let i = 0; i < BOSS_HP; i++) {
      ctx.fillStyle = i < boss.hp ? '#f36533' : '#faf5e9';
      ctx.fillRect(boss.x + boss.w / 2 - width / 2 + i * 16 + 1, boss.y - 16, 14, 6);
    }
  }
}
