// Only synthetic positions, one human decision away from the end in Together.
import { games } from '../src/catalog';
import { decode, empty, slot } from '../src/library';
import { yearsLastTurn } from '../tests/years-kit';
import { pebbleFixture } from '../tests/relays-fixtures';
import { ribbonLastTurn } from '../tests/ribbon-kit';
import { harborLastTurn } from '../tests/harbor-kit';
import { placed } from '../tests/post-kit';
import { nearWinLoom, wildLoom, contestedLoom } from '../tests/wordplay-fixtures';

const positions = {
  years: yearsLastTurn(),
  ribbon: ribbonLastTurn(),
  harbor: harborLastTurn(),
  pebble: pebbleFixture(),
  // Two couriers are home and the third is one card away.
  post: {
    state: placed([[64, 64, 60], [30, 0, 0]], '5', 'together'),
    clicks: ['.sp-deck:enabled', '.sp-grid button:enabled'],
  },
  loom: nearWinLoom(),
};
const book = empty();
book.mode = 'together';
const clicks: Record<string, string[]> = {};
for (const [id, fixture] of Object.entries(positions)) {
  const game = games.find((g) => g.id === id)!;
  if (!game.valid(fixture.state, book.mode) || game.result(fixture.state, book.mode) !== null)
    throw new Error(`Invalid position: ${id}`);
  book.slots[slot(game.id, book.mode)] = { state: fixture.state, past: [], at: 1 };
  clicks[id] = fixture.clicks;
}
await Bun.write(
  '.scratch/near.json',
  JSON.stringify({
    book: decode(JSON.stringify(book), games),
    clicks,
    wild: wildLoom(),
    crossing: contestedLoom(),
  }),
);
