import { expect, test } from 'bun:test';
import { TILE } from '../src/side/art';
import { levels, level } from '../src/side/hop/levels';
import { parseRoom } from '../src/side/hop/parse';
import { places } from '../src/side/hop/state';
import { createWorld, powers, step, BOSS_HP, type World } from '../src/side/hop/world';
import { solve } from './side-solver';
import { climbs, stand } from './side-hop-slow';

const guarded = ['keep', 'lamp'];

test('every level parses: one start, a way out, three seals, one checkpoint at most', () => {
  expect(levels.length).toBeGreaterThanOrEqual(8);
  expect(places.filter((p) => p.kind !== 'house' && p.kind !== 'quay').map((p) => p.id).sort()).toEqual(levels.map((l) => l.id).sort());
  for (const def of levels) {
    const rooms = [parseRoom(def.main), ...(def.bonus ? [parseRoom(def.bonus)] : [])];
    const spawns = rooms.flatMap((r) => r.spawns);
    expect([def.id, spawns.filter((s) => s.kind === 'seal').map((s) => s.n).sort()]).toEqual([def.id, [0, 1, 2]]);
    expect([def.id, spawns.filter((s) => s.kind === 'goal').length]).toEqual([def.id, guarded.includes(def.id) ? 0 : 1]);
    expect(spawns.filter((s) => s.kind === 'post').length).toBeLessThanOrEqual(1);
    if (def.bonus) {
      expect(rooms[0].doors.size).toBeGreaterThan(0);
      expect(rooms[0].back).toBeDefined();
      expect(rooms[1].doors.size).toBeGreaterThan(0);
    }
  }
  expect(() => parseRoom([['T?!']])).toThrow();
});

const spot = (w: World, at: number, kind: string, n?: number) => w.scenes[at].room.spawns.find((s) => s.kind === kind && (n === undefined || s.n === n));
// Into the hidden room by ducking on its log.
function cellar(w: World) {
  const door = [...w.scenes[0].room.doors][0],
    cols = w.scenes[0].grid.cols;
  return solve(w, { at: 0, col: door % cols, row: Math.floor(door / cols) - 1, done: (v) => v.at === 1 })!;
}

for (const def of levels.filter((l) => !guarded.includes(l.id)))
  test(`${def.id}: every exit is reachable with the real physics`, () => {
    const w = createWorld(def);
    let exits = 0;
    w.scenes.forEach((scene, at) => {
      for (const goal of scene.room.spawns.filter((s) => s.kind === 'goal' || s.kind === 'secret')) {
        const from = at ? cellar(w) : w;
        const won = solve(from, { at, col: goal.col, row: goal.row, done: (v) => v.status === 'clear' });
        expect([def.id, goal.kind, won?.secret]).toEqual([def.id, goal.kind, goal.kind === 'secret']);
        exits++;
      }
    });
    expect(exits).toBe(def.id === 'hollow' ? 2 : 1);
  }, 60_000);

test('every golden seal can be collected', () => {
  for (const def of levels) {
    const w = createWorld(def);
    for (let n = 0; n < 3; n++) {
      const at = spot(w, 0, 'seal', n) ? 0 : 1;
      const seal = spot(w, at, 'seal', n)!;
      let from: World | null = at ? cellar(w) : w;
      // The route finder has only a sense of direction: long climbs and flights get waypoints.
      if (def.id === 'oak' && seal.row < 10) for (const [c, r] of climbs.oak.slice(0, -1)) from = solve(from!, stand(c, r));
      if (def.id === 'moon' && n < 2) from = solve(from!, { at: 0, col: 24, row: 8, done: (v) => v.hero.power === 'glide' });
      // A seal high over a wall wants a full meter first, then height.
      const soar = (v: World) =>
        Math.abs(v.hero.x - seal.col * TILE) / TILE + Math.abs(v.hero.y - seal.row * TILE) / TILE + (v.hero.flight > 0 ? -5 : 10 - v.hero.meter * 8);
      const got = solve(from!, { at, col: seal.col, row: seal.row, done: (v) => !!(v.seals & (1 << n)), ...(def.id === 'moon' && n === 0 && { score: soar }) });
      expect(`${def.id} seal ${n + 1} ${!!got}`).toBe(`${def.id} seal ${n + 1} true`);
    }
  }
}, 240_000);

