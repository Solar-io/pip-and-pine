import type { CardKind, Engine } from './types';

export const COUNTS: Record<CardKind, number> = {
  '1': 6, '2': 4, '3': 5, '4': 7, '5': 4, '7': 3, '8': 2, '10': 3, '11': 3, '12': 2, return: 2,
};
export const KINDS = Object.keys(COUNTS) as CardKind[];
export const pack = (): CardKind[] => KINDS.flatMap((k) => Array<CardKind>(COUNTS[k]).fill(k));

export const CARDS: Engine['cards'] = {
  '1': { title: '1', text: 'Send a courier out, or move 1.' },
  '2': { title: '2', text: 'Send a courier out, or move 2. Then draw again.' },
  '3': { title: '3', text: 'Move 3.' },
  '4': { title: 'Back 4', text: 'Move back 4.' },
  '5': { title: '5', text: 'Move 5.' },
  '7': { title: '7', text: 'Move 7, or split it between two couriers.' },
  '8': { title: '8', text: 'Move 8.' },
  '10': { title: '10', text: 'Move 10, or go back 1.' },
  '11': { title: '11', text: 'Move 11, or swap places with a rival.' },
  '12': { title: '12', text: 'Move 12.' },
  return: { title: 'Return to Sender', text: 'Take a rival’s square from the depot and send them home. If you cannot, move 4.' },
};
