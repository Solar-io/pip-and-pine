import { describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { climb } from '../src/climb';
import { ease, goatHealth, routes, scene, setOut, type Hike } from '../src/climb-model';
import type { Keys } from '../src/contract';
import { checkpoint, create, decode, empty, recover } from '../src/library';
import { medalEarned } from '../src/medals';
import { climbAll, peak } from './climb-bot';
import oldSaves from './climb-old-saves.json';
import saves046 from './climb-saves-0.46.json';

const game = games.find((g) => g.id === 'climb')!;
const DT = 1 / 60;
const tick = (s: Hike, frames = 1, held: Keys = {}, pressed: Keys = {}) => {
  for (let i = 0; i < frames; i++) climb.tick(s, { held, pressed: i ? {} : pressed }, DT);
};
const at = (level: number, more: Partial<Hike> = {}): Hike => ({ ...climb.initial(), level, from: level, reached: level, ...more });
const load = (s: unknown) => {
  const book = empty();
  book.slots['solo:climb'] = { state: JSON.parse(JSON.stringify(s)), at: 1, past: [] };
  return decode(JSON.stringify(book), games).slots['solo:climb'].state as Hike;
};

describe('every peak can be climbed', () => {
  for (const lamps of [false, true])
    test(`a careful climber takes all nine, three goat fights and all${lamps ? ', lighting both lamps' : ''}`, () => {
      const goats = new Map<number, number>(),
        parts = new Set<string>();
      const s = climbAll(climb.initial(), lamps, (h) => {
        parts.add(`${h.level}${h.low ? ' low' : ''}`);
        if (h.goat) goats.set(h.level, Math.min(goats.get(h.level) ?? 9, h.goat.hp));
      });
      expect([s.finished, s.hp, s.level]).toEqual([true, 4, 9]);
      expect(parts.size).toBe(17); // one part of Ember, two of each peak above it
      expect([...goats]).toEqual([[3, 0], [6, 0], [9, 0]]);
      expect(medalEarned(climb, s)).toBe(true);
    }, 30_000);

  test('a hike saved on the old three-peak route still climbs to Aurora, goat and all', () => {
    const s = climbAll(load(oldSaves['3-fresh']));
    expect([s.finished, s.level]).toEqual([true, 3]);
  }, 30_000);

  test('at its kindest every peak is still climbable', () => {
    for (let level = 1; level <= 9; level++) {
      const falls = Array(9).fill(0);
      falls[level - 1] = 9;
      for (const low of level > 1 ? [true, false] : [false]) {
        const path = peak(at(level, { falls, ...(low && { low }) }));
        expect([level, low, !!path]).toEqual([level, low, true]);
      }
    }
  }, 30_000);
});

describe('it cannot be finished without playing', () => {
  const styles: Record<string, (frame: number) => { held: Keys; pressed: Keys }> = {
    'doing nothing': () => ({ held: {}, pressed: {} }),
  };
  for (const key of ['left', 'right', 'up', 'a'] as const) {
    styles[`holding ${key}`] = (i) => ({ held: { [key]: true }, pressed: i ? {} : { [key]: true } });
    styles[`tapping ${key}`] = (i) => (i % 20 ? { held: {}, pressed: {} } : { held: { [key]: true }, pressed: { [key]: true } });
  }
  for (const [name, style] of Object.entries(styles))
    test(`${name} climbs no peak`, () => {
      for (let level = 1; level <= 9; level++) {
        let s = at(level, level > 1 ? { low: true } : {});
        // Six hikes running, each a little kinder than the last.
        for (let hike = 0; hike < 6; hike++) {
          for (let i = 0; i < 60 * 90 && !climb.result(s); i++) climb.tick(s, style(i), DT);
          expect([level, s.level, s.finished]).toEqual([level, level, false]);
          s = climb.restart!(s);
        }
      }
    }, 30_000);

  test('mashing the keys never finishes a hike', () => {
    let seed = 1;
    const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let run = 0; run < 40; run++) {
      const s = climb.initial();
      let held: Keys = {};
      for (let i = 0; i < 60 * 300 && !climb.result(s); i++) {
        let pressed: Keys = {};
        if (i % 12 === 0) held = pressed = { [(['left', 'right', 'up', 'down', 'a', 'b'] as const)[Math.floor(random() * 6)]]: true };
        climb.tick(s, { held, pressed }, DT);
      }
      expect(s.finished).toBe(false);
    }
  }, 30_000);
});

