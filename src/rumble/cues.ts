// What the race sounds like: two engines, dirt under the tyres, and a crowd with opinions.
import type { Strike, Voice } from '../audio/voices';

export interface Hearing {
  cues: string[]; // named hits since the last step
  speed: number; // 0 silent
  load: number; // 0..1.4, nitro and slides pull harder
  slide: boolean;
  air: boolean;
  rival: number; // 0..1, how close the nearest engine is
}
type Note = [voice: Voice, hz: number, level: number, delay?: number];
const hits: Record<string, Note[]> = {
  light: [['horn', 220, 0.12]],
  go: [['horn', 440, 0.14], ['horn', 554, 0.1], ['crash', 300, 0.06, 0.02]],
  jump: [['spark', 190, 0.09], ['sand', 420, 0.08]],
  land: [['boom', 62, 0.24], ['skin', 74, 0.16, 0.015], ['sand', 300, 0.12, 0.03]],
  thud: [['skin', 96, 0.11], ['sand', 420, 0.06]],
  crush: [['crash', 118, 0.26], ['crash', 210, 0.16, 0.05], ['glass', 1480, 0.07, 0.05], ['glass', 1990, 0.05, 0.11], ['boom', 80, 0.14]],
  bump: [['crash', 165, 0.2], ['wood', 210, 0.12, 0.012]],
  tap: [['wood', 190, 0.08]],
  wall: [['wood', 150, 0.12], ['crash', 240, 0.09, 0.01]],
  botch: [['crash', 88, 0.28], ['boom', 58, 0.2, 0.05], ['crash', 150, 0.16, 0.22], ['skin', 70, 0.14, 0.42]],
  boost: [['spark', 300, 0.11], ['splash', 700, 0.06], ['spark', 450, 0.07, 0.07]],
  nitro: [['splash', 900, 0.1], ['spark', 240, 0.09]],
  can: [['glass', 880, 0.08], ['glass', 1320, 0.07, 0.07]],
  coin: [['coin', 1240, 0.07], ['coin', 1660, 0.05, 0.06]],
  trick: [['horn', 392, 0.1], ['horn', 523, 0.1, 0.09], ['horn', 659, 0.1, 0.18], ['bell', 1047, 0.06, 0.27]],
  lap: [['bell', 784, 0.07], ['bell', 1047, 0.06, 0.1]],
  last: [['bell', 1047, 0.08], ['bell', 1047, 0.08, 0.14], ['bell', 1047, 0.08, 0.28]],
  win: [['horn', 392, 0.11], ['horn', 523, 0.11, 0.12], ['horn', 659, 0.11, 0.24], ['horn', 784, 0.12, 0.38], ['bell', 1047, 0.07, 0.5], ['pad', 392, 0.07, 0.4]],
  over: [['horn', 330, 0.09], ['horn', 294, 0.09, 0.16], ['horn', 262, 0.1, 0.34]],
};
// A roar is a lot of small noises that don't quite line up.
const roar: Note[] = Array.from({ length: 16 }, (_, i): Note => [i % 3 ? 'splash' : 'paper', 380 + ((i * 137) % 420), 0.028 + 0.022 * Math.sin((i / 15) * Math.PI), i * 0.055]);
const cheering = new Set(['trick', 'win', 'crush', 'go']);

export function rumbleCues() {
  let motor = 0,
    other = 0,
    dirt = 0,
    hz = 58,
    shout = 0;
  return (s: Hearing, now: number, play: Strike) => {
    for (const cue of s.cues) {
      for (const [voice, pitch, level, delay] of hits[cue] ?? []) play(voice, pitch, level, delay);
      if (cheering.has(cue) && now > shout) {
        shout = now + 0.6;
        for (const [voice, pitch, level, delay] of roar) play(voice, pitch, level, delay);
      }
    }
    if (!s.speed) return;
    if (now >= motor) {
      // Overlapping revs, low and lumpy. Wheels off the ground let the engine race.
      const want = 42 + s.speed * 1.35 + s.load * 16 + (s.air ? 26 : 0);
      hz += (want - hz) * 0.45;
      play('motor', hz, 0.085 + s.load * 0.02);
      play('motor', hz * 0.502, 0.05);
      motor = now + (0.16 * 96) / hz;
    }
    if (s.rival > 0.05 && now >= other) {
      play('motor', 74 + s.speed * 1.1, 0.045 * s.rival);
      other = now + 0.19;
    }
    if (s.slide && now >= dirt) {
      play('sand', 330, 0.1);
      dirt = now + 0.05;
    }
  };
}
