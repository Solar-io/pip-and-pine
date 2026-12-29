// The table's own sentences and button labels. What happened is always told in the rules' words.
import type { Engine, Event, Move, Seat, State, Step } from '../types';
import { SUMMIT } from './ground';

export const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** Headlines carry no full stop. */
export const headline = (s: string) => s.replace(/\.$/, '');
/** Keeps a number on the same line as the word before it. */
export const keep = (s: string) => s.replace(/(\S) (\d+)(?=\D*$|[.,]| and)/g, '$1\u00a0$2');
export const place = (spot: number) => (spot === SUMMIT ? 'the summit' : String(spot));
export const plural = (piece: string) => (piece === 'fox' ? 'foxes' : `${piece}s`);
export const isYou = (s: State, seat: Seat) => s.mode === 'solo' && seat === 0;

/** "your hare", "Marlowe’s hare", or just "the hare" when animals are the names. */
export function whose(engine: Engine, s: State, seat: Seat): string {
  const { piece } = s.players[seat];
  if (s.mode === 'together') return `the ${piece}`;
  return `${isYou(s, seat) ? 'your' : `${engine.name(s, seat)}’s`} ${piece}`;
}

/** What else a move does, beyond the square it lands on. */
export function effects(engine: Engine, s: State, step: Step, bumps: Move['bumps']): string {
  const parts: string[] = [];
  if (step.to > step.via) parts.push(`climbs to ${place(step.to)}`);
  if (step.to < step.via) parts.push(`slides to ${step.to}`);
  if (step.how !== 'swap' && step.how !== 'return')
    for (const b of bumps) if (b.at === step.to && b.seat !== step.seat) parts.push(`sends ${whose(engine, s, b.seat)} home`);
  return capital(parts.join(', '));
}
export function moveLabel(step: Step): string {
  if (step.how === 'out') return 'Send one out to square 1';
  if (step.how === 'back') return `Back from ${step.from} to ${step.via}`;
  return `From ${step.from} to ${place(step.via)}`;
}

/** How everyone’s couriers stand, for people who cannot see the board. */
export function standing(engine: Engine, s: State, pawns: readonly number[], seat: Seat): string {
  const { piece } = s.players[seat];
  const trail = pawns.filter((at) => at > 0 && at < SUMMIT).sort((a, b) => b - a);
  const count = (at: number) => pawns.filter((p) => p === at).length;
  const parts = [`${count(SUMMIT)} of 3 delivered`];
  if (trail.length) parts.push(`on ${trail.join(' and ')}`);
  if (count(0)) parts.push(`${count(0)} waiting`);
  const name = engine.name(s, seat);
  return `${name}${s.mode === 'solo' ? `, ${plural(piece)}` : ''}: ${parts.join(', ')}.`;
}

/** What rivals did to your couriers since your last turn. */
export function recap(engine: Engine, s: State, since: readonly Event[], seat: Seat): string {
  const news = since.filter((e) => (e.type === 'bump' && e.seat === seat) || (e.type === 'jump' && e.how === 'swap' && e.seat === seat));
  return news
    .map((e) => engine.say(e, s))
    .filter(Boolean)
    .slice(-2)
    .join(' ');
}
