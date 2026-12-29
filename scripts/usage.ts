// People and plays from the web server's count log (Caddy JSON lines).
//   bun scripts/usage.ts pip-count.log        or        ssh ... | bun scripts/usage.ts
import { games } from '../src/catalog';
import { weekOf } from '../src/usage';

type Tally = Map<string, number>;
const add = (tally: Tally, key: string) => tally.set(key, (tally.get(key) ?? 0) + 1);
const pad = (n: number) => String(n).padStart(2, '0');

export function summarize(log: string) {
  const known = new Map<string, string>(games.map((g) => [g.id, g.name]));
  const days: Tally = new Map(), weeks: Tally = new Map(), months: Tally = new Map(), plays: Tally = new Map();
  let people = 0;
  for (const line of log.split('\n')) {
    let at: Date, query: URLSearchParams;
    try {
      const entry = JSON.parse(line);
      // Only the beacon's POST counts; anyone can GET the address.
      if (entry.request.method !== 'POST') continue;
      const url = new URL(entry.request.uri, 'https://site.invalid');
      if (url.pathname !== '/count') continue;
      at = new Date(entry.ts * 1000);
      if (Number.isNaN(at.getTime())) continue;
      query = url.searchParams;
    } catch { continue; }
    if (query.get('event') === 'play') {
      const name = known.get(query.get('game') ?? '');
      if (name) add(plays, name);
    } else if (query.get('event') === 'open') {
      const date = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
      if (query.get('new') === '1') people++;
      if (query.get('day') === '1') add(days, date);
      if (query.get('week') === '1') add(weeks, weekOf(date));
      if (query.get('month') === '1') add(months, date.slice(0, 7));
    }
  }
  return { people, days, weeks, months, plays };
}

export function report(log: string) {
  const { people, days, weeks, months, plays } = summarize(log);
  const section = (title: string, rows: [string, number][]) =>
    [title, ...(rows.length ? rows.map(([name, n]) => `  ${String(n).padStart(6)}  ${name}`) : ['  none'])].join('\n');
  const byDate = (tally: Tally, last: number) => [...tally].sort(([a], [b]) => a.localeCompare(b)).slice(-last);
  const total = [...plays.values()].reduce((a, b) => a + b, 0);
  return [
    `New devices: ${people}`,
    section('Active devices by day (last 30)', byDate(days, 30)),
    section('Active devices by week, from Monday (last 12)', byDate(weeks, 12)),
    section('Active devices by month (last 24)', byDate(months, 24)),
    section(`Plays by game (${total} in all)`, [...plays].sort(([a, n], [b, m]) => m - n || a.localeCompare(b))),
  ].join('\n\n');
}

if (import.meta.main) {
  const paths = process.argv.slice(2);
  const texts = paths.length ? await Promise.all(paths.map((p) => Bun.file(p).text())) : [await Bun.stdin.text()];
  console.log(report(texts.join('\n')));
}
