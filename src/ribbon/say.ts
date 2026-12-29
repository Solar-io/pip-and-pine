// One short plain sentence for each thing that happens. Colours are left to the table's symbols.
import { NAMES, PLACE_NAMES, SPACES } from './board';
import type { Event, Seat, State } from './types';

export function name(s: State, seat: Seat): string {
  if (s.mode === 'solo' && seat === 0) return 'You';
  const player = s.players[seat];
  return player ? NAMES[player.piece] : `Player ${seat + 1}`;
}

export function say(e: Event, after: State): string | null {
  if (e.type === 'shuffle') return 'The cards are shuffled.';
  const seat = e.type === 'over' ? e.winner : e.seat;
  const who = name(after, seat);
  const you = who === 'You';
  const does = (plain: string, s: string) => `${who} ${you ? plain : s}`;
  switch (e.type) {
    case 'turn':
      return you ? 'Your turn.' : `${who}’s turn.`;
    case 'draw':
      if (e.card.kind === 'place') return `${who} drew the ${PLACE_NAMES[e.card.place]}.`;
      return `${who} drew ${e.card.kind === 'one' ? 'one ribbon' : 'two ribbons'}.`;
    case 'move': {
      if (e.how === 'shortcut') return `${does('take', 'takes')} a shortcut!`;
      const space = SPACES[e.path[e.path.length - 1]];
      if (space.kind === 'finish') return `${does('reach', 'reaches')} the Lantern Tree.`;
      if (e.how === 'fly') return `${does('fly', 'flies')} to the ${PLACE_NAMES[space.place!]}.`;
      return `${does('hop', 'hops')} ${e.path.length} ${e.path.length === 1 ? 'space' : 'spaces'}.`;
    }
    case 'stuck':
      return `${does('are', 'is')} stuck in the mud.`;
    case 'rest':
      return `${does('miss', 'misses')} a turn and ${you ? 'climb' : 'climbs'} out.`;
    case 'over':
      return `${does('win', 'wins')}!`;
  }
}
