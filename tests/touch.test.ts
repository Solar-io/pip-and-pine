import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { star as classic } from '../src/action/star';
import { sections, type Id, type Key } from '../src/contract';
import { bindTouch, touchCoach, touchHint } from '../src/touch';

function pad(id: Id, width = 320, cart = games.find((game) => game.id === id)!.cabinet!) {
  // Gestures land on the surface: the whole screen. The canvas only sets their scale.
  const surface = new EventTarget() as HTMLElement;
  const canvas = {
    getBoundingClientRect: () => ({ width, height: (width * cart.height) / cart.width }),
  } as HTMLCanvasElement;
  const drag: number[] = [];
  const rise: number[] = [];
  const sink: number[] = [];
  const stows: boolean[] = [];
  let wheel: number | undefined;
  const captured = new Set<number>();
  surface.setPointerCapture = (id) => {
    captured.add(id);
  };
  surface.hasPointerCapture = (id) => captured.has(id);
  surface.releasePointerCapture = (id) => {
    captured.delete(id);
  };
  // The two large areas Star Patrol shows: Overdrive on the left, Pulse on the right.
  surface.querySelector = ((query: string) => ({
    getBoundingClientRect: () => ({ x: query.includes('"a"') ? 0 : 160, y: 600, width: 160, height: 100 }),
  })) as unknown as HTMLElement['querySelector'];
  const held = new Map<string, Key>();
  const pulses: Key[] = [];
  const abort = new AbortController();
  const session = { running: true };
  const clear = bindTouch(surface, canvas, cart, {
    running: () => session.running,
    press(source, key) {
      if (!held.has(source)) held.set(source, key);
    },
    release(source) {
      held.delete(source);
    },
    pulse(key) {
      pulses.push(key);
    },
    drag(delta) {
      drag.push(delta);
    },
    climb(delta) {
      rise.push(delta);
    },
    vertical(delta) {
      sink.push(delta);
    },
    turn(value) {
      wheel = value;
    },
    stow(on) {
      stows.push(on);
    },
    signal: abort.signal,
  });
  let now = 0;
  function send(type: string, x = 0, y = 0, pointerId = 1, pointerType = 'touch', on?: Key | 'pause') {
    const name = type === 'lostpointercapture' ? type : `pointer${type}`;
    const event = Object.assign(new Event(name, { cancelable: true }), {
      clientX: x,
      clientY: y,
      pointerId,
      pointerType,
    });
    Object.defineProperty(event, 'timeStamp', { value: now });
    if (on) {
      const button = { dataset: on === 'pause' ? {} : { key: on }, closest: () => button };
      Object.defineProperty(event, 'target', { value: button });
    }
    surface.dispatchEvent(event);
    if (type === 'up' || type === 'cancel') captured.delete(pointerId); // as the browser does
    return event;
  }
  return {
    send,
    pulses,
    drag,
    rise,
    sink,
    stows,
    wait: (ms: number) => (now += ms),
    wheel: () => wheel,
    keys: () => [...held.values()].sort(),
    captured,
    clear,
    abort,
    session,
  };
}

test('only the arcade cabinets get hints and capture; defense keeps its own taps', () => {
  for (const { id } of games) expect(!!touchHint(id)).toBe(sections.Arcade.some((key) => key === id));
  for (const id of sections['Tower defense']) {
    const p = pad(id);
    expect(p.send('down').defaultPrevented).toBeFalse();
    expect(p.captured.size).toBe(0);
  }
});

test('runner lane count is independent of intermediate pointer samples', () => {
  for (const samples of [[], [160], [119, 145, 205], [140, 170, 202, 220]]) {
    const p = pad('runner', 360);
    p.send('down', 100, 150);
    for (const x of samples) p.send('move', x, 150);
    p.send('move', 230, 150);
    p.send('move', 230, 105);
    p.send('up', 200, 105);
    expect(p.pulses).toEqual(['right', 'right', 'up', 'left']);
  }
});

