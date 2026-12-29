// The path, the deck and the names. Match length is tuned here.
import type { Card, Colour, Piece, Place, Space } from './types';

export const PIECES: Piece[] = ['fox', 'frog', 'owl', 'hedgehog', 'bunny', 'turtle'];
export const NAMES: Record<Piece, string> = {
  fox: 'Fox',
  frog: 'Frog',
  owl: 'Owl',
  hedgehog: 'Hedgehog',
  bunny: 'Bunny',
  turtle: 'Turtle',
};
export const PLACES: readonly Place[] = ['mushroom', 'honey', 'bridge', 'mill', 'pond', 'burrow'];
export const PLACE_NAMES: Record<Place, string> = {
  mushroom: 'Mushroom House',
  honey: 'Honey Tree',
  bridge: 'Old Bridge',
  mill: 'Water Mill',
  pond: 'Lily Pond',
  burrow: 'Cosy Burrow',
};
export const COLOURS: readonly Colour[] = [0, 1, 2, 3, 4, 5];
export const LOG_SIZE = 30;

const LENGTH = 90; // spaces between the start and the Lantern Tree
const LANDMARKS = [6, 15, 24, 33, 42, 52]; // in PLACES order
const MUD = [18, 44, 81];
const SHORTCUTS: Record<number, number> = { 3: 10, 34: 43 };

function path(): Space[] {
  const spaces: Space[] = [{ kind: 'start' }];
  let ribbon = 0;
  for (let i = 1; i <= LENGTH; i++) {
    const place = PLACES[LANDMARKS.indexOf(i)];
    if (place) {
      spaces.push({ kind: 'place', place });
      continue;
    }
    const space: Space = { kind: 'path', colour: COLOURS[ribbon++ % COLOURS.length] };
    if (MUD.includes(i)) space.sticky = true;
    if (SHORTCUTS[i]) space.shortcut = SHORTCUTS[i];
    spaces.push(space);
  }
  spaces.push({ kind: 'finish' });
  return spaces;
}

export const SPACES: readonly Space[] = path();
export const FINISH = SPACES.length - 1;

// Each colour twice as a single ribbon and once as a double, then one picture card per landmark.
export const CARDS: readonly Card[] = [
  ...COLOURS.flatMap((colour): Card[] => [
    { kind: 'one', colour },
    { kind: 'one', colour },
    { kind: 'two', colour },
  ]),
  ...PLACES.map((place): Card => ({ kind: 'place', place })),
];
