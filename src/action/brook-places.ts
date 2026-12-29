// Brook Hop's map: twelve 40px rows from the mailboxes (0) down to home (11).
// Level 1 walks through three crossings, one per letter. Every later level is one
// place of its own, and each brings one new friend or hazard.

/** Signed speed, distance between centers, starting center, painted length. */
export type Lane = readonly [speed: number, gap: number, offset: number, width: number];
export type Friend = 'robin' | 'hedgehog' | 'otter' | 'badger' | 'beaver';
export type News = Friend | 'goose' | 'mud' | 'sheep' | 'float' | 'trout' | 'tide';
export type Row = {
  kind: 'grass' | 'road' | 'water' | 'rail';
  lane: Lane;
  stop?: true; // a milk float round: drive, stop, drive
  turn?: true; // the current runs one way, then back
  dive?: true;
  siding?: number; // seconds ahead on the signal clock
  piers?: readonly number[];
};
export type Spot = { row: number; x: number };
export type Place = {
  name: string;
  ink: number;
  rows: Row[];
  news?: News;
  friends: (Spot & { kind: Friend })[];
  geese: (Spot & { to: number; speed: number })[]; // waddles from x to `to` and back
  sheep: (Spot & { to: number; rest: number })[]; // grazes at x, then at `to`
  mud: Spot[];
  trout: (Spot & { at: number })[];
};

const water = (row: number) => row >= 1 && row <= 3;
const still: Lane = [0, 0, 0, 0];
const lawn: Row = { kind: 'grass', lane: still };
export const camps = [60, 420];

const lanes = [0, 73, -62, 52, 0, -115, 88, 0, 108, -75, 59, 0];
const classic = lanes.map((v, row): Lane => [
  v,
  water(row) ? 185 : row === 8 ? 250 : 225,
  row * 71,
  water(row) ? 116 : row === 9 ? 88 : 64,
]);
const mill: Lane[] = [still, [88, 194, 134, 116], [-73, 192, 34, 116], [66, 195, 91, 116], still,
  [-131, 204, 35, 76], still, still, [122, 213, 186, 72], [-98, 204, 94, 92], [80, 210, 147, 70], still];
const lantern: Lane[] = [still, [98, 202, 13, 116], [-85, 200, 157, 116], [78, 200, 52, 116], still,
  [-146, 188, 106, 86], still, still, still, [-115, 194, 82, 96], [98, 200, 126, 76], still];

const bare = { friends: [], geese: [], sheep: [], mud: [], trout: [] };
function crossing(name: string, ink: number, speeds: Lane[], rails: number[], extra: Partial<Record<number, Partial<Row>>>): Place {
  return {
    ...bare,
    name,
    ink,
    rows: speeds.map((lane, row): Row => ({
      ...(rails.includes(row)
        ? { kind: 'rail', lane: still, siding: row === 6 ? 3 : 0 }
        : !lane[0] ? lawn : { kind: water(row) ? 'water' : 'road', lane }),
      ...extra[row],
    })),
  };
}
const threeWays = (roads: Lane[][]) => [
  crossing('Clover Road', 0, roads[0], [], {}),
  crossing('Mill Crossing', 1, roads[1], [6], { 3: { piers: camps } }),
  crossing('Lantern Run', 2, roads[2], [6, 8], { 2: { dive: true, piers: [220] }, 3: { piers: camps } }),
];
/** The three crossings of the first level, one for each letter. */
export const crossings: Place[] = threeWays([classic, mill, lantern]);
/** Saves from before levels keep the first road's traffic and gain only rails, stones and dives. */
export const oldCrossings: Place[] = threeWays([classic, classic, classic]);

