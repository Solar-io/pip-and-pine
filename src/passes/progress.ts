import { maps } from './maps';
import { newBattle, validBattle } from './combat';
import { difficulties, type Battle, type Campaign, type Difficulty } from './model';

export function initialCampaign(): Campaign {
  return {
    version: 2,
    screen: 'atlas',
    map: 0,
    difficulty: 'Normal',
    records: maps.map(() => ({})),
    battle: null,
  };
}

export function atlas(s: Campaign) {
  s.screen = 'atlas';
  s.battle = null;
}

export function restartCampaign(s: Campaign): Campaign {
  return { ...s, records: structuredClone(s.records), screen: 'atlas', battle: null };
}

export function unlocked(s: Campaign, map: number) {
  return (
    Number.isInteger(map) &&
    map >= 0 &&
    map < maps.length &&
    (map === 0 || difficulties.some((d) => !!s.records[map - 1][d]))
  );
}

export function startBattle(s: Campaign, map: number, difficulty: Difficulty) {
  if (s.screen === 'battle' || !unlocked(s, map) || !difficulties.includes(difficulty)) return false;
  s.battle = newBattle(map, difficulty);
  s.map = map;
  s.difficulty = difficulty;
  s.screen = 'battle';
  return true;
}

const rating = (hearts: number, max: number) => (hearts === max ? 3 : hearts * 2 >= max ? 2 : 1);
export function stars(b: Battle) {
  return b.result === 'won' ? rating(b.lives, b.maxLives) : 0;
}

// The UI commits a single snapshot after this transition, never an intermediate
// state where a cleared battlefield can be reopened without its reward.
export function settle(s: Campaign) {
  const b = s.battle;
  if (s.screen !== 'battle' || !b?.result) return;
  const record = s.records[b.map];
  if (b.result === 'won' && b.lives > (record[b.difficulty]?.lives ?? 0))
    record[b.difficulty] = { lives: b.lives, stars: stars(b) };
  s.screen = 'debrief';
}

export function validCampaign(x: unknown): x is Campaign {
  const s = x as Campaign;
  if (
    !s ||
    s.version !== 2 ||
    !difficulties.includes(s.difficulty) ||
    !Array.isArray(s.records) ||
    s.records.length !== maps.length
  )
    return false;
  for (let i = 0; i < maps.length; i++) {
    const row = s.records[i];
    if (!row || typeof row !== 'object' || Array.isArray(row)) return false;
    for (const key of Object.keys(row)) {
      const d = key as Difficulty;
      if (!difficulties.includes(d) || !unlocked(s, i)) return false;
      const r = row[d],
        cap = newBattle(i, d).maxLives;
      if (
        !r ||
        !Number.isInteger(r.lives) ||
        r.lives < 1 ||
        r.lives > cap ||
        r.stars !== rating(r.lives, cap)
      )
        return false;
    }
  }
  if (!unlocked(s, s.map)) return false;
  const b = s.battle;
  if (s.screen === 'atlas') return b === null;
  if (!validBattle(b) || b.map !== s.map || b.difficulty !== s.difficulty) return false;
  if (s.screen === 'battle') return b.result === null;
  if (s.screen !== 'debrief' || !b.result) return false;
  return b.result === 'lost' || (s.records[b.map][b.difficulty]?.lives ?? 0) >= b.lives;
}