test('a continuous swipe issues one command per direction change, never a trailing tap', () => {
  for (const id of ['brook', 'coil', 'glow'] as const) {
    const p = pad(id);
    p.send('down', 60, 80);
    p.send('move', 63, 76);
    expect(p.pulses).toEqual([]);
    p.send('move', 70, 55);
    expect(p.pulses).toEqual(['up']);
    expect(p.keys()).toEqual([]);
    p.send('move', 110, 20);
    p.send('move', 150, 20);
    p.send('up', 150, 20);
    p.send('down');
    p.send('up', -25, 4);
    expect(p.pulses).toEqual(['up', 'right', 'left']);
  }
});

test('taps turn, jump or plant without issuing a movement', () => {
  for (const id of ['blocks', 'climb', 'fuse'] as const) {
    const p = pad(id);
    p.send('down');
    p.send('up', 2, 3);
    expect(p.pulses).toEqual(['a']);
    expect(p.drag).toEqual([]);
  }
});

test('Stack moves the nearest column, not an endless repeat; a vertical step descends once', () => {
  const p = pad('blocks', 259); // displayed pitch 20px
  p.send('down');
  p.send('move', 40);
  p.send('move', 40);
  expect(p.keys()).toEqual([]);
  const game = games.find((g) => g.id === 'blocks')!.cabinet!;
  const s = game.initial();
  game.tick(s, { pressed: {}, held: {}, dragX: p.drag }, 1 / 60);
  for (let i = 0; i < 24; i++) game.tick(s, { pressed: {}, held: {} }, 1 / 60);
  expect(s.x).toBe(5);
  p.send('move', 20);
  expect(p.drag).toEqual([2, -1]);
  p.send('up', 20, 20);
  expect(p.pulses).toEqual(['down']);
});

test('Fuse steps only for new travel, including a change of axis without lifting', () => {
  const p = pad('fuse', 390);
  p.send('down');
  p.send('move', 29);
  p.send('move', 29);
  p.send('move', 29, -30);
  p.send('up', 29, -30);
  expect(p.pulses).toEqual(['right', 'up']);
  expect(p.keys()).toEqual([]);
});

test('Timber stops walking and climbing when a finger rests', () => {
  const p = pad('climb', 500);
  p.send('down');
  p.send('move', 10);
  p.send('move', 10, -25);
  expect(p.keys()).toEqual([]);
  expect(p.drag).toEqual([10]);
  expect(p.rise).toEqual([25]);
  const game = games.find((g) => g.id === 'climb')!.cabinet!;
  const s = game.initial();
  s.x = 404;
  game.tick(s, { pressed: {}, held: {}, dragX: p.drag }, 1 / 60);
  expect(s.x).toBeGreaterThan(404);
  game.tick(s, { pressed: {}, held: {}, rise: 25 }, 1 / 60);
  const steps = s.steps;
  expect(steps).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) game.tick(s, { pressed: {}, held: {} }, 1 / 60);
  expect(s.steps).toBe(steps);
});

test('Rally can brake while steering; classic Star keeps shooting even during steering changes', () => {
  const race = pad('rally');
  race.send('down');
  race.send('move', 30, 30);
  expect(race.keys()).toEqual(['down', 'right']);
  race.send('move', 30, 0);
  expect(race.keys()).toEqual(['right']);
  race.send('up');
  expect(race.keys()).toEqual([]);
  expect(race.pulses).toEqual([]); // releasing a turn cannot spend a boost
  const sky = pad('star', 320, classic);
  sky.send('down');
  expect(sky.keys()).toEqual(['a']);
  sky.send('move', -20);
  expect(sky.keys()).toEqual(['a']);
  expect(sky.drag).toEqual([0, -30]);
  sky.send('up');
  expect(sky.keys()).toEqual([]);
});

test('ignore mouse, pen and paused starts; cancel and capture loss never tap', () => {
  const p = pad('reef');
  p.send('down', 0, 0, 1, 'mouse');
  p.send('down', 0, 0, 2, 'pen');
  p.session.running = false;
  p.send('down', 0, 0, 3);
  expect(p.captured.size).toBe(0);
  p.session.running = true;
  p.send('down');
  expect([...p.captured]).toEqual([1]);
  expect(p.keys()).toEqual([]);
  p.send('move', 25);
  p.send('cancel');
  expect(p.keys()).toEqual([]);
  p.send('down');
  p.send('lostpointercapture');
  p.send('up');
  expect(p.pulses).toEqual([]);
});

