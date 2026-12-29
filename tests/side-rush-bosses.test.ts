// The five machines, the second acts' gadgets, and a slow player getting through all of it.
import { describe, expect, test } from 'bun:test';
import { HITS, hovers, PATIENT, type Boss } from '../src/side/rush/boss';
import { pen, type BossKind, type Level } from '../src/side/rush/level';
import { levels } from '../src/side/rush/levels';
import { valid } from '../src/side/rush/state';
import { createWorld, gone, noAid, SINKS, stamp, step, SURFACES, type World } from '../src/side/rush/world';
import { pad } from './side-rush-kit';
import { players, wholeGame } from './side-rush-slow';

const bosses = levels.filter((l) => l.boss);
const course = (build: (p: ReturnType<typeof pen>) => unknown): Level => {
  const p = pen('test', 'Test', 'lagoon', '');
  p.flat(400);
  build(p);
  return p.done();
};
const run = (w: World, ticks: number, p = pad(), watch?: (w: World) => void) => {
  for (let i = 0; i < ticks && w.status === 'play'; i++) {
    step(w, p);
    watch?.(w);
  }
};
// A deck on its own, with the hero stood on it and the machine put where the test wants it.
const deck = (kind: BossKind, set: Partial<Boss> = {}, x = 200) => {
  const level = course((p) => p.arena(kind));
  const w = createWorld(level);
  Object.assign(w.hero, { x: level.boss!.left + x, y: level.boss!.floor, ground: true });
  Object.assign(w.boss!, set);
  return w;
};

