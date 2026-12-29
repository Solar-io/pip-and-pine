// The eight yards of the tournament. A map is thirteen rows of thirteen:
// '#' stone, '+' crate, '.' grass, '~' the yard's own ground (mud or ice).
// Every corner keeps an L of three open tiles, so a first pot can always be escaped.
export type Sweep = { at: number; rows: number[]; cols: number[] };
export type YardSpec = {
  id: string; // stable name for the art
  name: string;
  twist: string; // one line, shown before the match
  map: string;
  fuse: number; // seconds a firepot burns
  reach: number; // tiles a blast travels
  flame: number; // seconds the fire stays
  sweeps: Sweep[]; // the bell's lane fires, by seconds since the start
  pace: number; // walking speed on '~' ground
  sprout: number; // seconds before a broken crate grows back; 0 for never
};

// Two seconds' notice, alternating avenues, then the four inner approaches to the press.
const bell: Sweep[] = [
  { at: 60, rows: [1, 11], cols: [] },
  { at: 68, rows: [], cols: [1, 11] },
  { at: 76, rows: [3, 9], cols: [] },
  { at: 84, rows: [], cols: [3, 9] },
];
const plain = { fuse: 2.25, reach: 2, flame: 0.46, sweeps: bell, pace: 1, sprout: 0 };

export const YARDS: YardSpec[] = [
  {
    ...plain,
    id: 'cider',
    name: 'Cider Yard',
    twist: 'The home yard. No surprises.',
    map: [
      '#############',
      '#..+..+.+...#',
      '#.#.#.#.#.#.#',
      '#+.++...++.+#',
      '#.#.#.#.#.#.#',
      '#..+..+..+..#',
      '#+#.##.##.#+#',
      '#..+..+..+..#',
      '#.#.#.#.#.#.#',
      '#+.++...++.+#',
      '#.#.#.#.#.#.#',
      '#...+.+..+..#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'meadow',
    name: 'Long Meadow',
    twist: 'Open ground. Every pot blasts three tiles.',
    reach: 3,
    map: [
      '#############',
      '#..+..+..+..#',
      '#..+.+.+.+..#',
      '#++...+...++#',
      '#..+.#+#.+..#',
      '#.+..+.+..+.#',
      '#++#+...+#++#',
      '#.+..+.+..+.#',
      '#..+.#+#.+..#',
      '#++...+...++#',
      '#..+.+.+.+..#',
      '#..+..+..+..#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'cellar',
    name: 'Press Cellar',
    twist: 'Dry wicks. Pots burst after a second and a half.',
    fuse: 1.5,
    map: [
      '#############',
      '#...+...+...#',
      '#.###.#.###.#',
      '#+..+.+.+..+#',
      '###.#...#.###',
      '#..++.#.++..#',
      '#.#...+...#.#',
      '#..++.#.++..#',
      '###.#...#.###',
      '#+..+.+.+..+#',
      '#.###.#.###.#',
      '#...+...+...#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'bog',
    name: 'Bog Garden',
    twist: 'Mud slows everyone who wades it.',
    pace: 0.5,
    map: [
      '#############',
      '#..+.~~~.+..#',
      '#.#+#~#~#+#.#',
      '#++..+~+..++#',
      '#.#~#.#.#~#.#',
      '#~~~+...+~~~#',
      '#~#~#+#+#~#~#',
      '#~~~+...+~~~#',
      '#.#~#.#.#~#.#',
      '#++..+~+..++#',
      '#.#+#~#~#+#.#',
      '#..+.~~~.+..#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'pond',
    name: 'Frost Pond',
    twist: 'The ice in the middle sends everyone skating.',
    pace: 1.6,
    map: [
      '#############',
      '#..++.+.++..#',
      '#.#.#.#.#.#.#',
      '#+.~~~~~~~.+#',
      '#+#~+~~~+~#+#',
      '#.+~~~#~~~+.#',
      '#+#~~~+~~~#+#',
      '#.+~~~#~~~+.#',
      '#+#~+~~~+~#+#',
      '#+.~~~~~~~.+#',
      '#.#.#.#.#.#.#',
      '#..++.+.++..#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'nursery',
    name: 'Nursery Rows',
    twist: 'Broken crates grow back. Keep an eye behind you.',
    sprout: 9,
    map: [
      '#############',
      '#...........#',
      '#.+++.#.+++.#',
      '#.#########.#',
      '#.+..+.+..+.#',
      '#+...#.#...+#',
      '#..+..+..+..#',
      '#+...#.#...+#',
      '#.+..+.+..+.#',
      '#.#########.#',
      '#.+++.#.+++.#',
      '#...........#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'kiln',
    name: 'Charcoal Kiln',
    twist: 'The fire lingers. Wait before you follow it.',
    flame: 1.3,
    map: [
      '#############',
      '#..+.....+..#',
      '#.#+#.#.#+#.#',
      '#++.+...+.++#',
      '#.#.##+##.#.#',
      '#..+#...#+..#',
      '#.+.+.#.+.+.#',
      '#..+#...#+..#',
      '#.#.##+##.#.#',
      '#++.+...+.++#',
      '#.#+#.#.#+#.#',
      '#..+.....+..#',
      '#############',
    ].join(''),
  },
  {
    ...plain,
    id: 'tower',
    name: 'Bell Tower',
    twist: 'The bell starts early, right through the middle.',
    sweeps: [
      { at: 30, rows: [6], cols: [] },
      { at: 40, rows: [], cols: [6] },
      { at: 50, rows: [6], cols: [6] },
      ...bell,
    ],
    map: [
      '#############',
      '#..+..+..+..#',
      '#.##+#.#+##.#',
      '#+#...+...#+#',
      '#.+.##.##.+.#',
      '#..+#+.+#+..#',
      '#+...#.#...+#',
      '#..+#+.+#+..#',
      '#.+.##.##.+.#',
      '#+#...+...#+#',
      '#.##+#.#+##.#',
      '#..+..+..+..#',
      '#############',
    ].join(''),
  },
];
