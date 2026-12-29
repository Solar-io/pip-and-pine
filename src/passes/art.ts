import { brush, pine, ink, bone, gold, type Pen } from './art-ink';
import { landscape } from './art-land';
import { site, ranger, foe, engaged } from './art-figures';
import { held } from './combat';
import { maps, locate, gap, project } from './maps';
import {
  WIDTH,
  HEIGHT,
  guardRadius,
  ranger as rangerStats,
  spells,
  towerRank,
  type Battle,
  type Overlay,
  type Effect,
  type Point,
} from './model';

// Orders fits the backing buffer to the viewport. Correct sprites around their
// anchors only: the road, cursor positions and all combat ranges stay in map space.
function unitScale(ctx: CanvasRenderingContext2D): Point {
  const aspect = ctx.canvas?.width / ctx.canvas?.height;
  if (!Number.isFinite(aspect) || !aspect) return [1, 1];
  const stretch = (aspect * HEIGHT) / WIDTH;
  return [Math.min(1, 1 / stretch), Math.min(1, stretch)];
}

function zone(p: Pen, [x, y]: Point, r: number, color: string) {
  p.oval(x, y, r, r, color + '22', '#28221fa8', 4);
  p.c.setLineDash([11, 6]);
  p.oval(x, y, r, r, '', color, 2.6);
  p.c.setLineDash([]);
}
function hazard(p: Pen, b: Battle) {
  const { center, radius } = maps[b.map].hazard;
  const { at, end, shape, c } = p;
  zone(p, center, radius, ['#ff962d', '#85ffd4', '#ffc461', '#cefdff', '#ffb553'][b.map]);
  at(...center, ...unitScale(c));
  if (b.map === 1) {
    for (const x of [-36, 0, 36]) {
      at(x, 0, x === 0 ? 1 : 0.64);
      shape('M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z', '#adffba', '#1c694b', 2.5);
      end();
    }
  } else if (b.map === 2) {
    shape('M0 -19L17 -13L14 6L0 19L-14 6L-17 -13Z', '#965027', '#753320', 2.7);
    shape('M0 -15L13 -10L10 3L0 14L-10 3L-13 -10Z', '#ffcf74');
    shape('M0 -11L10 -7L7 2L0 10Z', '#be7132');
  } else if (b.map === 3) {
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      shape('M0 0V-16M-6 -13L0 -7L6 -13', '', '#276587', 4.5);
      shape('M0 0V-16M-6 -13L0 -7L6 -13', '', bone, 1.6);
    }
    shape('M-15 16L15 -16', '', '#24384c', 5);
    shape('M-15 16L15 -16', '', '#fa923e', 2.8);
  } else if (b.map === 4) {
    c.rotate(0.55);
    // The opposing traffic takes parallel lanes through the saddle.
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI);
      at(-12, 0);
      shape('M-12 12L0 -2L12 12L0 6Z M-12 -3L0 -17L12 -3L0 -9Z', '#ffb43f', '#963c26', 2.1);
      end();
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      at(0, i * 24);
      shape('M-13 7L0 -7L13 7L0 1Z', '#ffae3d', '#914628', 2.2);
      end();
    }
  }
  end();
}
function aim(p: Pen, b: Battle, o: Overlay) {
  if (!o.aim || !o.cursor) return;
  const { oval, shape, at, end, c } = p;
  const snap = o.aim === 'Block' ? project(b.map, o.cursor) : undefined;
  if (snap && snap.gap > 60) {
    at(...o.cursor);
    oval(0, 0, 17, 17, '#79261de0', bone, 2.5);
    shape('M-7 -7L7 7M7 -7L-7 7', '', bone, 4);
    end();
    return;
  }
  const [x, y] = snap?.at ?? o.cursor;
  if (snap && snap.gap > 5) {
    const guide = `M${o.cursor.join(' ')}L${x} ${y}`;
    shape(guide, '', ink, 4);
    shape(guide, '', bone, 2);
  }
  const color = o.aim === 'Briar' ? '#b8fe67' : o.aim === 'Flare' ? '#ffbc41' : '#cbfeff';
  if (o.aim === 'Hero' || o.aim === 'Block') {
    if (o.aim === 'Hero') {
      c.setLineDash([6, 5]);
      shape(`M${b.hero.at.join(' ')}L${x} ${y}`, '', pine, 3);
      c.setLineDash([]);
    }
    oval(x, y, 25, 16, '#103d3860', bone, 3);
    if (o.aim === 'Hero') zone(p, [x, y], guardRadius, '#62fff1');
  } else zone(p, o.cursor, spells[o.aim].radius, color);
  at(x, y, ...unitScale(c));
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    shape('M10 0H22', '', ink, 6);
    shape('M10 0H22', '', color, 3);
  }
  oval(0, 0, 4, 4, color, ink);
  end();
}
function effect(p: Pen, e: Effect) {
  const { at, end, c, shape, oval } = p;
  const [x, y] = e.to;
  const tint = {
    Frost: '#83f7ff',
    Ember: '#ff6025',
    Archer: '#ffe44c',
    Hero: '#49fbe7',
    Leak: '#e72a28',
    Hit: '#ffffbd',
    Block: '#e6ad59',
    Flare: '#ff8321',
    Briar: '#68b534',
    Squall: '#80f7f7',
  }[e.kind];
  at(x, y);
  c.globalAlpha *= Math.min(1, e.life * 10);
  if (e.kind === 'Squall' || e.kind === 'Briar' || e.kind === 'Flare') {
    const r = spells[e.kind].radius;
    oval(0, 0, r, r, tint + '36', tint, 3);
    for (let j = 0; j < 14; j++) {
      c.rotate(Math.PI / 7);
      at(r * (1 - Math.min(e.life, 0.5)), 0);
      shape(
        e.kind === 'Squall'
          ? 'M0 -28Q15 0 0 24L4 0Z'
          : e.kind === 'Briar'
            ? 'M0 -19L-6 -9L5 -4L-4 4L8 17L1 1L10 -6L0 -9Z'
            : 'M-7 0L3 -18L7 2L0 10Z',
        tint,
        bone,
        1.5,
      );
      end();
    }
  } else {
    if (e.kind === 'Archer' || e.kind === 'Frost' || e.kind === 'Ember' || e.kind === 'Hero') {
      const arc = `M${e.from[0] - x} ${e.from[1] - y - 18}L0 -6`;
      // The ranger's shot is drawn heavier than any tower's so it reads at a glance.
      const bold = e.kind === 'Hero' ? 2 : 1;
      shape(arc, '', ink + 'a3', 5 * bold);
      shape(arc, '', tint, 3 * bold);
      shape(arc, '', bone, bold);
    }
    at(0, -6, e.kind === 'Leak' || e.kind === 'Ember' ? 1.55 : e.kind === 'Hero' ? 1.2 : 1);
    shape('M-15 4L-6 -3L-9 -13L0 -6L11 -16L7 -4L17 1L6 4L9 13L-1 6L-8 12L-6 3Z', tint, bone, 2);
    end();
  }
  end();
}
export function paintField(ctx: CanvasRenderingContext2D, b: Battle, o: Overlay): void {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  const p = brush(ctx),
    field = maps[b.map],
    scale = unitScale(ctx);
  landscape(ctx, b.map);
  hazard(p, b);
  if (o.site !== undefined && !o.aim) {
    const t = b.towers[o.site];
    if (t) zone(p, field.sites[o.site], towerRank(t).range, bone);
  }
  field.sites.forEach(([x, y], i) => {
    p.at(x, y, ...scale);
    site(p, b.towers[i], i, i === o.site && !o.aim, b.elapsed);
    p.end();
  });
  for (const block of b.blocks) {
    p.at(...block.at, ...scale);
    for (let x = -16; x <= 16; x += 8) {
      p.at(x, 0);
      p.shape('M-4 6V-11L0 -19L4 -11V6Z', '#b7692e', ink);
      p.shape('M-3 -10L0 -17L3 -10Z', bone);
      p.end();
    }
    p.box(-21, -5, 42, 6, 1, gold, ink);
    p.box(-17, 7, 34, 5, 2, ink);
    p.box(-16, 8, 32 * Math.min(1, block.life / 5, block.hp / 120), 3, 1, gold);
    p.end();
  }
  const h = b.hero;
  if (gap(h.at, h.to) > 3 && !h.revive) {
    p.oval(...h.to, 14, 7, '#12403779', bone, 2);
    ctx.setLineDash([4, 6]);
    p.shape(`M${h.at.join(' ')}L${h.to.join(' ')}`, '', pine, 3);
    ctx.setLineDash([]);
  }
  // The ranger's guarded circle (around its post) and reach (around itself).
  p.oval(...h.to, guardRadius, guardRadius, '#62fff114');
  ctx.setLineDash([10, 9]);
  p.oval(...h.to, guardRadius, guardRadius, '', '#dffffa', 2);
  ctx.setLineDash([]);
  if (!h.revive) {
    const reach = rangerStats(h.level).range;
    p.oval(...h.at, reach, reach, '', ink + '80', 4);
    p.oval(...h.at, reach, reach, '', '#62fff1', 2.2);
  }
  const fought = new Set(held(b));
  for (const e of b.enemies) {
    const at = locate(b.map, e),
      next = locate(b.map, { ...e, distance: e.distance + 1 });
    p.at(...at, ...scale);
    foe(p, e, next[0] < at[0] ? -1 : 1, b.elapsed, at[1] / scale[1]);
    p.end();
  }
  // At a map edge keep the fox in view but pin the true combat point with a leader.
  const fx = Math.max(25 * scale[0], Math.min(h.at[0], WIDTH - 25 * scale[0]));
  const fy = Math.max(49 * scale[1], Math.min(h.at[1], HEIGHT - 18 * scale[1]));
  if (fx !== h.at[0] || fy !== h.at[1]) {
    const pin = `M${h.at.join(' ')}L${fx} ${fy}`;
    p.shape(pin, '', pine, 5);
    p.shape(pin, '', '#62fff1', 2);
    p.oval(...h.at, 4, 4, '#62fff1', ink);
  }
  p.at(fx, fy, ...scale);
  ranger(p, h, b.elapsed, o.aim === 'Hero', o.levelUp);
  p.end();
  // Over the ranger, so the figure never hides which raiders it has stopped.
  for (const e of fought) {
    p.at(...locate(b.map, e), ...scale);
    engaged(p, 17);
    p.end();
  }
  for (const e of b.effects) effect(p, e);
  aim(p, b, o);
  ctx.restore();
}
