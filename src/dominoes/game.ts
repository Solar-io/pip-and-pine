// Dominoes as the app sees it: rules, table and the words around both.
import type { Game } from '../contract';
import { dominoRules } from './rules';
import type { DominoAction, Dominoes } from './types';
import { cover, render } from './view';

const seats = { solo: [2, 3, 4], together: [2, 3, 4] } as const;
export const dominoes: Game<Dominoes, DominoAction> = {
  id: 'dominoes', name: 'Dominoes', modes: ['solo', 'together'], minutes: '10–25 min',
  blurb: 'Match the ends, empty your hand. Three ways to play.',
  pitch: 'Lay a tile that matches either end of the line and be first to run out. Play Draw, Block, or All Fives, where every open end can score.',
  rules: [
    'Two to four players. With two, each takes 7 tiles; with three or four, 5. The rest lie face down in the boneyard.',
    'The highest double starts the first hand, or the heaviest tile if nobody holds a double. After that, whoever won the last hand leads.',
    'On your turn, add one tile whose number matches an open end of the line. Doubles lie across it.',
    'Draw: if nothing fits, take tiles from the boneyard until one does. Pass only when it is empty. Block: there is no drawing, so if nothing fits you pass.',
    'The hand ends when somebody plays their last tile, or when everyone is stuck. Then the fewest pips wins. The winner scores the pips left in the other hands, less their own. First to 100 wins the match.',
    'All Fives: after each play, add up the open ends. If the total is a multiple of 5, you score it at once. A double at an end counts both halves. Draw works as usual, and the points for winning a hand are rounded to the nearest 5. First to 150.',
    'In All Fives the first double is the spinner. Once both of its long sides have a tile, you can also build from its two short ends, so the line can have four arms.',
    'Tap a lit tile to play it. If it fits in more than one place, tap the glowing end you want. You can also drag a tile onto the line. Keyboard: arrows move along your tiles and between ends, Enter plays, Escape takes a tile back.',
  ],
  noUndo: true, privateHands: true, publicFinish: true, seats, chairs: s => dominoRules.chairs(s),
  flood: ['#7cc3d2', '#6b3f26'],
  open: s => s.phase === 'choose' || s.phase === 'summary',
  // Drawing and passing need no thought, so a rival with nothing to play does not hold up the table.
  dwell: s => s.phase === 'play' && !dominoRules.legal(s).length ? 0.5 : 1,
  cover,
  initial: (mode, chairs) => dominoRules.initial(mode, chairs), valid: (s, mode) => dominoRules.valid(s, mode), turn: dominoRules.turn, result: dominoRules.result,
  move: dominoRules.move, cpu: dominoRules.cpu, render,
};
