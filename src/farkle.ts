import { dicePlayer, diceTable, fit, piece, tableDie } from './dice';
import type { Context, Game } from './contract';
import { present, type Beat } from './farkle-pace';
export type FarkleState = {
  points: number[]; // one per chair
  turn: number;
  bank: number;
  remaining: number;
  dice: number[];
  bust: boolean;
  // Optional display history: earlier saves only recorded the number remaining.
  kept?: number[];
  rest?: number[];
  miss?: number[];
  lastPine?: { kind: 'bank' | 'bust'; amount: number };
  turns?: number; // playing alone: turns already taken, the score to beat
  did?: (number | null)[]; // three or four chairs: each chair's last bank, or minus its miss
};
function faces(v: unknown): v is number[] {
  return Array.isArray(v) && v.length <= 6 && v.every((n) => Number.isInteger(n) && n >= 1 && n <= 6);
}
type Choice = 'roll' | 'bank' | number[];
export function farklePoints(dice: number[]) {
  const counts = [1, 2, 3, 4, 5, 6].map((v) => dice.filter((d) => d === v).length);
  if (counts.every((n) => n === 1) || counts.filter((n) => n === 2).length === 3) return 1500;
  let total = 0;
  for (const [i, n] of counts.entries()) {
    if (n >= 3) total += (i === 0 ? 1000 : (i + 1) * 100) * 2 ** (n - 3);
    else if (i === 0) total += n * 100;
    else if (i === 4) total += n * 50;
    else if (n) return 0;
  }
  return total;
}
function options(dice: number[]) {
  const moves: { take: number[]; score: number }[] = [];
  for (let bits = 1; bits < 1 << dice.length; bits++) {
    const take = dice.map((_, i) => i).filter((i) => bits & (1 << i));
    const score = farklePoints(take.map((i) => dice[i]));
    if (score) moves.push({ take, score });
  }
  return moves.sort((a, b) => b.score - a.score);
}
const won = (s: FarkleState) => s.points.some((v) => v >= 5000);
const start = () => ({ dice: [] as number[], bank: 0, remaining: 6, bust: false });
// The table's history, carried through a turn and updated when one ends.
function history(s: FarkleState, got?: number) {
  const did = s.did?.slice();
  if (did && got !== undefined) did[s.turn] = got;
  return {
    ...(s.turns !== undefined && { turns: s.turns + Number(got !== undefined) }),
    ...(did && { did }),
  };
}
function validChairs(s: FarkleState, mode: string) {
  const n = Array.isArray(s.points) ? s.points.length : 0;
  return (
    (mode === 'solo' ? [1, 2, 3, 4] : [2, 3, 4]).includes(n) &&
    Number.isInteger(s.turn) && s.turn >= 0 && s.turn < n &&
    (n === 1 ? Number.isSafeInteger(s.turns) && s.turns! >= 0 : s.turns === undefined) &&
    (n > 2
      ? Array.isArray(s.did) && s.did.length === n &&
        s.did.every((v) => v === null || (Number.isSafeInteger(v) && v! % 50 === 0))
      : s.did === undefined)
  );
}
function validDisplay(s: FarkleState) {
  const { kept, rest, miss, remaining, dice, bust, bank } = s;
  if (miss !== undefined && !(bust && !bank && !dice.length && remaining === 6 &&
    faces(miss) && miss.length && !options(miss).length)) return false;
  if (rest !== undefined && !(!dice.length && !bust && bank && faces(rest) &&
    rest.length === (remaining === 6 ? 0 : remaining))) return false;
  // A legacy turn can have a shorter rack: never invent the missing faces.
  const capacity = remaining === 6 && !dice.length && bank ? 6 : 6 - remaining;
  return kept === undefined || (faces(kept) && kept.length <= capacity &&
    (!kept.length || (!bust && bank > 0 && !!farklePoints(kept))));
}
// The reducer has no mode argument. Decorate only the solo checkpoint, not
// a second player's moves. The recap is not a timer or a replay log.
export function rememberPine(before: FarkleState, after: FarkleState): FarkleState {
  if (after.points.length !== 2) return after; // larger tables show `did` instead
  if (before.turn === 1 && after.turn === 0) {
    const lastPine: FarkleState['lastPine'] = { kind: after.bust ? 'bust' : 'bank', amount: before.bank };
    const checkpoint = { ...after, lastPine };
    // Older imports may carry a stake above what Pine would ever risk.
    return validRecap(checkpoint) ? checkpoint : after;
  }
  if (!before.lastPine) return after;
  if (after.turn === 0) return { ...after, lastPine: before.lastPine };
  const { lastPine: _, ...clean } = after;
  return clean;
}
function validRecap(s: FarkleState) {
  const v = s.lastPine;
  if (v === undefined) return true;
  if (!v || typeof v !== 'object' || Object.keys(v).length !== 2 || s.turn !== 0 || s.points.length !== 2 ||
    !Number.isSafeInteger(v.amount) || v.amount < 0 || v.amount % 50 !== 0) return false;
  // Pine banks at 550 or more; a single six-die keep adds at most 8,000.
  return v.kind === 'bank' ? v.amount > 0 && v.amount <= 8500 && v.amount <= s.points[1] &&
    s.points[1] - v.amount < 5000 && !s.bust : v.kind === 'bust' && v.amount < 550 && s.points[1] < 5000;
}
export const farkle: Game<FarkleState, Choice> = {
  id: 'farkle',
  name: 'Farkle',
  modes: ['solo', 'together'],
  noUndo: true,
  minutes: '6–12 min',
  blurb: 'Set aside scoring dice, then bank or risk your turn for more.',
  pitch:
    'Roll six dice to collect points, keeping at least one scoring combination each time. Bank 5,000 first to win.',
  rules: [
    'Roll and tap scoring dice. Choose Keep to set them aside. Roll the rest or bank your turn total and pass. Score with all six and you can roll all six again.',
    'A lone 1 earns 100 and a 5 earns 50. Three ones score 1,000; other triples score 100 times the face value. Each extra matching die doubles that combination.',
    'A straight from 1 to 6 or three different pairs scores 1,500. Combinations must come from a single roll. Unscored dice cannot be kept.',
    'No scoring dice? That’s a Farkle: lose this turn’s points and pass. First to bank 5,000 wins immediately.',
    'Play against up to three computer rivals, or with two to four players on a shared screen. Turns go round in order. Play alone and your score is how few turns you need to reach 5,000.',
  ],
  seats: { solo: [2, 1, 3, 4], together: [2, 3, 4] },
  chairs: (s) => s.points.length,
  initial(mode, chairs) {
    const n = fit(chairs, mode === 'solo' ? [1, 2, 3, 4] : [2, 3, 4], 2);
    return { ...start(), points: Array(n).fill(0), turn: 0, ...(n === 1 && { turns: 0 }), ...(n > 2 && { did: Array(n).fill(null) }) };
  },
  turn: (s) => s.turn,
  valid(x, mode) {
    const s = x as FarkleState;
    return (
      !!s &&
      validChairs(s, mode) &&
      [...s.points, s.bank].every((n) => Number.isSafeInteger(n) && n >= 0 && n % 50 === 0) &&
      typeof s.bust === 'boolean' &&
      Number.isInteger(s.remaining) &&
      s.remaining > 0 &&
      s.remaining <= 6 &&
      faces(s.dice) &&
      (!s.dice.length || (s.dice.length === s.remaining && !!options(s.dice).length)) &&
      validDisplay(s) && (mode === 'solo' ? validRecap(s) : s.lastPine === undefined)
    );
  },
  result(s, m) {
    if (!won(s)) return null;
    const i = s.points.findIndex((v) => v >= 5000);
    if (s.points.length === 1) return `Done · ${fmt(s.points[0])} in ${s.turns} turn${s.turns === 1 ? '' : 's'}`;
    return `${dicePlayer(i, m)} ${!i && m === 'solo' ? 'win' : 'wins'} · ${s.points[i].toLocaleString('en-US')}`;
  },
  move(s, a) {
    if (won(s)) return s;
    const turn = (s.turn + 1) % s.points.length;
    if (!s.dice.length) {
      if (a === 'bank' && s.bank) {
        const points = s.points.slice();
        points[s.turn] += s.bank;
        return { ...start(), points, turn, ...history(s, s.bank) };
      }
      if (a !== 'roll') return s;
      const dice = Array.from({ length: s.remaining }, () => 1 + Math.floor(Math.random() * 6));
      const { points, bank, remaining } = s;
      return options(dice).length
        ? { points, bank, remaining, dice, turn: s.turn, bust: false, kept: remaining === 6 ? [] : s.kept ?? [], ...history(s) }
        : { ...start(), points, bust: true, turn, miss: dice, ...history(s, 0 - bank) };
    }
    if (
      !Array.isArray(a) ||
      !a.length ||
      new Set(a).size !== a.length ||
      !a.every((i) => Number.isInteger(i) && i >= 0 && i < s.dice.length)
    )
      return s;
    const take = a.map((i) => s.dice[i]);
    const score = farklePoints(take);
    if (!score) return s;
    const rest = s.dice.filter((_, i) => !a.includes(i));
    return { ...s, bank: s.bank + score, dice: [], remaining: rest.length || 6,
      kept: [...(s.kept ?? []), ...take], rest };
  },
  cpu(s) {
    const me = s.turn || 1;
    return s.dice.length
      ? options(s.dice)[0].take
      : s.bank && (s.points[me] + s.bank >= 5000 || s.remaining < 3 || s.bank >= 550)
        ? 'bank'
        : 'roll';
  },
  render: renderFarkle,
};

