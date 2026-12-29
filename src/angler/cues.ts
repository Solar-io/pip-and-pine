import type { Strike } from '../audio/voices';
import { WATER, type Angler } from './types';

// The sea moves all the time; only the things that happen to the line make a sound.
export function anglerCues() {
  let last: { wet: boolean; fish: number; takings: number; hooks: number; surge: boolean; stall: number; junk: number; phase: string; stage: number; record: boolean } | undefined;
  return (s: Angler, play: Strike) => {
    const now = {
      wet: s.hook.y > WATER, fish: s.held?.id ?? 0, takings: s.takings, hooks: s.hooks, surge: s.surge,
      stall: s.stall, junk: s.junk, phase: s.phase, stage: s.stage,
      record: !!s.prize && s.prize.weight > s.prize.was,
    };
    if (last && now.stage === last.stage) {
      if (now.phase !== last.phase && now.phase !== 'fishing') {
        if (now.phase === 'lost') {
          play('horn', 196, .1);
          play('horn', 147, .09, .2);
        } else [523, 659, 784, 1047].forEach((hz, k) => play('bell', hz, .075, k * .11));
      } else if (now.hooks < last.hooks) {
        play('crash', 160, .16);
        play('wood', 220, .11, .06);
      } else if (now.takings > last.takings) {
        play('coin', 990, .085);
        play('coin', 1320, .07, .07);
        // A record rings out over the water.
        if (now.record) [784, 988, 1175, 1568].forEach((hz, k) => play('bell', hz, .07, .16 + k * .09));
      } else if (now.stall > last.stall) play('spark', 300, .12);
      else if (now.fish && !last.fish) {
        play('marimba', 587, .1);
        play('marimba', 880, .08, .07);
      } else if (now.junk && !last.junk) play('wood', 180, .12);
      else if (now.surge && !last.surge) play('reed', 233, .1);
      else if (now.wet && !last.wet) play('splash', 300, .1);
    }
    last = now;
  };
}
