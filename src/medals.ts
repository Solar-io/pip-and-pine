import type { Game, Id, sections } from './contract';
import { sealCount, SEALS, finished } from './side/hop/state';
import { ACTS, BIG, bigTotal, cleared } from './side/rush/state';
import { champion, wins } from './mudpie/model';
import { events } from './rumble/career';
import { wins as tourWins } from './rumble/state';

type Field = (typeof sections)['Arcade' | 'Tower defense'][number];
interface Trial {
  title: string;
  goal: string;
  // Judge this run alone. Shelf history never qualifies a later run for a medal.
  earned: (s: any) => boolean;
}
const trials: Record<Field, Trial> = {
  pinewatch: {
    title: 'Unbroken pass',
    goal: 'Finish a pass without losing a heart.',
    earned: (s) => s.lives === 8,
  },
  lanes: {
    title: 'Eight bright nights',
    goal: 'Save the festival with all 6 hearts.',
    earned: (s) => s.hp === 6,
  },
  quarry: { title: 'Stone guardian', goal: 'Finish with all 5 hearts.', earned: (s) => s.lives === 5 },
  rally: {
    title: 'Alpine gold',
    goal: 'Finish first in under 65 seconds.',
    earned: (s) => s.time < 65 && s.rivals.every((r: { distance: number }) => r.distance <= s.distance),
  },
  brook: {
    title: 'Special delivery',
    goal: 'Reach level 3 by delivering six letters in one run.',
    earned: (s) => s.level >= 3,
  },
  star: {
    title: 'Ace pilot',
    goal: 'Clear the skies with 3 hull points or more.',
    earned: (s) => s.hull >= 3,
  },
  reef: {
    title: 'Pearl diver',
    goal: 'See off a guardian reef with 2 serves or more.',
    // A finished three-reef game keeps the rule it was played under.
    earned: (s) =>
      s.lives >= 2 &&
      (s.v ? (s.stage === 'clear' || s.stage === 'done') && s.board % 10 === 9 : s.bed === 2 && !s.coral.replaceAll('.', '')),
  },
  fuse: {
    title: 'Quick fuse',
    goal: 'Win a match against the computer with 30 seconds to spare.',
    // A one-yard round is judged as it ever was; a cup remembers its quick win.
    earned: (s) => s.v ? s.quick : !!s.crew[0] && s.crew.slice(1).every((r: unknown) => !r) && s.spare >= 30,
  },
  glow: {
    title: 'Moonlit trail',
    goal: 'Clear a maze in Root Tunnels or deeper with 3 hearts.',
    // Old two-grove saves keep the rule they were played under.
    earned: (s) =>
      s.v ? (s.stage === 'clear' || s.stage === 'done') && s.level >= 4 && s.hearts >= 3 : s.level === 1 && s.hearts === 3 && !s.lights.trim(),
  },
  blocks: {
    title: 'High country',
    goal: 'Clear 18 rows with at least 2,700 points.',
    earned: (s) => s.lines >= 18 && s.score >= 2700,
  },
  coil: {
    title: 'River giant',
    goal: 'Hold first alone for 10 seconds.',
    earned: (s) => s.kind === 'creek-arena-v1' ? s.lead === 600 :
      s.snakes[0].alive &&
      s.snakes[0].body.length >= 35 &&
      s.snakes.slice(1).some((r: { alive: boolean }) => r.alive),
  },
  runner: {
    title: 'Fire keeper',
    goal: 'Run 500 m and collect 50 embers in the same run.',
    earned: (s) => s.distance - (s.from ?? 0) >= 500 && s.embers >= 50,
  },
  angler: {
    title: 'Legend of the Hole',
    goal: 'Land Old Tom and finish all six trips.',
    earned: (s) => s.phase === 'won' && s.tom,
  },
  tansy: {
    title: 'Every last letter',
    goal: `Beat Old Longshanks and find all ${SEALS} golden seals.`,
    earned: (s) => finished(s) && sealCount(s) === SEALS,
  },
  mudpie: {
    title: 'The Golden Pie',
    goal: 'Win a season with at least four first places in it.',
    earned: (s) => champion(s) && wins(s) >= 4,
  },
  rustwood: {
    title: 'Never turned back',
    goal: 'Clear the five stages on foot without using Continue.',
    // The five that came first: the ride added later takes no medal away.
    earned: (s) => ['sawmill', 'gorge', 'railyard', 'foundry', 'storm'].every((id) => s.clean.includes(id)),
  },
  rush: {
    title: 'Every last pearl',
    goal: `Beat the pike and bring home all ${BIG} big pearls.`,
    earned: (s) => cleared(s) === ACTS && bigTotal(s) === BIG,
  },
  rumble: {
    title: 'King of the Bowl',
    goal: `Win all ${events.length} races on the tour.`,
    earned: (s) => tourWins(s) === events.length,
  },
  thunderbell: {
    title: 'Clean climb',
    goal: 'Beat the Bellwarden without using Continue.',
    earned: (s) => !!s.clean,
  },
  overcrest: {
    title: 'Summit sweep',
    goal: 'Win three stars in every event.',
    earned: (s) => Object.keys(s.stars).length === 15 && Object.values(s.stars).every((n) => n === 3),
  },
  climb: {
    title: 'Free solo',
    goal: 'Climb from the first peak to the last beacon without losing a rope.',
    earned: (s) => s.finished && s.hp === 4 && (s.from ?? 1) === 1,
  },
};
const classicBrook: Trial = {
  title: trials.brook.title,
  goal: 'Deliver all three letters with 4 lives left or more.',
  earned: (s) => s.mail === 7 && s.lives >= 4,
};

const classicCoil: Trial = {
  ...trials.coil,
  goal: 'Reach 35 links with a rival still swimming.',
};

export function trial(id: Id, state?: unknown): Trial | undefined {
  // Fuse Run's gold is against the computer, so a two-player table is not offered it.
  if (id === 'fuse' && (state as { players?: number } | undefined)?.players === 2) return undefined;
  // Summit Stack's gold belongs to the climb, so endless and the races are not offered it.
  if (id === 'blocks' && (state as { way?: string } | undefined)?.way) return undefined;
  if (id === 'brook' && state && typeof state === 'object' && !('course' in state)) return classicBrook;
  if (id === 'coil' && state && typeof state === 'object' && !('kind' in state)) return classicCoil;
  return Object.hasOwn(trials, id) ? trials[id as Field] : undefined;
}

export function medalEarned(cart: Pick<Game, 'id' | 'result'>, state: unknown) {
  return cart.result(state, 'solo') !== null && !!trial(cart.id, state)?.earned(state);
}
