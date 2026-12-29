import type { Game, Mode } from './contract';
import { chairName, seatStrip } from './seats';
const roll = () => 1 + Math.floor(Math.random() * 6);
const face = (n: unknown) => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 6;
const pipPositions = ['', '4', '08', '048', '0268', '02468', '023568'];
export const die = (value: number) =>
  `<span class="pdi-die" role="img" aria-label="${value || 'Not rolled'}">${Array.from({ length: 9 }, (_, i) => `<i class="${pipPositions[value].includes(String(i)) ? 'pip' : ''}"></i>`).join('')}</span>`;
function board(root: HTMLElement, title: string, subtitle: string) {
  const wrap = document.createElement('section');
  wrap.className = 'pdi-table';
  wrap.innerHTML =
    '<div class="pdi-title"></div><div class="pdi-top"></div><div class="pdi-roll"></div><div role="status"></div><div class="pdi-actions"></div>';
  wrap.children[0].textContent = title;
  wrap.children[3].textContent = subtitle;
  root.replaceChildren(wrap);
  return {
    top: wrap.children[1],
    tray: wrap.children[2],
    actions: wrap.children[4],
    status: wrap.children[3],
  };
}
function button(label: string, fn?: () => void) {
  const b = document.createElement('button');
  b.textContent = label;
  b.disabled = !fn;
  if (fn) b.onclick = fn;
  return b;
}
// `did` (three or four chairs only): points each chair last banked, or minus what a miss cost.
type Pig = { scores: number[]; seat: number; round: number; last: number; trail?: number[]; did?: (number | null)[] };
export const dicePlayer = (i: number, m: string) => chairName(i, m as Mode);

/** The requested table size if this mode offers it, else the usual one. */
export const fit = (chairs: number | undefined, sizes: readonly number[], usual: number) =>
  chairs !== undefined && sizes.includes(chairs) ? chairs : usual;

/** Final result for any table size. Ties are said plainly. */
export function standings(scores: number[], mode: Mode, lowest = false, unit = '') {
  const best = lowest ? Math.min(...scores) : Math.max(...scores);
  const top = scores.flatMap((v, i) => (v === best ? [chairName(i, mode)] : []));
  if (top.length === scores.length) return `Tie · ${best} each`;
  if (top.length > 1) return `Tie: ${top.slice(0, -1).join(', ')} and ${top.at(-1)} · ${best} each`;
  return `${top[0]} ${top[0] === 'You' ? 'win' : 'wins'} · ${scores.join('–')}${unit}`;
}

export function piece(tag: string, cls: string, text?: string) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Only fixed artwork goes through the HTML parser. Scores, labels and pips use DOM nodes.
const cup = `<svg viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="#3d271e" stroke-width="2">
  <path fill="currentColor" d="M7 12h46l-5 36q-17 13-36 0z"/>
  <path fill="#36150c" opacity=".22" stroke="none" d="M7 12h12l3 41-10-5zM43 14l10-2-5 36-10 5z"/>
  <ellipse cx="30" cy="12" rx="23" ry="8" fill="#ffcf6b"/>
  <ellipse cx="30" cy="12" rx="18" ry="4.5" fill="#4b2619"/>
  <path stroke="#ffe198" stroke-width="3" d="M11 40q19 10 38 0"/>
  <path fill="#ffe09b" stroke="none" d="m30 24 6 8-6 8-6-8zM17 25l4 5-4 5-4-5zm26 0 4 5-4 5-4-5z"/>
</svg>`;
const piggy = `<svg viewBox="0 0 160 118" aria-hidden="true" fill="none" stroke="#58291f" stroke-width="3" stroke-linejoin="round">
  <path stroke="#ff9b69" stroke-width="4" stroke-linecap="round" d="M126 56c27 7 27-23 14-16s10 17 14-2"/>
  <path fill="#e56643" d="M53 81h65l-4 26H99l-7-15H73l-5 15H53z"/>
  <path fill="#ff9870" d="M18 51 32 36l-2-23q13 0 25 13c42-14 80 4 81 36q2 32-35 36l-3 12H82l-3-11H58l-5 11H37l-1-18Q13 81 18 51Z"/>
  <path fill="#ce553b" stroke="none" d="M35 20q9 2 16 11l-13 4Z"/>
  <path stroke="#ffd69c" stroke-linecap="round" stroke-width="5" d="M101 29q16 4 23 17"/>
  <path stroke-width="5" stroke-linecap="round" d="M65 29q12-3 26-2"/>
  <ellipse cx="17" cy="65" rx="12" ry="16" fill="#f36b56"/>
  <path stroke-linecap="round" d="M12 62v6m9-6v6"/>
  <circle cx="42" cy="52" r="4" fill="#412019"/><circle cx="44" cy="68" r="7" fill="#f16a4b" stroke="none"/>
  <circle cx="89" cy="64" r="26" fill="#ffda83" stroke="#ce542c"/>
</svg>`;
const pineStamp = `<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M20 2 9 16h6L6 26h8L5 34h13v4h4v-4h13l-9-8h8l-9-10h6Z"/><circle fill="#fff8e6" cx="20" cy="23" r="3.5"/></svg>`;