test('pause and abort release holds and capture; stale events cannot restart a gesture', () => {
  const p = pad('star', 320, classic);
  p.send('down');
  p.send('move', 50);
  p.session.running = false;
  p.clear();
  expect(p.keys()).toEqual([]);
  expect(p.captured.size).toBe(0);
  p.session.running = true;
  p.send('move', 30);
  expect(p.keys()).toEqual([]);
  p.send('down');
  expect(p.keys()).toEqual(['a']);
  p.abort.abort();
  p.send('down');
  expect(p.keys()).toEqual([]);
  expect(p.captured.size).toBe(0);
});

test('direct movement tracks CSS distance at any scale, including a flick between frames', () => {
  for (const id of ['reef', 'star'] as const)
    for (const width of [240, 375, 480]) {
      const p = pad(id, width);
      p.send('down', 92);
      p.send('move', 94);
      p.send('move', 97);
      p.send('move', 132);
      p.send('up', 123);
      expect(p.drag).toEqual([0, (5 * 480) / width, (35 * 480) / width, (-9 * 480) / width]);
      expect(p.pulses).toEqual([]);
      const cart = games.find((g) => g.id === id)!.cabinet!;
      const state = cart.initial();
      state.vx = 200;
      const tick = (dragX?: number[]) => cart.tick(state, { held: {}, pressed: {}, dragX }, 1 / 60);
      tick(p.drag);
      for (let i = 0; i < 20; i++) tick();
      expect(((state.x - 240) * width) / 480).toBeCloseTo(31);
      if (id === 'reef') expect(state.ball.x).toBe(state.x);
      tick([500, -12]);
      expect(state.x).toBe((id === 'reef' ? 421 : 458) - 12);
      expect(cart.valid(state)).toBeTrue();
      cart.tick(state, { held: { left: true }, pressed: {} }, 1 / 60);
      expect(state.vx).toBeLessThan(0);
    }
});
test('Reef serves on a tap, not a fine adjustment, and does not jump to first contact', () => {
  const p = pad('reef');
  p.send('down', 270);
  p.send('up', 268);
  expect(p.drag).toEqual([0]);
  expect(p.pulses).toEqual(['a']);
  p.send('down', 32);
  p.send('up', 36);
  expect(p.drag).toEqual([0, 0, 6]);
  expect(p.pulses).toEqual(['a']);
});
test('Rally gives a thumb fine steering before full lock and centers on release', () => {
  const p = pad('rally');
  p.send('down', 100);
  p.send('move', 116);
  expect(p.wheel()).toBeGreaterThan(0);
  expect(p.wheel()).toBeLessThan(0.4);
  p.send('move', 200);
  expect(p.wheel()).toBe(1);
  p.send('move', 99);
  expect(p.wheel()).toBe(0);
  p.send('move', 12);
  expect(p.wheel()).toBe(-1);
  p.send('cancel');
  expect(p.wheel()).toBeUndefined();
});

test('a second finger anywhere acts while the first keeps steering', () => {
  for (const id of ['reef', 'climb', 'fuse', 'blocks'] as const) {
    const p = pad(id, games.find((g) => g.id === id)!.cabinet!.width);
    p.send('down', 100, 700);
    p.send('move', 150, 700);
    const steered = [p.drag.length, p.pulses.length];
    p.send('down', 300, 90, 2);
    expect(p.pulses.slice(steered[1])).toEqual(['a']); // serve, jump, plant or turn, on contact
    p.send('move', 20, 90, 2); // the acting finger never steers
    expect([p.drag.length, p.pulses.length]).toEqual([steered[0], steered[1] + 1]);
    p.send('up', 20, 90, 2);
    p.send('move', 200, 700);
    expect(p.drag.length + p.pulses.length).toBeGreaterThan(steered[0] + steered[1] + 1);
    p.send('up', 200, 700);
    expect(p.pulses.filter((key) => key === 'a')).toHaveLength(1);
    expect(p.captured.size).toBe(0);
  }
});

