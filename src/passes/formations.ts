import type { Foe } from './model';

// Each beat is one dispatch. Uppercase takes the second entrance, paired
// letters march abreast and a dot holds a beat for a break in the line.
const orders: [number, string][][] = [
  [
    // Pinefold: teach each threat in isolation before screening it with escorts.
    [1.4, 's s s s s'],
    [0.85, 's s s . r r r r'],
    [1, 'g s s g s s r r'],
    [0.55, 'r r r r . g g . r r r r'],
    [1.1, 'm s s s . m r r r'],
    [0.75, 'g g w g g . r r r r'],
    [0.6, 's s s s m s s s s . g g g'],
    [0.85, 'w r r . m g g m . r r r'],
    [0.55, 'r r r r r . w g g g g . r r r r r'],
    [0.9, 'm g m g m . w s s s w'],
    [0.6, 'g g w g g . r r r r . m m m w'],
    [0.85, 'g g w g g . c . m m . r r r r'],
  ],
  [
    // Reedwater: stagger a damaged vanguard and fresh units at the spring.
    [1.2, 's S s S s S'],
    [1, 'g S g S . R R r r'],
    [0.9, 'sS sS sS . gG rR'],
    [0.8, 'M s s s . m S S S'],
    [0.7, 'R R R R G . g g r r R R'],
    [0.8, 'w S S g G . W s s r R'],
    [0.9, 'mM . gG . sS sS sS sS'],
    [0.6, 'W g g g G G . rR rR rR'],
    [0.8, 'M M R R . w m m r r G G'],
    [0.7, 'gG gG . wW . rR rR rR rR'],
    [0.75, 'm g M G . W sS sS w . mM gG'],
    [0.9, 'W sS sS . C . gG mM . rR rR'],
  ],
  [
    // Ochre Cut: shorter east road; pull the guard off it with west feints.
    [1, 's s s r r g g'],
    [1.2, 'S S G S R R'],
    [0.75, 'g g g m . r r r r r'],
    [0.75, 'M G G . R R R R'],
    [0.9, 'm g m g . S S S S R'],
    [0.9, 'W G G . w r r r r'],
    [0.65, 'r r r r w . g g g g M M'],
    [0.85, 'M M . S S S . W G G R R'],
    [0.75, 'm m w m . R R R R R R G G'],
    [0.8, 'gG gG gG . wW . sS sS'],
    [0.65, 'w m m r r r . W M M R R R'],
    [0.8, 'g g w m m . C . G G R R R R'],
  ],
  [
    // Thawpine: one entrance, two claws closing on the ford.
    [1, 's S s S g G r R'],
    [0.6, 'r r r r . R R R R G'],
    [1, 'gG . sS sS sS . gG'],
    [0.9, 'm S S S M s s s . rR'],
    [0.6, 'R R R G G G . g g g r r r'],
    [0.85, 'w G G g g . W sS rR'],
    [0.75, 'mM . r r r R R R . gG gG'],
    [0.65, 'W G G M . w g g m . rR rR'],
    [0.75, 'sS sS sS wW . gG gG rR rR'],
    [0.8, 'M M G G . m m g g . W w rR rR'],
    [0.6, 'rR rR rR . gG gG wW . mM sS sS'],
    [0.85, 'gG wW . c . M M . gG rR rR rR'],
  ],
  [
    // Beacon Ridge: simultaneous probes, then scissor attacks across the saddle.
    [1.2, 'sS sS . rR . gG'],
    [0.75, 'rR rR rR . g G g G'],
    [1, 'm S S M s s . rR rR'],
    [0.8, 'g g g G G G . rR rR rR'],
    [0.8, 'mM . sS sS sS . gG gG'],
    [0.9, 'w G G M . W g g m . rR'],
    [0.7, 'R R R M M . r r r m m . gG'],
    [0.8, 'wW . sS sS sS . gG gG rR rR'],
    [0.7, 'mM gG . rR rR rR . wW . gG gG'],
    [0.75, 'W M G G m m w . sS sS rR rR'],
    [0.75, 'wW . mM mM . gG gG gG . rR rR rR'],
    [1, 'wW . gG gG . c M M . W rR rR rR'],
  ],
];
const key: Record<string, Foe> = { s: 'Scout', r: 'Runner', g: 'Guard', m: 'Ram', w: 'Warden', c: 'Crown' };
export const waves = orders.map((book) =>
  book.map(([beat, line]) =>
    line.split(' ').flatMap((group, i) =>
      group === '.'
        ? []
        : [...group].map((code) => ({
            time: i * beat,
            route: Number(code === code.toUpperCase()),
            kind: key[code.toLowerCase()],
          })),
    ),
  ),
);
