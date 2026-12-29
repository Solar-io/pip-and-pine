import { test, expect } from 'bun:test';
import { games } from '../src/catalog';
import { sections, type Mode, type Id } from '../src/contract';
import { browse, groupGames } from '../src/sections';
import { slot, create, empty, decode, HISTORY, MAX_BYTES } from '../src/library';

const modes: Mode[] = ['solo', 'together'];
test('every registered game has a complete, unique listing and a real preview', async () => {
  expect(new Set(games.map((g) => g.id)).size).toBe(69);
  expect(games.map((g) => g.id)).toEqual(Object.values(sections).flat());
  for (const g of games) {
    expect(g.rules.length).toBeGreaterThanOrEqual(2);
    expect(g.blurb.length).toBeGreaterThan(15);
    if (g.id === 'runner') expect(g.minutes).toBe('Endless');
    else expect(g.minutes).toMatch(/min|^Full match$/);
    const bytes = await Bun.file(`art/previews/${g.id}.webp`).bytes();
    expect(Buffer.from(bytes.subarray(8, 12)).toString()).toBe('WEBP');
    expect(bytes.length).toBeGreaterThan(3000);
  }
});
for (const m of modes)
  test(`${m} has no missing, duplicate or wrong-mode boxes; recent saves sort first`, () => {
    const available = games.filter((g) => g.modes.includes(m));
    expect(available.length).toBe(m === 'solo' ? 69 : 32);
    const saved = Object.fromEntries(available.map((g, i) => [g.id, i]));
    const rows = groupGames(available, m, saved, browse());
    expect(rows[0].title).toBe('Continue playing');
    expect(rows[0].ids).toEqual(
      available
        .slice(-5)
        .reverse()
        .map((g) => g.id),
    );
    expect(rows.flatMap((r) => r.ids).sort()).toEqual(available.map((g) => g.id).sort());
    for (const [name, ids] of Object.entries(sections)) {
      const subset = groupGames(available, m, saved, { section: name as keyof typeof sections, query: '' });
      expect(subset.flatMap((r) => r.ids)).toEqual(ids.filter((id) => available.some((g) => g.id === id)));
    }
  });
test('search finds aliases and has a genuine no-results state', () => {
  const lookup = (q: string) =>
    groupGames(games, 'solo', {}, { ...browse(), query: q }).flatMap((g) => g.ids);
  expect(lookup('free cell')).toEqual(['freecell']);
  expect(lookup('  Draughts ')).toEqual(['checkers']);
  expect(lookup('nine mens')).toEqual(['morris']);
  expect(lookup('solitaire')).toContain('spider');
  expect(lookup('tabletop')).toEqual([...sections.Tabletop]);
  expect(lookup('letter tiles')).toEqual(['loom']);
  expect(lookup('unknown xyz')).toHaveLength(0);
});
test('Tabletop mode, privacy and rollback policy is enforced on untrusted saves', () => {
  const tables = games.filter((game) => sections.Tabletop.some((id) => id === game.id));
  expect(tables.map((game) => game.id)).toEqual([...sections.Tabletop]);
  for (const game of tables) {
    expect(game.modes.slice().sort()).toEqual(game.id === 'dewdrop' ? ['solo'] : ['solo', 'together']);
    expect(!!game.cpu).toBe(game.id !== 'dewdrop');
    expect(!!game.privateHands).toBe(game.id === 'loom');
    expect(game.noUndo || game.privateHands).toBe(true);
    for (const mode of game.modes) {
      const book = empty();
      const r = create(game, mode);
      book.slots[slot(game.id, mode)] = r;
      expect(game.result(r.state, mode)).toBeNull();
      expect(decode(JSON.stringify(book), games)).toEqual(book);
      r.past.push(r.state);
      expect(() => decode(JSON.stringify(book), games)).toThrow();
      r.past = [];
      r.state = null;
      expect(() => decode(JSON.stringify(book), games)).toThrow();
    }
  }
});

test('all 101 slots with full undo stacks survive one backup, including legacy v1 keys', () => {
  const lib = empty(),
    prior = empty(),
    legacy = empty();
  const first: Id[] = ['klondike', 'eights', 'golf', 'four', 'reversi', 'kalah'];
  for (const g of games)
    for (const mode of g.modes) {
      const r = create(g, mode);
      const k = slot(g.id, mode);
      const added = k === 'solo:eights' || k === 'together:color' || k === 'together:fuse' || ['spades', 'hearts', 'dominoes'].includes(g.id); // newer than these backups
      if (first.includes(g.id) && !added) legacy.slots[k] = structuredClone(r);
      if (!g.privateHands && !g.noUndo) r.past = Array(HISTORY).fill(r.state);
      lib.slots[k] = r;
      if (!added && g.id !== 'runner' && g.id !== 'angler' && g.id !== 'tansy' && g.id !== 'mudpie' && g.id !== 'rustwood' && g.id !== 'rumble' && g.id !== 'rush' && g.id !== 'thunderbell' && g.id !== 'overcrest' && !sections.Tabletop.some((id) => id === g.id) && !(mode === 'together' && ['draw', 'holdem', 'stud'].includes(g.id))) prior.slots[k] = r;
    }
  expect(Object.keys(prior.slots)).toHaveLength(66);
  expect(decode(JSON.stringify(prior), games)).toEqual(prior);
  expect(Object.keys(legacy.slots)).toHaveLength(9);
  expect(Object.keys(lib.slots)).toHaveLength(101);
  expect(decode(JSON.stringify(legacy), games)).toEqual(legacy);
  const bytes = JSON.stringify(lib);
  expect(bytes.length).toBeLessThan(MAX_BYTES);
  expect(decode(bytes, games)).toEqual(lib);
});
