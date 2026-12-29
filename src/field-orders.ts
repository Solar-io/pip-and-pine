import type { Id } from './contract';
import { laneOrders } from './lanes';
import { watchOrders } from './pinewatch';
import { quarryOrders } from './quarry';

export type SiteChoice = {
  name: string;
  price: string;
  detail?: string;
  disabled?: boolean;
  selected?: boolean;
  taps: [number, number][];
};
export type Site = {
  center: [number, number];
  title: string;
  choices: SiteChoice[];
  preview?: number[];
};

export type FieldOrders = {
  title: string;
  actions: {
    label: string;
    shortcut?: string;
    x: number;
    y: number;
    selected?: boolean;
    disabled?: boolean;
  }[];
};

// The cabinet host pairs each id with its live or validated state. Commands are
// logical canvas taps, so both control surfaces use the same game transitions.
export function fieldOrders(id: Id, state: unknown): FieldOrders {
  switch (id) {
    case 'pinewatch':
      return watchOrders(state as Parameters<typeof watchOrders>[0]);
    case 'lanes':
      return laneOrders(state as Parameters<typeof laneOrders>[0]);
    case 'quarry':
      return quarryOrders(state as Parameters<typeof quarryOrders>[0]);
    default:
      return { title: '', actions: [] };
  }
}
