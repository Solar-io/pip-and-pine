// A slow, clumsy player, and the whole game played by them. On the road: thumb held right, the
// other tapping to no rhythm the game knows, and doing what the screen says late. At a machine:
// the right idea, a fifth to a third of a second behind what is happening.
import type { Level } from '../src/side/rush/level';
import { levels } from '../src/side/rush/levels';
import { createWorld, freeLift, step, type Pad, type World } from '../src/side/rush/world';
import { begin, complete, initial } from '../src/side/rush/state';
import { pad, reader } from './side-rush-kit';

// [ticks between taps, ticks each is held, offset]
export type Rhythm = [number, number, number];
export interface Outcome { id: string; won: boolean; seconds: number; falls: number; bossFalls: number; helped: boolean; world: World }

export function stage(level: Level, [every, held, shift]: Rhythm, late: number, limit = 900): Outcome {
  let w = createWorld(level),
    ticks = 0,
    falls = 0,
    bossFalls = 0,
    helped = false,
    think = reader(),
    queue: Pad[] = [];
  for (let i = 0; i < limit * 60 && w.status !== 'clear'; i++, ticks++) {
    const b = w.boss;
    if (b && b.state !== 'wait' && b.state !== 'dead') {
      queue.push(think(w));
      step(w, queue.length > late ? queue.shift()! : pad());
    } else {
      const n = (i + shift) % every;
      const asked = w.stuck > 0 && w.aid.lifts.length > 0 && !freeLift(level) && i % 180 < 30;
      step(w, { x: asked ? 0 : 1, y: asked ? 1 : 0, jump: n < held, jumped: n === 0 });
    }
    helped ||= w.helped;
    if (w.status === 'dead') {
      falls++;
      if (w.boss && w.boss.state !== 'wait') bossFalls++;
      w = createWorld(level, { post: w.post, aid: w.aid });
      think = reader();
      queue = [];
    }
  }
  return { id: level.id, won: w.status === 'clear', seconds: ticks / 60, falls, bossFalls, helped, world: w };
}

export function wholeGame(rhythm: Rhythm, late: number) {
  const state = initial();
  const stages: Outcome[] = [];
  for (const level of levels) {
    begin(state, level.id);
    const out = stage(level, rhythm, late);
    stages.push(out);
    if (!out.won) break;
    complete(state, Math.round(out.seconds * 60), out.world.pearls, out.world.big);
  }
  return { state, stages };
}

export const players: { rhythm: Rhythm; late: number }[] = [
  { rhythm: [39, 14, 0], late: 12 },
  { rhythm: [52, 30, 11], late: 18 },
  { rhythm: [24, 6, 3], late: 15 },
  { rhythm: [75, 14, 40], late: 20 },
];
