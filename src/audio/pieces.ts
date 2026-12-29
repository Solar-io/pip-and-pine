// Original tunes written for Pip & Pine. One token per step, "|" between bars,
// "." lets the last note ring. Chords are one per bar.
export type Section = { chords: string; tune: string };
export type Style = {
  lead: 'glass' | 'felt' | 'reed' | 'pluck' | 'marimba' | 'bell' | 'horn';
  answer: 'glass' | 'felt' | 'reed' | 'pluck' | 'marimba' | 'bell' | 'horn';
  comp: 'felt' | 'pluck' | 'marimba' | 'pad';
  // One character per step. Bass: r root, f fifth, o octave. Comp: x chord, 1 2 3 one note.
  bass: string;
  chords: string;
  // k low drum, t high drum, h brush, w wood block.
  drums: string;
};
export type Piece = { name: string; tempo: number; style: Style; A: Section; B: Section };

export const moods = {
  // Pearl Rush: white water, quick paddles.
  rapids: [
    {
      name: 'Down the Run',
      tempo: 164,
      style: { lead: 'marimba', answer: 'glass', comp: 'pluck', bass: 'r.o.f.o.', chords: '.x.x.x.x', drums: 'k.h.t.hh' },
      A: {
        chords: 'D A Bm G D A G A',
        tune: 'a4 d5 f#5 . e5 d5 a5 .|e5 . c#5 e5 a5 . . .|b5 . a5 f#5 d5 . f#5 .|g5 . . d5 b4 . d5 .|a5 f#5 . d5 . a4 d5 f#5|e5 . . . c#5 . a4 .|b4 d5 g5 . b5 . a5 g5|e5 . . . . . . .',
      },
      B: {
        chords: 'Bm F#m G D Em A D A7',
        tune: 'f#5 . . d5 b4 . . .|c#5 . f#5 . a5 . . .|g5 . b5 . g5 . d5 .|f#5 . . . a4 . d5 .|g5 . e5 . b4 . e5 .|a5 . . e5 c#5 . e5 .|d5 . f#5 . a5 . d6 .|c#6 . a5 . g5 . e5 .',
      },
    },
    {
      name: 'Pearl Water',
      tempo: 152,
      style: { lead: 'pluck', answer: 'bell', comp: 'marimba', bass: 'r..or.f.', chords: 'x..x..x.', drums: 'k.hwkth.' },
      A: {
        chords: 'G D Em C G B7 C D',
        tune: 'g5 . d5 g5 b5 . . .|a5 . f#5 . d5 . . .|e5 . g5 . b5 a5 g5 .|c5 . e5 . g5 . . .|b4 d5 g5 . d5 . b4 .|b4 . d#5 . f#5 . a5 .|g5 . . e5 c5 . e5 .|f#5 . a5 . d5 . . .',
      },
      B: {
        chords: 'C G Am Em C G A7 D7',
        tune: 'e5 . . g5 c6 . . .|b5 . g5 . d5 . . .|c5 . e5 . a5 . g5 .|b4 . e5 . g5 . . .|g5 . c5 . e5 . g5 .|d5 . g5 . b5 . . .|c#5 . e5 . a5 . g5 .|f#5 . a5 . c6 . b5 .',
      },
    },
  ],
  // Mudpie Derby: a barn dance with its boots on, then a polka in second gear.
  derby: [
    {
      name: 'Ruts and Ribbons',
      tempo: 150,
      style: { lead: 'pluck', answer: 'reed', comp: 'marimba', bass: 'r.f.r.f.', chords: '..x...x.', drums: 'k.hhk.ht' },
      A: {
        chords: 'G G C G Em A D D',
        tune: 'g4 a4 b4 d5 . b4 a4 g4|b4 . g4 . d4 . g4 a4|c5 . e5 . c5 a4 . g4|b4 . . . g4 . . .|e5 . d5 b4 . g4 b4 .|c#5 . a4 . e4 . a4 c#5|d5 . f#5 . e5 d5 . a4|d5 . . . . . . .',
      },
      B: {
        chords: 'C G D Em C G A D',
        tune: 'e5 . . g5 . . e5 c5|d5 . . b4 . . g4 .|a4 b4 c5 d5 . a4 f#4 .|g4 . b4 . e5 . . .|e5 d5 c5 . g4 . c5 e5|d5 . b4 . g4 . . .|a4 . c#5 . e5 . g5 .|f#5 . d5 . . . a4 .',
      },
    },
    {
      name: 'Second Gear Polka',
      tempo: 158,
      style: { lead: 'reed', answer: 'pluck', comp: 'felt', bass: 'r.o.f.o.', chords: '.x.x.x.x', drums: 'k.t.k.tw' },
      A: {
        chords: 'Dm Gm C F Bb Gm A7 Dm',
        tune: 'd5 . a4 d5 . f5 . .|bb4 . g4 bb4 . d5 . .|c5 . g4 c5 . e5 . .|a4 . c5 . f5 . . .|d5 . bb4 . f4 . bb4 d5|g4 . bb4 . d5 . g5 .|e5 . c#5 . a4 . g4 .|d5 . . . a4 . . .',
      },
      B: {
        chords: 'F C Dm Am Bb F Gm A7',
        tune: 'a4 c5 . f5 . c5 . .|g4 c5 . e5 . c5 . .|f4 a4 . d5 . a4 . .|e4 a4 . c5 . . . .|d5 . f5 . bb4 . d5 .|c5 . a4 . f4 . . .|g4 bb4 d5 g5 . f5 . d5|e5 . . c#5 . . a4 .',
      },
    },
  ],
  // Rustwood: a driving march through broken machinery.
  timberline: [
    {
      name: 'Ranger on the Line',
      tempo: 150,
      style: { lead: 'reed', answer: 'horn', comp: 'pluck', bass: 'r.rorf.o', chords: '..x..x.x', drums: 'k.hkt.hk' },
      A: {
        chords: 'Em Em C D Em G C B7',
        tune: 'e5 . e5 g5 . f#5 e5 .|b4 . . . e5 . g5 .|c5 . e5 . g5 . e5 .|f#5 . d5 . a4 . . .|e5 . e5 g5 . a5 b5 .|g5 . . d5 . . b4 .|c5 . g4 c5 e5 . g5 .|f#5 . . . d#5 . . .',
      },
      B: {
        chords: 'Am Em F B7 Am C D B7',
        tune: 'a5 . . e5 c5 . e5 .|g5 . . . b4 . e5 .|f5 . a4 . c5 . f5 .|d#5 . . f#5 . . b4 .|c5 . e5 . a5 . g5 .|e5 . g5 . c5 . e5 .|f#5 . a5 . d5 . f#5 .|b5 . . . a5 . f#5 .',
      },
    },
    {
      name: 'Cold Furnace',
      tempo: 138,
      style: { lead: 'horn', answer: 'marimba', comp: 'felt', bass: 'r..rf.r.', chords: 'x..x..x.', drums: 'k.wkk.ww' },
      A: {
        chords: 'Dm Dm Bb C Dm F Gm A7',
        tune: 'd5 . . a4 d5 . f5 .|e5 . d5 . a4 . . .|bb4 . d5 . f5 . . .|e5 . . c5 . . g4 .|d5 . f5 . a5 . g5 .|f5 . . c5 . . a4 .|bb4 . . d5 g5 . f5 .|e5 . . . c#5 . . .',
      },
      B: {
        chords: 'Gm Dm Eb A7 Bb C Dm A7',
        tune: 'g5 . bb4 . d5 . g5 .|f5 . . a4 . . d5 .|eb5 . g4 . bb4 . eb5 .|c#5 . . e5 . . a4 .|d5 . f5 . bb4 . d5 .|e5 . g5 . c5 . e5 .|a5 . . f5 . . d5 .|c#5 . e5 . g5 . a5 .',
      },
    },
  ],
  // Thunderbell: festival drums for a friendly bout.
  bellbout: [
    {
      name: 'Festival Ring',
      tempo: 146,
      style: { lead: 'horn', answer: 'bell', comp: 'pluck', bass: 'r.r.f.ro', chords: '..x..x.x', drums: 'k.tkk.th' },
      A: {
        chords: 'Am Am G Am F G Am E7',
        tune: 'a4 . c5 d5 e5 . e5 .|g5 . e5 . d5 c5 a4 .|b4 . d5 . g5 . d5 .|e5 . . . a4 . . .|f5 . e5 . c5 . a4 .|d5 . b4 . g4 b4 d5 .|e5 . a5 . g5 . e5 .|g#5 . . . e5 . . .',
      },
      B: {
        chords: 'F G Em Am Dm G C E7',
        tune: 'a5 . . f5 c5 . f5 .|g5 . . d5 b4 . d5 .|g5 . e5 . b4 . e5 .|a5 . . . e5 . c5 .|d5 . f5 . a5 . f5 .|g5 . b4 . d5 . g5 .|e5 . g5 . c5 . e5 .|b4 . d5 . e5 . g#5 .',
      },
    },
    {
      name: 'Two Out of Three',
      tempo: 132,
      style: { lead: 'reed', answer: 'marimba', comp: 'felt', bass: 'r..rf..f', chords: 'x..x..x.', drums: 'k.wtk.wt' },
      A: {
        chords: 'Em Em D Em C D Em B7',
        tune: 'e5 . . g5 a5 . g5 .|b4 . e5 . g5 . . .|a5 . f#5 . d5 . f#5 .|e5 . . . b4 . . .|c5 . e5 . g5 . e5 .|d5 . f#5 . a5 . . .|g5 . e5 . b4 . g4 .|b4 . d#5 . f#5 . . .',
      },
      B: {
        chords: 'C G Am Em C D Em B7',
        tune: 'g5 . e5 c5 . . e5 .|d5 . b4 g4 . . b4 .|c5 . e5 . a5 . e5 .|g5 . . . e5 . b4 .|e5 . g5 . c5 . g5 .|f#5 . a5 . d5 . a5 .|b5 . . g5 e5 . g5 .|f#5 . . d#5 b4 . . .',
      },
    },
  ],
  // Tansy's Trail: a jaunty walk with a satchel.
  wander: [
    {
      name: 'Satchel and Boots',
      tempo: 132,
      style: { lead: 'pluck', answer: 'marimba', comp: 'felt', bass: 'r..fr.o.', chords: '.x..x.x.', drums: 'k.hwk.hh' },
      A: {
        chords: 'G Em C D G Bm C D',
        tune: 'd5 . b4 . g4 a4 b4 .|e5 . . b4 g4 . . .|c5 . e5 . g5 . e5 c5|d5 . . . a4 . f#4 .|g5 . . d5 b4 . d5 .|f#5 . d5 . b4 . . .|e5 . c5 . g4 a4 c5 .|d5 . . . . . . .',
      },
      B: {
        chords: 'Em C G D Em C Am D',
        tune: 'b4 . . e5 . . g5 .|e5 . c5 . . . g4 .|d5 . b4 d5 . g5 . .|f#5 . . . d5 . . .|g5 . . e5 . . b4 .|c5 . e5 . . g5 . .|a5 . e5 . c5 . a4 .|a4 . b4 . c5 . d5 .',
      },
    },
    {
      name: 'Three Seals',
      tempo: 116,
      style: { lead: 'marimba', answer: 'glass', comp: 'pluck', bass: 'r...f.f.', chords: '..x..xx.', drums: 'h.w.h.ww' },
      A: {
        chords: 'F Dm Bb C F Am Bb C',
        tune: 'a4 . c5 . f5 . . c5|d5 . . . f5 . a4 .|bb4 . d5 . f5 . d5 .|e5 . . . g4 . . .|c5 . a4 . f4 . a4 c5|e5 . . c5 a4 . . .|d5 . f5 . bb4 . . .|c5 . . . . . . .',
      },
      B: {
        chords: 'Dm Bb F C Dm Gm Bb C',
        tune: 'f5 . . d5 a4 . . .|d5 . bb4 . f4 . bb4 .|c5 . . f5 . . a5 .|g5 . . . e5 . . .|a5 . . f5 d5 . . .|bb4 . d5 . g5 . . .|f5 . d5 . bb4 . d5 .|e5 . g4 . bb4 . c5 .',
      },
    },
  ],
  // Rumble Bowl: a brass stomp for the grid and a hoedown for the last lap.
  stadium: [
    {
      name: 'Gate Drop',
      tempo: 134,
      style: { lead: 'horn', answer: 'reed', comp: 'pluck', bass: 'r.rrf.o.', chords: '..x..xx.', drums: 'k.tkk.th' },
      A: {
        chords: 'Dm F G Dm Dm C G A',
        tune: 'd4 . f4 g4 . a4 . .|c5 . a4 . f4 . a4 .|b4 . g4 b4 . d5 . .|a4 . . f4 . d4 . .|d4 . f4 g4 . a4 . d5|c5 . g4 . e4 . g4 .|b4 . a4 g4 . b4 . .|a4 . . . c#5 . e5 .',
      },
      B: {
        chords: 'Bb C Dm Dm Bb F G A',
        tune: 'f5 . d5 . bb4 . d5 .|e5 . . c5 . g4 . .|f5 . e5 d5 . a4 . .|d5 . . . . . . .|d5 . f5 . bb5 . f5 .|a5 . . f5 . c5 . .|g5 . f5 d5 . b4 . .|a4 . . e5 . . c#5 .',
      },
    },
    {
      name: 'Hay Bales and Thunder',
      tempo: 152,
      style: { lead: 'reed', answer: 'pluck', comp: 'felt', bass: 'r.f.r.f.', chords: '..x...x.', drums: 'k.h.k.ht' },
      A: {
        chords: 'G C G D G C D G',
        tune: 'g4 a4 b4 . d5 . b4 .|e5 . c5 . g4 . c5 .|d5 . b4 g4 . a4 b4 .|a4 . . . f#4 . a4 .|b4 . d5 . g5 . d5 .|e5 . g5 e5 . c5 . .|d5 . c5 a4 . f#4 . .|g4 . . . . . . .',
      },
      B: {
        chords: 'Em C G D Em C A D',
        tune: 'e5 . . b4 g4 . b4 .|c5 . e5 . . . g4 .|d5 . . b4 . g4 . .|f#4 . a4 . d5 . . .|g5 . e5 . b4 . e5 .|e5 . . c5 . e5 . .|c#5 . e5 . a5 . e5 .|d5 . . . a4 . c5 .',
      },
    },
  ],
  parlour: [
    {
      name: 'Lamplit Deal',
      tempo: 92,
      style: { lead: 'felt', answer: 'glass', comp: 'pluck', bass: 'r...f...', chords: '..x...x.', drums: '..h...h.' },
      A: {
        chords: 'Ebmaj7 Cm7 Fm7 Bb7 Gm7 C7 Fm7 Bb7',
        tune: '. . g4 bb4 d5 . . c5|bb4 . . . g4 . eb4 .|f4 . ab4 . c5 . eb5 .|d5 . . . . . bb4 .|. . bb4 d5 f5 . . d5|e5 . c5 . . . g4 .|ab4 . . c5 eb5 . d5 c5|bb4 . . . . . . .',
      },
      B: {
        chords: 'Abmaj7 Abm6 Gm7 C7 Fm7 D7 Gm7 Bb7',
        tune: 'c5 . . . eb5 . g5 .|f5 . . eb5 b4 . . .|d5 . bb4 . . . f4 .|g4 . . bb4 e4 . . .|. c5 . ab4 . f4 . .|. f#4 . a4 . c5 . .|bb4 . d5 . f5 . d5 .|ab4 . f4 . d4 . . .',
      },
    },
    {
      name: 'Second Cup',
      tempo: 104,
      style: { lead: 'marimba', answer: 'felt', comp: 'felt', bass: 'r..f..o.', chords: '.x..x..x', drums: 'h.hhh.hh' },
      A: {
        chords: 'C6 A7 Dm7 G7 Em7 A7 Dm7 G7',
        tune: 'e5 . g5 . a5 . g5 .|e5 . . c#5 . . a4 .|d5 . f5 . a5 . f5 .|g5 . . . d5 . . .|g5 . e5 . b4 . d5 .|c#5 . . e5 . . g5 .|f5 . d5 . a4 . c5 .|b4 . . . . . . .',
      },
      B: {
        chords: 'Fmaj7 Fm6 Em7 A7 D7 D7 Dm7 G7',
        tune: '. a4 c5 . e5 . . .|. ab4 c5 . d5 . . .|. g4 b4 . d5 . e5 .|c#5 . . . a4 . . .|f#4 . a4 . c5 . d5 .|e5 . . . d5 . . .|. . f4 . a4 . c5 .|d5 . b4 . g4 . . .',
      },
    },
  ],
  boards: [
    {
      name: 'Oak and Ivory',
      tempo: 78,
      style: { lead: 'reed', answer: 'felt', comp: 'pluck', bass: 'r.......', chords: '1.2.3.2.', drums: '....w...' },
      A: {
        chords: 'Dm Am Bb F Gm Dm Em7 A7',
        tune: 'a4 . . . d5 . . .|c5 . . b4 a4 . . .|bb4 . . . f4 . . .|a4 . . . . . c5 .|d5 . . . bb4 . . .|a4 . . f4 d4 . . .|g4 . . . e4 . g4 .|a4 . . . . . . .',
      },
      B: {
        chords: 'F C Dm A Bb F Gm A7',
        tune: 'f5 . . . e5 . c5 .|g4 . . . c5 . e5 .|f5 . . e5 d5 . . .|c#5 . . . . . . .|d5 . . . f5 . d5 .|c5 . . . a4 . . .|bb4 . . a4 g4 . . .|c#5 . . . e4 . . .',
      },
    },
    {
      name: 'The Patient Gambit',
      tempo: 86,
      style: { lead: 'glass', answer: 'reed', comp: 'felt', bass: 'r...o...', chords: '..2...3.', drums: '......w.' },
      A: {
        chords: 'Em C G D Em Am B7 B7',
        tune: 'b4 . e5 . . . g5 .|e5 . . . c5 . . .|d5 . . b4 g4 . . .|a4 . . . f#4 . . .|g4 . b4 . e5 . . .|c5 . . . a4 . e5 .|d#5 . . . b4 . . .|f#4 . . . . . . .',
      },
      B: {
        chords: 'Am D G C F#m7 B7 Em Em',
        tune: '. . c5 . e5 . a5 .|f#5 . . . d5 . . .|b4 . d5 . g5 . . .|e5 . . . c5 . . .|a4 . c5 . e5 . . .|d#5 . . . f#5 . . .|e5 . . . . . b4 .|e4 . . . . . . .',
      },
    },
  ],
  puzzle: [
    {
      name: 'Dew on the Sill',
      tempo: 70,
      style: { lead: 'bell', answer: 'glass', comp: 'pad', bass: 'r.......', chords: 'x.......', drums: '........' },
      A: {
        chords: 'Cmaj7 Am7 Fmaj7 G6 Cmaj7 Em7 Fmaj7 G6',
        tune: 'e5 . . . . . b4 .|. . c5 . . . . .|. . a4 . . . e5 .|d5 . . . . . . .|g5 . . . . . e5 .|. . d5 . . . . .|. . c5 . a4 . . .|b4 . . . . . . .',
      },
      B: {
        chords: 'Am7 D7 Gmaj7 Cmaj7 Am7 D7 G6 G6',
        tune: 'c5 . . . e5 . . .|f#5 . . . . . d5 .|b4 . . . . . . .|. . e5 . . . g5 .|. . . . a5 . . .|f#5 . . . c5 . . .|d5 . . . . . . .|. . . . . . . .',
      },
    },
    {
      name: 'Folded Paper',
      tempo: 82,
      style: { lead: 'marimba', answer: 'bell', comp: 'pad', bass: 'r...f...', chords: 'x.......', drums: '........' },
      A: {
        chords: 'Gmaj7 Bm7 Cmaj7 D6 Em7 Bm7 Cmaj7 D6',
        tune: 'd5 . b4 . g4 . . .|f#4 . . . a4 . . .|g4 . b4 . e5 . . .|d5 . . . . . b4 .|g5 . . . e5 . b4 .|d5 . . . f#4 . . .|e4 . g4 . b4 . c5 .|a4 . . . . . . .',
      },
      B: {
        chords: 'Cmaj7 Bm7 Am7 Gmaj7 Cmaj7 Bm7 Am7 D7',
        tune: '. . e5 . . . g5 .|. . f#5 . . . d5 .|. . c5 . . . e5 .|b4 . . . . . . .|. . g5 . e5 . . .|. . d5 . a4 . . .|c5 . . . g4 . . .|f#4 . . . . . . .',
      },
    },
  ],
  dice: [
    {
      name: 'Tavern Tumble',
      tempo: 112,
      style: { lead: 'pluck', answer: 'reed', comp: 'felt', bass: 'r...f...', chords: '..x...x.', drums: 'k.w.k.ww' },
      A: {
        chords: 'G C G D7 G C D7 G',
        tune: 'd5 b4 g4 b4 d5 . g5 .|e5 . c5 . g4 . e5 .|d5 . b4 . g4 a4 b4 .|a4 . . f#4 d4 . . .|b4 . d5 . g5 . f#5 g5|e5 . . d5 c5 . e5 .|d5 . c5 . a4 . f#4 .|g4 . . . g4 . . .',
      },
      B: {
        chords: 'Em B7 Em A7 C G A7 D7',
        tune: 'e5 . g5 . b4 . e5 .|d#5 . . f#5 b4 . . .|g5 . f#5 . e5 . b4 .|c#5 . e5 . a4 . . .|e5 d5 c5 . g4 . c5 .|b4 . d5 . g5 . . .|a5 . g5 . e5 . c#5 .|d5 . . . f#4 a4 c5 .',
      },
    },
    {
      name: 'Lucky Acorn',
      tempo: 120,
      style: { lead: 'marimba', answer: 'pluck', comp: 'pluck', bass: 'r.f.o.f.', chords: '.x...x..', drums: 'k..hk.h.' },
      A: {
        chords: 'D D G D Bm E7 A7 D',
        tune: 'f#5 . a5 f#5 d5 . . .|a4 . d5 . f#5 . e5 d5|b4 . d5 . g5 . . .|f#5 . . . a4 . . .|d5 . f#5 . b4 . d5 .|e5 . g#5 . b4 . . .|a5 . g5 . e5 . c#5 .|d5 . . . . . . .',
      },
      B: {
        chords: 'G A F#m Bm G E7 A7 A7',
        tune: '. b4 . d5 . g5 . b4|. c#5 . e5 . a5 . .|. a4 . c#5 . f#5 . .|d5 . b4 . f#4 . . .|g4 . b4 . d5 . e5 .|g#4 . b4 . d5 . e5 .|c#5 . . . e5 . . .|g4 . a4 . c#5 . e5 .',
      },
    },
  ],
  table: [
    {
      name: 'Cupboard Waltz',
      tempo: 90,
      style: { lead: 'glass', answer: 'reed', comp: 'felt', bass: 'r.....', chords: '..x.x.', drums: '......' },
      A: {
        chords: 'F C Dm Bbmaj7 Gm7 Am7 Bbmaj7 C7',
        tune: '. . c5 e5 g5 .|. e5 . d5 c5 .|a4 . . . f4 g4|a4 . c5 . . .|. . d5 f5 a5 .|g5 . e5 . c5 .|d5 . . a4 . f4|g4 . . . . .',
      },
      B: {
        chords: 'F Am Bb D7 Gm C7 F C7',
        tune: '. . c5 e5 g5 .|. a5 . g5 e5 .|f5 . . . d5 c5|a4 . f#5 . . .|. . d5 bb4 g4 .|. . . g4 c5 e5|d5 . c5 . a4 .|g4 . . . . .',
      },
    },
    {
      name: 'Lantern Road',
      tempo: 108,
      style: { lead: 'pluck', answer: 'reed', comp: 'pluck', bass: 'r..f..', chords: '.23.23', drums: 'k..w..' },
      A: {
        chords: 'Am G Am Em F C Dm E7',
        tune: 'e5 . a5 g5 . e5|d5 . . b4 . g4|a4 . c5 e5 . a5|g5 . . e5 . .|f5 . a5 c5 . f5|e5 . . g4 . c5|d5 . f5 a4 . d5|b4 . . g#4 . .',
      },
      B: {
        chords: 'C G F C Dm Am E7 Am',
        tune: 'g5 . . e5 . g5|d5 . . g4 . b4|a4 . c5 f5 . .|e5 . . . . .|f5 . d5 a4 . f4|a4 . c5 e5 . .|d5 . b4 g#4 . e4|a4 . . . . .',
      },
    },
  ],
  defense: [
    {
      name: 'Ridge Watch',
      tempo: 94,
      style: { lead: 'reed', answer: 'horn', comp: 'marimba', bass: 'r..r..f.', chords: '..3....2', drums: 'k..t..k.' },
      A: {
        chords: 'Dm C Bb A Dm F Gm C',
        tune: '. a4 . . . c5 d5 .|. . e5 . . d5 . .|. . . . a4 . f4 .|e4 . . . . . . .|. a4 . . . c5 f5 .|. . e5 . . c5 . .|bb4 . . . a4 . g4 .|. . e4 . . . . .',
      },
      B: {
        chords: 'Bb C Dm Am Gm Em7 A7 A7',
        tune: '. f4 . . . a4 bb4 .|. . c5 . . bb4 . .|a4 . . . . . e4 .|g4 . . . . . . .|. . d5 . . bb4 . g4|. . e4 . . . g4 .|a4 . . . . e4 . .|. . c#4 . . . . .',
      },
    },
    {
      name: 'Quarry Drums',
      tempo: 102,
      style: { lead: 'horn', answer: 'reed', comp: 'pluck', bass: 'r.r...f.', chords: '....x...', drums: 'k.tkt.kt' },
      A: {
        chords: 'Em Em C D Em G Am B7',
        tune: 'e4 . . . b4 . . .|. . a4 . g4 . e4 .|g4 . . . c5 . . .|a4 . . . f#4 . . .|b4 . . . e5 . . .|d5 . . . b4 . . .|c5 . b4 . a4 . . .|b4 . . . . . . .',
      },
      B: {
        chords: 'C D Em Em Am C B7 B7',
        tune: 'e5 . . . . . c5 .|d5 . . . . . a4 .|b4 . . g4 e4 . . .|. . . . b4 . e5 .|e5 . . . c5 . a4 .|g4 . . . e4 . . .|f#4 . . . a4 . . .|b4 . . . d#4 . . .',
      },
    },
  ],
  arcade: [
    {
      name: 'Midway Lights',
      tempo: 116,
      style: { lead: 'glass', answer: 'marimba', comp: 'felt', bass: 'r..f..r.', chords: '.1.2.3.1', drums: 'k.h.k.h.' },
      A: {
        chords: 'Am F Dm E Am C G F',
        tune: 'e5 . . b4 c5 . . g4|a4 . . . . c5 . e5|f5 . e5 . . c5 a4 .|. b4 . g#4 . . . .|e5 . . b4 c5 . . g5|. e5 . d5 . . . c5|b4 . g4 . . a4 d5 .|. c5 . a4 . . . .',
      },
      B: {
        chords: 'Dm G C E F Dm E E',
        tune: 'f4 . . a4 c5 . . e5|. d5 . . . b4 a4 .|g4 . . b4 . c5 . .|. g#4 . b4 e5 . . .|a5 . . e5 g5 . . c5|f5 . e5 . . c5 a4 .|. b4 . a4 . . . .|g#4 . . . . . b4 .',
      },
    },
    {
      name: 'Coin Cascade',
      tempo: 128,
      style: { lead: 'pluck', answer: 'glass', comp: 'marimba', bass: 'r.o.r.o.', chords: '123.213.', drums: 'khthkhth' },
      A: {
        chords: 'C G Am F C G F G',
        tune: 'g5 . e5 g5 . c5 . .|d5 . b4 d5 . g5 . .|e5 . c5 e5 . a5 . .|a5 g5 f5 . c5 . . .|g5 . e5 . c6 . g5 .|b5 . g5 . d5 . . .|a5 . f5 . c5 . a4 .|b4 . d5 . g5 . . .',
      },
      B: {
        chords: 'Am Em F C Dm Am F G',
        tune: 'a4 c5 e5 . a5 . . .|g4 b4 e5 . g5 . . .|f4 a4 c5 . f5 . . .|e5 . . . g4 . . .|d5 . f5 . a5 . f5 .|e5 . c5 . a4 . . .|f5 . e5 . c5 . a4 .|g4 . . b4 . d5 . g5',
      },
    },
  ],
  race: [
    {
      name: 'Open Road',
      tempo: 140,
      style: { lead: 'reed', answer: 'pluck', comp: 'felt', bass: 'r.rof.r.', chords: '12312312', drums: 'k.hkk.h.' },
      A: {
        chords: 'Em D C D Em G D D',
        tune: 'e4 . g4 . b4 . . .|a4 . . . f#4 . a4 .|g4 . . . e4 . g4 .|a4 . . . . . d5 .|e5 . . . b4 . . .|d5 . . . b4 . g4 .|a4 . . . f#4 . . .|d4 . . . . . . .',
      },
      B: {
        chords: 'C D Bm Em C D E E',
        tune: 'g4 . c5 . e5 . . .|f#5 . . . d5 . . .|d5 . b4 . f#4 . . .|g4 . . . b4 . . .|c5 . . e5 . . g5 .|f#5 . . d5 . . a4 .|g#4 . . . b4 . . .|e5 . . . . . . .',
      },
    },
    {
      name: 'Switchbacks',
      tempo: 148,
      style: { lead: 'horn', answer: 'reed', comp: 'pluck', bass: 'r.r.r.f.', chords: '.x.x.x.x', drums: 'khkhkhkt' },
      A: {
        chords: 'Am Am F G Am C E E',
        tune: 'a4 . . e4 a4 . c5 .|b4 . a4 . e4 . . .|f4 . . a4 . . c5 .|b4 . . . g4 . . .|a4 . . e4 a4 . e5 .|g4 . . c5 . . e5 .|b4 . . . g#4 . . .|e4 . . . . . . .',
      },
      B: {
        chords: 'Dm Am E Am Dm F E E',
        tune: 'd5 . . . f4 . a4 .|c5 . . . e4 . a4 .|b4 . g#4 . e4 . . .|a4 . . . . . c5 .|d5 . f5 . . . d5 .|c5 . a4 . . . f4 .|g#4 . b4 . e5 . . .|d5 . . . b4 . . .',
      },
    },
  ],
  trail: [
    {
      name: 'Ember Trail',
      tempo: 124,
      style: { lead: 'marimba', answer: 'reed', comp: 'pluck', bass: 'r...f.o.', chords: '..x..x..', drums: 'k.whk.wh' },
      A: {
        chords: 'D C G D D C G A',
        tune: 'd5 . . a4 d5 . f#5 .|e5 . . c5 g4 . . .|b4 . d5 . g5 . f#5 .|d5 . . . a4 . . .|f#5 . . d5 f#5 . a5 .|g5 . . e5 c5 . . .|d5 . b4 . g4 . b4 .|a4 . . . c#5 . e5 .',
      },
      B: {
        chords: 'Bm G D A Bm G A A',
        tune: 'f#5 . . . d5 . b4 .|d5 . . . b4 . g4 .|a4 . d5 . f#5 . . .|e5 . . . . . . .|b4 . d5 . f#5 . b5 .|g5 . . . d5 . . .|c#5 . e5 . a5 . g5 .|e5 . . . . . . .',
      },
    },
    {
      name: 'Night Canopy',
      tempo: 100,
      style: { lead: 'bell', answer: 'felt', comp: 'pad', bass: 'r...f...', chords: 'x.......', drums: '..h...h.' },
      A: {
        chords: 'Bm7 Gmaj7 Dmaj7 A6 Bm7 Em7 F#7 F#7',
        tune: 'f#5 . . . d5 . . .|b4 . . . . . d5 .|a4 . . . f#5 . . .|e5 . . . . . . .|d5 . . . b4 . . .|g4 . . . b4 . e5 .|c#5 . . . a#4 . . .|f#4 . . . . . . .',
      },
      B: {
        chords: 'Gmaj7 A6 F#7 Bm7 Gmaj7 Em7 F#7 F#7',
        tune: 'b4 . . d5 . . f#5 .|e5 . . . c#5 . . .|a#4 . . . e5 . . .|d5 . . . . . . .|. . b4 . d5 . g5 .|. . e5 . b4 . . .|c#5 . . . . . . .|. . . . a#4 . . .',
      },
    },
  ],
} satisfies Record<string, Piece[]>;
export type Mood = keyof typeof moods;
