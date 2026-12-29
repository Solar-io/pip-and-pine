import { describe, expect, test } from 'bun:test';
import { createBoss, hitBoss, stepBoss, targets, weakpoint, HEALTH } from '../src/side/gun/boss';
import { stages } from '../src/side/gun/levels';
import { ARENA, parseStage } from '../src/side/gun/parse';
import type { Shot } from '../src/side/gun/world';
import { arena } from './side-gun-kit';

describe('the stages', () => {
  test('five on foot, one in each country, then the ride, and every one parses', () => {
    expect(stages.map((s) => s.id)).toEqual(['sawmill', 'gorge', 'railyard', 'foundry', 'storm', 'rattler']);
    expect(stages.slice(0, 5).map((s) => s.theme)).toEqual(['sawmill', 'gorge', 'railyard', 'foundry', 'storm']);
    expect(stages.map((s) => !!s.ride)).toEqual([false, false, false, false, false, true]);
    expect(new Set(stages.map((s) => s.boss)).size).toBe(6);
    for (const stage of stages) {
      const map = parseStage(stage);
      expect(map.posts.length).toBeGreaterThanOrEqual(2);
      expect(map.arena.col + ARENA).toBeLessThanOrEqual(map.grid.cols);
      expect(map.spawns.some((s) => s.kind === 'crate')).toBe(true);
    }
  });
  test('the gorge has bridges, the yard a moving train and the foundry a climb', () => {
    expect(parseStage(stages[1]).bridges.size).toBeGreaterThan(20);
    expect(parseStage(stages[2]).train).toBeDefined();
    const foundry = parseStage(stages[3]);
    expect(foundry.start.row - foundry.arena.row).toBeGreaterThan(25);
  });
  test('a bad mark is refused', () => {
    expect(() => parseStage({ ...stages[0], map: [['@?G']] })).toThrow();
  });
});

const shot = (at: { x: number; y: number }, power: number): Shot => ({ x: at.x + 4, y: at.y + 4, w: 8, h: 8, vx: 0, vy: 0, kind: 'pebble', life: 1, power, hit: [] });

describe('the great machines', () => {
  for (const stage of stages)
    test(`${stage.boss}: enters, shows each attack first, opens its glow and can be broken`, () => {
      const w = arena(stage, 2);
      const b = w.boss!;
      expect(b.kind).toBe(stage.boss);
      expect(b.parts.length).toBeGreaterThanOrEqual(3);
      expect(weakpoint(b).hp).toBe(HEALTH[b.kind]);
      expect(targets(b)).toHaveLength(0); // nothing to hit while it rolls in
      const seen = new Set<string>();
      let before = b.state,
        opened = false;
      const watch = (seconds: number) => {
        for (let i = 0; i < seconds * 60; i++) {
          w.hero.inv = 1;
          stepBoss(w, b);
          if (b.state !== before) {
            if (b.state === 'attack') expect(before).toBe('warn');
            before = b.state;
          }
          if (b.state === 'attack') seen.add(b.attack);
          opened ||= weakpoint(b).open;
          w.orbs.length = 0;
        }
      };
      watch(20);
      const first = seen.size;
      expect(first).toBeGreaterThanOrEqual(2);
      // Shoot away what can be shot away: the next phase shows.
      for (const p of b.parts) if (p.role === 'gun' || p.role === 'arm') p.hp = 0;
      weakpoint(b).hp = weakpoint(b).max * 0.4;
      watch(30);
      expect(opened).toBe(true);
      expect(seen.size).toBeGreaterThan(first);
    });

  test('a shut glow and the hull shrug shots off; an open glow ends it', () => {
    const w = arena(stages[0], 2);
    const b = w.boss!;
    b.state = 'idle';
    const weak = weakpoint(b);
    expect(hitBoss(w, b, shot(weak, 5))).toBe(true);
    expect(weak.hp).toBe(weak.max);
    weak.open = true;
    expect(hitBoss(w, b, shot(weak, 5))).toBe(true);
    expect(weak.hp).toBe(weak.max - 5);
    hitBoss(w, b, shot(weak, 999));
    expect(b.state as string).toBe('dead');
    for (let i = 0; i < 200; i++) stepBoss(w, b);
    expect(w.status).toBe('clear');
  });
  test('the arm comes off', () => {
    const w = arena(stages[0], 2);
    const b = w.boss!;
    b.state = 'idle';
    const arm = b.parts.find((p) => p.role === 'arm')!;
    hitBoss(w, b, shot(arm, arm.hp));
    expect(targets(b)).not.toContain(arm);
  });
  test('the engine and the furnace stay shut until their guns are gone', () => {
    for (const stage of [stages[2], stages[4]]) {
      const w = arena(stage, 2);
      const b = w.boss!;
      expect(createBoss(w, b.kind, b.left, b.floor).parts.filter((p) => p.role === 'gun')).toHaveLength(2);
      for (let i = 0; i < 900; i++) {
        w.hero.inv = 1;
        stepBoss(w, b);
        expect(weakpoint(b).open).toBe(false);
      }
    }
  });
});
