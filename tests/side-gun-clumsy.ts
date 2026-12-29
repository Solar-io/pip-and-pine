// A clumsy player, the same one for every stage: late to react, sometimes blind to a
// thing altogether, a poor shot. It sees what is on the screen and nothing else, and is
// given the run as the game gives it: checkpoints, three lives, Continue.
import { TILE } from '../src/side/art';
import type { Frame } from '../src/side/camera';
import { cellAt, solid, tileOf } from '../src/side/tiles';
import { overlap, type Box } from '../src/side/physics';
import { targets, weakpoint } from '../src/side/gun/boss';
import { still, type GunPad } from '../src/side/gun/input';
import { stageById } from '../src/side/gun/levels';
import { ARENA } from '../src/side/gun/parse';
import { begin, carryOn, initial, lose } from '../src/side/gun/state';
import { createWorld, hurtbox, muzzle, riding, seen, step, type Hero, type World } from '../src/side/gun/world';
import { aimAtSomething } from './side-gun-solver';

export interface Clumsy {
  react: [number, number]; // seconds from seeing a thing to doing anything about it
  miss: number; // the chance of never noticing it
  slip: number; // the chance of aiming one eighth out, redrawn twice a second
}
export const clumsy: Clumsy = { react: [0.2, 0.5], miss: 0.08, slip: 0.25 };
export const slow: Clumsy = { react: [0.4, 0.8], miss: 0.15, slip: 0.4 };
export const slowest: Clumsy = { react: [0.6, 1.1], miss: 0.25, slip: 0.5 };
// It can manage the first stage and the ride. Bridges, signal arms, the climb and the
// Furnace Heart are beyond it, so it says nothing about how hard those are.

