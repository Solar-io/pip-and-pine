import type { Id } from './contract';
import { dealCue, endCue, sampler, tableCue, type Ending } from './audio/effects';
import { arrangement, step, type Score } from './audio/score';
import { instruments } from './audio/voices';

type Kind = 'music' | 'effects';
const keys = { music: 'pip-and-pine:music', effects: 'pip-and-pine:sound' };
// On unless this device has switched it off.
function read(kind: Kind) {
  try {
    return window.localStorage.getItem(keys[kind]) !== 'off';
  } catch {
    return true;
  }
}
let settings: Record<Kind, boolean> | undefined;
function preferences() {
  return (settings ??= { music: read('music'), effects: read('effects') });
}
export function audioSettings() {
  return { ...preferences() };
}

// 0-100 per output; 70 is the designed level.
const volumes: Partial<Record<Kind, number>> = {};
export function audioVolume(kind: Kind) {
  let value = volumes[kind];
  if (value === undefined) {
    let saved: string | null | undefined;
    try {
      saved = window.localStorage.getItem(keys[kind] + '-volume');
    } catch {
      // Private storage: use the designed level.
    }
    value = volumes[kind] = saved && Number(saved) >= 0 && Number(saved) <= 100 ? Number(saved) : 70;
  }
  return value;
}
// Squared, so the slider feels even by ear: 35 is a quarter, 100 about double.
const level = (kind: Kind) => (audioVolume(kind) / 70) ** 2;
export function setVolume(kind: Kind, value: number) {
  volumes[kind] = Math.min(100, Math.max(0, Math.round(value) || 0));
  try {
    window.localStorage.setItem(keys[kind] + '-volume', String(volumes[kind]));
  } catch {
    // Retained in memory.
  }
  output?.volume(kind);
}

// One shared device, separate outputs. Discard the old bus on mute so that
// an immediate re-enable cannot bring back a pending dice roll or score tail.
function device(context: AudioContext) {
  const instrument = instruments(context);
  const buses: Partial<Record<Kind, GainNode>> = {};
  function strike(kind: Kind, when: number) {
    let bus = buses[kind];
    if (!bus) {
      bus = context.createGain();
      bus.gain.value = level(kind);
      bus.connect(context.destination);
      buses[kind] = bus;
    }
    return instrument(bus, when, kind === 'effects');
  }
  function mute(kind: Kind) {
    const bus = buses[kind];
    if (!bus) return;
    delete buses[kind];
    const now = context.currentTime;
    bus.gain.setValueAtTime(level(kind), now);
    bus.gain.linearRampToValueAtTime(0, now + .014);
    window.setTimeout(() => bus.disconnect(), 32);
  }
  let timer: number | undefined, playing: Score | undefined;
  let index = 0, next = 0;
  // Where each mood was left, so a pause or a finished round doesn't replay the intro.
  const places: Partial<Record<Score, number>> = {};
  function stop() {
    if (timer !== undefined) window.clearInterval(timer);
    if (playing) places[playing] = index;
    timer = playing = undefined;
    mute('music');
  }
  function tick() {
    if (!playing) return;
    const now = context.currentTime;
    // Schedule a small window on the sample clock, not one timeout per note.
    next = Math.max(next, now + .008);
    while (next < now + .22) next += step(playing, index++, strike('music', next), combat);
  }
  function start(score: Score) {
    if (playing === score) return;
    stop();
    playing = score;
    index = places[score] ?? 0;
    next = 0;
    tick();
    timer = window.setInterval(tick, 85);
  }
  function volume(kind: Kind) {
    const bus = buses[kind];
    if (bus) bus.gain.value = level(kind);
  }
  // A running engine for the racer: two detuned-by-pitch partials through a soft filter.
  let motor: { note: OscillatorNode; gain: GainNode } | undefined;
  function engine(hz: number | null) {
    if (hz === null) {
      siren(null); // whatever hushes the engine hushes the siren too
      motor?.note.stop();
      motor?.gain.disconnect();
      motor = undefined;
      return;
    }
    if (!motor) {
      const note = context.createOscillator(), soft = context.createBiquadFilter(), gain = context.createGain();
      note.type = 'sawtooth';
      note.frequency.value = hz;
      soft.type = 'lowpass';
      soft.frequency.value = 420;
      note.connect(soft);
      soft.connect(gain);
      gain.connect(context.destination);
      note.start();
      motor = { note, gain };
    }
    motor.note.frequency.setTargetAtTime(hz, context.currentTime, 0.08);
    motor.gain.gain.value = 0.045 * level('effects');
  }
  // A police siren: one wailing voice, louder as `near` goes to 1.
  let wail: { note: OscillatorNode; gain: GainNode } | undefined;
  function siren(near: number | null, hz = 0) {
    if (near === null) {
      wail?.note.stop();
      wail?.gain.disconnect();
      wail = undefined;
      return;
    }
    if (!wail) {
      const note = context.createOscillator(), soft = context.createBiquadFilter(), gain = context.createGain();
      note.type = 'square';
      note.frequency.value = hz;
      soft.type = 'lowpass';
      soft.frequency.value = 1500;
      note.connect(soft);
      soft.connect(gain);
      gain.connect(context.destination);
      gain.gain.value = 0;
      note.start();
      wail = { note, gain };
    }
    wail.note.frequency.setTargetAtTime(hz, context.currentTime, 0.02);
    wail.gain.gain.value = 0.06 * near * level('effects');
  }
  return { context, strike, mute, start, stop, volume, engine, siren };
}
let output: ReturnType<typeof device> | undefined;
let track: Id | null = null;
let listening = false;
let combat = false;
function visibility() {
  if (document.hidden) {
    output?.stop();
    output?.mute('effects');
    output?.engine(null);
    void output?.context.suspend().catch(() => {});
  } else sync();
}
// Phones only let audio begin inside a tap or key press, and a game can open outside one.
function unlock() {
  if (output && output.context.state !== 'running' && (preferences().music || preferences().effects)) sync();
}
function sync() {
  const { music, effects } = preferences();
  if (!music || !track) output?.stop();
  if (!effects) {
    output?.mute('effects');
    output?.engine(null);
  }
  if (!music && !effects) {
    if (output?.context.state === 'running') void output.context.suspend().catch(() => {});
    return;
  }
  if (typeof window === 'undefined' || !window.AudioContext || typeof document === 'undefined' || document.hidden) return;
  try {
    if (!output || output.context.state === 'closed') {
      output?.stop();
      output = device(new window.AudioContext());
      if (!listening) {
        document.addEventListener('visibilitychange', visibility);
        for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, unlock, true);
        listening = true;
      }
    }
    if (output.context.state !== 'running') void output.context.resume().catch(() => {});
    if (music && track) output.start(arrangement(track));
  } catch {
    // Device blocked or unavailable: retry on the next gesture, never block a move.
    output?.stop();
  }
}

