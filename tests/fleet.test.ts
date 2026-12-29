import { expect, test } from 'bun:test';
import type { Mode, Seat } from '../src/contract';
import { fleet } from '../src/fleet';
import { berth, nudgeShip, sendShip, turnShip, type Berth, type Fleet, type FleetAction } from '../src/fleet-chart';
import { Node, onPage } from './harbor-dom';

// Battleship, cruiser, submarine, destroyer, patrol boat.
const home = [[0, 1, 2, 3], [20, 28, 36], [31, 39, 47], [22, 23], [43, 51]];
const bay = [[33, 34, 35, 36], [6, 14, 22], [56, 57, 58], [11, 12], [45, 53]];
const setup = (mode: Mode = 'solo', seat: Seat = 0): Fleet => ({ setup: mode, fleets: [home, bay], shots: [[], []], seat });
const place = (s: Fleet, ship: number, at: number, down: boolean) => fleet.move(s, { ship, at, down });

test('a berth stays on the chart and never wraps round an edge', () => {
  expect(berth(4, 4, false)).toEqual([4, 5, 6, 7]);
  expect(berth(4, 5, false)).toBeNull();
  expect(berth(3, 47, true)).toEqual([47, 55, 63]);
  expect(berth(3, 48, true)).toBeNull();
  expect(berth(2, 7, false)).toBeNull();
  for (const at of [-1, 64, 1.5, NaN, '3']) expect(berth(2, at as number, false)).toBeNull();
});

test('a player can lay out their own fleet by hand, and only with room for every ship', () => {
  const s = setup();
  const moved = place(s, 0, 56, false);
  expect(moved.fleets).toEqual([[[56, 57, 58, 59], ...home.slice(1)], bay]);
  expect(fleet.valid(moved, 'solo')).toBe(true);
  expect(place(moved, 4, 57, false)).toBe(moved); // on the battleship
  expect(place(s, 0, 20, false)).toBe(s); // across the cruiser and destroyer
  expect(place(s, 0, 6, false)).toBe(s); // off the right edge
  expect(place(s, 2, 55, true)).toBe(s); // off the bottom
  expect(place(s, 0, 0, false)).toBe(s); // no change
  expect(place(s, 3, 14, false).fleets[0][3]).toEqual([14, 15]); // touching the submarine and its own old berth is fine
  for (const ship of [-1, 5, 0.5]) expect(place(s, ship, 56, false)).toBe(s);
  for (const bad of [null, {}, { ship: 0 }, [], 12, 'turn']) expect(fleet.move(s, bad as FleetAction)).toBe(s);
});

test('placement ends when the fleet is locked, and each player moves only their own ships', () => {
  const first = place(setup('together'), 0, 56, false);
  const passed = fleet.move(first, 'ready');
  const second = place(passed, 0, 40, false);
  expect(second.fleets[0]).toEqual(first.fleets[0]);
  expect(second.fleets[1][0]).toEqual([40, 41, 42, 43]);
  expect(fleet.valid(second, 'together')).toBe(true);
  const battle = fleet.move(second, 'ready');
  expect(battle).toEqual({ fleets: second.fleets, shots: [[], []], seat: 0 });
  expect(place(battle, 0, 8, false)).toBe(battle);
  // A game saved before manual setup has no marker and stays exactly as it was dealt.
  const old: Fleet = { fleets: [home, bay], shots: [[33], [0]], seat: 0 };
  expect(fleet.valid(old, 'solo')).toBe(true);
  expect(place(old, 4, 60, false)).toBe(old);
});

test('turning keeps the ship on its own water and turning again brings it back', () => {
  expect(turnShip(home, 1)).toEqual({ ship: 1, at: 27, down: false }); // round its middle square
  expect(turnShip([[24, 25, 26, 27], ...home.slice(1)], 0)).toEqual({ ship: 0, at: 17, down: true });
  expect(turnShip([[17, 25, 33, 41], ...home.slice(1)], 0)).toEqual({ ship: 0, at: 24, down: false });
  expect(turnShip([[56, 57, 58, 59], ...home.slice(1)], 0)).toEqual({ ship: 0, at: 33, down: true }); // backs up from the edge
  // A destroyer in the corner with ships along both of its squares cannot turn.
  expect(turnShip([[8, 9, 10, 11], [2, 3, 4], [16, 17, 18], [0, 1], [30, 31]], 3)).toBeNull();
});