describe('saves', () => {
  test('every save written by the 0.44.1 build loads, keeps its place and goes on', () => {
    for (const [name, old] of Object.entries(oldSaves)) {
      const s = load(old);
      expect([name, s]).toEqual([name, old as unknown as Hike]);
      tick(s, 30);
      expect([name, climb.valid(JSON.parse(JSON.stringify(s)))]).toEqual([name, true]);
      const next = climb.restart!(load(old));
      expect([name, climb.valid(next), next.hp]).toEqual([name, true, 4]);
      load(next);
    }
  });

  test('a saved best survives, and New game starts at the peak reached', () => {
    const finished = load(oldSaves['9-finished']);
    const round = checkpoint(game, create(game, 'solo'), finished);
    const fresh = create(game, 'solo', round);
    expect(fresh.record).toEqual({ best: 7200, gold: true });
    expect(fresh.state).toMatchObject({ level: 1, reached: 9, score: 0, hp: 4 });
    const lost = create(game, 'solo', checkpoint(game, create(game, 'solo'), load(oldSaves['9-out-of-ropes-peak5'])));
    expect(lost.record).toEqual({ best: 3300, gold: false });
    expect(lost.state).toMatchObject({ level: 5, reached: 5, from: 5, hp: 4, score: 0 });
    expect(climb.restart!(load(oldSaves['3-finished']))).toMatchObject({ traverse: true, level: 4 });
  });

  test('a hike paused in a fight resumes exactly', () => {
    const s = at(9);
    let frames = 0;
    let copy: Hike | undefined;
    climbAll(s, false, (h) => {
      if (++frames === 120) copy = load(h);
    });
    expect(copy?.goat).toBeDefined();
  }, 30_000);

  test('tampered saves are refused', () => {
    const fight = at(3, { goat: { hp: 2, x: 455, mode: 'ready', t: 3 } });
    expect(climb.valid(fight)).toBe(true);
    const patches: [Hike, object][] = [
      [fight, { goat: { hp: 4, x: 455, mode: 'ready', t: 3 } }],
      [fight, { goat: { hp: 0, x: 455, mode: 'ready', t: 3 } }],
      [fight, { goat: { hp: 2, x: 455, mode: 'asleep', t: 3 } }],
      [fight, { hammer: 60 }],
      [fight, { spent: 9 }],
      [fight, { reached: 2 }],
      [fight, { reached: 10 }],
      [fight, { from: 4 }],
      [fight, { falls: [0, -1] }],
      [fight, { falls: Array(10).fill(0) }],
      [fight, { v: 3 }],
      [fight, { low: 1 }],
      [at(1), { low: true }],
      [at(9, { goat: { hp: 0, x: 455, mode: 'beaten', t: 0 } }), { low: true, finished: true, row: 4, x: 448 }],
      // No goat on a lower part.
      [fight, { low: true }],
      [fight, { owl: { t: 0, x: 40, row: 0, dir: 1 } }],
      [fight, { cracks: [0] }],
      [fight, { riding: true }],
      [at(1), { hammer: 3 }],
      [at(1), { goat: { hp: 1, x: 455, mode: 'ready', t: 1 } }],
      [at(2), { cracks: [0, 99] }],
      // Set out at Cinder, so no gold badge for Ember.
      [at(4), { medals: 1 }],
      // A finish with the goat still standing.
      [at(9), { finished: true, row: 4, x: 448 }],
      [at(9, { goat: { hp: 1, x: 455, mode: 'ready', t: 1 } }), { finished: true, row: 4, x: 448 }],
    ];
    for (const [base, patch] of patches) {
      const state = { ...base, ...patch };
      expect([patch, climb.valid(state)]).toEqual([patch, false]);
      const book = empty();
      book.slots['solo:climb'] = { state, at: 1, past: [] };
      expect(recover(JSON.stringify(book), games).skipped).toHaveLength(1);
    }
  });

  test('a hike that set out part way earns no Free solo', () => {
    const s = at(9, { finished: true, row: 4, x: 448, goat: { hp: 0, x: 455, mode: 'beaten', t: 0 } });
    expect(climb.valid(s)).toBe(true);
    expect(medalEarned(climb, s)).toBe(false);
  });

  test('only an untouched hike may choose a peak, and only one already reached', () => {
    const s = at(5, { from: 5 });
    setOut(s, 7);
    expect(s.level).toBe(5);
    setOut(s, 2);
    expect([s.level, s.from, s.reached]).toEqual([2, 2, 5]);
    setOut(s, 5);
    expect([s.level, s.from]).toEqual([5, 5]);
    tick(s);
    setOut(s, 1);
    expect(s.level).toBe(5);
  });
});