export function setAudio(kind: Kind, enabled: boolean) {
  preferences()[kind] = enabled;
  try {
    window.localStorage.setItem(keys[kind], enabled ? 'on' : 'off');
  } catch {
    // Private storage can be unavailable. Retain both choices in memory.
  }
  sync();
}
export function playMusic(id: Id | null) {
  if (id !== track) combat = false;
  track = id;
  if (id === null) output?.stop();
  else sync();
}
// Effects only play while a context exists and the tab is in front.
function effect() {
  if (!preferences().effects || typeof document === 'undefined' || document.hidden) return;
  if (output?.context.state !== 'running') sync();
  return output?.strike('effects', output.context.currentTime);
}
export function tableSound(id: Id, action: unknown, before?: unknown, after?: unknown) {
  const play = effect();
  if (play) tableCue(id, action, play, before, after);
}
export function dealSound(id: Id) {
  const play = effect();
  if (play) dealCue(id, play);
}
// The result line says who took it. A table opponent winning, or no cheer at all, is a loss.
export function ending(result: string): Ending {
  // The named rivals sit in the later seats, so a line that opens with one leaves you out.
  if (/^(marlowe|piper|finch)\b/i.test(result)) return 'lose';
  if (/\b(draw|tie|tied|push|shared)\b/i.test(result)) return 'draw';
  if (/\b(computer|pine|dealer) wins/i.test(result)) return 'lose';
  return /\b(wins?|won)\b|!|champion|complete|cleared|held|place/i.test(result) ? 'win' : 'lose';
}
export function endSound(result: string) {
  const play = effect();
  if (play) endCue(ending(result), play);
}
/** The racer's engine, following speed (m/s); null switches it off. */
export function engineSound(speed: number | null) {
  if (speed === null) return void output?.engine(null);
  if (!settings?.effects || !output || output.context.state !== 'running' || document.hidden) return void output?.engine(null);
  try {
    // Climbs through the gears, dropping a little at each change.
    const gear = Math.min(4, Math.floor(speed / 14));
    output.engine(48 + 62 * (speed / 14 - gear) + gear * 9);
  } catch {
    // No oscillator on this device: the race plays on without it.
  }
}
/** The police, `near` from 0 to 1 and `time` setting where the wail is; null silences it. */
export function sirenSound(near: number | null, time = 0) {
  if (near === null || !settings?.effects || !output || output.context.state !== 'running' || document.hidden) return void output?.siren(null);
  try {
    output.siren(near, 620 + 320 * Math.abs(((time * 1.3) % 2) - 1));
  } catch {
    // No oscillator on this device: the sign still warns.
  }
}
export function arcadeSound(id: Id) {
  const sample = sampler(id);
  return (state: unknown) => {
    const live = (state as { live?: unknown }).live;
    if (typeof live === 'boolean') combat = live;
    if (!settings?.effects || !output || output.context.state !== 'running' || document.hidden) return;
    const now = output.context.currentTime;
    sample(state, now, output.strike('effects', now));
  };
}
