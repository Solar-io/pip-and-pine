// Spades and Hearts as the app sees them: rules, table and the words around both.
import type { Game } from '../contract';
import { hearts, spades } from './rules';
import type { Hearts, HeartsAction, Spades, SpadesAction, TrickState } from './types';
import { cover, renderHearts, renderSpades } from './view';

const touch = 'Tap a card to play it, or pull it up onto the table. Slide along your hand to look through it without playing. Keyboard: arrows move along the hand, Enter plays.';
const four = { solo: [4], together: [4] } as const;
/** A finished trick is worth a longer look. Choices nobody can see go by faster. */
const dwell = (s: TrickState & { phase: string }) => s.trick.length === 4 ? 1.35 : s.phase === 'play' ? 0.85 : 0.6;
const settled = (s: { phase: string }) => s.phase === 'summary';

const spadesGame: Game<Spades, SpadesAction> = {
  id: 'spades', name: 'Spades', modes: ['solo', 'together'], minutes: '20–40 min',
  blurb: 'Call your tricks with a partner. Spades beat everything.',
  pitch: 'You and the player across from you are partners. Say how many tricks you will take, then take them: spades beat every other suit. First pair to 500 wins.',
  rules: [
    'Four players, two teams. Your partner sits across from you: Juniper when you play the computer, or Players 1 and 3 against 2 and 4 on a shared screen. Everyone gets 13 cards.',
    'Bid how many tricks you expect to take. The two partners’ bids add up to one contract. The number already picked is a fair bid for your cards.',
    'Follow the suit that was led if you can. If you can’t, play anything. The highest card of the led suit takes the trick unless somebody played a spade: then the highest spade does. The winner leads next.',
    'Spades can’t lead a trick until one has been played on another suit, or until spades are all you hold.',
    'Make your contract and score 10 for each trick you bid, plus 1 for each extra trick, called a bag. Fall short and lose 10 for each trick bid. Every ten bags cost 100.',
    'Nil is a bid of no tricks at all: 100 points if you manage it, 100 lost if you take even one. Your partner still plays for their own bid.',
    'The first team to reach 500 wins. A team that drops to 200 below zero loses.',
    touch,
  ],
  noUndo: true, privateHands: true, publicFinish: true, seats: four, chairs: () => 4,
  flood: ['#17304c', '#17324a'], open: settled, dwell, cover: (root, s) => cover('spades', root, s),
  initial: mode => spades.initial(mode), valid: (s, mode) => spades.valid(s, mode), turn: spades.turn, result: spades.result,
  move: spades.move, cpu: spades.cpu, render: renderSpades,
};
const heartsGame: Game<Hearts, HeartsAction> = {
  id: 'hearts', name: 'Hearts', modes: ['solo', 'together'], minutes: '20–40 min',
  blurb: 'Dodge every heart, or dare to take them all.',
  pitch: 'Every heart you take costs a point and the queen of spades costs 13. Pass your worst three cards, then stay out of trouble. Or take all 26 and shoot the moon. Lowest score wins.',
  rules: [
    'Four players, each for themselves. You get 13 cards. Lowest score wins.',
    'Before play, pass three cards: to the left on the first hand, to the right on the second, across on the third. The fourth hand is played as dealt, and then it starts again. Cards you receive are marked in gold.',
    'The 2 of clubs leads the first trick. Follow the suit that was led if you can. If you can’t, play anything. The highest card of the led suit takes the trick and leads the next one.',
    'Each heart you take is 1 point. The queen of spades is 13. No points may be played on the first trick unless you hold nothing else.',
    'Hearts can’t lead a trick until one has been played on another suit, or until hearts are all you hold.',
    'Take every heart and the queen of spades to shoot the moon: you score nothing and everyone else gets 26.',
    'When somebody reaches 100, the lowest score wins. If the lowest is shared, play another hand.',
    touch,
  ],
  noUndo: true, privateHands: true, publicFinish: true, seats: four, chairs: () => 4,
  flood: ['#f9b469', '#5d1c32'], open: settled, dwell, cover: (root, s) => cover('hearts', root, s),
  initial: mode => hearts.initial(mode), valid: (s, mode) => hearts.valid(s, mode), turn: hearts.turn, result: hearts.result,
  move: hearts.move, cpu: hearts.cpu, render: renderHearts,
};
export const tricks: Game[] = [spadesGame, heartsGame];