test('holding right and hammering jump clears nothing, whatever the hero carries', () => {
  for (const def of levels) {
    let furthest = 0;
    for (const run of [false, true])
      for (const power of powers)
        for (const period of [0, 4, 12, 20, 30, 48, 80])
          for (const held of period ? [3, 14, 30] : [0]) {
            const w = createWorld(def, { power });
            let down = false;
            for (let i = 0; i < 60 * 60 && w.status === 'play'; i++) {
              const jump = !!period && i % period < Math.min(held, period - 1);
              step(w, { x: 1, y: 0, run, jump, jumped: jump && !down, acted: i % 20 === 0 });
              down = jump;
              furthest = Math.max(furthest, w.hero.x);
            }
            expect([def.id, run, power, period, held, w.status === 'clear']).toEqual([def.id, run, power, period, held, false]);
          }
    expect(furthest).toBeGreaterThan(3 * TILE);
  }
}, 120_000);

test('doing nothing clears nothing, and nor does holding any one direction', () => {
  for (const def of levels)
    for (const [x, y] of [[0, 0], [-1, 0], [0, 1], [0, -1], [1, 0]]) {
      const w = createWorld(def);
      for (let i = 0; i < 60 * 120 && w.status === 'play'; i++) step(w, { x, y, run: false, jump: false, jumped: false, acted: false });
      expect([def.id, x, y, w.status === 'clear']).toEqual([def.id, x, y, false]);
    }
}, 60_000);

// The hearts and patience a guardian has after 0, 2, 3, 4 and 6 falls.
test.each([0, 2, 3, 4, 6])('Grumblemoss can be reached and beaten after %i falls', (falls) => {
  const start = BOSS_HP - Math.max(0, falls - 1);
  const help = { power: falls >= 2 ? ('big' as const) : ('small' as const), shield: falls >= 4 };
  let w = createWorld(level('keep')!, { ...help, bossHp: start, patience: falls * 0.2 });
  const gate = w.scenes[0].room.gate!;
  w = solve(w, { at: 0, col: gate + 2, row: 9, done: (v) => v.boss!.state !== 'sleep' && v.hero.x > (gate + 2) * TILE })!;
  expect(w).not.toBeNull();
  const tricks = new Set<string>();
  for (let hp = start; hp > 0; hp--) {
    let trick = '';
    const next = solve(w, {
      at: 0, col: gate + 2, row: 9,
      done: (v) => {
        if (v.boss!.hp >= hp) return false;
        trick = v.hero.vy < 0 && v.hero.y + v.hero.h <= v.boss!.y + 8 ? 'stomp' : 'shell';
        return true;
      },
      score: (v) => {
        const b = v.boss!;
        if (b.state === 'stunned') return Math.abs(b.x + b.w / 2 - v.hero.x) / TILE;
        const shell = v.scenes[0].foes.find((f) => f.x > v.scenes[0].room.gate! * TILE);
        if (shell) return 3 + Math.abs(shell.x - v.hero.x) / TILE + (shell.state === 'shell' ? 0 : 3) + (b.hp > 4 ? 100 : 0);
        return 40 - v.t * 0.4;
      },
    }, 300_000);
    expect([hp, !!next]).toEqual([hp, true]);
    tricks.add(trick);
    w = next!;
  }
  expect(w.boss!.state).toBe('dead');
  // Fresh, he needs more than one trick.
  if (!falls) expect([...tricks].sort()).toEqual(['shell', 'stomp']);
  for (let i = 0; i < 200; i++) step(w);
  expect(w.status).toBe('clear');
}, 120_000);

test('in his thorns a stomp hurts instead', () => {
  const w = createWorld(level('keep')!, { power: 'big' });
  const b = w.boss!;
  Object.assign(b, { state: 'stunned', hp: 4, ground: true });
  Object.assign(w.hero, { x: b.x + 20, y: b.y - w.hero.h - 2, vy: 200 });
  for (let i = 0; i < 4; i++) step(w);
  expect([b.hp, w.hero.power]).toEqual([4, 'small']);
});
