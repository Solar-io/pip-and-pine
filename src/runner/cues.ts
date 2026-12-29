import type { Strike } from '../audio/voices';
import type { Run } from './model';

// Distance changes continuously; sound only the events, not the score.
export function runnerCues() {
  let last: Pick<Run, 'embers' | 'chase' | 'flash' | 'jump' | 'slide' | 'forks' | 'crash'> | undefined;
  return (s: Run, play: Strike) => {
    if (last) {
      if (s.crash && !last.crash) {
        play('crash', 150, .17);
        play('wood', 110, .12, .08);
      } else if (s.chase > last.chase) {
        play('wood', 90, .15);
        play('reed', 110, .1, .12);
      } else if (s.flash > last.flash) play('glass', 280, .12);
      else if (s.forks > last.forks) {
        play('reed', 440, .095);
        play('reed', s.road === 'ridge' ? 880 : 660, .09, .09);
      } else if (s.jump && !last.jump) play('spark', 406, .088);
      else if (s.slide && !last.slide) play('paper', 224, .11);
      else if (s.embers > last.embers) play('glass', [660, 825, 990, 1100][s.embers % 4], .069);
    }
    const { embers, chase, flash, jump, slide, forks, crash } = s;
    last = { embers, chase, flash, jump, slide, forks, crash };
  };
}
