// A slow, clumsy player. It knows roughly which way to go (the route finder, in third-of-a-second
// presses), but it stops to look, holds buttons for the wrong length, and only finds out afterwards.
import { TILE } from '../src/side/art';
import { idle } from '../src/side/input';
import { arena } from '../src/side/hop/heron';
import { level as findLevel, levels } from '../src/side/hop/levels';
import { carryOn, complete, initial, lose, startOptions, type Full } from '../src/side/hop/state';
import { createWorld, step, type World } from '../src/side/hop/world';
import { hold, solve, type Goal, type Move } from './side-solver';

export interface Clumsy {
  seed: number;
  look: number; // chance of stopping to look before a press
  botch: number; // chance of holding a press for the wrong length
}
export const players: Clumsy[] = [
  { seed: 7, look: 0.12, botch: 0.1 },
  { seed: 11, look: 0.25, botch: 0.18 },
  { seed: 23, look: 0.4, botch: 0.12 },
];

export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
};

// The long climb: the route finder has only a sense of direction, so it is told the way up.
export const climbs: Record<string, [number, number][]> = {
  oak: [[7, 36], [11, 34], [8, 31], [7, 27], [11, 24], [7, 22], [2, 20], [2, 13], [11, 10], [7, 8], [3, 6]],
};
export const stand = (col: number, row: number): Goal => ({
  at: 0,
  col,
  row,
  done: (w) => w.hero.ground && Math.abs(w.hero.x + w.hero.w / 2 - (col + 0.5) * TILE) < 48 && Math.abs(w.hero.y + w.hero.h - (row + 1) * TILE) < 2,
});

// Where to head next: the mailbox arch, or for a guardian the next blow on him.
export function aim(w: World): Goal {
  const boss = w.boss;
  if (!boss) {
    const g = w.scenes[0].room.spawns.find((s) => s.kind === 'goal')!;
    // The next ledge of a climb not yet passed.
    const next = climbs[w.level.id]?.find(([, row]) => w.hero.y + w.hero.h > (row + 1) * TILE + 2);
    return next ? stand(...next) : { at: 0, col: g.col, row: g.row, done: (v) => v.status === 'clear' };
  }
  const gate = w.scenes[0].room.gate!;
  const near = { at: 0, col: gate + 2, row: 9 };
  if (boss.state === 'sleep') return { ...near, done: (v) => v.boss!.state !== 'sleep' && v.hero.x > (gate + 2) * TILE };
  if (boss.state === 'dead') return { ...near, done: (v) => v.status === 'clear' };
  const hp = boss.hp;
  return {
    ...near,
    done: (v) => v.boss!.hp < hp,
    score: (v) => {
      const b = v.boss!,
        h = v.hero;
      const across = Math.abs(b.x + b.w / 2 - h.x - h.w / 2) / TILE;
      if (b.kind === 'heron') {
        if (b.state === 'stunned') return across;
        if (b.state !== 'perch') return 40 - v.t * 0.4;
        // To the blowhole first, then over him.
        const above = Math.max(0, h.y + h.h - b.y) / TILE;
        const hole = Math.min(...arena(v.scenes[0]).map((p) => Math.abs(p.x + p.w / 2 - h.x - h.w / 2))) / TILE;
        return 6 + above * 2 + (h.thrown || above < 0.5 ? across : hole);
      }
      if (b.state === 'stunned') return Math.abs(b.x + b.w / 2 - v.hero.x) / TILE;
      const shell = v.scenes[0].foes.find((f) => f.x > v.scenes[0].room.gate! * TILE);
      if (shell) return 3 + Math.abs(shell.x - v.hero.x) / TILE + (shell.state === 'shell' ? 0 : 3) + (b.hp > 4 ? 100 : 0);
      return 40 - v.t * 0.4;
    },
  };
}

// The expert: the route finder alone, nine frames at a time, one goal after another.
export function expert(w: World): World | null {
  let next: World | null = w;
  while (next && next.status !== 'clear') next = solve(next, aim(next), 300_000);
  return next;
}

export interface Life {
  start(): World; // a fresh attempt, from the checkpoint if one was reached
  fall(): void;
  checkpoint(): void;
}

export function stumble(life: Life, player: Clumsy, limit = 900) {
  const roll = random(player.seed);
  const chunk = 18;
  let w = life.start(),
    ticks = 0,
    falls = 0,
    held = false,
    posted = w.checkpoint,
    stuck = 0; // plans in a row that found no way through: think harder
  const settle = () => {
    if (w.checkpoint && !posted) {
      posted = true;
      life.checkpoint();
    }
    if (w.status !== 'dead') return false;
    falls++;
    life.fall();
    w = life.start();
    posted = w.checkpoint;
    held = false;
    return true;
  };
  const wait = (frames: number) => {
    for (let i = 0; i < frames && w.status === 'play'; i++, ticks++) step(w, idle());
    held = false;
  };
  wait(60);
  while (w.status !== 'clear' && ticks < limit * 60) {
    settle();
    const trail: Move[] = [];
    // (Standing on a ledge of a climb wants finer presses than walking does.)
    const fine = w.boss || climbs[w.level.id] ? 9 : chunk;
    const reached = solve(w, aim(w), (w.boss ? 2_500 : 12_000) * (1 + Math.min(stuck, 3)), fine, trail);
    stuck = reached ? 0 : stuck + 1;
    if (!reached && !trail.length) {
      wait(30);
      settle();
      continue;
    }
    for (const move of trail.slice(0, 8)) {
      let frames = fine;
      let slipped = false;
      // (Nobody stops to think halfway through a leap.)
      if (roll() < player.look && w.hero.ground) {
        wait(12 + Math.floor(roll() * 36));
        slipped = true;
      } else if (roll() < player.botch) {
        frames = Math.round(fine * (0.4 + roll() * 1.4));
        slipped = true;
      }
      if (w.status !== 'play') break;
      const before = w.t;
      hold(w, move, frames, held);
      ticks += Math.round((w.t - before) * 60);
      held = move.jump;
      if (settle() || slipped || w.status !== 'play') break;
    }
  }
  return { won: w.status === 'clear', seconds: ticks / 60, falls, world: w };
}

// The same book-keeping the session does: checkpoints, lives, Continue and the help after falls.
export const life = (state: Full, id: string): Life => {
  state.run = { level: id, checkpoint: false };
  return {
    start: () => createWorld(findLevel(id)!, startOptions(state, id)),
    fall: () => {
      lose(state);
      if (!state.lives) {
        carryOn(state);
        state.run = { level: id, checkpoint: false };
      }
    },
    checkpoint: () => (state.run = { level: id, checkpoint: true }),
  };
};

// Every level of both maps in the order a player meets them.
export function wholeGame(player: Clumsy, ids = levels.map((l) => l.id), report?: (level: { id: string; won: boolean; seconds: number; falls: number }) => void) {
  const state = initial();
  return ids.map((id) => {
    const out = stumble(life(state, id), player);
    if (out.won) complete(state, { level: id, power: out.world.hero.power, seals: out.world.seals, secret: out.world.secret });
    else state.done.push(id);
    report?.({ id, ...out });
    return { id, ...out };
  });
}
