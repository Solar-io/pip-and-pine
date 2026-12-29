// Scripted drivers on every course and class. These measure the rules, not how fun they are.
//   bun scripts/rally-balance.ts
import type { Input } from '../src/contract';
import { courses, finish, lap, sample } from '../src/race/circuit';
import { rank, type Grid } from '../src/race/grid';
import { drive, grid } from '../src/race/drive';

export type Style = {
  period: number; // frames between decisions
  drift?: boolean;
  items?: boolean;
  lines?: boolean; // chases pickups and ramps
  held?: Input['held']; // one input, never changed
  late?: number; // frames of standing still at the start
};
export const styles: Record<string, Style> = {
  drifter: { period: 8, drift: true, items: true, lines: true },
  steady: { period: 8, items: true, lines: true },
  clumsy: { period: 36 },
  idle: { period: 1, held: {} },
  'hold right': { period: 1, held: { right: true } },
  'hold drift+right': { period: 1, held: { down: true, right: true } },
  'late 3 s': { period: 8, items: true, lines: true, late: 180 },
};

function line(s: Grid, style: Style) {
  const here = s.distance % lap;
  let lane = sample(s.course, s.distance + 14).bend * 0.57;
  for (const f of courses[s.course].features) {
    const gap = (f.at - here + lap) % lap;
    if (gap > 39 || !gap) continue;
    if (f.kind === 'rock') {
      if (!s.flight && gap < 24 && Math.abs(s.lane - f.lane) < 0.36)
        return f.lane + 0.55 * Math.sign(s.lane - f.lane || 1);
    } else if (style.lines) {
      lane = f.lane;
      break;
    }
  }
  return lane;
}

// `alone` parks the rivals on the grid: a clean-air time trial that isolates driving.
export function race(course: number, tier: number, style: Style, offset = 0, alone = false) {
  const s = grid(course, tier);
  let input: Input = { held: style.held ?? {}, pressed: {} };
  let frames = 0,
    led = 0,
    contested = 0,
    company = 0,
    hits = 0,
    leadHits = 0,
    drifts = 0,
    deficit = 0;
  for (; s.distance < finish && frames < 14000; frames++) {
    if (frames < (style.late ?? 0)) input = { held: { down: true }, pressed: {} };
    else if (!style.held && (frames + offset) % style.period === 0) {
      const bend = sample(s.course, s.distance + 6).bend;
      const wheel = Math.max(-1, Math.min(1, (line(s, style) - s.lane) * 3 + bend * 0.5));
      const rock = courses[s.course].features.some((f) => {
        const gap = (f.at - (s.distance % lap) + lap) % lap;
        return f.kind === 'rock' && gap < 24 && Math.abs(s.lane - f.lane) < 0.4;
      });
      const slide =
        !!style.drift && !rock && s.drift < 1 && !s.flight && Math.abs(bend) > 0.2 && Math.abs(s.lane) < 0.85;
      input = {
        held: { a: s.charge, down: slide },
        pressed: { b: !!style.items && !!s.item },
        wheel: slide ? Math.sign(bend) * Math.max(Math.abs(wheel), Math.min(1, 0.15 / Math.abs(bend) + 0.3)) : wheel,
      };
    }
    const stun = s.stun,
      drift = s.drift;
    drive(s, input, 1 / 60);
    if (alone) for (const r of s.rivals) Object.assign(r, { distance: -6, speed: 0, item: null, threat: 0 });
    input = { ...input, pressed: {} };
    if (drift === 1 && !s.drift && s.boost) drifts++;
    const best = Math.max(...s.rivals.map((r) => r.distance));
    const near = s.rivals.some((r) => Math.abs(r.distance - s.distance) < 25);
    if (near) company++;
    if (rank(s) === 1) {
      led++;
      if (near) contested++;
    }
    if (!stun && s.stun) {
      hits++;
      if (rank(s) === 1) leadHits++;
    }
    if (s.distance > lap / 2) deficit = Math.max(deficit, best - s.distance);
  }
  return {
    time: s.time,
    rank: rank(s),
    finished: s.distance === finish,
    // Metres ahead of the best rival at the flag; negative when beaten.
    margin: s.distance - Math.max(...s.rivals.map((r) => r.distance)),
    company: company / frames,
    led: led / 60,
    contested: led ? contested / led : 0,
    hits,
    leadHits,
    drifts,
    deficit,
  };
}

export function average(tier: number, style: Style) {
  const runs = courses.flatMap((_, course) =>
    (style.held ? [0] : [0, 2, 3, 5, 7]).map((offset) => race(course, tier, style, offset)),
  );
  const mean = (key: keyof (typeof runs)[number]) => runs.reduce((n, r) => n + Number(r[key]), 0) / runs.length;
  return {
    time: mean('time'),
    rank: mean('rank'),
    wins: runs.filter((r) => r.rank === 1).length / runs.length,
    finished: mean('finished'),
    margin: mean('margin'),
    company: mean('company'),
    led: mean('led'),
    contested: mean('contested'),
    hits: mean('hits'),
    leadHits: mean('leadHits'),
    drifts: mean('drifts'),
    deficit: mean('deficit'),
  };
}

export function trial(course: number, tier: number, style: Style) {
  const offsets = [0, 1, 2, 3, 4, 5, 6, 7];
  return offsets.reduce((n, o) => n + race(course, tier, style, o, true).time, 0) / offsets.length;
}

if (import.meta.main) {
  console.log('Time trial, rivals parked: seconds without drifting -> with drifting (gain)');
  for (const [tier, name] of ['Tour', 'Sport', 'Summit'].entries())
    console.log(
      `${name.padEnd(7)}` +
        courses
          .map((c, i) => {
            const a = trial(i, tier, styles.steady),
              b = trial(i, tier, styles.drifter);
            return `${c.name} ${a.toFixed(1)} -> ${b.toFixed(1)} (${(a - b).toFixed(1)})`;
          })
          .join(' | '),
    );
  console.log('class   driver            time  rank  win% drifts  near%  led_s  contested%  hits lead_hits margin_m worst_gap_m');
  for (const [tier, name] of ['Tour', 'Sport', 'Summit'].entries())
    for (const [driver, style] of Object.entries(styles)) {
      const r = average(tier, style);
      const n = (x: number, w: number, d = 1) => x.toFixed(d).padStart(w);
      console.log(
        `${name.padEnd(7)} ${driver.padEnd(17)}${n(r.time, 5)}${n(r.rank, 6)}${n(r.wins * 100, 6, 0)}${n(r.drifts, 7)}${n(r.company * 100, 7, 0)}${n(r.led, 7)}${n(r.contested * 100, 12, 0)}${n(r.hits, 6)}${n(r.leadHits, 10)}${n(r.margin, 9, 0)}${n(r.deficit, 12, 0)}`,
      );
    }
}
