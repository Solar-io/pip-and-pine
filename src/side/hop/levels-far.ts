// The Saltwind Isles. The same marks as the wood (see levels.ts), in blocks of rows.
import type { LevelDef } from './parse';

// A stretch of open air over a floor: `rows` names only the rows that hold something.
function stretch(width: number, rows: Record<number, string>, floor = '#'.repeat(width), height = 12): string[] {
  return Array.from({ length: height }, (_, i) => (i >= height - 2 && rows[i] === undefined ? floor : (rows[i] ?? '').padEnd(width, '.')));
}

// Too tall to leap. The planks up it begin behind you: turn back to get on.
const seawall = stretch(17, {
  3: '.............BB',
  4: '.......===...BB',
  5: '.............BB',
  6: '.....===.....BB',
  7: '.............BB',
  8: '..........==.BB',
  9: '.............BB',
});

// Taller still, and no planks at the foot: the blowhole throws you to the ledge on the left.
const chimney = stretch(16, {
  2: '...........BB',
  3: '...........BB',
  4: '..====.....BB',
  5: '...........BB',
  6: '...........BB',
  7: '...........BB',
  8: '...........BB',
  9: '.......W...BB',
});

const brine: LevelDef = {
  id: 'brine',
  name: 'Brinecombe Strand',
  theme: 'shore',
  tip: 'A shut snapshell is a springboard; an open one bites. Blowholes throw you high.',
  main: [
    stretch(18, { 5: '.........?H?', 9: '..T...ooo.....L' }),
    stretch(16, { 3: '.......1', 9: '.......L' }, '######...#######'),
    chimney,
    stretch(16, { 2: '.......V', 6: '.....ooo', 9: '..C.........K' }),
    stretch(18, { 6: '........2', 9: '...L......L' }, '#####~~~~~~#######'),
    stretch(18, { 7: '.....ooooo' }, '####__..__..__####'),
    stretch(18, { 4: '......3', 7: '.....===', 9: '...L.......F' }),
  ],
};

const shallows: LevelDef = {
  id: 'shallows',
  name: 'Jellylight Shallows',
  theme: 'reef',
  tip: 'Jellies sting from every side. Paddle between them, and go under the wall.',
  main: [
    stretch(16, { 9: '..T..ooo' }),
    [
      ...stretch(7, {}).slice(0, 6),
      '.......',
      '~~~~~~~',
      '~~~o~~~',
      '~~~~~~~',
      '~~~~~~~',
      '#######',
    ],
    [
      '.....B.........',
      '.....B.........',
      '.....B.........',
      '.....B.........',
      '.....B.........',
      '.....B.........',
      '.....B.........',
      '~~~~~B~~~~~~~##',
      '~Q~~~B~~1~~~~##',
      '~~~~~~~~~~Q~~##',
      '~~~~~~~~~~~~~##',
      '###############',
    ],
    seawall,
    stretch(16, { 7: '...........H', 9: '..C.......L' }),
    [
      '...........B.......',
      '...........B.......',
      '...........B.......',
      '...........B.......',
      '...........B.......',
      '...........B.......',
      '...........B.......',
      '~~~~~~~~~~~B~~~~~##',
      '~~~~Q~~~Q~~B~~2~~##',
      '~~~~~~~~~~~~~~Q~~##',
      '~~~~~~K~~~~~~~~~~##',
      '###################',
    ],
    stretch(18, { 2: '.....3', 4: '....===', 6: '........==', 8: '...==', 9: '..........s...F' }),
  ],
};

const wreck: LevelDef = {
  id: 'wreck',
  name: 'The Leaning Wreck',
  theme: 'wreck',
  tip: 'Rotten planks hold for a moment. Keep your feet moving, and they grow back.',
  main: [
    stretch(16, { 7: '.........H', 9: '..T...ooo' }),
    stretch(18, { 6: '.......1', 9: '............L' }, '###__.__.__.__####'),
    stretch(16, { 0: 'BBBBBBBBBBBBBBBB', 9: '....s....L..s' }),
    seawall,
    stretch(16, { 3: '.......V', 9: '..C........K' }),
    stretch(20, { 3: '.........2', 6: '........__', 8: '.....__....__' }, '####~~~~~~~~~~~#####'),
    stretch(18, { 4: '........3', 7: '......__.__', 9: '...L...........F' }),
  ],
};

const blowhole: LevelDef = {
  id: 'blowhole',
  name: 'Blowhole Caves',
  theme: 'reef',
  tip: 'Watch the bubbles, stand on the hole, and steer while you fly.',
  main: [
    stretch(16, { 0: 'BBBBBBBBBBBBBBBB', 9: '..T...ooo....L' }),
    stretch(18, { 2: '.......1', 9: '...W........' }, '#########^^^######'),
    chimney,
    stretch(16, { 7: '...........H', 9: '..C.....' }),
    stretch(20, { 1: '..........2', 4: '......====....===', 9: '...W......' }, '######^^^^^^^^^^####'),
    chimney,
    stretch(18, { 3: '.....3', 6: '.....===', 9: '..W....L....K..F' }),
  ],
};

// The storm again, now with gannets riding it.
const squall: LevelDef = {
  id: 'squall',
  name: 'Gannet Squall',
  theme: 'wreck',
  tip: 'The squall is behind you and the gannets above. Let one dive, then slip past.',
  scroll: 62,
  main: [
    stretch(16, { 7: '..........H', 9: '..T......ooo' }),
    stretch(18, { 2: '.........V', 6: '.....ooooo' }, '#########...######'),
    stretch(18, { 5: '..........1', 7: '.........===', 8: '.....BB', 9: '.....BB.....L' }, '####...##########'),
    stretch(18, { 2: '......V.......V', 7: '......__..__' }, '####~~~~~~~~~~####'),
    stretch(18, { 5: '.....2', 7: '....===', 9: '.C.........K' }),
    stretch(18, { 2: '........V', 5: '...........3', 8: '.....BB.....BB', 9: '.....BB.....BB' }, '#########...######'),
    stretch(20, { 9: '.....L.....F' }),
  ],
};

const lamp: LevelDef = {
  id: 'lamp',
  name: 'Longshanks’ Lamp',
  theme: 'lamp',
  tip: 'Step aside as he leaps, then jump on him. When he flies, take to the blowholes.',
  main: [
    stretch(16, { 0: 'BBBBBBBBBBBBBBBB', 7: '.........H', 9: '..T.......L' }),
    stretch(18, { 2: '.......1', 9: '....W' }, '##########^^^^####'),
    stretch(16, { 3: '....2', 5: '....===', 7: '.........==', 9: '.......L' }),
    stretch(16, { 6: '......3', 7: '.........H', 8: '.....===', 9: '..C' }),
    stretch(20, {
      0: 'BBBBBBBBBBBBBBBBBBBB',
      1: 'A..................B',
      2: 'A..................B',
      3: '...................B',
      4: '...................B',
      5: '...................B',
      6: '...................B',
      7: '...................B',
      8: '...................B',
      9: '....W.........Y.W..B',
    }),
  ],
};

export const far: LevelDef[] = [brine, shallows, wreck, blowhole, squall, lamp];
