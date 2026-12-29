// Scripted anglers. Each one plays through the same controls a person has.
import type { Input, Keys } from '../src/contract';
import { buy, depart, hush, initial, resize, restart, species, tick, worth, UPGRADES } from '../src/angler/model';
import { BED, H, WATER, type Angler, type Fish, type Species } from '../src/angler/types';

const DT = 1 / 60;
export type Bot = (s: Angler) => Partial<Input>;

/** Repeatable mistakes. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const toward = (s: Angler, x: number): Keys => (s.boat < x - 5 ? { right: true } : s.boat > x + 5 ? { left: true } : {});
const step = (s: Angler, y: number, rate: number) => [Math.max(-rate * DT, Math.min(rate * DT, y - s.hook.y))];

/** What a pair of hands can manage. The careful player has the first set. */
export interface Hands {
  react: number; // seconds before a change in the fish is answered
  blunder: number; // share of those changes that go unanswered
  shake: number; // how far off, in units, the hook hangs from where it was meant to
  dawdle: number; // seconds of looking about before each new cast
  choice: number; // picks blindly among this many of the best fish in view
}
export const steady: Hands = { react: 0.2, blunder: 0, shake: 0, dawdle: 0, choice: 1 };
export const average: Hands = { react: 0.38, blunder: 0.06, shake: 7, dawdle: 0.8, choice: 2 };
export const slow: Hands = { react: 0.65, blunder: 0.2, shake: 18, dawdle: 3, choice: 5 };
/** The youngest at the table: loses the first trip one time in three on a phone. */
export const small: Hands = { react: 0.9, blunder: 0.3, shake: 22, dawdle: 4, choice: 6 };

interface Style {
  only?: Species[];
  parked?: boolean; // never touches the boat
  deepest?: boolean; // every cast goes to the end of the line
  blind?: boolean; // reels half a second on, half off, whatever the fish does
  hands?: Hands;
  seed?: number; // of the hands' own mistakes, apart from the sea's
}

/** Careful play, or careful play with one lazy habit. */
export function angling({ only, parked, deepest, blind, hands = steady, seed = 1 }: Style = {}): Bot {
  const rand = random(seed),
    gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  let target = 0,
    since = 0,
    seen = 0, // when the fish's last change was noticed
    fight = '',
    missed = false,
    looking = 0,
    slip = 0, // how far this cast hangs from where it should
    frame = 0,
    rowing = false;
  const careful: Bot = (s) => {
    frame++;
    const limit = deepest ? BED : BED - 34;
    if (s.held) {
      target = 0;
      looking = hands.dawdle;
      if (blind) return { held: frame % 60 < 30 ? { up: true } : {} };
      // A person needs a moment to see the fish change its mind.
      if (s.fight !== fight) {
        fight = s.fight;
        seen = frame;
        missed = rand() < hands.blunder;
      }
      const noticed = !missed && frame - seen >= hands.react * 60;
      const holding = noticed && (s.fight === 'dive' || s.fight === 'bolt' || s.fight === 'still');
      const off = s.hook.x - s.boat;
      const keys: Keys = holding || s.tension > 0.75 || Math.abs(off) > 75 ? {} : { up: true };
      // Steady hands feel a run begin; the others have to see it.
      const running = s.fight === 'run' && (noticed || hands === steady);
      if (running || (Math.abs(off) > 20 && s.fight !== 'run')) Object.assign(keys, toward(s, s.hook.x + (running ? s.run * 15 : 0)));
      for (const h of s.hazards) {
        const near = Math.abs(h.x - s.hook.x);
        if (s.fight !== 'run' && ((h.kind === 'shark' && near < 130 * (1 - 3 * hands.blunder) && Math.abs(h.y - s.hook.y) < 90) || (h.kind === 'jelly' && near < 30 && h.y < s.hook.y + 10))) {
          const away = h.x < s.boat ? 'right' : 'left';
          const cornered = away === 'right' ? s.boat > s.w - 40 : s.boat < 40;
          keys[cornered ? (away === 'right' ? 'left' : 'right') : away] = true;
        }
      }
      return { held: keys };
    }
    if (s.junk) return { held: { up: true } };
    if ((looking -= DT) > 0) return {};
    const fresh = (x: number) => !s.quiet || Math.abs(x - s.quietX) > hush(s) + 15;
    const usable = (f: Fish) =>
      (!only || only.includes(f.kind)) && f.kind !== 'oldtom' && species[f.kind].top < limit && f.y <= limit + 8 && !f.mood && fresh(f.x + f.dir * 40);
    let fish = s.fish.find((f) => f.id === target && usable(f));
    // Patience runs only once the boat is in place.
    if (!rowing) since += DT;
    if (!fish || since > 5) {
      // Coins for the time it will take: the row there, then the haul up.
      const rate = (f: Fish) => worth(s, f.kind) / (1 + Math.abs(f.x + f.dir * 70 - s.boat) / 260 + (f.y - WATER) / 200);
      const pool = s.fish.filter((f) => usable(f) && !(since > 5 && f.id === target));
      const floor = deepest ? Math.max(...pool.map((f) => f.y)) - 50 : 0;
      const next = pool.filter((f) => f.y >= floor).sort((a, b) => rate(b) - rate(a))[Math.floor(rand() * hands.choice)];
      if (next) {
        fish = next;
        target = next.id;
        since = 0;
        slip = hands.shake * gauss();
      }
    }
    if (!fish) return deepest ? { dragY: step(s, limit, 300) } : {};
    const depth = deepest ? limit : Math.min(limit, fish.y + slip);
    // Koi shy from a boat moving close by, so row well past them.
    const reach = fish.kind === 'koi' ? 140 : 70;
    const ahead = Math.max(20, Math.min(s.w - 20, fish.x + fish.dir * reach + slip * 2));
    // How far in front of the fish's nose the boat sits.
    const lead = (s.boat - fish.x) * fish.dir;
    // Row right round in front, then ship the oars until it has passed.
    if (lead < -10 || lead > reach * 2) rowing = true;
    if (Math.abs(s.boat - ahead) < 8) rowing = false;
    const parkedKeys = rowing ? toward(s, ahead) : {};
    switch (fish.kind) {
      case 'lanternfish': {
        // Wait underneath, then lift the lure through the fish.
        const below = deepest ? limit : Math.min(limit, fish.y + 30 + slip);
        const lifting = lead > -6 && lead < 30 && s.hook.y > fish.y - 14;
        return { held: parkedKeys, dragY: step(s, lifting ? fish.y - 40 : below, lifting ? 80 : 300) };
      }
      default:
        // Drop in front of it and hold still while it comes to look.
        return { held: parkedKeys, dragY: step(s, depth, fish.kind === 'darter' ? 55 : 300) };
    }
  };
  if (!parked) return careful;
  return (s) => {
    const input = careful(s);
    return { ...input, held: { ...input.held, left: false, right: false } };
  };
}

