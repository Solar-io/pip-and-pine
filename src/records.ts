import type { Game, Id, sections } from './contract';
import type { Campaign } from './passes/model';
import type { Series } from './race/series';
import type { Arena } from './race/arena/world';
import type { Patrol } from './patrol/model';
import { medalEarned, trial } from './medals';
import type { Stack } from './tiles/stack-modes';
import { sealCount, SEALS, type TansyState } from './side/hop/state';
import { type Mudpie, ROUNDS, wins } from './mudpie/model';
import { STAGES, type RustwoodState } from './side/gun/state';
import { ACTS, cleared, type RushState } from './side/rush/state';
import { events } from './rumble/career';
import { wins as tourWins, type RumbleState } from './rumble/state';
import { FIGHTS, type ThunderbellState } from './fighter/state';
import { MAX_STARS } from './overcrest/events';
import { total, type OvercrestState } from './overcrest/state';
import { MAZES, progress } from './action/glow-model';
import { progress as reefProgress, REEFS } from './action/reef-model';

// This is an aggregate, never a second copy of a board, replay or hand.
export type PersonalBest = { best: number; gold: boolean };
type Field = (typeof sections)['Arcade' | 'Tower defense'][number];
const metrics: Record<Field, [number, string]> = {
  pinewatch: [5, 'passes'],
  lanes: [8, 'nights'],
  quarry: [9, 'waves'],
  blocks: [100000, 'pts'],
  climb: [7500, 'pts'],
  angler: [100_000, 'coins'],
  runner: [5e9, 'pts'],
  tansy: [SEALS, 'seals'],
  mudpie: [ROUNDS, 'wins'],
  rustwood: [STAGES, 'stages'],
  rush: [ACTS, 'acts'],
  rumble: [events.length, 'wins'],
  thunderbell: [FIGHTS, 'fights'],
  overcrest: [MAX_STARS, 'stars'],
  star: [1e9, 'pts'],
  brook: [Number.MAX_SAFE_INTEGER, 'delivered'],
  coil: [Number.MAX_SAFE_INTEGER, 'links'],
  reef: [REEFS, 'reefs'],
  glow: [MAZES, 'mazes'],
  fuse: [3, 'rivals out'],
  rally: [36000, 's'],
};

export function validRecord(game: Game, value: unknown): value is PersonalBest {
  if (!(game.cabinet || game.records) || !value || typeof value !== 'object' || Array.isArray(value)) return false;
  const r = value as PersonalBest;
  return (
    Object.keys(value).length === 2 &&
    typeof r.gold === 'boolean' &&
    Number.isSafeInteger(r.best) &&
    r.best >= 0 &&
    (r.gold || r.best > 0) &&
    r.best <= metrics[game.id as Field][0]
  );
}

// Called only on a validated game snapshot. Native bests may predate the shelf.
export function personalBest(cart: Pick<Game, 'id' | 'result'>, s: any, previous?: PersonalBest): PersonalBest | undefined {
  const id = cart.id as Field;
  let best = 0;
  let gold = previous?.gold ?? false;
  if (id === 'pinewatch' && s.version === 2) {
    const rows = (s as Campaign).records;
    best = rows.filter((row) => Object.keys(row).length).length;
    gold ||= rows.some((row) => Object.values(row).some((win) => win.stars === 3));
  } else {
    const over = cart.result(s, 'solo') !== null;
    gold ||= over && medalEarned(cart, s);
    switch (id) {
      case 'rustwood':
        best = (s as RustwoodState).cleared.length;
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'rush':
        best = cleared(s as RushState);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'thunderbell':
        best = (s as ThunderbellState).best;
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'overcrest':
        best = total(s as OvercrestState);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'tansy':
        best = sealCount(s as TansyState);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'mudpie':
        best = wins(s as Mudpie);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'rumble':
        best = tourWins(s as RumbleState);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'runner':
        best = Math.max(...s.best);
        break;
      case 'blocks': {
        // The shelf best is the climb's score. Endless and the races keep their own in the state.
        const run = (s as Stack).way ? (s as Stack).parked?.climb : (s as Stack);
        best = Math.floor(run?.score ?? 0);
        break;
      }
      case 'climb':
      case 'angler':
        best = Math.floor(s.score);
        break;
      case 'star':
        if (s.patrol === 1) best = Math.max(...(s as Patrol).records.map((r) => r.best));
        break;
      case 'rally': {
        // Hundredths, a smaller finish time is better. Never count an unfinished lap.
        const times = ((s as Series).records ?? []).flatMap((r) => (r ? [r.time] : []));
        if (over) times.push(s.time);
        if (times.length) best = Math.round(100 * Math.min(...times));
        break;
      }
      case 'coil':
        if (s.kind === 'creek-arena-v1') {
          const records = (s as Arena).records;
          const peak = Math.max(...records.map((r) => r.length));
          if (s.tick || peak > 14) best = peak;
          gold ||= records.some((r) => r.crowns > 0);
        } else if (over) best = s.snakes[0].body.length;
        break;
      case 'brook':
        best = 3 * ((s.level ?? 1) - 1) + (s.mail & 1) + ((s.mail >> 1) & 1) + ((s.mail >> 2) & 1);
        break;
      case 'glow':
        best = progress(s);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'reef':
        best = reefProgress(s);
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'lanes':
        best = Math.max(0, s.night - Number(s.live || !s.hp));
        break;
      case 'quarry':
        best = Math.max(0, s.wave - Number(s.live || !s.lives));
        break;
      case 'fuse':
        // Rivals out in one match against the computer. Two players set no record.
        if (s.players !== 2) best = (s.level === 'easy' ? 2 : 3) - s.crew.slice(1).filter(Boolean).length;
        gold ||= !!trial(id)!.earned(s);
        break;
      case 'pinewatch':
        best = Number(over && s.lives > 0);
        break;
    }
  }
  if (previous?.best)
    best = id === 'rally' && best ? Math.min(previous.best, best) : Math.max(previous.best, best);
  return best || gold ? { best, gold } : undefined;
}

export function bestLabel(id: Id, record: PersonalBest): string {
  if (!record.best) return 'Gold earned';
  if (id === 'rally') return `Best ${(record.best / 100).toFixed(2)} s`;
  const unit = metrics[id as Field][1];
  const label = record.best === 1 ? unit.replace('passes', 'pass').replace(/s( out|$)/, '$1') : unit;
  return `Best ${record.best.toLocaleString('en-US')} ${label}`;
}
