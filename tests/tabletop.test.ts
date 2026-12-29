import { test, expect } from 'bun:test';
import { games } from '../src/catalog';
import { create, decode, empty, slot, step } from '../src/library';
import { sections } from '../src/contract';
import { random } from './relays-play';
import { vocabulary } from '../src/wordplay/lexicon';

// Freeze the exact subset documented in VOCABULARY.md, not just its word count.
test('both word games ship the reviewed public-domain ENABLE subset', () => {
  const text = vocabulary().join('\n') + '\n';
  expect(new Bun.CryptoHasher('sha256').update(text).digest('hex')).toBe(
    '75a4391a8fb5f7e2857d22bc0208d64d45948e487dcc316244afa7ad11736ec8',
  );
});

test('a 66-table library and an interrupted CPU turn can coexist through a restart', () => {
  const library = empty();
  const tables = games.filter((game) => sections.Tabletop.some((id) => id === game.id));
  for (const game of games) {
    if (tables.includes(game) || ['runner', 'spades', 'hearts', 'dominoes', 'angler', 'tansy', 'mudpie', 'rustwood', 'rumble', 'rush', 'thunderbell', 'overcrest'].includes(game.id)) continue;
    for (const mode of game.modes) {
      if (mode === 'together' && ['draw', 'holdem', 'stud'].includes(game.id)) continue;
      if (['solo:eights', 'together:color', 'together:fuse'].includes(slot(game.id, mode))) continue; // newer modes
      library.slots[slot(game.id, mode)] = create(game, mode);
    }
  }
  const before = structuredClone(library);
  expect(Object.keys(before.slots)).toHaveLength(66);
  for (const game of tables) {
    if (!game.cpu) continue;
    const key = slot(game.id, 'solo');
    let round = create(game, 'solo');
    // Seed 1550 opens Pebble with two sixes. A four-action cap stops on the
    // human seat. Bound the loop but play through the entire opening turn.
    const prior = Math.random;
    try {
      Math.random = random(1550);
      for (let i = 0; i < 40 && game.turn(round.state) === 0; i++) {
        const next = step(game, round, 'solo', game.cpu(round.state));
        expect(next).not.toBe(round);
        round = next;
      }
    } finally {
      Math.random = prior;
    }
    expect(game.turn(round.state)).toBe(1);
    library.slots[key] = round;
    const loaded = decode(JSON.stringify(library), games);
    const resumed = loaded.slots[key];
    expect(resumed).toEqual(round);
    const reply = step(game, resumed, 'solo', game.cpu(resumed.state));
    expect(reply).not.toBe(resumed);
    expect(reply.past).toEqual([]);
    expect(game.valid(reply.state, 'solo')).toBe(true);
    library.slots[key] = reply;
  }
  const after = decode(JSON.stringify(library), games);
  for (const [key, round] of Object.entries(before.slots)) expect(after.slots[key]).toEqual(round);
});
