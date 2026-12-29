// Old Longshanks, the grey heron of the lamp. He stalks, draws back his neck, and leaps bill first:
// while the bill is stuck in the boards, jump on him. Hurt twice, he takes to the air out of
// reach, and only the blowholes throw high enough to land on him. Hurt four times, he is quicker.
import { TILE } from '../art';
import type { Pad } from '../input';
import { move, overlap, STEP } from '../physics';
import { cellAt, setCell } from '../tiles';
import { bounce, harm, hurt, phase, stomping, type Boss, type Scene, type World } from './world';

const STAND = 80,
  DOWN = 44,
  ROOST = 4.5 * TILE; // how high his feet are when perched: above a jump, below a spout's throw
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

// The two roosts, each a little inward of a spout, so that the way up does not pass through him.
export const arena = (s: Scene) => s.spouts.filter((p) => p.x > (s.room.gate ?? 0) * TILE);
const middle = (s: Scene) => (((s.room.gate ?? 0) + s.grid.cols) * TILE) / 2;
export function roost(s: Scene, side: number) {
  const spouts = arena(s);
  const spout = spouts[side % spouts.length];
  const inward = spout.x < middle(s) ? 1 : -1;
  return { x: spout.x + spout.w / 2 + inward * 2.5 * TILE, y: spout.y - ROOST };
}

export function perched(s: Scene, b: Boss) {
  const to = roost(s, b.aim);
  return Math.hypot(to.x - b.x - b.w / 2, to.y - b.y - b.h) <= 3;
}

// Whether his middle is on the screen: the camera looks a little ahead of Tansy and stops at the ends.
function inSight(w: World, s: Scene, b: Boss) {
  const h = w.hero,
    wide = s.grid.cols * TILE;
  const ahead = h.face * Math.min(64, w.span * 0.1);
  const left = wide <= w.span ? (wide - w.span) / 2 : clamp(h.x + h.w / 2 + ahead - w.span / 2, 0, wide - w.span);
  const x = b.x + b.w / 2;
  return x > left && x < left + w.span;
}

function size(b: Boss, h: number) {
  b.y += b.h - h;
  b.h = h;
}

export function heron(w: World, s: Scene, pad: Pad) {
  const b = w.boss;
  if (!b || b.kind !== 'heron') return;
  const h = w.hero;
  const gate = s.room.gate!;
  if (b.state === 'sleep') {
    if (h.x < (gate + 1) * TILE + 4) return;
    for (let row = 0; row < s.grid.rows; row++) if (!cellAt(s.grid, gate, row)) setCell(s.grid, gate, row, 'block');
    b.state = 'walk';
    b.t = 0;
    w.cues.push('roar');
  }
  w.live = b.state !== 'dead';
  b.t += STEP;
  const stage = phase(b);
  const toward = h.x + h.w / 2 < b.x + b.w / 2 ? -1 : 1;
  const go = (state: Boss['state']) => {
    b.state = state;
    b.t = 0;
    size(b, state === 'stunned' || state === 'perch' ? DOWN : STAND);
  };
  const leaping = b.state === 'jump';

  if (b.state === 'walk') {
    b.face = toward;
    b.vx = toward * 30;
    // In the second act a heron on the ground goes straight back up.
    if (b.t > 1) {
      if (stage === 2) go('perch');
      else go('paw');
    }
  } else if (b.state === 'paw') {
    b.vx = 0;
    const wind = (stage === 3 ? 0.65 : 0.85) + b.patience;
    // He fixes on a spot shortly before he goes: step off it and the bill finds only boards.
    if (b.t < wind - 0.25) {
      b.face = toward;
      b.aim = h.x + h.w / 2;
    }
    if (b.t > wind) {
      b.vy = -520;
      b.vx = clamp((b.aim - b.x - b.w / 2) / 0.65, -330, 330);
      go('jump');
      w.cues.push('charge');
    }
  } else if (b.state === 'perch') {
    b.vx = b.vy = 0;
    const to = roost(s, b.aim);
    const dx = to.x - b.x - b.w / 2,
      dy = to.y - b.y - b.h;
    const left = Math.hypot(dx, dy);
    if (left > 3) {
      const speed = Math.min(left, 190 * STEP);
      b.x += (dx / left) * speed;
      b.y += (dy / left) * speed;
      b.face = dx < 0 ? -1 : 1;
    } else {
      b.face = toward;
      // A feather now and then, and after a while a change of perch.
      if (Math.floor(b.t / 1.6) !== Math.floor((b.t - STEP) / 1.6) && inSight(w, s, b))
        w.fx.push({ kind: 'feather', x: h.x + h.w / 2 - 6, y: b.y - TILE, w: 12, h: 16, vx: 0, t: 4 });
      if (b.t > 7) {
        b.aim = b.aim ? 0 : 1;
        b.t = 0;
      }
    }
  } else if (b.state === 'stunned') {
    b.vx = 0;
    if (b.t > (stage === 3 ? 1.4 : 1.9) + b.patience) go('walk');
  } else if (b.state === 'hurt') {
    b.vx = 0;
    if (b.t > 1.1) {
      b.aim = h.x + h.w / 2 < middle(s) ? 1 : 0; // perches away from Tansy
      go(stage === 2 ? 'perch' : 'walk');
    }
  } else if (b.state === 'dead') {
    b.vx = 0;
    if (b.t > 2) w.status = 'clear';
  }

  if (b.state !== 'perch') {
    b.vy = Math.min(640, b.vy + 1600 * STEP);
    move(s.grid, b);
  }
  if (leaping && b.ground && b.t > 0.1) {
    go('stunned');
    b.vx = 0;
    w.cues.push('crash');
  }
  if (b.state === 'dead' || b.state === 'hurt' || w.status !== 'play' || !overlap(h, b)) return;
  // On the wing between perches he can be neither caught nor bumped into.
  if (b.state === 'perch' && !perched(s, b)) return;
  if (stomping(h, b, h.vy)) {
    bounce(h, pad);
    h.y = b.y - h.h;
    if (b.state === 'stunned' || b.state === 'perch') {
      size(b, STAND);
      harm(w, s);
    } else {
      h.vx = toward * 200;
      hurt(w);
    }
  } else if (b.state !== 'stunned') hurt(w);
}
