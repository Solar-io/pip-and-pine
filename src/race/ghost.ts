import { finish } from './circuit';
import type { Ghost } from './grid';

// One four-symbol checkpoint per quarter second. 14 bits of distance (25cm),
// 7 of lane and 3 of height. No recorded input, timers, or simulated ghost driver.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export interface RecordLap {
  time: number;
  trace: string;
}
export const gap = 15;
const clamp = (x: number, top: number) => Math.max(0, Math.min(top, Math.round(x)));
export function pack(car: Ghost) {
  const p =
    clamp(car.distance * 4, finish * 4) * 1024 + clamp(car.lane * 45 + 64, 127) * 8 + clamp(car.air * 2, 7);
  return alphabet[p >> 18] + alphabet[(p >> 12) & 63] + alphabet[(p >> 6) & 63] + alphabet[p & 63];
}
function read(trace: string, i: number): Ghost {
  let p = 0;
  for (let k = i * 4; k < i * 4 + 4; k++) p = p * 64 + alphabet.indexOf(trace[k]);
  return { distance: (p >> 10) / 4, lane: (((p >> 3) & 127) - 64) / 45, air: (p & 7) / 2 };
}
export function ghost(record: RecordLap | null, time: number): Ghost | undefined {
  if (!record || time >= record.time) return;
  const i = Math.floor((time * 60) / gap),
    a = read(record.trace, i),
    b = read(record.trace, i + 1);
  const t0 = (i * gap) / 60,
    t1 = Math.min(record.time, t0 + gap / 60),
    f = (time - t0) / (t1 - t0);
  return {
    distance: a.distance + (b.distance - a.distance) * f,
    lane: a.lane + (b.lane - a.lane) * f,
    air: a.air + (b.air - a.air) * f,
  };
}
export function validTrace(trace: unknown, time: number, done: boolean, distance: number) {
  if (typeof trace !== 'string' || trace.length > 6000 || !/^[A-Za-z0-9_-]+$/.test(trace)) return false;
  // Include the start sample and, on a finish between samples, the finish itself.
  const n = (done ? Math.ceil((time * 60) / gap - 1e-7) : Math.floor((time * 60) / gap + 1e-7)) + 1;
  if (trace.length !== n * 4) return false;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const p = read(trace, i);
    if (
      (!i && p.distance !== 0) ||
      p.distance < last ||
      p.distance - last > 25 ||
      p.distance > finish ||
      Math.abs(p.lane) > 1.35
    )
      return false;
    last = p.distance;
  }
  return done ? last === finish : distance >= last - 0.13 && distance <= last + 25;
}
