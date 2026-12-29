import { grid, drive, validGrid } from './drive';
import { courses, finish } from './circuit';
import { drivers, places, rank, type Grid } from './grid';
import { pack, gap, validTrace, type RecordLap } from './ghost';
import type { Input } from '../contract';

export interface Series extends Grid {
  cup: boolean;
  results: number[][]; // one finish order per completed cup leg, indexed by driver ID
  records: (RecordLap | null)[];
  trace: string;
  showGhost: boolean;
}
export const classes = ['Tour', 'Sport', 'Summit'];
export const teams = ['You', 'Hare', 'Bear', 'Fawn', 'Mouse', 'Badger', 'Lynx', 'Panda'];
export const slotId = (s: Grid) => s.course * 3 + s.tier;
const tally = [12, 9, 7, 5, 4, 3, 2, 1];
export function series(previous?: Series): Series {
  const cup = previous?.cup ?? false;
  const entry = grid(cup ? 0 : (previous?.course ?? 0), previous?.tier ?? 1);
  return {
    ...entry,
    cup,
    trace: pack(entry),
    records: previous?.records.slice() ?? Array(courses.length * 3).fill(null),
    results: [],
    showGhost: previous?.showGhost ?? true,
  };
}
function order(s: Grid) {
  const cars = drivers(s);
  return cars.map((_, id) => id).sort((a, b) => cars[b].distance - cars[a].distance);
}
export function scores(s: Series) {
  const last = s.results.at(-1)!;
  return teams
    .map((name, id) => ({ name, id, points: s.results.reduce((n, leg) => n + tally[leg.indexOf(id)], 0) }))
    .sort((a, b) => b.points - a.points || last.indexOf(a.id) - last.indexOf(b.id));
}
export function pit(s: Series) {
  return s.cup && s.course < courses.length - 1 && s.distance === finish;
}
export function depart(s: Series) {
  if (!pit(s)) return;
  delete s.owl;
  delete s.ring;
  Object.assign(s, grid(s.course + 1, s.tier));
  s.trace = pack(s);
}
export function step(s: Series, input: Input, dt: number) {
  if (s.distance >= finish) return;
  drive(s, input, dt);
  if (s.distance === finish || Math.round(s.time * 60) % gap === 0) s.trace += pack(s);
  if (s.distance !== finish) return;
  if (s.cup) s.results.push(order(s));
  const id = slotId(s),
    prior = s.records[id];
  if (!prior || s.time < prior.time) s.records[id] = { time: s.time, trace: s.trace };
}
export function result(s: Series) {
  if (s.distance < finish || pit(s)) return null;
  const first = places[rank(s)],
    best = s.records[slotId(s)];
  if (s.cup) {
    const field = scores(s),
      pos = field.findIndex((r) => r.id === 0);
    return `Cup · ${places[pos + 1]} · ${field[pos].points} pts · final race ${first}`;
  }
  return `${first} place · ${s.time.toFixed(2)} s${best ? ' · Best ' + best.time.toFixed(2) + ' s' : ''}`;
}
export function validSeries(state: unknown): state is Series {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
  const { cup, records, trace, showGhost, results, ...car } = state as Series;
  if (
    !validGrid(car) ||
    typeof cup !== 'boolean' ||
    typeof showGhost !== 'boolean' ||
    !Array.isArray(records) ||
    records.length !== courses.length * 3 ||
    !Array.isArray(results)
  )
    return false;
  const done = car.distance === finish;
  if (results.length !== (cup ? car.course + Number(done) : 0)) return false;
  if (
    !results.every(
      (r, i) =>
        Array.isArray(r) &&
        r.length === 8 &&
        r.every((id) => Number.isInteger(id) && id >= 0 && id < 8) &&
        new Set(r).size === 8 &&
        records[3 * i + car.tier],
    )
  )
    return false;
  if (cup && done && results.at(-1)!.join() !== order(car).join()) return false;
  if (
    !records.every(
      (r) =>
        r === null ||
        (r &&
          typeof r === 'object' &&
          Object.keys(r).length === 2 &&
          Number.isFinite(r.time) &&
          r.time >= 30 &&
          r.time <= 360 &&
          validTrace(r.trace, r.time, true, finish)),
    )
  )
    return false;
  const best = records[slotId(car)];
  if (done && (!best || best.time > car.time)) return false;
  return validTrace(trace, car.time, done, car.distance);
}
