import { expect, test } from 'bun:test';
import type { Cabinet } from '../src/contract';
import { fieldOrders } from '../src/field-orders';
import { lanes } from '../src/lanes';
import { pinewatch } from '../src/pinewatch';
import { quarry } from '../src/quarry';

function panel<S>(game: Cabinet<S>) {
  const s = game.initial();
  const orders = () => fieldOrders(game.id, s);
  const button = (i: number) => orders().actions[i];
  const press = (i: number) => {
    const a = button(i);
    expect(a.disabled).not.toBe(true);
    game.tap!(s, a.x, a.y);
  };
  const tick = () => game.tick(s, { pressed: {}, held: {} }, 1 / 60);
  return { s, orders, button, press, tick };
}

test('Pinewatch field orders select a tower, build it and send a wave through the original tap strip', () => {
  const { s, orders, button, press } = panel(pinewatch);
  expect(orders().title).toContain('Site 3');
  expect(orders().actions.map((a) => a.label)).toEqual([
    'Archer 50', 'Frost 65', 'Ember 90', 'Build 50 gold', 'Build first',
  ]);
  expect(button(4).disabled).toBe(true);
  press(1);
  expect(s.choice).toBe(1);
  expect(button(1).selected).toBe(true);
  press(3);
  expect(s.towers[2]?.kind).toBe(1);
  expect(s.gold).toBe(85);
  press(2);
  expect(s.choice).toBe(2);
  expect(orders().title).toContain('Frost Lv 1');
  expect(button(3).label).toContain('45 gold');
  press(3);
  expect(button(3).label).toContain('90 gold');
  expect(button(3).disabled).toBe(true);
  expect(button(0).selected).toBe(true);
  for (const i of [2, 1, 0]) {
    press(i);
    expect(s.towers[2]?.order).toBe(i);
    expect(button(i).selected).toBe(true);
  }
  s.gold = 90;
  press(3);
  expect(button(3)).toMatchObject({ label: 'Max level', disabled: true });
  press(4);
  expect(s.live).toBe(true);
  expect(button(4).disabled).toBe(true);
  expect(button(4).label).toContain('No target');
});

test('Pinewatch signals check range, legacy stock, selected site and spent charges', () => {
  const { s, orders, button, press, tick } = panel(pinewatch);
  pinewatch.tap!(s, 97, 176);
  press(0);
  press(3);
  press(4);
  tick();
  delete s.signals;
  s.enemies[0].d = 560;
  expect(button(4).disabled).toBe(true);
  s.enemies[0].d = 100;
  expect(orders().title).toContain('1 signal');
  expect(button(4).label).toContain('Mark');
  expect(s.signals).toBeUndefined();
  pinewatch.tap!(s, 223, 323);
  expect(button(4)).toMatchObject({ label: 'Pick a tower', disabled: true });
  pinewatch.tap!(s, 97, 176);
  press(4);
  expect(s).toMatchObject({ signals: 0 });
  expect(button(4)).toMatchObject({ label: 'Signals spent', disabled: true });
});

test('Lantern Lines prices light, shield and refund for the focused lane and respects caps', () => {
  const { s, orders, button, press } = panel(lanes);
  expect(orders().title).toContain('Lane 2');
  expect(button(3).disabled).toBe(true);
  press(0);
  expect(s.lamps[1].power).toBe(2);
  expect(button(0).label).toBe('Brighter 40 oil');
  expect(button(3).label).toBe('Refund +20 oil');
  press(1);
  expect(s.lamps[1].guard).toBe(1);
  expect(s.oil).toBe(35);
  expect(button(0).disabled).toBe(true);
  press(3);
  expect(s.oil).toBe(55);
  press(1);
  expect(button(1)).toMatchObject({ label: 'Shield Full', disabled: true });
  lanes.tap!(s, 110, 100);
  expect(orders().title).toContain('Lane 1');
  s.oil = 120;
  for (let i = 0; i < 3; i++) press(0);
  expect(button(0)).toMatchObject({ label: 'Brighter Max', disabled: true });
});

