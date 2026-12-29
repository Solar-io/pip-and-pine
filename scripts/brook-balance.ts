// bun scripts/brook-balance.ts [--trace]. Taps are [zero-based tick, direction]
// before that tick. Stamps count completed ticks. Full sets use only cabinet input.
import { brook, brookBudget, brookPlace } from '../src/action/brook';
import type { Keys } from '../src/contract';

type Hop = ReturnType<typeof brook.initial>;
type Tap = 'up' | 'left' | 'right';
const boxes = [60, 220, 420];
const empty = {};
function step(s: Hop, frames: number, key?: Tap) {
  const pressed: Keys = key ? { [key]: true } : empty;
  for (let i = 0; i < frames; i++) brook.tick(s, { pressed: i ? empty : pressed, held: empty }, 1 / 60);
}

// Hold Up across one stretch. On the top raft let it carry us through the box.
function cross(s: Hop, goal: number) {
  const lives = s.lives, mail = s.mail;
  for (let i = 0; i < 360 && s.lives === lives; i++) {
    brook.tick(s, { pressed: empty, held: { up: true } }, 1 / 60);
    if (goal ? s.row === goal && !s.leap : s.mail !== mail) return true;
  }
  return false;
}

// Find a run of consecutive good launch frames, not a single frame-perfect jump.
// A player can wait on the grass and hold up through each group of lanes.
function opening(s: Hop, goal: number) {
  const idle = { ...s, queue: [], fx: [] };
  let streak = 0;
  for (let i = 0; i < Math.min(900, s.remaining ?? 900); i++) {
    const probe = { ...idle, queue: [], fx: [] };
    streak = cross(probe, goal) ? streak + 1 : 0;
    if (streak === 13) return i - 6;
    step(idle, 1);
  }
  return -1;
}

/** A route saved before places: course 2, or with `classic` the unmarked one before that. */
export function start(classic: boolean, level = 1, leg = 0) {
  const s = brook.initial();
  for (const field of 'got spike otter safe halt calm lagR lagW dizzy baa'.split(' ')) Reflect.deleteProperty(s, field);
  if (classic) {
    for (const field of ['course', 'level', 'remaining']) Reflect.deleteProperty(s, field);
    s.lives = 5;
  } else {
    s.course = 2;
    s.level = level;
    s.remaining = brookBudget(level, leg);
  }
  return s;
}
/** A new route, at the start of any level. */
export function fresh(level = 1) {
  const s = brook.initial();
  s.level = level;
  s.remaining = brookBudget(level, 0);
  return s;
}

type Move = 'up' | 'left' | 'right' | 'down' | undefined;
const moves: Move[] = ['up', undefined, 'left', 'right', 'down'];
const copy = (s: Hop): Hop => ({ ...s, queue: Array.isArray(s.queue) ? [...s.queue] : s.queue, fx: [] });
const letters = (s: Hop) => 3 * (s.level! - 1) + (s.mail & 1) + ((s.mail >> 1) & 1) + ((s.mail >> 2) & 1);
function play(s: Hop, move: Move, frames: number) {
  const next = copy(s);
  step(next, frames, move as Tap);
  return next;
}
/**
 * Breadth first over one decision every ten ticks, so the first answer is also the quickest.
 * Only cabinet input moves the rabbit. Returns the state after the letter arrives, or null;
 * `path` receives the decisions that got it there.
 */
export function deliver(from: Hop, path: Move[] = []) {
  let layer = [{ s: copy(from), moves: [] as Move[] }];
  const lives = from.lives,
    goal = letters(from) + 1;
  for (let turn = 0; turn < 200 && layer.length; turn++) {
    const next: typeof layer = [],
      seen = new Set<string>();
    for (const { s, moves: before } of layer)
      for (const move of moves) {
        const t = play(s, move, 10);
        if (t.lives < lives) continue;
        if (letters(t) === goal) {
          path.push(...before, move);
          return t;
        }
        const key = [t.row, Math.round(t.x / 6), t.got, t.spike, t.otter, t.halt! > 0, t.calm! > 0, t.dizzy! > 0, t.leap > 0].join();
        if (!seen.has(key)) {
          seen.add(key);
          next.push({ s: t, moves: [...before, move] });
        }
      }
    layer = next;
  }
  return null;
}
/** Six letters of a new route as taps, for replaying in a browser. */
export function route() {
  let s = fresh(1),
    frame = 0;
  const taps: [number, Tap][] = [],
    stamps: number[] = [];
  while (stamps.length < 6) {
    const path: Move[] = [],
      t = deliver(s, path);
    if (!t) throw Error('The new route no longer clears');
    for (const move of path) {
      if (move) taps.push([frame, move as Tap]);
      frame += 10;
    }
    stamps.push(frame);
    s = t;
    if (stamps.length < 6) {
      step(s, 19);
      frame += 19;
    }
  }
  return { stamps, frame, taps, mail: s.mail, level: s.level, lives: s.lives };
}
/** Three letters from the start of a level: the finished state, or the letter that could not be sent. */
export function clear(level: number, delay = 0) {
  let s = fresh(level);
  step(s, delay);
  for (let letter = 0; letter < 3; letter++) {
    const t = deliver(s);
    if (!t) return { level, letter, state: null };
    step(t, 19);
    s = t;
  }
  return { level, letter: 3, state: s };
}