// A lane is one word in a place's plan: `.` grass, `=` railway, or a speed with
// `w` for water and `r` for road. Then `s` stops and starts, `t` turns about.
function rows(plan: string): Row[] {
  const list = plan.split(' ').map((word, i): Row => {
    const row = i + 1;
    if (word === '.') return lawn;
    if (word === '=') return { kind: 'rail', lane: still, siding: row > 4 ? 3 : 0 };
    const [, kind, speed, mark] = word.match(/^([wr])(-?\d+)([st]?)$/)!;
    const wet = kind === 'w';
    return {
      kind: wet ? 'water' : 'road',
      lane: [Number(speed), wet ? 190 + (row % 3) * 5 : 215 + (row % 4) * 8, row * 71, wet ? 116 : mark === 's' ? 84 : 66 + (row % 3) * 10],
      ...(mark === 's' && { stop: true as const }),
      ...(mark === 't' && { turn: true as const }),
    };
  });
  return [lawn, ...list, lawn];
}
function place(name: string, ink: number, news: News | undefined, plan: string, things: Partial<Place> = {}): Place {
  return { ...bare, name, ink, news, rows: rows(plan), ...things };
}
/** Levels 2 to 13. Rows 1 to 10, top to bottom; row 7 is always the tents. */
export const places: Place[] = [
  place('Robin Meadow', 3, 'robin', 'w60 w-52 . r-78 r66 . . r84 r-60 .', {
    friends: [{ kind: 'robin', row: 6, x: 100 }],
  }),
  place('Goose Green', 0, 'goose', 'w66 w-58 w50 . r-84 r72 . r-90 . r62', {
    geese: [{ row: 4, x: 60, to: 420, speed: 62 }],
  }),
  place('Hedgehog Hollow', 1, 'hedgehog', 'w-58 w70 . r88 r-70 r76 . r-96 . r68', {
    friends: [{ kind: 'hedgehog', row: 9, x: 340 }],
  }),
  place('Muddy Mile', 3, 'mud', 'w62 w-70 w56 . r-80 r92 . r-72 r64 .', {
    mud: [{ row: 4, x: 180 }, { row: 4, x: 220 }, { row: 4, x: 260 }, { row: 7, x: 220 }, { row: 10, x: 140 }, { row: 10, x: 300 }],
  }),
  place('Otter Weir', 4, 'otter', 'r-70 w68 w-60 . w72 w-64 . r86 r-76 .', {
    friends: [{ kind: 'otter', row: 10, x: 100 }],
  }),
  place('Sheep Fold', 0, 'sheep', 'r70 r-84 . w-60 w66 . . r92 r-74 .', {
    sheep: [{ row: 3, x: 140, to: 260, rest: 2.6 }, { row: 6, x: 340, to: 220, rest: 3.1 }],
  }),
  place('Badger Crossing', 2, 'badger', 'w64 w-56 . r96 r-82 r74 . r-92 r80 r-66', {
    friends: [{ kind: 'badger', row: 7, x: 140 }],
  }),
  place('Milk Round', 3, 'float', 'w-66 w58 . r104s r-70 . . r-112s r76 r-62'),
  place('Beaver Pool', 1, 'beaver', 'w70 w-78 w64 . r-86 r72 . w-74 w68 .', {
    friends: [{ kind: 'beaver', row: 10, x: 340 }],
  }),
  place('Trout Rapids', 4, 'trout', '. w60 w-66 w54 . r-94 . w-62 w58 .', {
    trout: [{ row: 3, x: 220, at: 0 }, { row: 8, x: 140, at: 2 }, { row: 2, x: 340, at: 1 }],
  }),
  place('Turning Tide', 2, 'tide', 'w56t w-64 . r-88 = . . w-54t w70 r78'),
  place('Harvest Festival', 1, undefined, 'w62 w-72t w58 . r-92s = . w66 w-60 r-84', {
    friends: [{ kind: 'badger', row: 7, x: 340 }, { kind: 'hedgehog', row: 4, x: 100 }],
    geese: [{ row: 4, x: 180, to: 420, speed: 66 }],
    sheep: [{ row: 7, x: 140, to: 300, rest: 2.8 }],
    mud: [{ row: 11, x: 100 }, { row: 7, x: 220 }],
    trout: [{ row: 8, x: 260, at: 1 }],
  }),
];
