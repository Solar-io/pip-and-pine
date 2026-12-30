import { expect, test } from 'bun:test';
import { quarry, quarrySite } from '../src/quarry';
import { pinewatch, watchSite } from '../src/pinewatch';

test('preview detour before spending and buy a complete mortar at the advertised total', () => {
  const s = quarry.initial();
  const before = structuredClone(s);
  const menu = quarrySite(s);
  expect(menu.title).toContain('11 → 13');
  expect(s).toEqual(before);
  expect(menu.choices.map((c) => c.price)).toEqual(['35 ore', '35 ore', '35 ore', '35 ore', '10 ore']);
  for (const [x, y] of menu.choices[1].taps) quarry.tap!(s, x, y);
  expect(s.ore).toBe(85);
  expect(s.weapons?.[36]).toBe(1);
  expect(quarrySite(s).choices.map((c) => c.name)).toEqual(['Upgrade', 'Sell']);
  expect(quarry.valid(s)).toBeTrue();
});
test('no partial purchase when low on ore or closing the only road', () => {
  const s = quarry.initial();
  s.ore = 34;
  expect(quarrySite(s).choices[0].disabled).toBeTrue();
  expect(quarrySite(s).choices[4].disabled).toBeFalse();
  for (let i = 0; i < 8; i++) if (i !== 3) s.grid[i * 11 + 3] = 1;
  const menu = quarrySite(s);
  expect(menu.choices.every((c) => c.disabled)).toBeTrue();
  expect(menu.title).toContain('path');
});
test('Pinewatch site buys the indicated tower and then exposes only relevant actions', () => {
  const s = pinewatch.initial();
  const menu = watchSite(s);
  expect(menu.choices.map((c) => c.name)).toEqual(['Archer', 'Frost', 'Ember']);
  for (const [x, y] of menu.choices[1].taps) pinewatch.tap!(s, x, y);
  expect(s.gold).toBe(85);
  expect(s.towers[s.selected]?.kind).toBe(1);
  expect(watchSite(s).choices[0].name).toBe('Upgrade');
});
