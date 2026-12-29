import type { Game } from './contract';
import { freecell } from './deck/freecell';
import { pyramid, tripeaks } from './deck/hills';
import { blackjack } from './deck/blackjack';
import { pairs } from './deck/memory';

export const deck: Game[] = [freecell, pyramid, tripeaks, blackjack, pairs];