const fmt = (n: number) => n.toLocaleString('en-US');
// `pace` stretches a rival's beats; `fast` runs them out after Skip.
type Presentation = { audible: HTMLElement; summary?: string; pace?: number; fast?: boolean; pass(summary: string): void };
export function renderFarkle(root: HTMLElement, s: FarkleState, c: Context<Choice>, shell?: Presentation) {
  const selecting = !!s.dice.length;
  const chairs = s.points.length;
  const { wrap, field, actions, status, fresh, winner, loss, priorState } = diceTable(root, {
    game: 'fk', mode: c.mode, turn: s.turn, scores: s.points, stake: s.bank,
    rack: s.kept ?? [], bust: s.bust, rolling: !c.restored && (selecting || !!s.miss), state: s, did: s.did,
    goalText: chairs === 1 ? `Reach 5,000 · ${farkle.result(s, c.mode) ? `${s.turns} turns` : `Turn ${s.turns! + 1}`}` : undefined,
  });
  // The shell has a persistent live region. Keep the table's native status
  // when rendered on its own, but never announce the same phase twice.
  if (shell) status.removeAttribute('role');
  const showingLoss = loss !== undefined && !c.restored;
  const cpu = winner < 0 && !showingLoss && c.mode === 'solo' && s.turn > 0;
  const chair = showingLoss ? (s.turn + chairs - 1) % chairs : s.turn;
  const actor = dicePlayer(chair, c.mode);
  const rival = c.mode === 'solo' && chair > 0;
  const play = (finish: () => void) => present(
    wrap,
    rival ? beats.map(b => ({ ms: b.ms * (shell?.pace ?? 1), show: b.show })) : beats,
    finish,
    rival && !!shell?.fast,
  );
  // diceTable normally reveals a loss immediately. Keep the throwing seat
  // and its stake visible without disclosing the result during cast/read.
  const turnLabel = wrap.querySelector('.pdi-on .dt-turn');
  const stakeLabel = wrap.querySelector('.pdi-on .dt-note');
  if (showingLoss) {
    if (turnLabel) turnLabel.textContent = actor === 'You' ? 'Your turn' : 'To play';
    if (stakeLabel) stakeLabel.textContent = loss ? `${loss} at risk` : 'Kept dice';
  }
  const following = chairs === 1 ? `Turn ${s.turns! + 1}` : dicePlayer(s.turn, c.mode);
  const prompt = farkle.result(s, c.mode) ?? shell?.summary ?? (s.bust ? `Farkle! Next: ${following}`
    : selecting ? 'Select scoring dice'
    : !s.bank ? 'Roll to start'
    : s.points[s.turn] + s.bank >= 5000 ? 'Bank to win!'
    : s.remaining === 6 ? 'Hot dice! Roll all six or bank' : 'Roll again or bank');
  const values = selecting ? s.dice : showingLoss && s.miss ? s.miss : s.rest?.length ? s.rest : Array(s.remaining).fill(0);
  const lane = piece('div', 'fk-dice' + (s.rest?.length ? ' dt-rest' : ''));
  field.append(lane);
  const cast = fresh && !c.restored && (selecting || showingLoss);
  // Do not mark even a losing face until the read beat has finished.
  field.className = 'dt-field' + (cast ? ' dt-throw' : '');
  const picked: number[] = [];
  const locked = c.busy || cpu || winner >= 0 || showingLoss;
  const btn = document.createElement('button');
  btn.disabled = locked || selecting;
  const rolled = selecting || showingLoss;
  btn.textContent = rolled ? 'Keep dice' : `Roll ${s.remaining}`;
  if (!locked) btn.onclick = () => c.dispatch(selecting ? picked : 'roll');
  actions.append(btn);
  if (!rolled) {
    const bank = document.createElement('button');
    bank.textContent = s.bank ? `Bank ${s.bank}` : 'Bank';
    bank.disabled = btn.disabled || !s.bank;
    if (!bank.disabled) bank.onclick = () => c.dispatch('bank');
    actions.append(bank);
  }
  const buttons = values.map((value: number, i: number) => {
    const d = document.createElement('button');
    d.disabled = locked || !selecting || cast;
    d.append(tableDie(value));
    d.setAttribute('aria-label', `Die ${i + 1}: ${value || 'ready'}`);
    d.setAttribute('aria-pressed', 'false');
    if (selecting && !locked) d.onclick = () => {
      if (d.disabled) return;
      if (picked.includes(i)) picked.splice(picked.indexOf(i), 1);
      else picked.push(i);
      d.setAttribute('aria-pressed', String(picked.includes(i)));
      const n = farklePoints(picked.map((j) => s.dice[j]));
      btn.disabled = !n;
      btn.textContent = n ? `Keep ${n}` : 'Keep dice';
      announce(!picked.length ? prompt : n ? `${n} selected · ${s.bank + n} this turn` : 'Not a scoring combination');
    };
    lane.append(d);
    return d;
  });
  let recap = '';
  // Until the handoff, keep the recap that was visible before this roll.
  const lastPine = showingLoss ? (priorState as FarkleState | undefined)?.lastPine : s.lastPine;
  if (lastPine && c.mode === 'solo') {
    const { kind, amount } = lastPine;
    const action = kind === 'bank' ? `banked ${fmt(amount)}` : `Farkle! ${fmt(amount)} lost`;
    recap = `Pine last turn: ${action} · Score ${fmt(s.points[1])}`;
    wrap.append(piece('div', 'fk-last', recap));
  }
  // Three or four chairs show this in the strip; say it aloud too.
  if (s.did && c.mode === 'solo')
    recap = s.did.flatMap((n, i) => !i || n === null ? [] : [`${dicePlayer(i, c.mode)} ${n > 0 ? `banked ${fmt(n)}` : `lost ${fmt(-n)}`}`]).join('. ');
  wrap.append(piece('div', 'dt-guide', '1 = 100 · 5 = 50 · Triples × 100 · Three 1s = 1,000'));
  function announce(message: string, extra = '') {
    status.textContent = message;
    if (shell) shell.audible.textContent = extra ? `${message}. ${extra}` : message;
  }
  function phase(name: string, message: string) {
    wrap.dataset.phase = name;
    announce(message, name === 'ready' ? recap : '');
  }
  const beats: Beat[] = [];
  if (cast) beats.push({ ms: 540, show: () => phase('cast', actor === 'You' ? 'You roll…' : `${actor} rolls…`) });
  if (showingLoss || (cpu && selecting)) {
    beats.push({ ms: 1350, show() {
      field.className = 'dt-field';
      phase('read', `${actor} rolled ${values.join(', ')}`);
    } });
  }
  if (showingLoss) {
    const amount = loss ? `${fmt(loss)} lost` : 'No points lost';
    const message = `Farkle! · ${amount}`;
    const next = `Next: ${following}`;
    beats.push({ ms: 1600, show() {
      btn.textContent = 'Turn over';
      if (turnLabel) turnLabel.textContent = 'Turn over';
      if (stakeLabel) stakeLabel.textContent = amount;
      field.className = 'dt-field dt-miss';
      field.append(piece('div', 'fk-loss', message));
      phase('loss', `${actor}: ${message} · ${next}`);
    } });
    return play(() => shell?.pass(`${message}. ${next}`));
  }
  if (cpu) {
    const choice = farkle.cpu!(s);
    const total = s.points[s.turn] + s.bank;
    if (Array.isArray(choice)) {
      const faces = choice.map(i => s.dice[i]);
      const score = farklePoints(faces);
      beats.push({ ms: 1400, show() {
        choice.forEach(i => {
          buttons[i].className = 'dt-pick';
          buttons[i].setAttribute('aria-pressed', 'true');
        });
        phase('keep', `${actor} keeps ${faces.join(' + ')} for ${fmt(score)} · ${fmt(s.bank + score)} this turn`);
      } });
    } else if (choice === 'bank') {
      beats.push({ ms: 1500, show: () => phase('bank', `${actor} will bank ${fmt(s.bank)} · ${fmt(total)}${total >= 5000 ? ' to win!' : ' total'}`) });
    } else {
      const message = shell?.summary ?? (s.bank ? `${actor} risks ${fmt(s.bank)} · Rolls ${s.remaining} again` : `${actor} to roll`);
      beats.push({ ms: 1250, show: () => phase('roll', message) });
    }
    return play(() => c.dispatch(choice));
  }
  function ready() {
    field.className = 'dt-field';
    wrap.dataset.paused = 'false';
    phase('ready', prompt);
    if (selecting && !locked) buttons.forEach(d => d.disabled = false);
  }
  if (cast) return play(ready);
  ready();
}