test('Coil boosts for as long as a second thumb rests and stops when it lifts, however it lifts', () => {
  for (const end of ['up', 'cancel', 'lostpointercapture']) {
    const p = pad('coil');
    p.send('down', 60, 80);
    p.send('move', 60, 40);
    p.send('down', 300, 80, 2);
    expect(p.keys()).toEqual(['a']);
    p.send('move', 100, 40);
    expect(p.pulses).toEqual(['up', 'right']); // still steering, still boosting
    expect(p.keys()).toEqual(['a']);
    p.send(end, 300, 80, 2);
    expect(p.keys()).toEqual([]);
  }
  const p = pad('coil');
  p.send('down', 60, 80);
  p.send('down', 300, 80, 2);
  p.session.running = false;
  p.clear();
  expect(p.keys()).toEqual([]);
  expect(p.captured.size).toBe(0);
});

test('thumbs take turns on a swipe game: the newest finger leads and an old one lifting changes nothing', () => {
  for (const id of ['runner', 'glow', 'brook'] as const) {
    const p = pad(id);
    p.send('down', 60, 200);
    p.send('move', 30, 200);
    p.send('down', 300, 200, 2);
    p.send('move', 90, 200);
    p.send('up', 90, 200);
    expect(p.pulses).toEqual(['left']);
    p.send('move', 300, 160, 2);
    p.send('up', 300, 160, 2);
    expect(p.pulses).toEqual(['left', 'up']);
  }
});

test('Brook hops ahead on a tap; a swipe hops its own way with no extra hop on release', () => {
  const p = pad('brook');
  p.send('down', 100, 700);
  p.send('up', 104, 702);
  expect(p.pulses).toEqual(['up']);
  p.send('down', 100, 700);
  p.send('move', 60, 700);
  p.send('up', 60, 700);
  expect(p.pulses).toEqual(['up', 'left']);
});

test('Star powers go to the area a tap began on, else to the nearest one; a drag from an area only flies', () => {
  const p = pad('star');
  for (const key of ['a', 'b'] as const) {
    // Capture moves the release onto the surface, so only the press knows its area.
    p.send('down', key === 'a' ? 300 : 20, 650, 1, 'touch', key);
    p.send('up', key === 'a' ? 300 : 20, 650);
  }
  expect(p.pulses).toEqual(['a', 'b']);
  p.send('down', 40, 300);
  p.send('up', 40, 300);
  p.send('down', 290, 300);
  p.send('up', 290, 300);
  expect(p.pulses).toEqual(['a', 'b', 'a', 'b']);
  p.send('down', 40, 650, 1, 'touch', 'a');
  p.send('move', 80, 650);
  p.send('up', 80, 650);
  expect(p.pulses).toHaveLength(4);
  expect(p.drag.reduce((sum, x) => sum + x)).toBe(60);
  p.send('down', 40, 300);
  p.wait(400);
  p.send('up', 40, 300);
  expect(p.pulses).toHaveLength(4); // a resting thumb is a grip, not a tap
  p.send('down', 40, 300);
  p.send('move', 60, 300);
  p.send('down', 300, 650, 2, 'touch', 'b');
  expect(p.pulses.slice(4)).toEqual(['b']); // steering and firing at once
});

test('classic Star fires under any finger, and spends a Pulse only from its area or a second finger', () => {
  const p = pad('star', 320, classic);
  p.send('down', 40, 300);
  p.send('up', 40, 300);
  expect(p.pulses).toEqual([]);
  p.send('down', 300, 650, 1, 'touch', 'b');
  expect(p.keys()).toEqual([]);
  p.send('up', 300, 650);
  expect(p.pulses).toEqual(['b']);
  p.send('down', 300, 650, 1, 'touch', 'b');
  p.send('move', 250, 650);
  expect(p.keys()).toEqual(['a']);
  p.send('up', 250, 650);
  expect(p.pulses).toEqual(['b']);
  p.send('down', 40, 300);
  p.send('down', 200, 300, 2);
  expect(p.pulses).toEqual(['b', 'b']);
  expect(p.keys()).toEqual(['a']);
});

