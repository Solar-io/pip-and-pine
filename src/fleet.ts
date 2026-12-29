import type { Game } from './contract';
import { afloat, berth, cells, clear, lengths, onChart, type Fleet, type FleetAction } from './fleet-chart';
import { renderFleet } from './fleet-view';

const boats = () => {
  const placed: number[][] = [];
  for (const size of lengths) {
    const choices = cells
      .flatMap((at) => [false, true].map((down) => berth(size, at, down)))
      .filter((squares): squares is number[] => !!squares && clear(placed, -1, squares));
    placed.push(choices[Math.floor(Math.random() * choices.length)]);
  }
  return placed;
};
const unique = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length <= 64 && v.every(onChart) && new Set(v).size === v.length;
const name = (i: number, m: string) => (m === 'solo' ? (i ? 'Computer' : 'You') : `Player ${i + 1}`);
export const fleet: Game<Fleet, FleetAction> = {
  id: 'fleet',
  name: 'Fleet Hunt',
  modes: ['solo', 'together'],
  privateHands: true,
  publicFinish: true, // the last chart shows shots and wrecks, never a ship that got away
  minutes: '8–15 min',
  blurb: 'Search the fog for five ships before your fleet goes under.',
  pitch:
    'Take turns calling coordinates to find the five ships hidden in the opposing bay. Sink them all before your opponent finds yours.',
  rules: [
    'Set up your fleet: drag a ship, or tap one and then tap where it should go. Tap it again, or use Turn, to swing it round. Randomize deals a new layout as often as you like. Lock the fleet when you are happy with it.',
    'Each side has a battleship of 4 squares, a cruiser and a submarine of 3, and a destroyer and a patrol boat of 2. Ships lie in straight lines. They may touch but cannot overlap. In shared play, both players set up privately before Player 1 fires.',
    'Choose an open square on the large chart to fire one shot. Rings on the water are a miss. Fire is a hit. When every square of a ship is hit, its wreck comes into view.',
    'Your own ships are on the smaller chart, with their damage. The computer uses only its previous shots to pick targets. In local play, pass the screen and reveal only when ready.',
    'Every shot passes the turn. Find all fourteen enemy ship squares to win.',
    'Keyboard: arrow keys move the chosen ship or the aim, R turns a ship, and Enter fires.',
  ],
  initial: (mode) => ({ setup: mode, fleets: [boats(), boats()], shots: [[], []], seat: 0 }),
  valid(x, mode) {
    const s = x as Fleet;
    if (
      !s ||
      ![0, 1].includes(s.seat) ||
      !Array.isArray(s.shots) ||
      s.shots.length !== 2 ||
      !s.shots.every(unique) ||
      !Array.isArray(s.fleets) ||
      s.fleets.length !== 2
    )
      return false;
    return (
      (s.setup === undefined
        ? s.shots[0].length - s.shots[1].length === s.seat
        : s.setup === mode && (!s.seat || mode === 'together') && s.shots.every((a) => !a.length)) &&
      s.fleets.every(
        (f) =>
          Array.isArray(f) &&
          f.length === 5 &&
          f.every(
            (b, i) =>
              unique(b) &&
              b.length === lengths[i] &&
              [false, true].some((down) => berth(b.length, b[0], down)?.every((v, k) => v === b[k])),
          ) &&
          unique(f.flat()),
      )
    );
  },
  turn: (s) => s.seat,
  result(s, m) {
    const winner = !afloat(s, 0) ? 1 : !afloat(s, 1) ? 0 : null;
    return winner === null
      ? null
      : `${name(winner, m)} ${m === 'solo' && !winner ? 'win' : 'wins'} at sea!`;
  },
  move(s, i) {
    // Older saves have no setup marker: never allow a mid-match reshuffle.
    if (s.setup) {
      if (i === 'randomize') {
        const fleets = s.fleets.slice();
        fleets[s.seat] = boats();
        return { ...s, fleets };
      }
      if (typeof i === 'object' && i) {
        const now = s.fleets[s.seat][i.ship];
        const squares = now && berth(now.length, i.at, i.down);
        if (!squares || squares.every((v, k) => v === now[k]) || !clear(s.fleets[s.seat], i.ship, squares)) return s;
        return { ...s, fleets: s.fleets.map((f, seat) => seat === s.seat ? f.map((b, n) => (n === i.ship ? squares : b)) : f) };
      }
      if (i !== 'ready') return s;
      if (s.setup === 'together' && s.seat === 0) return { ...s, seat: 1 };
      return { fleets: s.fleets, shots: s.shots, seat: 0 };
    }
    if (
      typeof i !== 'number' ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= 64 ||
      s.shots[s.seat].includes(i) ||
      !afloat(s, 0) ||
      !afloat(s, 1)
    )
      return s;
    const shots = s.shots.map((a) => a.slice());
    shots[s.seat].push(i);
    return { ...s, shots, seat: s.seat ? 0 : 1 };
  },
  cpu(s) {
    const fired = s.shots[1];
    const wounds = s.fleets[0]
      .filter((ship) => ship.some((i) => !fired.includes(i)))
      .flat()
      .filter((i) => fired.includes(i));
    const choices = cells.filter((i) => !fired.includes(i));
    const near = choices.filter((i) =>
      wounds.some((j) => Math.abs((i % 8) - (j % 8)) + Math.abs((i >> 3) - (j >> 3)) === 1),
    );
    const pool = near.length ? near : choices;
    return pool[Math.floor(Math.random() * pool.length)];
  },
  render: renderFleet,
};