export function dice(seed: number) {
  let s = (seed * 2654435761) % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

type Want = 'jump' | 'duck' | 'left' | 'right';

function player(skill: Clumsy, roll: () => number, seat: 0 | 1) {
  // When each thing was first seen, and how long this player takes over it.
  const noticed = new Map<object | string, { at: number; wait: number; blind: boolean; near: number }>();
  let slip = 0,
    slipUntil = 0,
    held = 0, // seconds left holding the last jump
    now = 0;
  return (w: World, h: Hero): GunPad => {
    // A new life: the clock starts again, and so does everything noticed by it.
    if (w.t < now) {
      noticed.clear();
      slipUntil = held = 0;
    }
    now = w.t;
    const box = hurtbox(h);
    const cx = h.x + h.w / 2,
      feet = h.y + h.h,
      front = h.x + h.w;
    const note = (key: object | string) => {
      let n = noticed.get(key);
      if (!n || (n.blind && w.t - n.at > 1)) noticed.set(key, (n = { at: w.t, wait: skill.react[0] + roll() * (skill.react[1] - skill.react[0]), blind: roll() < skill.miss, near: roll() }));
      return n;
    };
    const ready = (key: object | string) => {
      const n = note(key);
      return !n.blind && w.t - n.at >= n.wait;
    };
    const wants = new Set<Want>();
    const cart = riding(w);
    const falling: number[] = []; // where things from above will come down

    // Things that move: where will each be in the next part of a second?
    const moving: { key: object; at: Box; vx: number; vy: number; g: number; wait: number }[] = [];
    for (const o of w.orbs) moving.push({ key: o, at: o, vx: o.vx, vy: o.vy, g: o.g, wait: o.wait });
    for (const g of w.girders) moving.push({ key: g, at: g, vx: -190, vy: 0, g: 0, wait: g.wait });
    for (const f of w.foes) if (f.awake && f.kind !== 'wave' && f.kind !== 'crate') moving.push({ key: f, at: f, vx: f.vx, vy: f.kind === 'mine' || f.kind === 'hopper' ? f.vy : 0, g: 0, wait: 0 });
    const boss = w.boss && w.boss.state !== 'dead' ? w.boss : undefined;
    if (boss)
      for (const p of boss.parts)
        if (p.role !== 'weak' && !(p.max > 0 && p.hp <= 0)) {
          const going = boss.state === 'attack';
          const vx = going && p.role === 'arm' && boss.attack === 'sweep' ? -220 : going && (boss.attack === 'charge' || boss.attack === 'lunge') ? -110 : 0;
          moving.push({ key: p, at: p, vx, vy: going && p.role === 'hook' && boss.attack === 'drop' ? 620 : 0, g: 0, wait: 0 });
        }
    for (const m of moving) {
      const above = m.g > 0 || (!m.vx && (m.wait > 0 || m.vy > 100));
      // Anything due from above shows its mark on screen, however high it starts.
      if (above ? m.at.x + m.at.w < w.view.x || m.at.x > w.view.x + w.view.w : !seen(w, m.at, -24)) continue;
      const own = cart ? h.vx : 0;
      if (above) {
        // Where does it reach her height?
        for (let u = 0; u <= 1.6; u += 0.05) {
          const y = m.at.y + m.vy * u + 0.5 * m.g * u * u;
          if (y + m.at.h >= h.y && (m.g === 0 || m.vy + m.g * u > 0)) {
            if (y < feet + 24 && ready(m.key)) falling.push(m.at.x + m.at.w / 2 + (m.vx - own) * u);
            break;
          }
        }
        continue;
      }
      let hit = -1;
      for (let t = 0; t <= 0.6 && hit < 0; t += 0.05) if (overlap(box, { x: m.at.x + (m.vx - own) * t, y: m.at.y + m.vy * t, w: m.at.w, h: m.at.h })) hit = t;
      if (hit < 0 || !ready(m.key)) continue;
      // A slanting shot in the yard is stepped away from rather than jumped into.
      if (w.locked && m.vy > 40) {
        falling.push(m.at.x + m.at.w / 2 + m.vx * hit);
        continue;
      }
      if (m.at.y + m.at.h < feet - 26) wants.add('duck');
      else wants.add('jump');
    }

    // Things that stand still: rubble and beams, then holes, walls and spikes.
    for (const thing of w.map.hazards) {
      const gap = thing.x - (front - 4);
      if (gap > 200 || h.x + 4 > thing.x + thing.w) continue;
      const n = note(thing);
      if (!ready(thing)) continue;
      if (thing.kind === 'beam') {
        if (gap < 40 + n.near * 40) wants.add('duck');
      } else if (gap < 18 + n.near * 34 && gap > -4) wants.add('jump');
    }
    const foot = h.ground ? tileOf(feet + 1) : w.grid.rows - 3;
    const ground = (col: number) => {
      for (let row = foot; row < Math.min(w.grid.rows, foot + 3); row++) {
        const c = cellAt(w.grid, col, row);
        if (c === 'spike' || c === 'water') return false;
        if (c) return true;
      }
      return false;
    };
    if (!w.locked)
      for (let col = tileOf(front - 1); col * TILE - front < 160; col++) {
        const gap = col * TILE - front;
        const wall = solid(cellAt(w.grid, col, tileOf(feet - 8)));
        if (!wall && ground(col)) continue;
        const n = note(`tile ${col}`);
        // A wall wants a run-up; a hole is jumped from near its edge.
        const from = wall ? 12 + n.near * 26 : -4 + n.near * 22;
        if (ready(`tile ${col}`) && gap <= from && gap > -22) wants.add('jump');
        if (!wall) break;
      }

    // Where to stand, and what to shoot.
    let x = 0;
    if (!w.locked) x = cart ? 0 : 1;
    else if (w.boss) {
      const left = w.boss.left,
        low = left + TILE,
        high = left + (ARENA - 6) * TILE;
      const mark = weakpoint(w.boss).open ? weakpoint(w.boss) : (targets(w.boss).find((p) => p.role !== 'weak') ?? weakpoint(w.boss));
      const rise = muzzle(h).y - (mark.y + mark.h / 2);
      // Stay well back and hop at what is a little high; only what is out of a hop's
      // reach is worth coming under for the diagonal.
      let want = rise > 100 ? mark.x + mark.w / 2 - rise : left + 3 * TILE;
      if (rise > 36 && rise <= 100 && h.ground && (weakpoint(w.boss).open || targets(w.boss).length)) wants.add('jump');
      want = Math.max(low, Math.min(high, want)) + (seat ? -40 : 0);
      // Every great machine shows its attack first: give a rush the room it needs.
      if ((boss?.attack === 'charge' || boss?.attack === 'lunge' || boss?.attack === 'sweep') && (boss.state === 'warn' || boss.state === 'attack') && ready(`rush ${boss.turn}`)) want = low + (seat ? -10 : 8);
      if (falling.length) {
        // The nearest clear spot to where she would like to be.
        const clear = (at: number) => falling.every((f) => Math.abs(f - at) > 30);
        for (let d = 0; d < ARENA * TILE; d += 8) {
          const spot = [cx - d, cx + d].find((at) => at > left + 14 && at < left + ARENA * TILE - 160 && clear(at));
          if (spot !== undefined) {
            want = spot;
            break;
          }
        }
      }
      if (Math.abs(want - cx) > 8) x = want > cx ? 1 : -1;
    }
    if (!w.locked && falling.some((f) => Math.abs(f - cx) < 30) && !cart) x = falling.some((f) => f >= cx) ? -1 : 1;

    if (w.t >= slipUntil) {
      slipUntil = w.t + 0.5;
      slip = roll() < skill.slip ? (roll() < 0.5 ? -1 : 1) * (Math.PI / 4) : 0;
    }
    const at = aimAtSomething(seat && w.mate ? { ...w, hero: h } : w);
    const aim = at === null ? null : at + slip;

    const duck = wants.has('duck') && !wants.has('jump') && h.ground;
    let jumped = false;
    if (wants.has('jump') && (h.ground || h.coyote > 0) && held <= 0) {
      jumped = true;
      held = 0.45;
    }
    held -= 1 / 60;
    return { ...still(), x: duck ? 0 : x, duck, jump: held > 0, jumped, fire: true, aim };
  };
}

export interface Outcome {
  cleared: boolean;
  runs: number; // 1 with no Continue
  deaths: number;
  seconds: number; // of play
  falls: { ride: number; boss: number };
}

export function campaign(id: string, seed: number, two: boolean, screen: Frame, skill = clumsy, limit = 40): Outcome {
  const stage = stageById(id)!;
  const state = initial();
  begin(state, id, two);
  const hands = [player(skill, dice(seed * 2 + 1), 0), player(skill, dice(seed * 2 + 2), 1)];
  const out: Outcome = { cleared: false, runs: 1, deaths: 0, seconds: 0, falls: { ride: 0, boss: 0 } };
  let spent = 0;
  while (out.runs <= limit) {
    const run = state.run!;
    const w = createWorld(stage, { post: run.post, weapon: run.weapon, friend: run.friend, screen });
    // Another try is another roll of the weather.
    w.seed += seed * 101 + out.deaths;
    for (let i = 0; i < 240 * 60 && w.status === 'play'; i++) {
      const pad = hands[0](w, w.hero);
      if (w.mate) pad.mate = hands[1](w, w.mate);
      step(w, pad);
      spent++;
      if (w.cues.includes('checkpoint') || w.cues.includes('gate')) {
        run.post = w.post;
        run.weapon = w.hero.weapon;
        if (w.mate) run.friend = w.mate.weapon;
      }
    }
    out.seconds = spent / 60;
    if (w.status === 'clear') return { ...out, cleared: true };
    out.deaths++;
    out.falls[w.locked ? 'boss' : 'ride']++;
    lose(state);
    if (!state.run!.lives) {
      carryOn(state);
      out.runs++;
    }
  }
  return out;
}
