// A new player: right thumb tapping at any old rhythm, left thumb only pushing right.
// Nowhere may that player be held for good. Past act 1 he gets on only when the springs take
// him, and the run is marked as helped, though its time still counts.
import { describe, expect, test } from 'bun:test';
import { levels } from '../src/side/rush/levels';
import { surface, type Level } from '../src/side/rush/level';
import { begin, complete, initial } from '../src/side/rush/state';
import { createWorld, freeLift, MERCY, noAid, step, type Aid, type World } from '../src/side/rush/world';
import { pad } from './side-rush-kit';

// [ticks between taps, ticks each is held, offset]: none of it timed to anything on screen.
const rhythms: [number, number, number][] = [[39, 14, 0], [39, 14, 20], [24, 6, 3], [52, 30, 11], [75, 14, 40], [96, 45, 7], [31, 3, 0]];

// Plays from where the world stands until x, respawning as the game does.
function novice(start: World, level: Level, [every, held, shift]: [number, number, number], goal: number, seconds: number, pulls = true) {
  let w = start;
  for (let i = 0; i < seconds * 60; i++) {
    const n = (i + shift) % every;
    // Past act 1 the springs ask for one pull down: a new player does as the screen says,
    // late and held for half a second, at no particular moment.
    const asked = pulls && w.stuck > 0 && w.aid.lifts.length > 0 && !freeLift(level) && i % 180 < 30;
    step(w, { x: asked ? 0 : 1, y: asked ? 1 : 0, jump: n < held, jumped: n === 0 });
    if (w.status === 'clear' || w.hero.x >= goal) return { out: true, at: w.hero.x, took: i / 60, helped: w.helped, stuck: w.stuck };
    if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
  }
  return { out: false, at: w.hero.x, took: seconds, helped: w.helped, stuck: w.stuck };
}
const stand = (level: Level, x: number, y: number) => {
  const w = createWorld(level);
  const track = level.tracks.findIndex((t) => t.points[0].x <= x && t.points.at(-1)!.x >= x && t.points.some((p) => Math.abs(p.y - y) < 1 && Math.abs(p.x - x) < 40));
  Object.assign(w.hero, { x, y, ground: true, track });
  return w;
};

test('a novice finishes Shell Lagoon', () => {
  const level = levels[0];
  for (const rhythm of rhythms) {
    const run = novice(createWorld(level), level, rhythm, level.goal.x, 240);
    expect([rhythm, run.out, run.out || Math.round(run.at)]).toEqual([rhythm, true, true]);
  }
}, 30000);