export function tableDie(value: number) {
  const cube = piece('span', 'pdi-die');
  cube.setAttribute('role', 'img');
  cube.setAttribute('aria-label', value ? String(value) : 'Ready');
  if (!value) cube.innerHTML = pineStamp;
  else for (const index of pipPositions[value]) {
    const pip = piece('i', 'pip');
    pip.style.gridArea = `${1 + Math.floor(+index / 3)} / ${1 + (+index % 3)}`;
    cube.append(pip);
  }
  return cube;
}

type Table = {
  game: 'fk' | 'pig';
  mode: 'solo' | 'together';
  turn: number;
  scores: number[];
  stake: number;
  rack: number[];
  bust: boolean;
  rolling: boolean;
  state: object;
  goalText?: string;
  did?: (number | null)[];
};
// The shell empties #table between moves but creates a new root on open/resume.
// Animation history belongs to that element, never to a save or a global timer.
const previous = new WeakMap<HTMLElement, Table>();
export function diceTable(root: HTMLElement, t: Table) {
  const last = previous.get(root);
  const prior = last?.game === t.game && last.state !== t.state ? last : undefined;
  previous.set(root, t);
  const isPig = t.game === 'pig';
  const goal = isPig ? 100 : 5000;
  const chairs = t.scores.length;
  const winner = t.scores.findIndex((n) => n >= goal);
  const from = t.bust ? (t.turn + chairs - 1) % chairs : t.turn;
  const loss = !isPig && t.bust && prior?.turn === from && winner < 0 ? prior.stake : undefined;
  const active = winner >= 0 ? winner : loss !== undefined ? from : t.turn;
  const wrap = piece('section', `pdi-table dt ${t.game}`);
  wrap.dataset.chairs = String(chairs);
  const field = piece('div', 'dt-field' + (prior && t.rolling ? ' dt-throw' : '') + (t.bust && (isPig || loss !== undefined) ? ' dt-miss' : ''));
  // Dice fly from the top of the cloth only when a rival throws.
  field.dataset.from = from ? '1' : '0';
  const goalLine = piece('div', 'dt-goal', t.goalText ?? `First to ${goal.toLocaleString('en-US')}`);
  const status = piece('div', 'dt-status');
  status.setAttribute('role', 'status');
  const actions = piece('div', 'pdi-actions');
  const passed = prior && prior.turn !== t.turn;
  function seat(i: number) {
    const on = active === i;
    const justPlayed = passed && prior.turn === i;
    const side = piece('div', 'dt-seat' + (on ? ' pdi-on' : '') + (winner === i ? ' dt-won' : ''));
    side.dataset.seat = String(i);
    const who = dicePlayer(i, t.mode);
    const crest = piece('span', 'dt-crest');
    crest.innerHTML = cup;
    const player = piece('div', 'dt-player', who);
    if (on) player.append(piece('span', 'dt-turn', winner === i ? 'Winner' : loss !== undefined ? 'Turn over' : who === 'You' ? 'Your turn' : 'To play'));
    const score = piece('div', 'dt-score');
    score.append(piece('strong', '', t.scores[i].toLocaleString('en-US')), piece('span', '', 'Banked'));
    const tray = piece('div', 'dt-tray');
    const label = isPig ? 'Recent rolls' : 'Kept dice';
    // A Farkle reroll of all six empties the rack, even on a losing throw.
    const rerolledAll = loss !== undefined && prior?.rack.length === 6;
    const rack = justPlayed && !rerolledAll ? prior.rack : i === t.turn && winner < 0 ? t.rack : [];
    const slots = piece('div', 'dt-slots');
    slots.setAttribute('role', 'group');
    slots.setAttribute('aria-label', `${who} · ${label}`);
    for (let j = 0; j < 6; j++) {
      const slot = piece('span', 'dt-slot');
      if (rack[j]) {
        const fresh = prior && !justPlayed && (isPig ? j === rack.length - 1 : j >= prior.rack.length);
        if (fresh) slot.className += ' dt-arrive';
        slot.append(tableDie(rack[j]));
      }
      slots.append(slot);
    }
    const note = justPlayed ? t.bust ? (prior.stake ? `Lost ${prior.stake}` : 'No score') : `+${prior.stake} banked`
      : on && !isPig && t.stake ? `${t.stake} at risk` : label;
    tray.append(slots, piece('span', 'dt-note', note));
    side.append(crest, player, tray, score);
    return side;
  }
  if (chairs === 2) wrap.append(seat(1), goalLine, field, seat(0), status, actions);
  else if (chairs === 1) wrap.append(goalLine, field, seat(0), status, actions);
  else {
    // Everyone in one row, and a full tray only for the chair that is playing.
    const strip = seatStrip(t.scores.map((score, i) => {
      const did = t.did?.[i];
      return {
        name: dicePlayer(i, t.mode),
        info: score.toLocaleString('en-US'),
        active: active === i,
        note: winner === i ? 'Winner' : active === i ? (dicePlayer(i, t.mode) === 'You' ? 'Your turn' : 'To play')
          : did == null ? '' : did > 0 ? `+${did} banked` : did ? `Lost ${-did}` : 'No score',
      };
    }));
    wrap.append(strip, goalLine, field, seat(active), status, actions);
  }
  root.replaceChildren(wrap);
  return { wrap, field, actions, status, fresh: !!prior, winner, loss, priorState: prior?.state };
}
function winner(s: Pig) {
  return s.scores.findIndex((n) => n >= 100);
}
// Pass the die on, noting what this chair got (negative: lost to a one).
function pass(s: Pig, got: number) {
  const did = s.did?.slice();
  if (did) did[s.seat] = got;
  return { seat: (s.seat + 1) % s.scores.length, round: 0, ...(did && { did }) };
}
export const pig: Game<Pig, 'roll' | 'hold'> = {
  id: 'pig',
  name: 'Pig',
  modes: ['solo', 'together'],
  minutes: '5–10 min',
  noUndo: true,
  blurb: 'Bank your points or risk another roll in a race to 100.',
  pitch:
    'Roll to build a score, then hold to keep it. Roll a one and lose the points you haven’t banked yet.',
  rules: [
    'Reach 100 banked points first. Play against one to three computer rivals, or two to four players on a shared screen. You or Player 1 starts, and turns go round in order.',
    'Roll as often as you like. A two through six adds to your running total for this turn.',
    'Hold to bank your running total and pass the die. A one ends your turn automatically and wipes out only your unbanked points.',
    'You must hold to win. Rolls can’t be undone.',
  ],
  seats: { solo: [2, 3, 4], together: [2, 3, 4] },
  chairs: (s) => s.scores.length,
  initial(_, chairs) {
    const n = fit(chairs, [2, 3, 4], 2);
    return { scores: Array(n).fill(0), seat: 0, round: 0, last: 0, ...(n > 2 && { did: Array(n).fill(null) }) };
  },
  valid(x) {
    const s = x as Pig;
    return (
      !!s &&
      Array.isArray(s.scores) &&
      [2, 3, 4].includes(s.scores.length) &&
      (s.scores.length === 2
        ? s.did === undefined
        : Array.isArray(s.did) && s.did.length === s.scores.length &&
          s.did.every((v) => v === null || Number.isSafeInteger(v))) &&
      s.scores.every((n) => Number.isSafeInteger(n) && n >= 0) &&
      s.scores.filter((n) => n >= 100).length <= 1 &&
      Number.isInteger(s.seat) && s.seat >= 0 && s.seat < s.scores.length &&
      Number.isSafeInteger(s.round) &&
      s.round >= 0 &&
      (s.last === 0 || face(s.last)) &&
      (s.round === 0 ? s.last <= 1 : s.last >= 2 && s.round >= s.last) &&
      (s.trail === undefined ||
        (Array.isArray(s.trail) && s.trail.length <= 6 && s.trail.at(-1) === s.last &&
          s.trail.every((v) => face(v) && v > 1) && sum(s.trail) <= s.round))
    );
  },
  turn: (s) => s.seat,
  result(s, m) {
    const i = winner(s);
    return i < 0 ? null : dicePlayer(i, m) + (m === 'solo' && !i ? ' win!' : ' wins!');
  },
  move(s, a) {
    if (winner(s) >= 0) return s;
    if (a === 'hold' && s.round) {
      const scores = s.scores.slice();
      scores[s.seat] += s.round;
      return { scores, last: 0, ...pass(s, s.round) };
    }
    if (a !== 'roll') return s;
    const last = roll();
    if (last === 1) return { scores: s.scores, last, ...pass(s, 0 - s.round) };
    const trail = s.trail ?? (s.round ? [s.last] : []);
    return { ...s, last, round: s.round + last, trail: [...trail.slice(-5), last] };
  },
  // Only the banked scores everyone can see: push on when another chair is close to 100.
  cpu(s) {
    const me = s.seat || 1;
    const lead = Math.max(...s.scores.filter((_, i) => i !== me));
    return s.scores[me] + s.round >= 100 || (s.round >= 20 && lead < 92) ? 'hold' : 'roll';
  },
  render(root, s, c) {
    const { field, status, actions } = diceTable(root, {
      game: 'pig', mode: c.mode, turn: s.seat, scores: s.scores, stake: s.round,
      rack: s.trail ?? (s.round ? [s.last] : []), bust: s.last === 1, rolling: !!s.last, state: s, did: s.did,
    });
    const n = s.scores.length;
    const name = dicePlayer(s.seat, c.mode);
    const result = pig.result(s, c.mode);
    const pot = piece('div', 'dt-piggy');
    pot.innerHTML = piggy;
    pot.append(piece('strong', '', `+${s.round}`), piece('span', '', 'This turn'));
    const lane = piece('div', 'dt-lane');
    lane.append(tableDie(s.last));
    field.append(lane, pot);
    const missed = n > 2 ? `${dicePlayer((s.seat + n - 1) % n, c.mode)} rolled` : 'Rolled';
    status.textContent = result ?? (s.last === 1 ? `${missed} a one! Turn passed.`
      : c.busy ? (s.round ? `${name} is deciding…` : `${name} to roll`)
      : !s.round ? 'Roll to start. A one ends your turn.'
      : s.round + s.scores[s.seat] >= 100 ? 'Hold to win!' : `Hold for ${s.round} or roll again`);
    const locked = c.busy || !!result;
    actions.append(
      button('Roll', locked ? undefined : () => c.dispatch('roll')),
      button('Hold', locked || !s.round ? undefined : () => c.dispatch('hold')),
    );
  },
};