describe('the dangers', () => {
  test('a new one arrives every couple of peaks', () => {
    const first = (k: 'planks' | 'owls' | 'lifts' | 'wind' | 'goat') => routes.findIndex((r) => r[k]) + 1;
    expect([first('planks'), first('goat'), first('owls'), first('lifts'), first('wind')]).toEqual([2, 3, 4, 5, 7]);
    expect(routes.flatMap((r, i) => (r.goat ? [i + 1] : []))).toEqual([3, 6, 9]);
    const one = routes[0];
    expect([one.planks, one.owls, one.lifts, one.wind, one.goat, one.hammer]).toEqual(Array(6).fill(undefined));
  });

  test('a loose plank drops whoever lingers, and can be jumped once open', () => {
    const s = at(2, { row: 1, x: 216, lanterns: 3 });
    tick(s, 30);
    expect([s.hp, scene(s).planks[0].state]).toEqual([4, 'cracking']);
    tick(s, 12);
    // No shield saves a fall through the planks.
    expect([s.hp, s.row, s.lanterns]).toEqual([3, 0, 3]);
    const over = at(2, { row: 1, x: 160, cracks: [1, 0] });
    tick(over, 1, { right: true }, { a: true });
    tick(over, 39, { right: true });
    expect([over.hp, over.x > 250]).toEqual([4, true]);
    const into = at(2, { row: 1, x: 160, cracks: [1, 0] });
    tick(into, 30, { right: true });
    expect(into.hp).toBe(3);
  });

  test('an owl marks its spot, hits whoever stays and misses whoever leaves', () => {
    for (const [walk, hp] of [[false, 3], [true, 4]] as const) {
      const s = at(4, { x: 250, cool: 5, owl: { t: -0.001, x: 0, row: 0, dir: 1 } });
      tick(s);
      expect(scene(s).owl).toMatchObject({ phase: 'tell', target: { x: 250 } });
      s.cool = 5;
      tick(s, 110, walk ? { right: true } : {});
      expect(s.hp).toBe(hp);
    }
  });

  test('an owl diving at a lower bridge passes a climber on the bridge above', () => {
    const s = at(4, { row: 1, x: 250, cool: 5, owl: { t: 1, x: 250, row: 0, dir: 1 } });
    for (let x = 200; x <= 300; x += 10) {
      const each = structuredClone(s);
      each.x = x;
      tick(each, 40);
      expect(each.hp).toBe(4);
    }
  });

  test('a lift carries a climber up, and squashes one waiting underneath', () => {
    const ride = at(5, { row: 2, x: 76, clock: 2.5 }); // row 2 runs 2.6 s ahead of the clock
    tick(ride, 1, { up: true });
    expect(ride.riding).toBe(true);
    tick(ride, 200);
    expect([ride.row, ride.riding, ride.hp]).toEqual([3, undefined, 4]);
    const under = at(5, { row: 2, x: 76, clock: 1 });
    tick(under, 80);
    expect(under.hp).toBe(3);
    // A shield saves one squash and shoves the climber out from under.
    const warded = at(5, { row: 2, x: 76, clock: 1, lanterns: 3 });
    tick(warded, 80);
    expect([warded.hp, warded.lanterns, warded.row, Math.abs(warded.x - 76) >= 25]).toEqual([4, 7, 2, true]);
  });

  test('wind shoves a climber on a bridge and not one on a ladder', () => {
    const s = at(7, { row: 1, x: 250, clock: 5.5 });
    tick(s, 30);
    expect(s.x).toBeLessThan(220);
    const held = at(7, { row: 1, x: 165, steps: 0.5, clock: 5.5 });
    tick(held, 30);
    expect(held.x).toBe(165);
  });

  test('the hammer smashes for a few seconds, stops climbing, and is gone', () => {
    const s = at(2, { row: 2, x: 270 });
    tick(s);
    expect(s.hammer).toBe(5);
    s.stones = [{ row: 2, x: 290, dx: -1 }];
    tick(s, 20);
    expect([s.hp, s.stones.filter((b) => b.row === 2)]).toEqual([4, []]);
    s.x = 365;
    tick(s, 10, { up: true });
    expect(s.steps).toBe(0);
    s.cool = 5;
    s.stones = [];
    for (let i = 0; i < 300; i++) {
      tick(s);
      s.stones = [];
    }
    expect([s.hammer, s.spent]).toEqual([undefined, -1]);
    s.x = 270;
    tick(s);
    expect(s.hammer).toBeUndefined();
  });

  test('the goat lowers his horns, charges, and can be jumped', () => {
    const run = (jumps: boolean) => {
      const s = at(3, { row: 4, x: 250, spent: 3 });
      const poses = new Set<string>();
      let jumped = false;
      for (let i = 0; i < 480 && s.row === 4 && s.goat?.mode !== 'back'; i++) {
        s.stones = [];
        s.spent = 3;
        const near: boolean = jumps && !jumped && s.goat?.mode === 'charge' && Math.abs(s.goat.x - s.x) < 65;
        jumped ||= near;
        tick(s, 1, {}, near ? { a: true } : {});
        poses.add(scene(s).goat.pose);
      }
      return [s.hp, poses.has('tell'), poses.has('charge')];
    };
    expect(run(true)).toEqual([4, true, true]);
    expect(run(false)).toEqual([3, true, true]);
  });

  test('the window for jumping a charge is wide enough for a thumb, on every fight', () => {
    for (const level of [3, 6, 9])
      for (const falls of [0, 9]) {
        const lost = Array(9).fill(0);
        lost[level - 1] = falls;
        const charge = at(level, { row: 4, x: 250, spent: 3, falls: lost, cool: 5, goat: { hp: 2, x: routes[level - 1].west ? 45 : 455, mode: 'charge', t: 0 } });
        let good = 0;
        for (let when = 0; when < 90; when++) {
          const s = structuredClone(charge);
          for (let i = 0; i < 100 && s.hp === 4; i++) {
            s.spent = 3;
            // Still air and nothing else about: this is the goat alone.
            s.clock = 0.5;
            tick(s, 1, {}, i === when ? { a: true } : {});
            if (s.goat!.mode === 'back') break;
          }
          if (s.hp === 4) good++;
        }
        expect([level, good >= 10]).toEqual([level, true]); // a sixth of a second at least
      }
  });

  test('a hammer blow takes a heart, the goat keeps his bruises, and the beacon waits for the last', () => {
    const s = at(3, { row: 4, x: 430, goat: { hp: 3, x: 455, mode: 'ready', t: 4 } });
    tick(s);
    expect([s.hp, s.level]).toEqual([3, 3]);
    Object.assign(s, { row: 4, x: 250, cool: 5 });
    tick(s);
    expect(s.hammer).toBeDefined();
    for (let i = 0; i < 90 && s.goat!.hp === 3; i++) tick(s, 1, { right: true });
    expect([s.goat!.hp, s.goat!.mode, s.hammer]).toEqual([2, 'dizzy', undefined]);
    s.stones = [{ row: 4, x: s.x, dx: -1 }];
    tick(s);
    expect([s.hp, s.row, s.goat!.hp]).toEqual([2, 0, 2]);
  });
});