test('Start becomes Bloom, then Bend once past the star in another lane, then recharges', () => {
  const { s, orders, button, press, tick } = panel(lanes);
  expect(button(2).label).toBe('Start night 1');
  press(2);
  delete s.petals;
  expect(button(2).label).toBe('Bloom 3/3');
  press(2);
  expect(s.sweep?.row).toBe(1);
  expect(orders().title).toContain('Pass the star');
  expect(button(2).disabled).toBe(true);
  for (let i = 0; i < 120 && s.sweep && s.sweep.x < 245; i++) tick();
  expect(orders().title).toContain('Pick a lane to bend');
  lanes.tap!(s, 200, 310);
  expect(button(2).label).toBe('Bend here');
  press(2);
  expect(s.sweep).toMatchObject({ bent: true, row: 2 });
  lanes.tap!(s, 200, 100);
  expect(button(2).disabled).toBe(true);
  delete s.sweep;
  s.night = 5;
  s.petals = 3;
  expect(button(2)).toMatchObject({ label: 'Bloom 3/4', disabled: true });
});

test('Quarry maps construction, max tier, sale, gates and free seam toggling', () => {
  const { s, orders, button, press } = panel(quarry);
  expect(orders().actions).toHaveLength(3);
  expect(button(1).disabled).toBe(true);
  for (const cost of [10, 25, 50]) {
    expect(button(0).label).toContain(`${cost} ore`);
    const ore = s.ore;
    press(0);
    expect(s.ore).toBe(ore - cost);
  }
  expect(button(0).disabled).toBe(true);
  expect(button(1).label).toContain('68');
  press(1);
  expect(s.ore).toBe(103);
  expect(s.grid[s.selected]).toBe(0);
  quarry.tap!(s, 34, 251);
  expect(button(0)).toMatchObject({ label: 'Locked', disabled: true });
  quarry.tap!(s, 205, 137);
  s.ore = 0;
  expect(button(0).label).toBe('Set trap');
  expect(button(1).disabled).toBe(true);
  press(0);
  expect(s.trap).toBe(14);
  expect(button(0).label).toBe('Remove trap');
  press(0);
  expect(s.trap).toBeUndefined();
  quarry.tap!(s, 205, 251);
  expect(button(0).disabled).toBe(true);
});

test('Quarry preserves tap feedback when a wall would seal the last route', () => {
  const { s, press, orders } = panel(quarry);
  s.grid[22] = s.grid[44] = 1;
  s.selected = 34;
  press(0);
  expect(s.note).toBe(2);
  expect(orders().title).toContain('Leave a path');
  expect(s.grid[34]).toBe(0);
});

test('Quarry blast and cannon timers are independent; middle sends the warden, right finds the leader', () => {
  const { s, press, button, tick, orders } = panel(quarry);
  press(0);
  press(0);
  press(2);
  tick();
  delete s.charges;
  expect(button(1)).toMatchObject({ label: 'Send warden', shortcut: 'KeyH' });
  expect(button(2).label).toBe('Find leader');
  press(2);
  expect(s.selected).toBe(s.mobs[0].to);
  expect(button(0).label).toBe('Blast here');
  press(0);
  expect(s.fuse?.cell).toBe(s.selected);
  expect(button(0).disabled).toBe(true);
  expect(orders().title).toContain('1 in reach');
  quarry.tap!(s, 205, 251);
  expect(button(0).label).toBe('Rapid fire');
  press(0);
  expect(s.crank?.cell).toBe(36);
  expect(button(0).disabled).toBe(true);
  expect(s.charges as number | undefined).toBe(0);
  for (let i = 0; i < 45; i++) tick();
  expect(orders().title).toContain('3× active');
  expect(button(0).label).toContain('Spent');
});

test('Quarry crystal fire has its own feedback; deriving orders never changes the save', () => {
  const { s, orders, press, button } = panel(quarry);
  quarry.tap!(s, 205, 137);
  press(2);
  expect(button(0).label).toBe('Cut seam');
  press(0);
  expect(s.fuse?.cell).toBe(14);
  const before = structuredClone(s);
  expect(orders().title).toContain('4 rays');
  expect(orders()).toEqual(fieldOrders('quarry', JSON.parse(JSON.stringify(s))));
  expect(s).toEqual(before);
  expect(quarry.valid(s)).toBe(true);
});
