import type { Game } from './contract';
import { boardLevels } from './board-levels';
import { chess, chessReply } from './classics/chess';
import { backgammon } from './classics/backgammon';
import { mahjong } from './classics/mahjong';

export const classics: Game[] = [boardLevels(chess, chessReply), backgammon, mahjong];