test('Stack: a quick flick down drops without turning, a slow pull only lowers, a long press stores', () => {
  const flick = pad('blocks', 390);
  flick.send('down', 200, 500);
  flick.wait(60);
  flick.send('move', 204, 540);
  flick.wait(60);
  flick.send('up', 206, 590);
  expect(flick.pulses.at(-1)).toBe('b');
  expect(flick.pulses).not.toContain('a');
  const pull = pad('blocks', 390);
  pull.send('down', 200, 500);
  for (let y = 510; y <= 600; y += 10) {
    pull.wait(60);
    pull.send('move', 200, y);
  }
  pull.send('up', 200, 600);
  expect(new Set(pull.pulses)).toEqual(new Set(['down']));
  const across = pad('blocks', 390);
  across.send('down', 100, 500);
  across.send('move', 135, 500);
  across.send('up', 135, 580);
  expect(across.drag).toEqual([1]);
  expect(across.pulses).not.toContain('b'); // a sideways move that ends low is not a drop
  const press = pad('blocks', 390);
  press.send('down', 200, 500);
  expect(press.stows).toEqual([true]);
  press.wait(700);
  press.send('up', 200, 500);
  expect(press.stows).toEqual([true, false]);
  expect(press.pulses).toEqual([]); // holding to store must not also turn
});

test('Rally steers, drifts and fires with separate fingers; its own areas keep theirs', () => {
  const p = pad('rally');
  p.send('down', 60, 700);
  p.send('move', 100, 700);
  expect(p.wheel()).toBeGreaterThan(0);
  const item = p.send('down', 300, 650, 2, 'touch', 'b');
  expect(item.defaultPrevented).toBeFalse(); // its button handles the press itself
  p.send('up', 300, 650, 2, 'touch', 'b');
  p.send('down', 300, 300, 3); // a stray finger neither brakes nor spends a boost
  expect(p.keys()).toEqual(['right']);
  expect(p.pulses).toEqual([]);
  expect(p.wheel()).toBeGreaterThan(0);
  expect([...p.captured]).toEqual([1]);
});

test('Pause and every other control keep their own taps', () => {
  for (const id of sections.Arcade.filter((id) => id !== 'tansy' && id !== 'mudpie' && id !== 'rustwood' && id !== 'rumble' && id !== 'rush' && id !== 'thunderbell' && id !== 'overcrest')) { // these read thumbs on their own stage
    const p = pad(id);
    expect(p.send('down', 20, 20, 1, 'touch', 'pause').defaultPrevented).toBeFalse();
    p.send('up', 20, 20, 1, 'touch', 'pause');
    expect([p.captured.size, p.pulses.length, p.drag.length, p.keys().length]).toEqual([0, 0, 0, 0]);
  }
});

test('every coach line is short enough for a start cover and names a gesture, never a key', () => {
  for (const id of sections.Arcade) {
    const line = touchCoach(id);
    expect(line).toMatch(/swipe|drag|tap|thumb/i);
    expect(line.length).toBeLessThanOrEqual(60);
    expect(`${line} ${touchHint(id)}`).not.toMatch(/arrow|button|pad\b|click/i);
  }
});

test('Tall Water: a resting thumb reels; a moving one rows and pays line; a second thumb reels', () => {
  const p = pad('angler', 250); // half a CSS pixel to the unit
  p.send('down', 100, 100);
  p.send('move', 103, 104);
  expect(p.stows).toEqual([true]);
  p.send('move', 130, 104);
  expect(p.stows).toEqual([true, false]);
  expect(p.drag).toEqual([60]);
  p.send('move', 132, 144);
  expect(p.drag).toEqual([60]); // a cast does not drift the boat
  expect(p.sink).toEqual([80]);
  p.send('down', 20, 20, 2);
  expect(p.keys()).toEqual(['a']);
  p.send('up', 20, 20, 2);
  p.send('up', 132, 144);
  expect([p.keys(), p.pulses, p.stows.at(-1)]).toEqual([[], [], false]);
  p.send('down', 100, 100, 3, 'mouse');
  expect(p.captured.has(3)).toBeTrue();
});