// The last five fields exist only with rivals: each chair takes one turn at a fresh box.
type Box = {
  up: number[];
  dice: number[];
  one: boolean;
  seats?: number;
  turn?: number;
  scores?: number[]; // tiles left by the chairs already finished
  closed?: number[]; // tiles the chair at the box shut last
};
const box = () => ({ up: [1, 2, 3, 4, 5, 6, 7, 8, 9], dice: [] as number[], one: false });
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const possible = (up: number[], n: number): boolean =>
  !n || up.some((v, i) => v <= n && possible(up.slice(i + 1), n - v));
const available = (up: number[], one: boolean) => !one || up.every((v) => v <= 6);
function boxEnd(s: Box) {
  return !s.up.length
    ? 'You shut the box!'
    : s.dice.length && !possible(s.up, sum(s.dice))
      ? `No moves · ${sum(s.up)} points left`
      : null;
}
// Highest tiles first: keep the small, flexible numbers standing.
function bestShut(up: number[], n: number): number[] | undefined {
  if (!n) return [];
  for (let i = up.length - 1; i >= 0; i--) {
    if (up[i] > n) continue;
    const rest = bestShut(up.slice(0, i), n - up[i]);
    if (rest) return [...rest, up[i]];
  }
}
function validTable(s: Box) {
  if (s.seats === undefined) return s.turn === undefined && s.scores === undefined && s.closed === undefined;
  const { seats, turn, scores, closed } = s;
  return (
    [2, 3, 4].includes(seats) &&
    Number.isInteger(turn) && turn! >= 0 && turn! < seats &&
    Array.isArray(scores) && scores.length === turn &&
    scores.every((n) => Number.isInteger(n) && n >= 0 && n <= 45) &&
    (closed === undefined ||
      (Array.isArray(closed) && closed.length > 0 && new Set(closed).size === closed.length &&
        closed.every((n) => Number.isInteger(n) && n >= 1 && n <= 9 && !s.up.includes(n))))
  );
}
export const shut: Game<Box, 'roll' | 'one' | 'two' | 'next' | number[]> = {
  id: 'shut',
  name: 'Shut the Box',
  minutes: '2–5 min',
  modes: ['solo'],
  noUndo: true,
  blurb: 'Roll the dice and close numbered tiles that add up to the roll.',
  pitch:
    'Roll two dice and shut any combination of tiles that adds up to the total. Close all nine tiles to win.',
  rules: [
    'Roll two dice, then select one or more open tiles adding up to the target. For 8, try 8, 3 + 5, or 1 + 2 + 5.',
    'Tap a tile again to deselect it. Choose Close tiles when the total matches, then roll again. Closed numbers stay down.',
    'Once 7, 8 and 9 are closed, you can switch to one die before rolling. Rolls and closures are final.',
    'If no combination works, the numbers still open count against you. Lower is better. Close every tile for a perfect zero!',
    'Play alone, or add up to three computer rivals. Each player then takes one turn at a fresh box. The fewest points left wins, and equal best totals tie.',
  ],
  seats: { solo: [1, 2, 3, 4] },
  chairs: (s) => s.seats ?? 1,
  initial(_, chairs) {
    const seats = fit(chairs, [1, 2, 3, 4], 1);
    return seats > 1 ? { ...box(), seats, turn: 0, scores: [] } : box();
  },
  turn: (s) => (s.seats ? s.turn! : 0),
  result(s, m) {
    const end = boxEnd(s);
    if (!s.seats) return end;
    if (!end || s.turn! < s.seats - 1) return null;
    return standings([...s.scores!, sum(s.up)], m, true, ' left');
  },
  cpu(s) {
    if (boxEnd(s)) return 'next';
    if (s.dice.length) return bestShut(s.up, sum(s.dice))!;
    const single = available(s.up, true) && sum(s.up) <= 6;
    return single === s.one ? 'roll' : single ? 'one' : 'two';
  },
  valid(x) {
    const s = x as Box;
    return (
      !!s &&
      Array.isArray(s.up) &&
      s.up.length <= 9 &&
      s.up.every((n, i) => Number.isInteger(n) && n >= 1 && n <= 9 && (!i || s.up[i - 1] < n)) &&
      typeof s.one === 'boolean' &&
      available(s.up, s.one) &&
      validTable(s) &&
      Array.isArray(s.dice) &&
      (!s.dice.length || (s.up.length > 0 && s.dice.length === (s.one ? 1 : 2))) &&
      s.dice.every(face)
    );
  },
  move(s, a) {
    if (boxEnd(s)) {
      if (a !== 'next' || !s.seats || s.turn! >= s.seats - 1) return s;
      return { ...box(), seats: s.seats, turn: s.turn! + 1, scores: [...s.scores!, sum(s.up)] };
    }
    if (!s.dice.length) {
      const { closed: _, ...table } = s;
      if (a === 'roll') return { ...table, dice: s.one ? [roll()] : [roll(), roll()] };
      if ((a === 'one' || a === 'two') && (a === 'one') !== s.one && available(s.up, a === 'one'))
        return { ...s, one: a === 'one' };
      return s;
    }
    if (
      !Array.isArray(a) ||
      new Set(a).size !== a.length ||
      !a.every((i) => s.up.includes(i)) ||
      sum(a) !== sum(s.dice)
    )
      return s;
    const closed = s.seats ? { closed: a.slice().sort((x, y) => x - y) } : {};
    return { ...s, ...closed, up: s.up.filter((i) => !a.includes(i)), dice: [] };
  },
  render(root, s, c) {
    const target = sum(s.dice);
    const many = s.seats !== undefined;
    const end = boxEnd(s);
    const done = shut.result(s, c.mode) !== null;
    const name = chairName(shut.turn(s), c.mode);
    const shutLast = s.closed?.join(' + ');
    const stuck = !s.up.length ? `${name} shut the box!` : end;
    const { top, tray, actions, status } = board(
      root,
      many ? `${name} · ${sum(s.up)} left` : `${sum(s.up)} points left`,
      c.busy
        ? !many || done ? 'Round over'
          : end ? stuck! : target ? `${name} rolled ${target}` : shutLast ? `${name} shut ${shutLast}` : `${name} to roll`
        : target ? 'Pick tiles to match the dice' : 'Roll the dice',
    );
    if (many) {
      const strip = seatStrip(Array.from({ length: s.seats! }, (_, i) => {
        const at = i === s.turn;
        const score = i < s.turn! ? s.scores![i] : at ? sum(s.up) : undefined;
        return {
          name: chairName(i, c.mode),
          info: score === undefined ? '–' : `${score} left`,
          note: at ? (done ? 'Finished' : shutLast ? `Shut ${shutLast}` : 'At the box') : i < s.turn! ? 'Finished' : 'Waiting',
          active: at && !done,
        };
      }));
      top.before(strip);
    }
    top.classList.add('pdi-tiles');
    tray.innerHTML = (target ? s.dice : s.one ? [0] : [0, 0]).map(die).join('');
    const chosen: number[] = [];
    const close = button('Close tiles', () => c.dispatch(chosen));
    close.disabled = true;
    for (let n = 1; n <= 9; n++) {
      const up = s.up.includes(n);
      const b = button(
        up ? String(n) : '✓',
        !up || c.busy || !target || end
          ? undefined
          : () => {
              if (chosen.includes(n)) chosen.splice(chosen.indexOf(n), 1);
              else chosen.push(n);
              b.setAttribute('aria-pressed', String(chosen.includes(n)));
              close.disabled = sum(chosen) !== target;
              status.textContent = `Selected ${sum(chosen)} of ${target}`;
            },
      );
      b.setAttribute('aria-label', `Tile ${n}${up ? '' : ' closed'}`);
      if (up) b.setAttribute('aria-pressed', 'false');
      else b.classList.add('pdi-closed');
      top.append(b);
    }
    if (!c.busy && end) {
      if (many && !done) {
        status.textContent = stuck!;
        actions.append(button(`Next: ${chairName(s.turn! + 1, c.mode)}`, () => c.dispatch('next')));
      }
    } else if (!c.busy && target) {
      status.textContent = `Pick tiles totaling ${target}`;
      actions.append(close);
    } else if (!c.busy) {
      if (many && shutLast) status.textContent = `Shut ${shutLast}. Roll again`;
      if (available(s.up, true))
        actions.append(
          button(s.one ? 'Use two dice' : 'Use one die', () => c.dispatch(s.one ? 'two' : 'one')),
        );
      actions.append(button(s.one ? 'Roll one die' : 'Roll dice', () => c.dispatch('roll')));
    }
  },
};
export const dice: Game[] = [pig, shut];