describe('the machines', () => {
  test('every place ends at its own', () => {
    expect(bosses.map((l) => [l.theme, l.act, l.boss!.kind])).toEqual([
      ['lagoon', 2, 'crab'], ['reeds', 2, 'frog'], ['cliffs', 2, 'winch'], ['millworks', 2, 'grinder'], ['moonfalls', 2, 'pike'],
    ]);
  });
  // From the post before the deck, as a respawn would have it.
  for (const level of bosses)
    test(`standing still or holding one way never gets past ${level.boss!.kind}`, () => {
      for (const held of [pad(), pad(1), pad(-1), pad(0, 1), pad(0, 0, true)]) {
        let w = createWorld(level, { post: level.posts.length - 1 });
        run(w, 90, pad(1));
        for (let i = 0; i < 60 * 120; i++) {
          step(w, held);
          if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
        }
        expect([held.x, held.y, held.jump, w.status === 'clear']).toEqual([held.x, held.y, held.jump, false]);
      }
    }, 30000);
  test('falling at a deck slows the machine, lengthens its rest and at last takes a hit off it', () => {
    for (const level of bosses) {
      const kind = level.boss!.kind;
      const at = (falls: number) => createWorld(level, { aid: { ...noAid(), falls: Array(falls).fill(level.boss!.left + 100) } });
      expect([0, 1, 2, 4, 9].map((n) => [at(n).boss!.ease, at(n).boss!.max])).toEqual([
        [0, HITS[kind]], [0, HITS[kind]], [1, HITS[kind]], [2, HITS[kind] - 1], [2, HITS[kind] - 1],
      ]);
      expect([at(0).helped, at(2).helped]).toEqual([false, true]);
    }
  });
  test('every one says what is coming before it can hurt', () => {
    for (const level of bosses) {
      const w = deck(level.boss!.kind);
      let warned = 0;
      run(w, 60 * 3, pad(), (w) => {
        if (w.boss!.state === 'warn') warned++;
        if (w.boss!.state !== 'attack') expect(w.cues).not.toContain('hurt');
      });
      expect(warned).toBeGreaterThan(60);
    }
  });
  test('the crab is jumped while it scuttles and hit curled while it rests', () => {
    const w = deck('crab', { state: 'attack', x: 0 });
    const { left, floor } = w.boss!.arena;
    Object.assign(w.boss!, { x: left + 500, aim: left + 56 });
    w.hero.shield = true;
    run(w, 90);
    expect(w.hero.shield).toBe(false);
    // Walking into it at rest does nothing; a jump counts.
    const open = () => deck('crab', { state: 'open', x: left + 500, y: floor }, 500);
    const walking = open();
    run(walking, 20);
    expect([walking.boss!.hp, walking.status]).toEqual([3, 'play']);
    const curled = open();
    Object.assign(curled.hero, { y: floor - 50, ground: false, ball: true, vy: 100 });
    run(curled, 5);
    expect([curled.boss!.hp, curled.boss!.state]).toEqual([2, 'hurt']);
  });
  test('the frog lands on its shadow, ripples both ways and is hit from above', () => {
    const w = deck('frog');
    run(w, 1);
    Object.assign(w.boss!, { state: 'warn', t: 0 });
    run(w, 50);
    const aim = w.boss!.aim;
    expect(w.boss!.parts.map((p) => [p.pose, p.x])).toEqual([['shadow', aim]]);
    w.hero.x = w.boss!.arena.left + 500;
    let ripples = 0;
    run(w, 130, pad(), (w) => (ripples = Math.max(ripples, w.boss!.parts.filter((p) => p.pose === 'wave').length)));
    expect([ripples, Math.abs(w.boss!.x - aim) < 1]).toEqual([2, true]);
  });
  test('the wheel drops its cogs on marked spots, throws off a jumper and yields to a roll', () => {
    const w = deck('grinder');
    run(w, 2);
    Object.assign(w.boss!, { state: 'warn', t: 0 });
    run(w, 1);
    const marks = w.boss!.parts.filter((p) => p.pose === 'shadow').map((p) => p.x);
    expect([marks.length, w.boss!.parts.filter((p) => p.pose === 'cog').map((p) => p.x)]).toEqual([3, marks]);
    const { left, floor } = w.boss!.arena;
    const open = () => deck('grinder', { state: 'open', x: left + 400, y: floor }, 400);
    const jumper = open();
    Object.assign(jumper.hero, { y: floor - 70, ground: false, ball: true, vy: 100 });
    run(jumper, 8);
    expect([jumper.boss!.hp, jumper.hero.vy < 0, jumper.status]).toEqual([4, true, 'play']);
    const roller = open();
    Object.assign(roller.hero, { x: left + 340, gsp: 250, roll: true });
    run(roller, 20);
    expect(roller.boss!.hp).toBe(3);
  });
  test('after two rests go begging, a player who has tried need only touch it', () => {
    for (const kind of ['crab', 'frog', 'grinder'] as const) {
      const touch = (missed: number, tried: boolean) => {
        const w = deck(kind, { state: 'open', missed }, 400);
        const { left, floor } = w.boss!.arena;
        Object.assign(w.boss!, { x: left + 400, y: floor });
        w.tried = tried;
        run(w, 5);
        return [w.boss!.hp < w.boss!.max, w.helped];
      };
      expect([touch(0, true), touch(PATIENT, false), touch(PATIENT, true)]).toEqual([[false, false], [false, false], [true, true]]);
    }
  });
  test('the winch and the pike give the same mercy, counting each rest that goes begging', () => {
    for (const kind of ['winch', 'pike'] as const) {
      // Walked into while it squats: the right answer is a dash.
      const touch = (missed: number, tried: boolean) => {
        const w = deck(kind, { state: 'open', t: 1, missed }, 400);
        const { left, floor } = w.boss!.arena;
        Object.assign(w.boss!, { x: left + 400, y: floor, aim: left + 400, hp: w.boss!.max - 1 });
        w.tried = tried;
        run(w, 5);
        return [w.boss!.hp < w.boss!.max - 1, w.helped];
      };
      expect([touch(0, true), touch(PATIENT, false), touch(PATIENT, true)]).toEqual([[false, false], [false, false], [true, true]]);
      const idle = deck(kind, { state: 'open' });
      run(idle, 60 * 6);
      expect(idle.boss!.missed).toBe(1);
    }
  });
  // Running at the machine and tapping, at any old rhythm: never a dash.
  for (const level of bosses.filter((l) => hovers(l.boss!.kind)))
    test(`running and tapping beats the ${level.boss!.kind} in the end, with help`, () => {
      const rhythms = [[39, 14, 0], [39, 14, 20], [24, 6, 3], [52, 30, 11], [75, 14, 40], [96, 45, 7], [31, 3, 0], [16, 2, 1], [44, 40, 2], [61, 3, 0]];
      const won = rhythms.filter(([every, held, shift]) => {
        let w = createWorld(level, { post: level.posts.length - 1 });
        for (let i = 0; i < 60 * 360; i++) {
          const n = (i + shift) % every,
            b = w.boss!;
          const chasing = b.state !== 'wait' && b.state !== 'dead' && Math.abs(b.x - w.hero.x) > 30;
          step(w, pad(chasing ? Math.sign(b.x - w.hero.x) : 1, 0, n < held, n === 0));
          if (w.status === 'clear') {
            expect(w.helped).toBe(true);
            return true;
          }
          if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
        }
        return false;
      });
      expect(won.length).toBeGreaterThanOrEqual(9);
    }, 30000);
  // Thumb held right and never back: he ends up against the far wall, so it must come to him.
  for (const level of bosses.filter((l) => hovers(l.boss!.kind) || l.boss!.kind === 'grinder'))
    test(`a child who only holds right beats the ${level.boss!.kind} in the end, with help`, () => {
      const rhythms = [[39, 14, 0], [39, 14, 20], [24, 6, 3], [52, 30, 11], [75, 14, 40], [96, 45, 7], [31, 3, 0], [16, 2, 1], [44, 40, 2], [61, 3, 0]];
      const won = rhythms.filter(([every, held, shift]) => {
        let w = createWorld(level, { post: level.posts.length - 1 });
        for (let i = 0; i < 60 * 360; i++) {
          const n = (i + shift) % every;
          step(w, pad(1, 0, n < held, n === 0));
          if (w.status === 'clear') {
            expect(w.helped).toBe(true);
            return true;
          }
          if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
        }
        return false;
      });
      expect(won.length).toBe(rhythms.length);
    }, 30000);
  test('the winch and the pike come down on him only once mercy is due, and never fall to idle thumbs', () => {
    for (const level of bosses.filter((l) => hovers(l.boss!.kind))) {
      const kind = level.boss!.kind;
      const restsAt = (missed: number, tried: boolean) => {
        const w = deck(kind, { state: 'open', missed }, 700);
        w.tried = tried;
        run(w, 1);
        return [w.boss!.aim - w.boss!.arena.left, w.helped];
      };
      expect([restsAt(PATIENT - 1, true), restsAt(PATIENT, false), restsAt(PATIENT, true)]).toEqual([[110, false], [110, false], [680, true]]);
      // One jump, then hands off: the high belly is always out of a standing child's reach.
      let w = createWorld(level, { post: level.posts.length - 1 });
      run(w, 90, pad(1));
      run(w, 1, pad(1, 0, true, true));
      for (let i = 0; i < 60 * 240; i++) {
        step(w, pad());
        if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
      }
      expect(w.status).toBe('play');
    }
  }, 30000);
});