/**
 * A scripted person. They plan one bank ahead, press only every `think` ticks, want a gap
 * that is still there `margin` ticks later, press up to `late` ticks late, and now and then
 * hop without looking.
 */
export type Person = { think: number; margin: number; late: number; careless: number; seed: number };
export const careful: Person = { think: 12, margin: 6, late: 3, careless: 0, seed: 1 };
export const clumsy: Person = { think: 30, margin: 12, late: 9, careless: 0.02, seed: 1 };

/** The presses that reach the next bank or the mailbox, one for each of the person's turns. */
function plan(from: Hop, person: Person, rows: boolean[]) {
  let layer: { s: Hop; moves: Move[] }[] = [{ s: from, moves: [] }];
  const goal = letters(from) + 1,
    bank = (row: number) => row < from.row && rows[row];
  for (let turn = 0; turn * person.think < 60 * 14 && layer.length; turn++) {
    const next: typeof layer = [],
      seen = new Set<string>();
    for (const { s, moves: path } of layer)
      for (const move of moves) {
        const t = play(s, move, person.think);
        if (t.lives < from.lives) continue;
        // Would a late press still be safe?
        if (move && play(play(s, undefined, person.margin), move, person.think).lives < from.lives) continue;
        if (letters(t) === goal || (bank(t.row) && !t.leap)) return [...path, move];
        const key = [t.row, Math.round(t.x / 8), t.got, t.spike, t.otter, t.halt! > 0, t.calm! > 0, t.dizzy! > 0].join();
        if (!seen.has(key)) {
          seen.add(key);
          next.push({ s: t, moves: [...path, move] });
        }
      }
    layer = next;
  }
  return null;
}
export function travel(person: Person, goal: number, s: Hop = fresh(1), give = 60 * 60 * 20) {
  let seed = person.seed,
    ticks = 0,
    deaths = 0,
    began = 0,
    path: Move[] = [],
    expected = '';
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const levels: number[] = [];
  const run = (move: Move, frames: number) => {
    const before = s.lives,
      level = s.level!;
    step(s, frames, move as Tap);
    ticks += frames;
    if (s.level! > level) {
      levels.push((ticks - began) / 60);
      began = ticks;
    }
    if (s.lives < before) deaths++;
  };
  const where = (t: Hop) => [t.level, t.mail, t.lives, t.row, Math.round(t.x / 16)].join();
  while (s.lives && s.level! < goal && ticks < give) {
    if (s.wait) {
      run(undefined, 1);
      path = [];
      continue;
    }
    if (!path.length || person.late || where(s) !== expected) {
      // Banks are the rows without a lane, as the painted field shows them.
      const banks = brookPlace(s).rows.map((r) => r.kind === 'grass');
      path = plan(s, person, banks) ?? plan(s, { ...person, margin: 0 }, banks) ?? [undefined];
    }
    let move = path.shift();
    expected = where(play(s, move, person.think));
    if (random() < person.careless) move = 'up';
    if (move) run(undefined, Math.floor(random() * (person.late + 1)));
    run(move, person.think);
  }
  return { level: s.level!, lives: s.lives, seconds: ticks / 60, deaths, levels };
}
export function run(order: number[], phase: number, level = 1, classic = false) {
  const s = start(classic, level);
  const taps: [number, Tap][] = [];
  const stamps: number[] = [];
  let frame = 0;
  function input(frames: number, tap?: Tap) {
    if (tap) taps.push([frame, tap]);
    step(s, frames, tap);
    frame += frames;
  }
  input(phase);
  for (const box of order) {
    const lives = s.lives, mail = s.mail;
    for (let i = 0; i < 5 && s.x !== boxes[box]; i++) input(10, s.x < boxes[box] ? 'right' : 'left');
    for (const goal of [7, 4, 0]) {
      const delay = opening(s, goal);
      if (delay < 0) break;
      input(delay);
      for (let i = 0; i < 36 && s.lives === lives && s.mail === mail; i++) {
        input(10, 'up');
        if (s.row === goal) break;
      }
      if (s.lives !== lives || (goal ? s.row !== goal : s.mail === mail)) break;
    }
    if (s.mail === mail || s.lives !== lives) break;
    stamps.push(frame);
    if (stamps.length < order.length) input(19);
  }
  return { stamps, frame, taps, mail: s.mail, level: s.level, lives: s.lives };
}

