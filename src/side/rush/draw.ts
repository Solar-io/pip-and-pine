// Reads the world and asks the art for each thing in it. Changes nothing.
import type { View } from '../art';
import { angry, BOSS_H, hovers, LEAP, opening, SIZE } from './boss';
import type { RushActor, RushArt, RushKind } from './contract';
import { surface } from './level';
import { FOE_SIZE, gone, LIFT_AT, SINKS, spiky, stamp, type World } from './world';

export function heroPose(w: World) {
  const h = w.hero;
  if (w.status === 'dead' || h.hurt) return 'hurt';
  if (h.swim && !h.ground) return 'swim';
  if (h.charge >= 0 || h.roll || h.loop) return 'roll';
  if (!h.ground) return h.ball ? 'jump' : 'spring';
  const speed = Math.abs(h.gsp);
  if (speed > 150 && h.gsp * h.face < 0) return 'skid';
  return speed > 330 ? 'sprint' : speed > 12 ? 'run' : 'idle';
}

export function drawWorld(ctx: CanvasRenderingContext2D, art: RushArt, w: World, view: View) {
  const { level } = w,
    h = w.hero,
    theme = level.theme,
    t = view.t;
  const seen = (x: number, wide = 100) => x + wide > view.x && x - wide < view.x + view.w;
  // Boxes are given by their base centre.
  const put = (kind: RushKind, x: number, base: number, wide: number, tall: number, more: Partial<RushActor> = {}) => {
    if (seen(x, wide)) art.actor(ctx, { kind, x: x - wide / 2, y: base - tall, w: wide, h: tall, face: 1, pose: 'idle', vx: 0, vy: 0, ...more }, t);
  };
  const loops = level.loops.filter((l) => seen(l.x, l.r + 40));

  art.backdrop(ctx, theme, view, level.height, level.act);
  // Zones lie behind everything that moves or can be stood on.
  for (const g of level.gadgets) if (g.kind === 'wind' || g.kind === 'moon') put(g.kind, g.x + g.w / 2, g.y + g.h, g.w, g.h);
  for (const l of loops) art.loop(ctx, theme, l, 'back');
  level.tracks.forEach((track, i) => {
    if (track.kind !== 'lily') return;
    const a = track.points[0],
      z = track.points[track.points.length - 1];
    const pose = gone(w, i) ? 'gone' : w.sink[i] ? 'sinking' : 'float';
    put('lily', (a.x + z.x) / 2, a.y + 14, z.x - a.x, 14, { pose, age: Math.min(1, w.sink[i] / SINKS) });
  });
  for (const track of level.tracks)
    if (track.kind !== 'lily' && track.points[0].x < view.x + view.w && track.points[track.points.length - 1].x > view.x) art.track(ctx, theme, track, view);

  // In front of whatever grows along the road, so a tell is never behind a fern.
  level.gadgets.forEach((g, i) => {
    if (g.kind === 'clam') put('clam', g.x + g.w / 2, g.y + g.h, g.w, g.h, { pose: w.used[i] > 0 ? 'shut' : 'open' });
    else if (g.kind === 'stamper') put('stamper', g.x + g.w / 2, g.y + g.h, g.w, g.h, stamp(w.t, i));
  });

  level.posts.forEach((p, i) => i && put('post', p.x, p.y, 20, 56, { pose: i <= w.post ? 'lit' : 'idle' }));
  put('goal', level.goal.x, level.goal.y, 48, 80, { pose: w.status === 'clear' ? 'done' : 'idle' });
  for (const i of w.aid.lifts) {
    const s = level.sluices[i];
    for (const dx of [LIFT_AT + 20, LIFT_AT + 90, LIFT_AT + 160]) {
      const x = s.from + dx;
      const base = level.tracks.map((tr) => surface(tr, x)?.y).find((y) => y !== undefined && Math.abs(y - s.floor) < 60) ?? s.floor;
      put('spring', x, base, 32, 24, { angle: -1.15, pose: w.lift > 0 ? 'squashed' : 'idle' });
    }
  }
  level.springs.forEach((s, i) => put('spring', s.x, s.y, 32, 24, { angle: s.angle, pose: w.squash[i] > 0 ? 'squashed' : 'idle' }));
  for (const b of level.boosters) put('booster', b.x, b.y, 48, 16, { face: b.face });
  for (const s of level.thorns) for (let i = 0; i < Math.ceil(s.w / 32); i++) put('thorns', s.x - s.w / 2 + 16 + i * 32, s.y, 32, 24);
  level.pearls.forEach((p, i) => w.got[i] || put('pearl', p.x, p.y + 9, 18, 18));
  level.big.forEach((p, i) => w.big & (1 << i) || put('bigpearl', p.x, p.y + 16, 32, 32));
  level.shields.forEach((p, i) => w.shields[i] || put('shield', p.x, p.y + 16, 32, 32));
  level.bubbles.forEach((p, i) => w.bubbles[i] > 0 || put('bubble', p.x, p.y + 12 + Math.sin(t * 3 + i) * 3, 24, 24));
  for (const f of w.foes)
    if (f.alive) put(f.kind, f.x, f.y, ...FOE_SIZE[f.kind], { face: f.face, pose: f.kind === 'puffer' ? (spiky(f) ? 'spiky' : 'calm') : 'idle', vy: f.vy });
  for (const p of w.loose) if (p.t < 3 || p.t % 0.2 < 0.1) put('pearl', p.x, p.y + 9, 18, 18, { vx: p.vx, vy: p.vy });

  const b = w.boss;
  if (b) {
    const low = opening(b) === 'low';
    const pose = b.state === 'dead' ? 'dead' : b.state === 'hurt' ? 'hurt' : b.state === 'warn' ? 'warn' : b.state === 'open' ? 'idle' : 'charge';
    if (b.state !== 'dead' || b.t < 1.8) {
      const kind = hovers(b.kind) ? 'pike' : b.kind === 'crab' ? 'snapper' : b.kind === 'frog' ? 'croaker' : 'grinder';
      // The frog is in the air for the first part of its leap: up, then down.
      const air = LEAP + 0.2 * b.ease,
        vy = b.kind === 'frog' && b.state === 'attack' && b.t < air ? 1760 * (b.t / air - 0.5) || 1 : 0;
      const struck = b.state === 'hurt' && b.t < 0.1;
      put(kind, b.x, b.y, ...SIZE[b.kind], { face: b.face, pose, vy, age: b.t, flash: struck || (angry(b) && t % 0.4 < 0.08), spin: b.x / 36 });
      // Squatting, it guards its top: jumping on the crest is a mistake.
      if (hovers(b.kind) && b.state === 'open' && low) for (let i = 0; i < 4; i++) put('thorns', b.x - 48 + i * 32, b.y - BOSS_H + 10, 32, 24);
    }
    // Say what is coming before it comes.
    if (hovers(b.kind) && b.state === 'warn' && b.t > 0.4 && b.attack !== 'roll' && t % 0.24 < 0.16) {
      if (b.attack === 'claw') put('pikepart', b.aim, b.arena.floor - 250, 48, 48, { pose: 'claw' });
      for (const off of b.attack === 'jet' && angry(b) ? [-190, 0, 190] : b.attack === 'jet' ? [0] : []) put('pikepart', b.aim + off, b.arena.floor, 48, 24, { pose: 'jet' });
    }
    for (const p of b.parts)
      if (p.pose === 'wave') put('bosspart', p.x, p.y, 30, 22, { pose: 'wave', vx: p.vx });
      else if (p.pose === 'shadow') put('bosspart', p.x, p.y + 4, 60, 10, { pose: 'shadow', age: b.kind === 'frog' ? (b.state === 'attack' ? 1 : b.t) : 1 + p.t });
      else if (p.pose === 'cog') put('bosspart', p.x, p.y, 40, 40, { pose: 'cog', spin: t * 6 });
      else if (p.pose !== 'jet') put('pikepart', p.x, p.y, 48, 48, { pose: p.pose, vx: p.vx, spin: (p.x / 24) % (Math.PI * 2) });
      else if (p.t > 0.25) for (let i = 0; i < 3; i++) put('pikepart', p.x, p.y - i * 48, 48, 52, { pose: 'jet' });
      else put('pikepart', p.x, p.y, 48, 24, { pose: 'jet' });
  }

  // Curled, he turns about his middle; standing, about the box. The slope tips him.
  const curled = h.roll || h.ball || h.charge >= 0 || !!h.loop;
  if (h.loop) {
    // In a loop his feet are on the rim and his body points to the middle.
    const x = h.x + Math.sin(h.angle) * 14,
      y = h.y - Math.cos(h.angle) * 14;
    put('pim', x, y + 18, 28, 36, { face: h.face, pose: 'roll', angle: h.angle, spin: h.spin, vx: h.gsp });
  } else
    put('pim', h.x, curled ? h.y + 6 : h.y, 28, 36, {
      face: h.face,
      pose: heroPose(w),
      vx: h.ground ? h.gsp : h.vx,
      vy: h.vy,
      angle: h.ground ? h.angle : 0,
      spin: h.spin + (h.charge >= 0 ? t * 30 : 0),
      flash: h.inv > 0 && !h.hurt && t % 0.16 < 0.08,
    });
  // On a machine's deck the view is wide and Pim is small: point at him.
  if (w.boss && w.boss.state !== 'wait' && w.boss.state !== 'dead') {
    const s = view.w / 60,
      top = h.y - 50 - s + Math.sin(t * 6) * 2;
    ctx.beginPath();
    ctx.moveTo(h.x - s, top - s);
    ctx.lineTo(h.x + s, top - s);
    ctx.lineTo(h.x, top + s * 0.4);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = s * 0.5;
    ctx.strokeStyle = '#0b2a2c';
    ctx.stroke();
    ctx.fillStyle = '#ffd05c';
    ctx.fill();
  }
  if (h.shield) put('shield', h.x, h.y + 6, 44, 44);
  if (h.charge >= 0) {
    // The wind-up, as a ring that fills.
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(h.x, h.y - 14, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * h.charge);
    ctx.stroke();
  }
  for (const p of w.poofs) put('poof', p.x, p.y + 24, 48, 48, { age: p.age });
  for (const l of loops) art.loop(ctx, theme, l, 'front');
  for (const a of level.water) if (a.x < view.x + view.w && a.x + a.w > view.x) art.water(ctx, a.x, a.y, a.w, a.h, t);
  art.weather(ctx, theme, view, level.act);
  if (h.swim && h.air < 9) {
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b2a2c';
    ctx.fillStyle = h.air < 5 ? '#ff9c80' : '#fff3d6';
    const n = String(Math.ceil(h.air));
    ctx.strokeText(n, h.x, h.y - 52);
    ctx.fillText(n, h.x, h.y - 52);
  }
}
