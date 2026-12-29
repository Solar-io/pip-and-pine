// Offline check of the synthesized sound: writes WAV files and reports peak and loudness.
// Usage: bun scripts/render-audio.ts <out-dir> [seconds-per-mood]
import { mkdir } from 'node:fs/promises';
import { dealCue, endCue, tableCue } from '../src/audio/effects';
import { moods } from '../src/audio/pieces';
import { cycle, step, type Score } from '../src/audio/score';
import { render, type Strike, type Voice } from '../src/audio/voices';

const rate = 24000;
const out = Bun.argv[2] ?? 'dist/audio';
const limit = Number(Bun.argv[3] ?? 40);
await mkdir(out, { recursive: true });

// The same transposition and level the browser applies, mixed in memory.
const bases: Record<string, number> = {
  felt: 330, glass: 660, reed: 330, bass: 110, skin: 90, sand: 500, paper: 500, wood: 420, spark: 540, motor: 96,
  crash: 130, pad: 330, pluck: 330, marimba: 440, bell: 660, horn: 220, coin: 1100, splash: 300, stone: 600, boom: 70,
};
const cache = new Map<Voice, Float32Array>();
function mixer(mix: Float32Array, at: number): Strike {
  return (voice, hz, level, delay = 0) => {
    let data = cache.get(voice);
    if (!data) cache.set(voice, (data = render(voice, rate)));
    const speed = hz / bases[voice], first = Math.round((at + delay) * rate);
    for (let i = 0; first + i < mix.length && i * speed < data.length - 1; i++) {
      const x = i * speed, k = Math.floor(x);
      mix[first + i] += level * (data[k] + (data[k + 1] - data[k]) * (x - k));
    }
  };
}

async function save(name: string, mix: Float32Array) {
  let peak = 0, energy = 0, silent = 0, run = 0;
  for (const x of mix) {
    peak = Math.max(peak, Math.abs(x));
    energy += x * x;
    run = Math.abs(x) < .001 ? run + 1 : 0;
    silent = Math.max(silent, run);
  }
  const wav = Buffer.alloc(44 + mix.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + mix.length * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
  wav.writeUInt32LE(mix.length * 2, 40);
  // Written at the designed level (volume 70), with no normalising, so clipping would show.
  mix.forEach((x, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2));
  await Bun.write(`${out}/${name}.wav`, wav);
  console.log(name.padEnd(22), 'peak', peak.toFixed(3), 'rms', Math.sqrt(energy / mix.length).toFixed(3),
    'longest quiet', (silent / rate).toFixed(2) + 's', 'seconds', (mix.length / rate).toFixed(0));
}

// Whole cycle per mood, measured, then the loop seam: the last bars followed by the first.
for (const mood of Object.keys(moods) as Score[]) {
  const times: number[] = [];
  let t = 0;
  for (let i = 0; i < cycle(mood); i++) {
    times.push(t);
    t += step(mood, i, () => {});
  }
  const whole = new Float32Array(Math.ceil((t + 2) * rate));
  for (let i = 0; i < times.length; i++) step(mood, i, mixer(whole, times[i]), mood === 'defense' && i % 512 > 255);
  await save(`${mood}-full`, whole);
  // A listening clip: skip the quiet intro, start where the tune comes in.
  const skip = moods[mood][0].style.bass.length * 8;
  const from = Math.round(times[skip] * rate);
  await save(`${mood}-clip`, whole.slice(from, from + limit * rate));
}

const reel = new Float32Array(rate * 24);
let at = .2;
const say = (fn: (play: Strike) => void, gap = 1.1) => { fn(mixer(reel, at)); at += gap; };
say((p) => dealCue('klondike', p));
say((p) => tableCue('klondike', 0, p));
say((p) => tableCue('chess', 0, p, { cells: [1, 0] }, { cells: [0, 1] }), .8);
say((p) => tableCue('chess', 0, p, { cells: [1, -1] }, { cells: [0, 1] }));
say((p) => tableCue('four', 0, p, { cells: [0] }, { cells: [1] }));
say((p) => tableCue('reversi', 0, p, { cells: [1, 2, 2, 2, 0] }, { cells: [1, 1, 1, 1, 1] }));
say((p) => tableCue('kalah', 0, p, { cells: [4, 0, 0, 0, 0] }, { cells: [0, 1, 1, 1, 1] }));
say((p) => tableCue('backgammon', 'roll', p));
const sea = { shots: [[], []], fleets: [[[0, 1]], [[5, 6]]] };
say((p) => tableCue('fleet', 9, p, sea, { ...sea, shots: [[9], []] }));
say((p) => tableCue('fleet', 5, p, sea, { ...sea, shots: [[5], []] }), 1.6);
say((p) => tableCue('pinewatch', { type: 'build' }, p));
say((p) => tableCue('pinewatch', { type: 'upgrade' }, p));
say((p) => tableCue('pinewatch', { type: 'sell' }, p));
say((p) => tableCue('mines', 0, p, { open: [], bombs: [], flags: [] }, { open: [1, 2, 3, 4, 5], bombs: [], flags: [] }));
say((p) => endCue('win', p), 2);
say((p) => endCue('lose', p), 2);
await save('effects-reel', reel.slice(0, Math.ceil((at + .5) * rate)));
