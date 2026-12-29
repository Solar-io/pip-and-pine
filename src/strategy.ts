import type { Game } from './contract';
import { boardLevels } from './board-levels';
import { checkers, checkersReply } from './strategy/checkers';
import { gomoku, gomokuReply, tic } from './strategy/lines';
import { dots, dotsReply } from './strategy/dots';
import { morris, morrisReply } from './strategy/morris';

export const strategy: Game[] = [
  boardLevels(checkers, checkersReply),
  boardLevels(gomoku, gomokuReply),
  boardLevels(dots, dotsReply),
  tic,
  boardLevels(morris, morrisReply),
];