test('arrow keys step over a ship in the way, and a tapped square finds the nearest fit', () => {
  expect(nudgeShip(home, 1, 0, -1)).toEqual({ ship: 1, at: 12, down: true });
  expect(nudgeShip(home, 0, -1, 0)).toBeNull();
  expect(nudgeShip([[0, 1, 2, 3], [8, 9, 10], [16, 17, 18], [24, 25], [40, 48]], 1, 0, 1)).toEqual({ ship: 1, at: 32, down: false });
  expect(sendShip(home, 0, 56)).toEqual({ ship: 0, at: 56, down: false });
  expect(sendShip(home, 0, 63)).toEqual({ ship: 0, at: 60, down: false }); // bow cannot fit, so the stern does
  expect(sendShip(home, 1, 63)).toEqual({ ship: 1, at: 61, down: false }); // blocked above, so it lies across
  expect(sendShip(home, 0, 28)).toBeNull(); // the cruiser is there
});

test('every random deal and every offered move is a legal layout', () => {
  let s = fleet.initial('solo') as Fleet, offered = 0;
  for (let i = 0; i < 400; i++) {
    s = fleet.move(s, 'randomize');
    expect(fleet.valid(s, 'solo')).toBe(true);
    const mine = s.fleets[0], n = i % 5;
    const moves = [turnShip(mine, n), nudgeShip(mine, n, 1, 0), nudgeShip(mine, n, 0, 1), sendShip(mine, n, (i * 13) % 64)];
    for (const move of moves.filter((m): m is Berth => !!m)) {
      const next = fleet.move(s, move);
      if (next === s) expect(mine[n][0]).toBe(move.at); // already there
      expect(fleet.valid(next, 'solo')).toBe(true);
      offered++;
    }
  }
  expect(offered).toBeGreaterThan(1000);
});

/** Everything a curious player could read from part of the page, artwork included. */
const page = (n: Node): unknown => [n.tag, n.className, n.textContent, n.attributes, n.dataset, n.disabled, n.tabIndex, { ...n.style, setProperty: 0 }, n.markup, n.children.map(page)];
const show = (s: Fleet, mode: Mode, look: (root: Node) => void, busy = false) =>
  onPage((_, root) => {
    fleet.render(root, s, { mode, busy, dispatch() {} });
    look(root as unknown as Node);
  });
const wrecks = (root: Node, part = '.pf-target') => root.querySelector(part)!.querySelectorAll('.pf-wreck');

test('a sunk enemy ship comes into view as a wreck, and only once its last square is hit', async () => {
  const shots = [[33, 34, 36, 9], [8, 16, 24, 32]];
  await show({ fleets: [home, bay], shots, seat: 0 }, 'solo', (root) => {
    expect(wrecks(root)).toHaveLength(0);
    expect(root.querySelector('.pf-target')!.querySelectorAll('.hit')).toHaveLength(3);
    expect(root.textContent).not.toContain('Sunk');
  });
  await show({ fleets: [home, bay], shots: [[...shots[0], 35], shots[1]], seat: 1 }, 'solo', (root) => {
    const [wreck, ...more] = wrecks(root);
    expect(more).toHaveLength(0);
    expect(wreck.dataset.ship).toBe('0');
    expect([wreck.style.left, wreck.style.top, wreck.style.width, wreck.style.height]).toEqual(['12.5%', '50%', '50%', '12.5%']); // B5 to E5
    expect(wreck.markup).toContain('<svg');
    const sunk = root.querySelector('.pf-target')!.querySelectorAll('.sunk');
    expect(sunk.map((b) => b.getAttribute('aria-label'))).toEqual(['B5', 'C5', 'D5', 'E5'].map((v) => `${v} sunk battleship`));
    expect(root.textContent).toContain('You sank the enemy battleship at D5.');
    expect(root.querySelector('.pf-tag')!.textContent).toBe('Sunk');
  }, true);
});

