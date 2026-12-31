// The police car: heard coming, can be got away from, and never does anyone a favour.
import { describe, expect, test } from 'bun:test';
import type { Pad } from '../src/overcrest/contract';
import { EVENTS, eventById, stock } from '../src/overcrest/events';
import { createRace, met, POLICE, STEP, step, type Sim } from '../src/overcrest/sim';
import { TRACKS } from '../src/overcrest/tracks';
import { driver } from './overcrest-bots';

const straight: Pad = { steer: 0, drift: false, nitro: false };

/** Part way round a clear road with a police car due, and the rivals kept out of it. */
function called(rival = 0, seed = 1): { sim: Sim; park: () => void } {
  const sim = createRace(eventById('harbor-2')!, 'sparrow', stock(), seed);
  sim.time = 20;
  sim.traffic = [];
  const p = sim.racers[0];
  p.s = 1000;
  p.speed = 45;
  sim.calls = [1000];
  const park = () => sim.racers.forEach((r, i) => i && i !== rival && Object.assign(r, { s: p.s - 600, speed: 0 }));
  if (rival) Object.assign(sim.racers[rival], { s: p.s + 40, x: 0, speed: 45 });
  park();
  step(sim, straight);
  // With nobody ahead most calls are dropped: take the first race whose dice send one.
  if (!sim.cop && seed < 40) return called(rival, seed + 1);
  expect(sim.cop?.phase).toBe('chase');
  if (rival) Object.assign(sim.cop!, { target: rival });
  return { sim, park };
}

/** Runs until the car has made its attempt. Holds the road where it is unless told otherwise. */
function visit(sim: Sim, park: () => void, escape = false) {
  const p = sim.racers[0], seen = { warned: 0, gaps: [] as number[], cues: [] as string[] };
  let hold = p.x, away = 0;
  for (let i = 0; i < 60 * 20 && sim.cop && sim.cop.phase !== 'wrecked'; i++) {
    if (escape && sim.cop.phase === 'ram') {
      away ||= p.x > 0 ? -1 : 1;
      hold = p.x + away * 9;
    }
    park();
    step(sim, { steer: Math.max(-1, Math.min(1, (hold - p.x) * 0.8)), drift: false, nitro: false });
    seen.warned += STEP;
    seen.gaps.push(sim.racers[sim.cop?.target ?? 0].s - (sim.cop?.s ?? 0));
    seen.cues.push(...sim.cues);
  }
  return seen;
}

describe('the police', () => {
  test('are on their way for seconds before they touch anyone', () => {
    const { sim, park } = called();
    expect(sim.cop!.target).toBe(0);
    expect(sim.racers[0].s - sim.cop!.s).toBeGreaterThan(100);
    const seen = visit(sim, park);
    expect(seen.warned).toBeGreaterThan(6);
    expect(seen.gaps.slice(0, -1).every((gap, i) => !i || gap <= seen.gaps[i - 1] + 1e-6)).toBe(true);
    expect(seen.cues.indexOf('ram')).toBeGreaterThanOrEqual(0);
  });

  test('wreck you if you stay put, at no cost to a clean run, and wreck themselves', () => {
    const { sim, park } = called();
    visit(sim, park);
    expect(sim.racers[0].wrecked).toBeGreaterThan(0);
    expect(sim.shout.text).toBe('Rammed!');
    expect(sim.cop!.phase).toBe('wrecked');
    expect([sim.crashes, sim.takedowns]).toEqual([0, 0]);
    // A brawl's third star still stands to be won.
    sim.takedowns = sim.event.goals[2];
    expect(met(sim)).toBe(3);
    for (let i = 0; i < 60 * (POLICE.wreck + 1); i++) step(sim, straight);
    expect(sim.cop).toBeUndefined();
  });

  // The camera shows next to nothing behind your car, so both the hit and the wreck happen in front of it.
  test('come past you to strike, and crash where you can see it', () => {
    const { sim, park } = called(), p = sim.racers[0], sides = new Set<number>();
    for (let i = 0; i < 60 * 12 && sim.cop!.phase !== 'wrecked'; i++) {
      park();
      step(sim, { steer: Math.max(-1, Math.min(1, -p.x * 0.8)), drift: false, nitro: false });
      sides.add(sim.cop!.side);
      if (sim.cop!.phase === 'ram') expect(sim.cop!.s - p.s).toBeWithin(3, 4);
    }
    expect(sim.cop!.hit).toBe(true);
    expect(sides.size).toBe(1);
    for (let i = 0; i < 60; i++) { // as long as you are tumbling, about
      step(sim, straight);
      expect(sim.cop!.s - p.s).toBeWithin(0, 14);
      expect(Math.abs(sim.cop!.x - p.x)).toBeLessThan(5);
    }
  });

  test('miss a player who gets out of the way, and crash alone', () => {
    const { sim, park } = called();
    const seen = visit(sim, park, true);
    expect(sim.racers[0].wrecked).toBe(0);
    expect(seen.cues).not.toContain('ram');
    expect(sim.shout.text).toBe('Dodged!');
    expect(sim.cop!.phase).toBe('wrecked');
  });

  test('wrecking a rival is nobody’s takedown', () => {
    const { sim, park } = called(1);
    const seen = visit(sim, park);
    expect(seen.cues).toContain('ram');
    expect(seen.cues).not.toContain('takedown');
    expect(sim.racers[1].wrecked).toBeGreaterThan(0);
    expect(sim.racers[0].wrecked).toBe(0);
    expect([sim.takedowns, sim.score, sim.crashes]).toEqual([0, 0, 0]);
  });

  test('come rarely: most races not at all, a long one twice at the very most', () => {
    const counts = [0, 0, 0];
    for (let seed = 0; seed < 2000; seed++) {
      const event = EVENTS[seed % EVENTS.length], { calls } = createRace(event, 'sparrow', stock(), seed), length = TRACKS[event.place].length;
      counts[calls.length]++;
      if (length < POLICE.long) expect(calls.length).toBeLessThan(2);
      for (const at of calls) expect(at / length).toBeWithin(0.25, 0.76);
    }
    expect(counts[0]).toBeGreaterThan(1000);
    expect(counts[1]).toBeGreaterThan(600);
    expect(counts[2]).toBeGreaterThan(0);
    expect(counts[2]).toBeLessThan(150);
  });

  test('never set off in the opening seconds or near the line, in whole races', () => {
    let sent = 0, yours = 0, others = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const event = EVENTS[seed % EVENTS.length], sim = createRace(event, 'comet', stock(), seed);
      // A steady driver, so that some rivals stay in front to be picked on.
      const bot = driver({ drift: false, nitro: false });
      let had = false, here = 0;
      for (let i = 0; i < 60 * 240 && !sim.racers[0].finished; i++) {
        step(sim, bot(sim));
        if (sim.cop && !had) {
          here++;
          sim.cop.target ? others++ : yours++;
          expect(sim.time).toBeGreaterThanOrEqual(POLICE.after);
          expect(sim.racers[0].s).toBeLessThanOrEqual(TRACKS[event.place].length - POLICE.clear + 2);
        }
        had = !!sim.cop;
      }
      expect(here).toBeLessThanOrEqual(2);
      sent += here;
    }
    expect(sent).toBeGreaterThan(5);
    expect(yours).toBeGreaterThan(0);
    // You are a target, but not the only one there is.
    expect(yours / sent).toBeLessThan(0.7);
  });
});
