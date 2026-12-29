import type { Game } from '../contract';
import { dealRacks, setup, finished, replayValid, seat, loomMove, type Loom, type LoomAction } from './loom-rules';
import { computer } from './loom-search';
import { renderLoom } from './loom-view';

export * from './loom-rules';
export { computer } from './loom-search';

export const loom: Game<Loom, LoomAction> = {
  id: 'loom', name: 'Letter Loom', modes: ['solo', 'together'], privateHands: true, publicFinish: true, noUndo: true,
  minutes: 'Full match', blurb: 'Stitch a cloth of crossing words, from first flower to last thread.',
  pitch: 'Score linked words from seven private tiles. Race for fading stamps, adapt to shifting patterns and empty your rack first for a final swing.',
  rules: [
    'Take turns on a 15 × 15 cloth. From the 104 tiles each player starts with a four-letter word and three random tiles. Place one or more letters in one straight line without gaps. Read across or down. First cover the center flower; then touch, bridge or extend woven letters. Diagonals do not count.',
    'Tap a square, then rack letters in order; the cursor skips old letters. Or tap a tile then a square. Across switches to Down. Tap a loose tile or its used rack slot to lift it. Clear recalls your whole draft. Weave locks in the preview and refills to seven if possible. Choose a letter for a ? wild. It stays underlined and worth zero, even in later words.',
    'Detail magnifies a patch. Tap the map to jump or use the four arrows. Whole shows the entire cloth again. With a keyboard, arrow around the cloth, type letters or use Space or Enter. Backspace lifts the last tile and Escape clears. On the rack, arrow between letters and use Space or Enter to select.',
    'Every new word including each crossing must be 2–15 letters in the offline ENABLE list. Short links include AT, IT, IN, ON, OF, TO, WE, AX and BY. QI and ZA are absent. This older North American list includes unusual words and omits some names, modern words and regional spellings.',
    'Score the letters in each new word, old tiles included. D G M are 2; B C F H P are 3; K V W Y are 4; J Q X Z are 7. Other letters earn 1. Stamps appear only on empty squares. A fresh 2L or 3L doubles or triples its tile in every new word through it. A +6 spool pays once per placement. Stamps are spent after use. Lay all seven at once for another 22.',
    'Two shared pattern tracks offer a choice. Only the highest matching bonus pays; ties favor the first. The claimed track alone advances. Ribbon: 5+ across, Lace: make 3+ words, Loop: reuse 2+ old tiles in a word. Tassel: 5+ down, Braid: lay 3+ different vowels (AEIOU), Fringe: lay on the edge. Each track repeats. For a single stitch forming both directions, across is the main word.',
    'Instead of weaving, Exchange to select tiles and confirm Trade. Draw first; the traded tiles go to the back of the bag. You may trade up to the number left, twice per player between plays. A play restores both trade allowances. Or confirm Pass to yield your turn. Four consecutive passes agree to stop; a trade or play resets the count.',
    'When the bag runs dry, play on until a rack empties or four passes settle a standstill. Both subtract the value of leftover tiles. If someone went out they also gain the other rack’s value. High score wins; equal scores tie.',
  ],
  initial: () => setup(dealRacks()),
  valid: replayValid, turn: seat,
  result: (s, mode) => {
    if (!finished(s)) return null;
    const [a, b] = s.score;
    const names = mode === 'solo' ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
    return `${a === b ? 'Tie' : `${names[a > b ? 0 : 1]} ${mode === 'solo' && a > b ? 'win' : 'wins'}`} · ${names[0]} ${a} · ${names[1]} ${b}`;
  },
  move: loomMove, cpu: computer, render: renderLoom,
};