export const idle: Bot = () => ({});
export const reelAlways: Bot = () => ({ held: { up: true, a: true } });
/** Never touches the boat: holds the hook down and lifts whatever takes it. */
export const lowered: Bot = (s) => ({ held: s.held ? { up: true } : { down: true } });
export function sweep(): Bot {
  let way: 'left' | 'right' = 'right';
  return (s) => {
    if (s.held) return { held: { up: true } };
    if (s.boat > s.w - 20) way = 'left';
    if (s.boat < 20) way = 'right';
    return { held: { down: true, [way]: true } };
  };
}

function shop(s: Angler) {
  for (const key of ['reel', 'strength', 'hooks', 'reel', 'strength', 'reel', 'strength', 'hooks'] as const) {
    const level = s.upgrades[key];
    if (level < UPGRADES.find((u) => u.key === key)!.prices.length && !buy(s, key)) break;
  }
}

export interface Trip {
  stage: number;
  takings: number;
  goal: number;
  hooks: number;
}
function run(bot: Bot, s: Angler) {
  for (let i = 0; i < 130 * 60 && s.phase === 'fishing'; i++) tick(s, { held: {}, pressed: {}, ...bot(s) }, DT);
}
/** A whole voyage, shopping between trips. `goals` stands in for the game's own, to try others out. */
export function play(bot: Bot, width: number, seed = 7, goals?: readonly number[], s = initial(seed, width)) {
  const trips: Trip[] = [];
  while (s.phase === 'fishing') {
    if (goals) s.goal = goals[s.stage - 1];
    const { stage, goal } = s;
    run(bot, s);
    trips.push({ stage, takings: s.takings, goal, hooks: s.hooks });
    if ((s.phase as string) !== 'shop') break;
    shop(s);
    depart(s);
  }
  return { s, trips };
}
/** Voyage after voyage through the game's own New game, until one is won: how many that took. */
export function tries(bot: Bot, width: number, seed: number, most = 12) {
  let s = initial(seed, width);
  for (let n = 1; ; n++) {
    play(bot, width, seed, undefined, s);
    if (s.phase === 'won' || n === most) return s.phase === 'won' ? n : Infinity;
    s = restart(s);
    resize(s, width / H);
  }
}
/** One trip of one stage with a set tackle box, so goals cannot flatter the comparison. */
export function trip(bot: Bot, width: number, stage: number, seed: number) {
  const s = initial(seed, width);
  const level = Math.min(3, Math.floor(stage / 2));
  Object.assign(s.upgrades, { reel: level, strength: level, hooks: 0 });
  s.phase = 'shop';
  s.stage = stage - 1;
  depart(s);
  run(bot, s);
  return s.takings;
}
