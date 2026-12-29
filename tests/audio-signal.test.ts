import { expect, test } from 'bun:test';
import { sections } from '../src/contract';
import { dealCue, endCue, sampler, tableCue } from '../src/audio/effects';
import { moods } from '../src/audio/pieces';
import { arrangement, bars, cycle, form, step, type Score } from '../src/audio/score';
import { render, takes, type Strike, type Voice } from '../src/audio/voices';
import { ending } from '../src/sound';

function capture() {
  const hits: [Voice, number, number, number][] = [];
  const play: Strike = (voice, hz, level, delay = 0) => hits.push([voice, hz, level, delay]);
  return { hits, play };
}

test('every title has a mood, and every mood has at least two complete tunes', () => {
  const used = new Set<Score>(Object.values(sections).flat().map(arrangement));
  expect([...used].sort()).toEqual(Object.keys(moods).sort() as Score[]);
  for (const list of Object.values(moods)) {
    expect(list.length).toBeGreaterThanOrEqual(2);
    for (const piece of list) {
      const count = piece.style.bass.length;
      expect([piece.style.chords.length, piece.style.drums.length]).toEqual([count, count]);
      for (const section of [bars(piece).A, bars(piece).B]) {
        expect(section).toHaveLength(8);
        for (const bar of section) {
          expect(bar.line).toHaveLength(count);
          expect(bar.line.every(Number.isFinite)).toBe(true);
          expect(bar.tones.every(Number.isFinite)).toBe(true);
        }
      }
    }
  }
});

test('a mood plays for minutes, moves between tunes and stays within safe voices', () => {
  const titles = new Set<string>();
  for (const mood of Object.keys(moods) as Score[]) {
    const { play, hits } = capture();
    const all: string[] = [];
    let seconds = 0, busiest = 0, low = 1e9, high = 0, loud = 0;
    for (let i = 0; i < cycle(mood); i++) {
      hits.length = 0;
      const duration = step(mood, i, play, mood === 'defense');
      seconds += duration;
      busiest = Math.max(busiest, hits.length);
      for (const [, hz, level, delay] of hits) {
        low = Math.min(low, hz);
        high = Math.max(high, hz);
        loud = Math.max(loud, level);
        expect(delay).toBeLessThan(duration);
      }
      all.push(JSON.stringify(hits));
    }
    expect(seconds).toBeGreaterThan(180);
    expect(busiest).toBeLessThanOrEqual(13);
    expect(low).toBeGreaterThan(40);
    expect(high).toBeLessThan(2400);
    expect(loud).toBeLessThan(.15);
    titles.add(all.slice(0, 200).join());
    // No two neighbouring eight-bar parts of the first tune are the same.
    const first = moods[mood as Score][0];
    const part = 8 * first.style.bass.length;
    const parts = form.map((_, k) => all.slice(k * part, (k + 1) * part).join());
    parts.slice(1).forEach((p, k) => expect(p).not.toBe(parts[k]));
    expect(all.slice(0, part)).not.toEqual(all.slice(part * form.length, part * (form.length + 1)));
  }
  expect(titles.size).toBe(Object.keys(moods).length);
});

test('a tower wave adds drums over the same tune', () => {
  const calm = capture(), fight = capture();
  for (let i = 0; i < 64; i++) {
    step('defense', i, calm.play);
    step('defense', i, fight.play, true);
  }
  expect(fight.hits.length).toBeGreaterThan(calm.hits.length + 20);
});

test('synth strikes start and finish quietly, have measurable energy and headroom', () => {
  const voices: Voice[] = ['wood', 'paper', 'glass', 'felt', 'bass', 'reed', 'spark', 'skin', 'sand', 'motor', 'crash',
    'pad', 'pluck', 'marimba', 'bell', 'horn', 'coin', 'splash', 'stone', 'boom'];
  for (const voice of voices) for (let take = 0; take < takes(voice); take++) {
    const samples = render(voice, 24000, take);
    expect(Math.abs(samples[0])).toBe(0);
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001);
    const peak = samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
    expect(peak).toBeLessThan(1);
    expect(peak).toBeGreaterThan(.2);
    const energy = samples.reduce((sum, x) => sum + x * x, 0) / samples.length;
    expect(energy).toBeGreaterThan(.002);
  }
  expect(render('wood', 24000, 1)).not.toEqual(render('wood', 24000, 0));
});

test('moves sound like what happened: captures, splashes, hits, sowing and endings', () => {
  const voices = (id: Parameters<typeof tableCue>[0], before: unknown, after: unknown) => {
    const { hits, play } = capture();
    tableCue(id, 0, play, before, after);
    return hits.map(([voice]) => voice);
  };
  const quiet = voices('chess', { cells: [1, 0, -1] }, { cells: [0, 1, -1] });
  const taken = voices('chess', { cells: [1, 0, -1] }, { cells: [0, 0, 1] });
  expect(taken.length).toBeGreaterThan(quiet.length);
  const water = { shots: [[], []], fleets: [[[0, 1]], [[5, 6]]] };
  expect(voices('fleet', water, { ...water, shots: [[9], []] })).toContain('splash');
  expect(voices('fleet', water, { ...water, shots: [[5], []] })).toContain('boom');
  expect(voices('fleet', { ...water, shots: [[5], []] }, { ...water, shots: [[5, 6], []] })).toContain('horn');
  expect(voices('mines', { open: [], bombs: [3], flags: [] }, { open: [3], bombs: [3], flags: [] })).toContain('boom');
  expect(voices('kalah', { cells: [4, 4, 4, 0] }, { cells: [0, 5, 5, 1] }).filter((v) => v === 'stone')).toHaveLength(3);
  const { hits, play } = capture();
  const heard = (['win', 'lose', 'draw'] as const).map((kind) => { hits.length = 0; endCue(kind, play); return JSON.stringify(hits); });
  expect(new Set(heard).size).toBe(3);
  hits.length = 0;
  dealCue('klondike', play);
  expect(hits.every(([voice]) => voice === 'paper')).toBe(true);
  expect(['You win!', 'Computer wins!', 'Draw', 'Caught in the blast', 'Cup · 2nd place'].map(ending))
    .toEqual(['win', 'lose', 'draw', 'lose', 'win']);
});

