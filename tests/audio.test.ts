import { expect, test } from 'bun:test';
import { arcadeSound, audioSettings, playMusic, setAudio, tableSound } from '../src/sound';

// Exercise the public shell API with an advancing audio clock, not wall-clock sleeps.
test('gesture start, independent legacy preferences, one scheduler, tab loss and quiet teardown', () => {
  const originals = ['window', 'document'].map((key) => Object.getOwnPropertyDescriptor(globalThis, key));
  const prefs = new Map<string, string>();
  const timers = new Set<() => void>();
  const starts: number[] = [];
  let visibility!: () => void;
  let opened = 0;
  let suspended = false;
  let muted = 0;
  let now = 0;
  const gain = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class Device {
    constructor() { opened++; }
    get currentTime() { return now; }
    get state() { return suspended ? 'suspended' : 'running'; }
    destination = {};
    createGain() { return { gain: gain(), connect() {}, disconnect() { muted++; } }; }
    createBuffer(_: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
    createBufferSource() {
      return { playbackRate: gain(), connect() {}, start: (t: number) => starts.push(t), stop() {} };
    }
    async suspend() { suspended = true; }
    async resume() { suspended = false; }
  }
  const page = { hidden: false, addEventListener(name: string, fn: () => void) {
    if (name === 'visibilitychange') visibility = fn;
  } };
  const host = {
    localStorage: { getItem: (k: string) => prefs.get(k), setItem: (k: string, v: string) => prefs.set(k, v) },
    AudioContext: undefined as typeof Device | undefined,
    setTimeout(fn: () => void) { fn(); },
    setInterval(fn: () => void) { timers.add(fn); return fn; },
    clearInterval(fn: () => void) { timers.delete(fn); },
  };
  try {
    Object.defineProperty(globalThis, 'window', { value: host, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: page, configurable: true });
    expect(audioSettings()).toEqual({ effects: true, music: true }); // a new device
    setAudio('effects', false);
    setAudio('music', false);
    playMusic('four');
    setAudio('effects', true); // no Web Audio
    expect(prefs.get('pip-and-pine:sound')).toBe('on');
    host.AudioContext = Device;
    expect(opened).toBe(0);
    playMusic('four');
    expect(opened).toBe(1);
    expect(starts).toHaveLength(0);
    tableSound('backgammon', 'roll');
    expect(starts.length).toBeGreaterThan(4);
    expect(timers.size).toBe(0);
    setAudio('music', true);
    expect(prefs.get('pip-and-pine:music')).toBe('on');
    expect(timers.size).toBe(1);
    const first = starts.length;
    playMusic('four');
    playMusic('four');
    expect(starts).toHaveLength(first);
    now = 10;
    starts.length = 0;
    timers.forEach((tick) => tick());
    expect(starts.length).toBeLessThan(10); // no burst after a stalled main thread
    expect(starts.every((t) => t >= now)).toBe(true);
    setAudio('effects', false);
    expect(muted).toBe(1);
    const before = starts.length;
    tableSound('pairs', 0);
    arcadeSound('rally')({ speed: 40 });
    expect(starts).toHaveLength(before);
    expect(audioSettings()).toEqual({ music: true, effects: false });
    playMusic('rally');
    expect(starts.length).toBeGreaterThan(before);
    expect(timers.size).toBe(1);
    page.hidden = true;
    visibility();
    expect(suspended).toBe(true);
    expect(timers.size).toBe(0);
    page.hidden = false;
    visibility();
    expect(suspended).toBe(false);
    expect(timers.size).toBe(1);
    playMusic(null);
    playMusic(null);
    expect(timers.size).toBe(0);
    expect(opened).toBe(1);
    expect(prefs.get('pip-and-pine:sound')).toBe('off');
    playMusic('lanes');
    setAudio('effects', true);
    setAudio('music', false);
    expect(timers.size).toBe(0);
    starts.length = 0;
    tableSound('pairs', 1);
    expect(starts.length).toBeGreaterThan(0);
    host.localStorage.setItem = () => { throw new Error('blocked'); };
    setAudio('effects', false);
    expect(suspended).toBe(true);
    expect(audioSettings()).toEqual({ effects: false, music: false });
    expect(opened).toBe(1);
  } finally {
    ['window', 'document'].forEach((key, i) => {
      if (originals[i]) Object.defineProperty(globalThis, key, originals[i]!);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
});

test('a switch turned off stays off on the next visit; the other starts on', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    Object.defineProperty(globalThis, 'window', { value: { localStorage: { getItem: (k: string) => (k === 'pip-and-pine:music' ? 'off' : null) } }, configurable: true });
    const next: typeof import('../src/sound') = await import('../src/sound.ts?next-visit' as string);
    expect(next.audioSettings()).toEqual({ music: false, effects: true });
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