describe('the second acts', () => {
  test('a clam bounces, higher for a held jump', () => {
    const level = course((p) => p.gadget('clam', 100, 48, 28).flat(600));
    const top = (jump: boolean) => {
      const w = createWorld(level, {});
      let least = w.hero.y;
      run(w, 150, pad(1, 0, jump), (w) => (least = Math.min(least, w.hero.y)));
      return level.posts[0].y - least;
    };
    expect(top(false)).toBeGreaterThan(150);
    expect(top(true)).toBeGreaterThan(top(false) + 80);
  });
  test('a lily bears him briefly, sinks, and floats again', () => {
    const level = course((p) => p.lily(20, 40).flat(600));
    const i = level.tracks.findIndex((t) => t.kind === 'lily');
    const w = createWorld(level);
    Object.assign(w.hero, { x: level.tracks[i].points[0].x + 50, y: level.tracks[i].points[0].y, ground: true, track: i });
    run(w, SINKS * 60 - 5);
    expect([gone(w, i), w.hero.track, w.hero.ground]).toEqual([false, i, true]);
    run(w, 40);
    expect([gone(w, i), w.hero.track === i && w.hero.ground]).toEqual([true, false]);
    run(w, SURFACES * 60);
    expect(gone(w, i)).toBe(false);
  });
  test('the wind carries him over a gap no jump would clear', () => {
    const over = (wind: boolean) => {
      const level = course((p) => {
        if (wind) p.gadget('wind', 0, 360, 380, -260);
        p.gap(360).flat(600);
      });
      const w = createWorld(level);
      run(w, 60 * 5, pad(1));
      return w.hero.x > level.pits[0].to && w.status !== 'dead';
    };
    expect([over(true), over(false)]).toEqual([true, false]);
  });
  test('moonlight makes one jump go much further', () => {
    const air = (moon: boolean) => {
      const level = course((p) => {
        if (moon) p.gadget('moon', -500, 900, 600, -100);
        p.flat(900);
      });
      const w = createWorld(level);
      run(w, 1, pad(0, 0, true, true));
      let ticks = 0;
      while (!w.hero.ground) run(w, 1, pad(0, 0, true), () => ticks++);
      return ticks;
    };
    expect(air(true)).toBeGreaterThan(air(false) * 1.7);
  });
  test('a stamper rattles before it falls, and hurts only when down', () => {
    expect([0, 1.9, 2.5].map((t) => stamp(t, 0).pose)).toEqual(['up', 'warn', 'down']);
    const level = course((p) => p.gadget('stamper', 100, 40, 90).flat(600));
    const w = createWorld(level);
    Object.assign(w.hero, { x: level.gadgets[0].x + 20, shield: true });
    run(w, 2.25 * 60);
    expect(w.hero.shield).toBe(true);
    run(w, 30);
    expect(w.hero.shield).toBe(false);
  });
});

describe('a slow, clumsy player', () => {
  for (const [i, { rhythm, late }] of players.entries())
    test(`number ${i + 1} gets through all ten acts and every machine`, () => {
      const { state, stages } = wholeGame(rhythm, late);
      expect(stages.filter((s) => s.won).map((s) => s.id)).toEqual(levels.map((l) => l.id));
      expect(Object.keys(state.records).length).toBe(levels.length);
      expect(valid(JSON.parse(JSON.stringify(state)))).toBe(true);
    }, 30000);
});