test('table materials: paper slide, board knock, solo and pair dice collisions', () => {
  const { hits, play } = capture();
  tableCue('pairs', 0, play);
  expect(hits.map(([kind]) => kind)).toEqual(['paper', 'paper', 'wood']);
  hits.length = 0;
  tableCue('chess', {}, play);
  expect(hits.map(([kind]) => kind)).toEqual(['wood', 'skin']);
  hits.length = 0;
  tableCue('pig', 'roll', play);
  expect(hits.filter(([kind]) => kind === 'wood')).toHaveLength(4);
  hits.length = 0;
  tableCue('backgammon', 'roll', play);
  const strikes = hits.filter(([kind]) => kind === 'wood');
  expect(strikes).toHaveLength(7);
  expect(strikes[6][2]).toBeLessThan(strikes[0][2]);
  expect(strikes[6][3] - strikes[5][3]).toBeLessThan(strikes[2][3] - strikes[1][3]);
});

test('Tabletop sounds match the dice, mail, and collected dew; clock checkpoints stay silent', () => {
  const { hits, play } = capture();
  tableCue('pebble', 'roll', play);
  expect(hits.filter(([kind]) => kind === 'wood')).toHaveLength(7);
  hits.length = 0;
  tableCue('post', '0-road', play);
  expect(hits[0][0]).toBe('paper');
  hits.length = 0;
  tableCue('dewdrop', { type: 'pause' }, play);
  expect(hits).toHaveLength(0);
  tableCue('dewdrop', { type: 'word' }, play);
  expect(hits[0][0]).toBe('glass');
});

test('motor follows speed, stops between frames and distinguishes actual crash messages from boosts', () => {
  const { hits, play } = capture();
  const race = sampler('rally');
  race({ speed: 2 }, 0, play);
  race({ speed: 2 }, .01, play);
  expect(hits).toHaveLength(1);
  race({ speed: 58 }, .5, play);
  expect(hits[1][1]).toBeGreaterThan(hits[0][1]);
  hits.length = 0;
  race({ action: { message: 'Wipeout', flash: .88 } }, .6, play);
  race({ action: { message: 'Wipeout', flash: .82 } }, .66, play);
  expect(hits.map(([voice]) => voice)).toEqual(['crash', 'skin']);
  race({ action: { message: 'Drift boost', flash: .88 } }, .7, play);
  expect(hits.at(-1)?.[0]).toBe('glass');
});

test('arcade and tower events only sound on edges, even with a mutable frame', () => {
  const { hits, play } = capture();
  const watch = sampler('pinewatch');
  const frame = { live: false, lives: 8, prints: [] as { ink: number }[] };
  watch(frame, 0, play);
  frame.live = true;
  watch(frame, .1, play);
  watch(frame, .2, play);
  expect(hits).toHaveLength(3);
  hits.length = 0;
  frame.prints.push({ ink: 1 });
  watch(frame, .3, play);
  watch(frame, .5, play);
  expect(hits).toHaveLength(2);
  frame.lives--;
  watch(frame, .6, play);
  expect(hits[2][0]).toBe('crash');
  const stack = sampler('blocks');
  hits.length = 0;
  stack({ score: 10, lines: 0 }, 0, play);
  stack({ score: 20, lines: 0 }, .2, play);
  stack({ score: 130, lines: 1 }, .4, play);
  expect(hits.map(([v]) => v)).toEqual(['wood', 'wood', 'glass', 'glass']);
  const hop = sampler('brook');
  hop({ leap: 1 }, 0, play);
  hop({ leap: .8 }, .02, play);
  expect(hits.filter(([v]) => v === 'spark')).toHaveLength(1);
});

test('a Patrol dive warns once, and a new dive still warns after a break', () => {
  const { hits, play } = capture();
  const patrol = sampler('star');
  const s = { dive: null as null | {age:number} };
  patrol(s,0,play);
  s.dive = {age:.02};
  patrol(s,.1,play);
  s.dive.age=.3;
  patrol(s,.4,play);
  expect(hits.map(([voice])=>voice)).toEqual(['reed','reed']);
  s.dive = null;
  patrol(s,1,play);
  s.dive = {age:.02};
  patrol(s,2,play);
  expect(hits).toHaveLength(4);
});

test('Fuse badges sound on pickup but not on restore or repeated frames', () => {
  const {hits,play} = capture();
  const sample = sampler('fuse');
  sample({guard:true,reach:false},0,play);
  expect(hits).toHaveLength(0);
  sample({guard:true,reach:true},1,play);
  sample({guard:true,reach:true},2,play);
  expect(hits.map(([v])=>v)).toEqual(['spark','glass']);
});

test('the ending tune of the board games follows who is named as the winner', () => {
  for (const line of ['You won', 'Fox won', 'You won the match']) expect(ending(line)).toBe('win');
  for (const line of ['Marlowe won', 'Piper won the race', 'Marlowe and Finch tied']) expect(ending(line)).toBe('lose');
  for (const line of ['You and Marlowe tied', 'You and Piper shared the win']) expect(ending(line)).toBe('draw');
});
