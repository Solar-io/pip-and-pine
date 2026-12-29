// What there is to hear, picked out of the race for the sound desk.
import type { Race, Track } from '../trucks';

export type Cue =
  | 'light' | 'go' | 'lap' | 'last' | 'jump' | 'land' | 'thump' | 'boost' | 'ready' | 'wall' | 'bump' | 'crush'
  | 'coin' | 'bottle' | 'splash' | 'squelch' | 'reset' | 'win' | 'home' | 'spanner';
export interface Heard {
  live: boolean;
  speed: number; // metres a second, yours
  sliding: boolean;
  nitro: boolean;
  air: boolean;
  cues: Cue[];
}
export class Earshot {
  private ready = false;
  private under = 'dirt';
  /** One tick's worth. Your own knocks and prizes, and rivals only when they hit you. */
  events(race: Race, on: Track): Cue[] {
    const out: Cue[] = [];
    const you = race.trucks[0];
    for (const e of race.events) {
      const mine = e.truck === 0;
      if (e.kind === 'bump' && (mine || Math.hypot(race.trucks[e.truck].x - you.x, race.trucks[e.truck].y - you.y) < 12)) out.push('bump');
      if (!mine) continue;
      if (e.kind === 'lap') out.push(e.value === race.laps - 1 ? 'last' : 'lap');
      else if (e.kind === 'land') out.push(e.value > 9 ? 'thump' : 'land');
      else if (e.kind === 'pickup') out.push(on.pickups[e.value].kind === 'cash' ? 'coin' : 'bottle');
      else if (e.kind === 'botch') out.push('thump', 'wall');
      else if (e.kind === 'jump' || e.kind === 'boost' || e.kind === 'wall' || e.kind === 'crush' || e.kind === 'reset') out.push(e.kind);
    }
    const ready = you.drifting && you.charge >= 0.4;
    if (ready && !this.ready) out.push('ready');
    this.ready = ready;
    const under = you.air ? 'air' : on.patches.find((p) => Math.hypot(you.x - p.x, you.y - p.y) < p.r)?.kind ?? 'dirt';
    if (under !== this.under && Math.hypot(you.vx, you.vy) > 6) {
      if (under === 'water') out.push('splash');
      if (under === 'mud') out.push('squelch');
    }
    this.under = under;
    return out;
  }
  hear(race: Race | null, _on: Track, cues: Cue[], nitro: boolean): Heard {
    const you = race?.trucks[0];
    return { live: !!you, speed: you ? Math.hypot(you.vx, you.vy) : 0, sliding: !!you?.drifting, nitro: nitro && !!you && you.nitro > 0, air: !!you?.air, cues };
  }
}