test('nothing on the enemy side of the page depends on where a floating ship lies', async () => {
  // The same six shots mean the same thing in both bays: a hit at A8, misses, and the destroyer sunk.
  const shots = [[56, 11, 12, 0, 63, 27], [8, 16, 24, 32, 40, 48]];
  const other = [[32, 40, 48, 56], [37, 38, 39], [1, 2, 3], [11, 12], [62, 54].sort((a, b) => a - b)];
  for (const mode of ['solo', 'together'] as const) {
    const seen: unknown[] = [];
    for (const theirs of [bay, other]) {
      const s: Fleet = { fleets: [home, theirs], shots, seat: 0 };
      expect(fleet.valid(s, mode)).toBe(true);
      await show(s, mode, (root) => {
        expect(wrecks(root).map((w) => w.dataset.ship)).toEqual(['3']);
        seen.push(page(root));
      });
    }
    expect(seen[1]).toEqual(seen[0]);
  }
});

test('a damaged home ship is still drawn whole, with fire laid over it', async () => {
  await show({ fleets: [home, bay], shots: [[8, 16, 9], [0, 2, 63]], seat: 0 }, 'solo', (root) => {
    const sea = root.querySelector('.pf-home')!;
    const hulls = sea.querySelectorAll('.pf-hull'), fires = sea.querySelectorAll('.pf-fire');
    expect(hulls).toHaveLength(5);
    expect(hulls[0].getAttribute('aria-label')).toBe('Battleship, A1 to D1, hit at A1 and C1');
    expect(hulls[0].markup).toContain('viewBox="0 0 160 40"');
    expect(fires.map((f) => [f.style.left, f.style.top])).toEqual([['0%', '0%'], ['25%', '0%']]);
    expect(sea.querySelectorAll('.pf-splash')).toHaveLength(1);
    const order = sea.all();
    expect(order.indexOf(fires[0])).toBeGreaterThan(order.indexOf(hulls[4]));
    expect(wrecks(root, '.pf-home')).toHaveLength(0);
  });
});

test('the last wreck stays on show, and a shared finish never shows ships that got away', async () => {
  const all = bay.flat();
  const seen: unknown[] = [];
  for (const winner of [home, [[4, 5, 6, 7], [20, 28, 36], [31, 39, 47], [22, 23], [43, 51]]]) {
    const s: Fleet = { fleets: [winner, bay], shots: [all, [22, 23, 48, 49, 50, 52, 53, 54, 55, 60, 61, 62, 63]], seat: 1 };
    expect(fleet.result(s, 'together')).toBe('Player 1 wins at sea!');
    await show(s, 'together', (root) => {
      expect(wrecks(root)).toHaveLength(5);
      expect(wrecks(root, '.pf-home').map((w) => w.dataset.ship)).toEqual(['3']);
      expect(root.querySelectorAll('button').every((b) => b.disabled)).toBe(true);
      seen.push(page(root));
    }, true);
  }
  expect(seen[1]).toEqual(seen[0]);
});

test('setup shows only the fleet of the player holding the screen, with keyboard moves', () =>
  onPage((dom, root) => {
    const moves: FleetAction[] = [], node = root as unknown as Node;
    const draw = (s: Fleet) => fleet.render(root, s, { mode: 'together', busy: false, dispatch: (a) => moves.push(a) });
    draw(setup('together', 1));
    expect(node.querySelectorAll('.pf-ship').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Battleship, 4 squares, B5 to E5', 'Cruiser, 3 squares, G1 to G3', 'Submarine, 3 squares, A8 to C8',
      'Destroyer, 2 squares, D2 to E2', 'Patrol boat, 2 squares, F6 to F7',
    ]);
    node.querySelectorAll('.pf-ship')[4].focus();
    dom.press('ArrowRight');
    dom.press('ArrowUp');
    expect(moves).toEqual([{ ship: 4, at: 46, down: true }, { ship: 4, at: 37, down: true }]);
    dom.button('Randomize').click();
    dom.button('Lock fleet').click();
    expect(moves.slice(2)).toEqual(['randomize', 'ready']);
  }));