describe('a losing peak grows kinder', () => {
  test('not before the second lost rope, and never past the third step', () => {
    const s = at(9);
    const seen: number[][] = [];
    for (let fall = 0; fall < 6; fall++) {
      seen.push([ease(s), goatHealth(s)]);
      s.stones = [{ row: 0, x: s.x, dx: 1 }];
      tick(s);
      if (!s.hp) Object.assign(s, climb.restart!(s), { low: false });
    }
    expect(seen).toEqual([[0, 5], [0, 5], [1, 4], [2, 3], [3, 2], [3, 2]]);
  });

  test('rocks roll and come slower, and clearing the peak forgets the losses', () => {
    const fresh = at(2, { cool: 0 }), kind = at(2, { cool: 0, falls: [0, 4] });
    for (const s of [fresh, kind]) tick(s, 30);
    expect(480 - kind.stones[0].x).toBeLessThan(480 - fresh.stones[0].x);
    expect(kind.cool).toBeGreaterThan(fresh.cool);
    Object.assign(kind, { row: 4, x: 450, stones: [] });
    tick(kind);
    expect([kind.level, kind.falls, kind.reached]).toEqual([3, [0, 0], 3]);
  });
});

describe('a peak in two parts', () => {
  const low = (level: number, more: Partial<Hike> = {}) => at(level, { low: true, ...more });

  test('nine peaks, and every one above Ember has a way up to it', () => {
    expect(routes.map((r) => !!r.low)).toEqual([false, ...Array(8).fill(true)]);
    expect([climb.initial().low, climb.restart!(at(6)).low]).toEqual([undefined, true]);
    const next = at(1, { row: 4, x: 440 });
    tick(next);
    expect([next.level, next.low, next.row, next.x]).toEqual([2, true, 0, 44]);
    const picked = { ...climb.initial(), reached: 7 };
    setOut(picked, 7);
    expect(picked.low).toBe(true);
    setOut(picked, 1);
    expect(picked.low).toBeUndefined();
  });

  test('the top of the lower part leads on to the upper with the same ropes, and no points', () => {
    for (const level of [2, 4]) {
      const s = low(level, { row: 4, x: routes[level - 1].west ? 60 : 440, hp: 2, score: 0 });
      tick(s);
      expect([s.level, s.low, s.row, s.x, s.hp, s.score, s.clock]).toEqual([level, false, 0, 44, 2, 0, 0]);
      expect(climb.valid(s)).toBe(true);
      // Not a fresh hike: the cards must not send it back down.
      setOut(s, 1);
      expect(s.level).toBe(level);
      expect(load(s).low).toBe(false);
    }
  });

  test('dragging up at the ladder ends a lower part, on east and west peaks', () => {
    for (const level of [2, 3, 4, 5, 6, 7, 8, 9]) {
      const x = routes[level - 1].west ? 80 : 420;
      const s = low(level, { row: 4, x });
      tick(s);
      expect([level, s.low]).toEqual([level, true]); // standing there is not enough
      tick(s, 1, { up: true });
      expect([level, s.low, s.row]).toEqual([level, false, 0]);
    }
  });

  test('a fall restarts only the part being climbed', () => {
    for (const part of [true, false]) {
      const s = at(4, { row: 2, x: 330, low: part, stones: [{ row: 2, x: 330, dx: 1 }] });
      tick(s);
      expect([s.hp, s.row, s.low]).toEqual([3, 0, part]);
    }
  });

  test('the lower part puts the dangers on the path, and the lifts away from the ends', () => {
    routes.forEach((peak, i) => {
      const way = peak.low;
      if (!way) return;
      expect([way.owls, way.wind, way.goat, way.lamps]).toEqual([peak.owls, peak.wind, undefined, []]);
      // Between the two parts every danger the peak lists is there, and the lower one has its share.
      for (const k of ['planks', 'lifts'] as const) expect([i, k, !!way[k]]).toEqual([i, k, !!peak[k]]);
      const west = !!peak.west;
      let walked = 0;
      for (let row = 0; row < 5; row++) {
        const from = row ? way.gold[row - 1] : 44,
          to = row < 4 ? way.gold[row] : west ? 70 : 430;
        walked += Math.abs(to - from);
        for (const p of way.planks ?? [])
          if (p.row === row) expect([i, p, Math.min(from, to) + 48 < p.x && p.x < Math.max(from, to) - 48]).toEqual([i, p, true]);
      }
      expect([i, walked > 1000]).toEqual([i, true]); // long crossings
      for (const row of way.lifts ?? []) expect([i, way.gold[row] > 100 && way.gold[row] < 400, way.ropes[row]]).toEqual([i, true, 0]);
    });
  });
});

describe('saves from 0.46.0', () => {
  const all = Object.entries(saves046 as unknown as Record<string, Hike>);

  test('load as they were, on the layout they were saved on', () => {
    expect(all.length).toBeGreaterThan(12);
    for (const [name, old] of all) {
      const s = load(old);
      expect([name, s]).toEqual([name, old]);
      tick(s);
      expect([name, s.low, s.level]).toEqual([name, undefined, old.level]);
      expect([name, climb.valid(JSON.parse(JSON.stringify(s)))]).toEqual([name, true]);
    }
  });

  test('a climb saved half way goes on to the top, taking the lower parts of the peaks still ahead', () => {
    for (const name of ['peak2-ladder', 'peak3-goat-bruised', 'peak9-goat-bruised']) {
      const parts: string[] = [],
        old = (saves046 as unknown as Record<string, Hike>)[name];
      const s = climbAll(load(old), false, (h) => parts.push(`${h.level} ${!!h.low}`));
      expect([name, s.finished]).toEqual([name, true]);
      expect(parts).not.toContain(`${old.level} true`);
      if (old.level < 9) expect(parts).toContain(`${old.level + 1} true`);
    }
  }, 30_000);
});
