// What is saved: the stages cleared, and where a run was last checkpointed.
import type { Weapon } from './contract';
import { stages, stageById } from './levels';
import { parseStage } from './parse';

export interface Run {
  stage: string;
  post: number; // checkpoint reached: 0 is the start
  lives: number; // 0 waits for Continue
  weapon: Weapon;
  continued: boolean; // Continue was used on this stage
  friend?: Weapon; // only with two players: the second one's gun
}
export interface RustwoodState {
  kind: 'rustwood-1';
  cleared: string[]; // in stage order
  clean: string[]; // cleared without a Continue
  run: Run | null;
}
export const LIVES = 3;
export const STAGES = stages.length;
const armoury: Weapon[] = ['pebble', 'fan', 'beam', 'seeker', 'blaze'];

export const initial = (): RustwoodState => ({ kind: 'rustwood-1', cleared: [], clean: [], run: null });
export const unlocked = (s: Pick<RustwoodState, 'cleared'>, id: string) => {
  const at = stages.findIndex((stage) => stage.id === id);
  return at === 0 || (at > 0 && s.cleared.includes(stages[at - 1].id));
};

const whole = (v: unknown, low: number, high: number) => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exactly = (v: Record<string, unknown>, keys: string) => Object.keys(v).sort().join() === keys;

// Backups are untrusted: nothing extra, nothing out of range, nothing out of reach.
export function valid(value: unknown): value is RustwoodState {
  if (!record(value) || !exactly(value, 'clean,cleared,kind,run')) return false;
  const s = value as unknown as RustwoodState;
  if (s.kind !== 'rustwood-1' || !Array.isArray(s.cleared) || !Array.isArray(s.clean)) return false;
  if (s.cleared.length > STAGES || !s.cleared.every((id, i) => id === stages[i].id)) return false;
  if (new Set(s.clean).size !== s.clean.length || !s.clean.every((id) => s.cleared.includes(id))) return false;
  if (s.run === null) return true;
  const run = s.run as unknown;
  if (!record(run)) return false;
  const two = Object.hasOwn(run, 'friend');
  if (!exactly(run, two ? 'continued,friend,lives,post,stage,weapon' : 'continued,lives,post,stage,weapon')) return false;
  if (two && !armoury.includes(run.friend as Weapon)) return false;
  const stage = typeof run.stage === 'string' ? stageById(run.stage) : undefined;
  return (
    !!stage &&
    unlocked(s, stage.id) &&
    typeof run.continued === 'boolean' &&
    whole(run.lives, 0, LIVES) &&
    whole(run.post, 0, parseStage(stage).posts.length) &&
    armoury.includes(run.weapon as Weapon)
  );
}

export function begin(s: RustwoodState, stage: string, two = false) {
  s.run = { stage, post: 0, lives: LIVES, weapon: 'pebble', continued: false, ...(two && { friend: 'pebble' as const }) };
}
/** One ranger or two, chosen before setting out. */
export function company(s: RustwoodState, two: boolean) {
  if (!s.run) return;
  if (!two) delete s.run.friend;
  else s.run.friend ??= 'pebble';
}
const disarm = (run: Run) => {
  run.weapon = 'pebble';
  if (run.friend) run.friend = 'pebble';
};
// A life goes, and the gun with it.
export function lose(s: RustwoodState) {
  if (!s.run) return;
  s.run.lives = Math.max(0, s.run.lives - 1);
  disarm(s.run);
}
export function carryOn(s: RustwoodState) {
  if (!s.run) return;
  s.run.lives = LIVES;
  disarm(s.run);
  s.run.continued = true;
}
export function complete(s: RustwoodState) {
  const run = s.run;
  if (!run) return;
  const at = stages.findIndex((stage) => stage.id === run.stage);
  if (at === s.cleared.length) s.cleared.push(run.stage);
  if (!run.continued && !s.clean.includes(run.stage)) s.clean.push(run.stage);
  s.run = null;
}