export const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// Give blind play every start frame in a 15-second interval. Count any open box.
export function straight(mail: number, classic = false) {
  const s = start(classic, 1, mail === 0 ? 0 : mail === 1 ? 1 : 2);
  s.mail = mail;
  const wins = [];
  for (let i = 0; i < 900; i++) {
    if (cross({ ...s, queue: [], fx: [] }, 0)) wins.push(i);
    step(s, 1);
  }
  return wins;
}

// Single-attempt probes start on the home verge. Do not spend a timed player's
// whole budget setting up a phase: use the same first 12 seconds in both builds.
function sample(classic: boolean, leg: number, policy: 'up' | 'blind' | 'active') {
  const passed = [0, 0, 0];
  for (let i = 0; i < 180; i++) {
    const s = start(classic, 1, leg);
    const box = i % 3;
    s.mail = leg === 0 ? 0 : leg === 1 ? 1 << ((box + 1) % 3) : 7 ^ (1 << box);
    step(s, i * 4);
    if (policy !== 'up') {
      for (let j = 0; j < 5 && s.x !== boxes[box]; j++) step(s, 10, s.x < boxes[box] ? 'right' : 'left');
    }
    for (const [index, goal] of [7, 4, 0].entries()) {
      if (policy === 'active') {
        const delay = opening(s, goal);
        if (delay < 0) break;
        step(s, delay);
      }
      if (!cross(s, goal)) break;
      passed[index]++;
    }
  }
  return passed;
}

if (import.meta.main && Bun.argv.includes('--journey')) {
  const mean = (a: number[]) => (a.reduce((t, n) => t + n, 0) / a.length).toFixed(1);
  console.log('quickest letter run per level, seconds (search):');
  for (let level = 1; level <= 13; level++) {
    const r = clear(level);
    console.log(' level', level, r.state ? (letters(r.state) - 3 * (level - 1) === 3 || r.state.level! > level ? 'finishable' : '?') : `stuck at letter ${r.letter + 1}`);
  }
  for (const [name, person] of [['careful', careful], ['clumsy', clumsy]] as const) {
    const runs = Array.from({ length: 12 }, (_, i) => travel({ ...person, seed: i + 1 }, 14));
    console.log(name, 'reached', runs.map((r) => r.level).join(' '));
    console.log(' finished all 13:', runs.filter((r) => r.level === 14).length, '/ 12; misses', mean(runs.map((r) => r.deaths)), '; minutes', mean(runs.map((r) => r.seconds / 60)));
    console.log(' seconds per level', Array.from({ length: 13 }, (_, i) => {
      const t = runs.flatMap((r) => r.levels.slice(i, i + 1));
      return t.length ? mean(t) : '-';
    }).join(' '));
    // The same person on the three crossings that take turns.
    const old = Array.from({ length: 12 }, (_, i) => travel({ ...person, seed: i + 1 }, 14, start(false)));
    console.log(' old route: seconds per level', mean(old.flatMap((r) => r.levels)), '; reached', mean(old.map((r) => r.level)));
  }
} else if (import.meta.main) {
  if (Bun.argv.includes('--trace')) {
    const r = route();
    if (r.level !== 3 || r.lives !== 3) throw Error('Level-three replay no longer clears');
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log('letter policy attempts grass bank delivered');
    for (const classic of [true, false]) {
      console.log(classic ? 'classic' : 'new', [0, 1, 5].map(mail => straight(mail, classic).length));
      for (let n = 0; n < 3; n++) {
        for (const policy of ['up', 'blind', 'active'] as const) {
          console.log(n + 1, policy, 180, ...sample(classic, n, policy));
        }
      }
    }
    // The active proxy has lookahead and no fatigue. It is not a human win rate.
    for (const classic of [true, false]) {
      const sets = Array.from({ length: 200 }, (_, i) => run(orders[i % orders.length], i * 4, 1, classic));
      const clears = sets.filter(r => r.stamps.length === 3);
      const seconds = clears.reduce((total, r) => total + r.frame, 0) / clears.length / 60;
      console.log(classic ? 'classic' : 'new', 'full active sets', clears.length, '/ 200, mean seconds', seconds.toFixed(2));
    }
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 25]) {
      const results = orders.flatMap(order => [0, 27, 97, 143, 193, 237].map(delay => run(order, delay, level)));
      console.log('Level', level, 'no-loss sets', results.filter(r => r.stamps.length === 3).length, '/', results.length);
    }
  }
}
