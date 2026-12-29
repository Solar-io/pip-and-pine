import type { Game } from '../contract';
import { ribbonWoods } from '../ribbon/game';
import { orchardYears } from '../years/game';
import { harborHouses } from '../harbor/game';

export const journeys: Game[] = [orchardYears, ribbonWoods, harborHouses];
