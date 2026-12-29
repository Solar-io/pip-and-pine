// What is saved: the ladder run or the pair's match, at the start of a round, and
// the best that has been done. A round left half fought is fought again.
import type { Mode } from '../contract';
import { ROSTER, type FighterId, type StageId } from './contract';

export const FIGHTS = 7; // six of the others, then the Bellwarden
export interface Run {
  fighter: FighterId;
  order: FighterId[]; // the six met before the Bellwarden
  rung: number; // 0..6
  rounds: [number, number]; // rounds taken so far in this fight
  continued: boolean; // Continue was used in this climb
  lost: boolean; // waiting on Continue
  eased?: true; // some of this climb was fought on Easy
}
export interface Versus {
  picks: [FighterId, FighterId];
  rounds: [number, number];
  matches: [number, number];
}
export interface ThunderbellState {
  kind: 'thunderbell-1';
  mode: Mode;
  best: number; // most fights won in one climb
  clean: boolean; // the Bellwarden beaten without a Continue
  run: Run | null; // solo only
  versus: Versus | null; // together only
  easy?: true; // solo only; absent is Normal, as in saves made before there was a choice
}

export const initial = (mode: Mode): ThunderbellState => ({ kind: 'thunderbell-1', mode, best: 0, clean: false, run: null, versus: null });

export function begin(s: ThunderbellState, fighter: FighterId, random: () => number) {
  const others = ROSTER.filter((id) => id !== fighter);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  s.run = { fighter, order: others, rung: 0, rounds: [0, 0], continued: false, lost: false };
}
export const rival = (run: Run): FighterId => run.order[run.rung] ?? 'warden';
const places: StageId[] = ['terrace', 'harbor', 'orchard', 'forge', 'frozen', 'harbor'];
export const ground = (rung: number): StageId => places[rung] ?? 'belltower';

export function setEasy(s: ThunderbellState, on: boolean) {
  if (on && s.mode === 'solo') s.easy = true;
  else delete s.easy;
}

// A fight of the climb has ended.
export function settle(s: ThunderbellState, won: boolean) {
  const run = s.run;
  if (!run) return;
  run.rounds = [0, 0];
  if (s.easy) run.eased = true;
  if (!won) {
    run.lost = true;
    return;
  }
  s.best = Math.max(s.best, run.rung + 1);
  if (run.rung === FIGHTS - 1) {
    // The medal is for a climb made wholly on Normal.
    if (!run.continued && !run.eased) s.clean = true;
    s.run = null;
  } else run.rung++;
}
export function carryOn(s: ThunderbellState) {
  if (!s.run) return;
  s.run.lost = false;
  s.run.continued = true;
  s.run.rounds = [0, 0];
}

export function challenge(s: ThunderbellState, picks: [FighterId, FighterId]) {
  const same = s.versus?.picks.join() === picks.join();
  s.versus = { picks, rounds: [0, 0], matches: same ? s.versus!.matches : [0, 0] };
}
export function decide(s: ThunderbellState, winner: 0 | 1) {
  if (!s.versus) return;
  s.versus.rounds = [0, 0];
  s.versus.matches[winner] = Math.min(999, s.versus.matches[winner] + 1);
}

const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
// Exactly these, plus any of the flags added since, which are only ever `true`.
const exactly = (v: Record<string, unknown>, keys: string, flag = '') =>
  Object.keys(v).filter((k) => k !== flag).sort().join() === keys && (!Object.hasOwn(v, flag) || v[flag] === true);
const pair = (v: unknown, high: number) => Array.isArray(v) && v.length === 2 && v.every((n) => whole(n, 0, high));
const fighter = (v: unknown) => ROSTER.includes(v as FighterId);

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown, mode: Mode): value is ThunderbellState {
  if (!record(value) || !exactly(value, 'best,clean,kind,mode,run,versus', 'easy')) return false;
  const s = value as unknown as ThunderbellState;
  if (s.kind !== 'thunderbell-1' || s.mode !== mode || !whole(s.best, 0, FIGHTS) || typeof s.clean !== 'boolean') return false;
  if (s.clean && s.best !== FIGHTS) return false;
  if (s.easy && mode !== 'solo') return false;
  const run = s.run as unknown;
  if (run !== null) {
    if (mode !== 'solo' || !record(run) || !exactly(run, 'continued,fighter,lost,order,rounds,rung', 'eased')) return false;
    const r = run as unknown as Run;
    if (!fighter(r.fighter) || !whole(r.rung, 0, FIGHTS - 1) || r.rung > s.best || !pair(r.rounds, 1)) return false;
    if (typeof r.continued !== 'boolean' || typeof r.lost !== 'boolean') return false;
    if (!Array.isArray(r.order) || r.order.length !== ROSTER.length - 1 || new Set(r.order).size !== r.order.length) return false;
    if (!r.order.every((id) => fighter(id) && id !== r.fighter)) return false;
  }
  const versus = s.versus as unknown;
  if (versus !== null) {
    if (mode !== 'together' || !record(versus) || !exactly(versus, 'matches,picks,rounds')) return false;
    const v = versus as unknown as Versus;
    if (!Array.isArray(v.picks) || v.picks.length !== 2 || !v.picks.every(fighter) || !pair(v.rounds, 1) || !pair(v.matches, 999)) return false;
  }
  return true;
}
