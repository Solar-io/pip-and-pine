// Drive the same legal build choices as the defense simulation up to the
// final wave, then hand the live state to the disconnected browser test.
import { pinewatch as game } from '../src/pinewatch';
import { empty, slot } from '../src/library';
const s = game.initial();
for (let n = 1; n <= 10; n++) {
  for (const i of [2, 6, 4, 1, 3, 7, 5, 0]) {
    s.selected = i;
    s.choice = [0, 2, 0, 1, 2, 1, 0, 1][i];
    for (let j = 0; j < 3; j++) game.tick(s, { pressed: { a: true }, held: {} }, 1 / 60);
  }
  game.tick(s, { pressed: { b: true }, held: {} }, 1 / 60);
  for (let j = 0; j < 6000 && s.live && (n < 10 || s.left > 2); j++)
    game.tick(s, { pressed: {}, held: {} }, 1 / 60);
  if (!game.valid(s) || game.result(s)) throw Error('Test setup did not reach live wave ' + n);
}
const book = empty();
book.slots[slot('pinewatch', 'solo')] = { at: Date.now(), state: s, past: [] };
await Bun.write('.scratch/ten.json', JSON.stringify(book));
console.log('final wave', s.wave, 'enemies active', s.enemies.length, 'remaining spawns', s.left);
