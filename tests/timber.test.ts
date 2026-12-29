import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { climb } from '../src/climb';
import { checkpoint, create, decode, empty } from '../src/library';
import { medalEarned } from '../src/medals';

const game = games.find((g) => g.id === 'climb')!;
const idle = { held: {}, pressed: {} };

test('Timber: the third summit opens six distinct climbs; only the ninth awards the finish', () => {
  const s = climb.initial();
  const book = empty();
  let round = create(game, 'solo');
  for (let peak = 1; peak <= 9; peak++) {
    expect(climb.status(s)).toContain(`Peak ${peak}/9`);
    if (peak > 1) {
      // The top of the lower part first: it leads on to the upper without finishing anything.
      Object.assign(s, { row: 4, x: [4, 6, 8].includes(peak) ? 48 : 448 });
      climb.tick(s, idle, 1 / 60);
      expect([s.level, s.low, s.row]).toEqual([peak, false, 0]);
    }
    Object.assign(s, { row: 4, x: [4, 6, 8].includes(peak) ? 48 : 448, lanterns: 3, score: 800 * peak - 500 });
    // The beacons on 3, 6 and 9 stay shut until the goat has been seen off.
    if (peak % 3 === 0) s.goat = { hp: 0, x: peak === 6 ? 45 : 455, mode: 'beaten', t: 0 };
    climb.tick(s, idle, 1 / 60);
    expect(s.finished).toBe(peak === 9);
    expect(medalEarned(climb, s)).toBe(peak === 9);
    round = checkpoint(game, round, structuredClone(s));
    book.slots['solo:climb'] = round;
    expect(decode(JSON.stringify(book), games)).toEqual(book);
  }
  expect(climb.result(s)).toContain('All lamps');
  expect(create(game, 'solo', round).record).toEqual({ best: 7200, gold: true });
});

test('Timber: reject mixed routes, extra summits, impossible stone beats and premature wins', () => {
  const s = climb.initial();
  for (const patch of [
    { traverse: false }, { traverse: undefined, level: 4 }, { level: 10 }, { level: 4, reached: 4, beat: 2 },
    { medals: 512 }, { finished: true }, { score: 7501 }, { traverse: undefined, score: 5001 },
  ]) expect(climb.valid({ ...s, ...patch })).toBe(false);
});

test('Timber: new gold ladders, reversed chutes and mid-rung saves agree', () => {
  const rails = [350, 432, 192, 405, 292, 446];
  for (const [index, x] of rails.entries()) {
    const s = { ...climb.initial(), level: index + 4, reached: index + 4, x, cool: 0 };
    // Copper's first gold ladder is a lift now; a hike saved part way up it still finishes the climb.
    if (index === 3) s.steps = 0.1;
    const up = { held: { up: true }, pressed: {} };
    climb.tick(s, up, 1 / 60);
    expect(s.stones[0].dx).toBe(index % 2 ? -1 : 1);
    expect(s.steps).toBeGreaterThan(0);
    const book = empty();
    book.slots['solo:climb'] = { state: s, at: 1, past: [] };
    const saved = decode(JSON.stringify(book), games).slots['solo:climb'].state as typeof s;
    for (let tick = 0; tick < 30; tick++) climb.tick(saved, up, 1 / 60);
    expect([saved.x, saved.row]).toEqual([x, 1]);
  }
});
