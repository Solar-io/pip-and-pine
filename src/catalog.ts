import { sections, type Game } from './contract';
import { cards } from './cards';
import { boards } from './boards';
import { deck } from './deck';
import { strategy } from './strategy';
import { puzzles } from './puzzles';
import { dice } from './dice';
import { spider } from './spider';
import { yacht } from './yacht';

import { cartridge } from './cabinet';
import { classics } from './classics';
import { action } from './action';
import { deals } from './deals';
import { tricks } from './tricks/game';
import { dominoes } from './dominoes/game';
import { race } from './race';
import { tiles, falling } from './tiles';
import { fleet } from './fleet';
import { farkle } from './farkle';
import { peaks } from './yacht';
import { fivePasses } from './passes/game';
import { runner } from './runner';
import { climb } from './climb';
import { angler } from './angler';
import { tansy } from './side/hop/game';
import { mudpie } from './mudpie';
import { rustwood } from './side/gun/game';
import { rush } from './side/rush/game';
import { rumble } from './rumble/game';
import { thunderbell } from './fighter/game';
import { overcrest } from './overcrest/game';
import { lanes } from './lanes';
import { quarry } from './quarry';
import { journeys } from './journeys';
import { relays } from './relays';
import { wordplay } from './wordplay';
const cabinets = [...action, ...race, ...falling, lanes, quarry, climb, runner, angler];
const titles: Game[] = [
  ...cabinets.map(cartridge),
  fivePasses,
  tansy,
  mudpie,
  rustwood,
  rush,
  rumble,
  thunderbell,
  overcrest,
  ...journeys,
  ...relays,
  ...wordplay,
  ...classics,
  ...deals,
  ...tricks,
  dominoes,
  ...tiles,
  fleet,
  farkle,
  peaks,
  ...cards,
  ...boards,
  ...strategy,
  ...deck,
  spider,
  ...puzzles,
  ...dice,
  yacht,
];
export const games = Object.values(sections)
  .flat()
  .map((id) => {
    const game = titles.find((g) => g.id === id);
    if (!game) throw new Error(`Game not registered: ${id}`);
    return game;
  });
