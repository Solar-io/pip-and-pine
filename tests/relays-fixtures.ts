import type { Dash } from '../src/relays/pebble';

const move = (key: string) => `[data-move="${key}"]`;

// Together, Player 1. Every line starts with an empty camp.
// Keep the old control keys as well as the state-only exports for capture.
export function pebbleNearWin(): Dash {
  const log: string[] = [];
  for (const runner of 'ACDB') {
    for (let i = 0; i < (runner === 'B' ? 3 : runner === 'C' ? 5 : 4); i++) log.push(`44${runner}`, '11AB');
  }
  return { log, dice: [4, 4] };
}

export const pebbleFixture = () => ({ state: pebbleNearWin(), clicks: [move('B')] });

// A contested fork from paired strategic/CPU play, seed 1. No private UI
// selection is part of a save. It opens on Orange's turn.
export function pebbleContest(): Dash {
  return {
    log: '12A 33A 12A 43A 13A 22A 34JA 14B 42A 33B 11A 12A 13A 32JB 24B 41C 24B 23C'.split(' '),
    dice: [4, 3],
  };
}