for (const level of levels)
  describe(level.name, () => {
    test('no basin holds a novice for long', () => {
      for (const sluice of level.sluices)
        for (const rhythm of rhythms) {
          const run = novice(stand(level, sluice.from + 30, sluice.floor), level, rhythm, sluice.to + 40, 20);
          expect([sluice.from, rhythm, run.out]).toEqual([sluice.from, rhythm, true]);
        }
    });
    // The hint shows while the wait is over two seconds, so climbing out has to end it.
    test('the basin hint goes once he is out', () => {
      for (const sluice of level.sluices)
        for (const rhythm of rhythms) {
          const w = stand(level, sluice.from + 30, sluice.floor);
          for (let i = 0; i < 180; i++) step(w, pad());
          expect(w.stuck).toBeGreaterThan(2);
          const run = novice(w, level, rhythm, sluice.to + 40, 30);
          expect([sluice.from, rhythm, run.out, run.stuck]).toEqual([sluice.from, rhythm, true, 0]);
        }
    }, 30000);
    test('running and jumping alone gets out of every basin', () => {
      for (const sluice of level.sluices)
        for (const rhythm of rhythms) {
          const run = novice(stand(level, sluice.from + 30, sluice.floor), level, rhythm, sluice.to + 40, 30, false);
          expect([sluice.from, rhythm, run.out]).toEqual([sluice.from, rhythm, true]);
          // Past act 1 it is the springs, firing by themselves, and that counts as help.
          if (!freeLift(level)) expect([run.took >= MERCY, run.helped]).toEqual([true, true]);
        }
    }, 30000);
    test('pulling down on the slope gets out unaided', () => {
      for (const sluice of level.sluices)
        for (const back of [200, 160, 115, 60]) {
          const x = sluice.to - back;
          const track = level.tracks.findIndex((t) => t.kind === 'ground' && surface(t, x) && t.points[0].x <= sluice.from + 30);
          const ground = surface(level.tracks[track], x)!;
          const w = createWorld(level);
          Object.assign(w.hero, { x, y: ground.y, angle: ground.angle, ground: true, track });
          for (let i = 0; i < 45; i++) step(w, pad(0, 1));
          for (let i = 0; i < 180 && w.hero.x < sluice.to + 40; i++) step(w, pad(1));
          expect([sluice.from, back, w.hero.x >= sluice.to + 40, w.helped]).toEqual([sluice.from, back, true, false]);
        }
    });
    test('from every checkpoint a novice reaches the next', () => {
      const ends = [...level.posts.slice(1).map((p) => p.x), level.boss ? level.boss.left : level.goal.x];
      level.posts.forEach((_, post) => {
        const end = ends[post];
        if (end <= level.posts[post].x) return;
        for (const rhythm of rhythms) {
          const run = novice(createWorld(level, { post }), level, rhythm, end, 90);
          expect([post, rhythm, run.out, run.out || Math.round(run.at)]).toEqual([post, rhythm, true, true]);
        }
      });
    }, 30000);
    test('a respawn has room to get going', () => {
      for (const post of level.posts.slice(1)) {
        const next = Math.min(...[...level.tracks.filter((t) => t.kind === 'ground').map((t) => t.points.at(-1)!.x), ...level.thorns.map((t) => t.x - t.w / 2)].filter((x) => x > post.x));
        expect([post.x, next - post.x >= 240]).toEqual([post.x, true]);
      }
    });
  });

// Past the lesson of act 1, running and tapping gets on only by waiting for the springs in
// every basin, and a run finished that way is marked as helped.
const lazy: [number, number, number][] = [...rhythms, [16, 2, 1], [23, 20, 9], [33, 8, 5], [44, 40, 2], [61, 3, 0], [130, 60, 25]];
for (const level of levels.slice(1))
  test(`running and tapping finishes ${level.name} only with help, and its time still counts`, () => {
    const all: Aid = { falls: [], bridges: level.pits.map((_, i) => i), lifts: level.sluices.map((_, i) => i), slips: level.loops.flatMap((_, i) => [i, i]) };
    let rides = 0;
    for (const [aid, every, held, shift] of lazy.flatMap(([a, b, c]) => [[noAid(), a, b, c], [all, a, b, c]] as const)) {
      let w = createWorld(level, { aid });
      let helped = w.helped;
      const carried = new Set<number>();
      const waits: number[] = [];
      for (let i = 0; i < 60 * 360 && w.status !== 'clear'; i++) {
        const n = (i + shift) % every;
        const waited = w.stuck;
        step(w, { x: 1, y: 0, jump: n < held, jumped: n === 0 });
        helped ||= w.helped;
        const basin = level.sluices.findIndex((s) => w.hero.x > s.from && w.hero.x < s.to);
        // A ride on the basin springs sets the lift's rest.
        if (w.lift === 0.6) {
          carried.add(basin);
          waits.push(waited);
        }
        if (w.status === 'dead') w = createWorld(level, { post: w.post, aid: w.aid });
      }
      rides += waits.length;
      expect(waits.filter((t) => t < MERCY - 0.1)).toEqual([]);
      if (w.status !== 'clear') continue;
      const state = initial();
      begin(state, level.id);
      const best = complete(state, w.ticks, w.pearls, w.big);
      expect([every, held, shift, helped, carried.size, best.time, state.records[level.id].time]).toEqual([every, held, shift, true, level.sluices.length, true, w.ticks]);
    }
    expect(rides).toBeGreaterThan(0);
  }, 30000);
