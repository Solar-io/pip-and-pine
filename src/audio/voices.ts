// A tiny kit of single strikes. Render once per device, transpose at the source.
// Partial = frequency ratio, level, fraction of the fundamental's decay time.
type Patch = {
  hz: number;
  length: number;
  attack: number;
  partials: number[][];
  air?: number;
  bend?: number;
};
const kit = {
  felt: { hz: 330, length: 1.3, attack: .009, partials: [[1, 1, 1], [2.003, .39, .58], [3.01, .15, .26], [4.1, .07, .14]] },
  glass: { hz: 660, length: 1.2, attack: .004, partials: [[1, 1, 1], [1.006, .27, .8], [2.72, .26, .37], [4.13, .2, .2]] },
  reed: { hz: 330, length: .62, attack: .025, partials: [[1, 1, 1], [2, .15, .42], [3, .28, .6], [5, .09, .38]] },
  bass: { hz: 110, length: .75, attack: .01, partials: [[1, .9, 1], [2, .54, .8], [3, .28, .46], [4, .16, .25]], bend: .08 },
  skin: { hz: 90, length: .28, attack: .003, partials: [[1, 1, 1], [1.59, .25, .42]], bend: 2.4, air: .18 },
  sand: { hz: 500, length: .1, attack: .009, partials: [], air: 1 },
  paper: { hz: 500, length: .17, attack: .028, partials: [[1, .1, .6]], air: .95 },
  wood: { hz: 420, length: .115, attack: .002, partials: [[1, 1, 1], [2.74, .48, .57], [4.25, .19, .25]], air: .45, bend: .24 },
  spark: { hz: 540, length: .18, attack: .005, partials: [[1, 1, 1], [2, .28, .47]], bend: -.53 },
  crash: { hz: 130, length: .34, attack: .004, partials: [[1, .8, 1], [1.33, .38, .68]], bend: 1.7, air: 1.2 },
  // Instruments for the longer scores and the outcome tunes.
  pad: { hz: 330, length: 1.5, attack: .2, partials: [[1, .7, 1], [1.004, .5, 1], [2, .16, .7], [3, .06, .5]] },
  pluck: { hz: 330, length: .7, attack: .003, partials: [[1, 1, 1], [2, .5, .5], [3, .32, .34], [4, .17, .22], [5, .09, .15]] },
  marimba: { hz: 440, length: .55, attack: .004, partials: [[1, 1, 1], [3.93, .3, .22], [9.2, .07, .1]], air: .05 },
  bell: { hz: 660, length: 1.4, attack: .003, partials: [[1, .8, 1], [2.76, .4, .6], [5.4, .2, .3]] },
  horn: { hz: 220, length: .8, attack: .06, partials: [[1, .8, 1], [2, .55, .85], [3, .35, .7], [4, .18, .55], [5, .1, .4]] },
  coin: { hz: 1100, length: .26, attack: .002, partials: [[1, .8, 1], [1.5, .55, .8], [2.67, .25, .4]] },
  splash: { hz: 300, length: .46, attack: .014, partials: [[1, .12, .3]], air: 1.7, bend: .9 },
  stone: { hz: 600, length: .09, attack: .001, partials: [[1, 1, 1], [1.83, .52, .7], [3.4, .3, .4]], air: .3 },
  boom: { hz: 70, length: .7, attack: .006, partials: [[1, 1, 1], [1.41, .35, .6]], bend: 2.2, air: 1.4 },
  motor: { hz: 96, length: .24, attack: .055, partials: [[1, .8, 1], [2, .53, 1], [3.012, .23, 1], [5, .15, 1]], air: .1 },
} satisfies Record<string, Patch>;
export type Voice = keyof typeof kit;
export type Strike = (voice: Voice, hz: number, level: number, delay?: number) => void;

// Voices with breath or grit get a few separate noise takes, picked per hit.
export const takes = (voice: Voice) => ('air' in kit[voice] && voice !== 'motor' ? 3 : 1);

export function render(voice: Voice, rate: number, take = 0) {
  const { hz, length, attack, partials, bend = 0, air = 0 }: Patch = kit[voice];
  const data = new Float32Array(Math.ceil(rate * length));
  let seed = 197 + take * 7919, low = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    // Integrate an exponentially relaxing pitch for mallet flex and scoops.
    const phase = 2 * Math.PI * hz * (t + bend * .036 * (1 - Math.exp(-t / .036)));
    const age = Math.max(0, t - attack);
    let sample = 0;
    for (const [ratio, amplitude, decay] of partials) {
      sample += amplitude * Math.sin(phase * ratio) * Math.exp(-5 * age / (length * decay));
    }
    if (air) {
      // Local seed: sound never consumes a game RNG draw.
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      low += (noise - low) * .22;
      sample += air * (voice === 'crash' || voice === 'boom' || voice === 'splash' ? low : noise - low) * Math.exp(-6 * age / length);
    }
    const tail = length - t;
    const shape = voice === 'motor' ? Math.min(1, tail / attack) : Math.min(1, tail / .012);
    data[i] = .52 * sample * Math.min(1, t / attack) * shape;
  }
  return data;
}

// Its own little generator: variation must never consume a game's random draws.
function wobble(seed = 9157) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// `vary` is for effects: a repeated knock moves a little in pitch, weight and grain.
// Music passes false so that it stays in tune and even.
export function instruments(context: AudioContext) {
  const cache = new Map<string, AudioBuffer>();
  const random = wobble();
  return (bus: GainNode, start: number, vary = false): Strike => {
    // One draw per call group keeps the intervals inside a chime or chord intact.
    const tune = vary ? .955 + random() * .09 : 1;
    return (voice, hz, level, delay = 0) => {
      const take = vary ? Math.floor(random() * takes(voice)) : 0;
      let buffer = cache.get(voice + take);
      if (!buffer) {
        const samples = render(voice, 24000, take);
        buffer = context.createBuffer(1, samples.length, 24000);
        buffer.getChannelData(0).set(samples);
        cache.set(voice + take, buffer);
      }
      const source = context.createBufferSource();
      const volume = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = (hz * tune) / kit[voice].hz;
      volume.gain.value = vary ? level * (.86 + random() * .24) : level;
      source.connect(volume);
      volume.connect(bus);
      source.start(start + delay);
    };
  };
}
