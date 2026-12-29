// Turning the list of legal moves into questions people can answer: which courier, how far, whom.
// Every move ends up as one labelled button; the board shows the same choices.
import type { Engine, Move, Seat, State, Step } from '../types';
import type { Pick, Table } from './table';
import { capital, effects, moveLabel, place, whose } from './words';

interface Question { say: string; note?: string }

export function choose(engine: Engine, state: State, table: Table, ask: (q: Question) => void, done: (move: Move) => void) {
  const moves = engine.options(state).moves;
  const card = state.card!;
  const first: Question = { say: state.mode === 'solo' ? `You drew ${article(card)}` : `${engine.name(state, state.seat)} drew ${article(card)}`, note: engine.cards[card].text };
  const extra = (step: Step, bumps: Move['bumps']) => effects(engine, state, step, bumps) || undefined;

  /** An ordinary move: one courier, one square. */
  function plain(move: Move): Pick {
    const [step] = move.steps;
    return {
      label: moveLabel(step),
      small: extra(step, move.bumps) ?? (step.how === 'out' ? 'to square 1' : undefined),
      aloud: aloud(moveLabel(step), extra(step, move.bumps)),
      seat: state.seat,
      pawn: step,
      steps: move.steps,
      hits: move.bumps,
      run: () => done(move),
    };
  }
  const splits = moves.filter((m) => m.steps.length > 1);
  const swaps = moves.filter((m) => m.swaps);
  const returns = moves.filter((m) => m.steps[0].how === 'return');
  const simple = moves.filter((m) => m.steps.length === 1 && !m.swaps && m.steps[0].how !== 'return');

  function start() {
    ask(first);
    const picks = simple.map(plain);
    if (returns.length) {
      ask({ ...first, note: 'Pick a rival to send home. One of yours takes that square.' });
      return table.ask(targets(returns, (m) => done(m[0]), (who) => `Send ${who} home`));
    }
    if (swaps.length) {
      const name = (who: string) => `Swap with ${who}`;
      const some = targets(swaps, trade, name, true);
      if (picks.length + some.length <= 4) picks.push(...some);
      else picks.push({ label: 'Swap with a rival', small: 'Trade places on the trail', run: () => whom(targets(swaps, trade, name)) });
    }
    if (splits.length) picks.push({ label: 'Split the 7', small: 'between two couriers', run: splitFirst });
    table.ask(picks);
  }

  // ---------- naming a rival ----------
  /** One button for each rival that can be picked. `full` spells out the deed when the question has not. */
  function targets(from: Move[], run: (moves: Move[]) => void, deed: (who: string) => string, full = false): Pick[] {
    const byRival = new Map<string, Move[]>();
    for (const m of from) {
      const hit = m.swaps ?? m.bumps[0];
      const key = `${hit.seat}.${hit.pawn}`;
      byRival.set(key, [...(byRival.get(key) ?? []), m]);
    }
    return [...byRival.values()]
      .sort((a, b) => b[0].steps[0].to - a[0].steps[0].to) // the furthest up the mountain first
      .map((list) => {
        const { seat, pawn } = list[0].swaps ?? list[0].bumps[0];
        const [step] = list[0].steps;
        const who = whose(engine, state, seat);
        const only = list.length === 1;
        const trades = list[0].swaps && only ? `your ${step.from} for their ${step.to}` : undefined;
        return {
          label: full ? deed(who) : `${capital(who)} on ${step.to}`,
          small: trades ?? (full ? `on square ${step.to}` : undefined),
          aloud: `${deed(who)}, on square ${step.to}`,
          seat,
          pawn: { seat, pawn },
          hits: [{ seat, pawn }],
          steps: only ? list[0].steps : undefined,
          run: () => run(list),
        };
      });
  }
  function whom(picks: Pick[]) {
    ask({ say: 'Swap with which rival?', note: 'You take their square and they take yours.' });
    table.ask(picks, start);
  }
  function trade(list: Move[]) {
    if (list.length === 1) return done(list[0]);
    const rival = list[0].swaps!;
    ask({ say: 'Which of yours trades places?', note: `It goes to square ${rival.from}.` });
    table.ask(
      list.map((move) => {
        const [step] = move.steps;
        return {
          label: `The one on ${step.from}`,
          small: `goes to ${step.to}`,
          aloud: `Swap the courier on ${step.from} with the one on ${step.to}`,
          seat: state.seat,
          pawn: step,
          steps: move.steps,
          hits: [rival],
          run: () => done(move),
        };
      }),
      start,
    );
  }

  // ---------- splitting a 7 ----------
  function splitFirst() {
    const movers = [...new Set(splits.map((m) => m.steps[0].pawn))];
    // Nothing to go back to when the split was the only choice: it would only be taken again.
    if (movers.length === 1) return splitSteps(movers[0], simple.length + swaps.length + returns.length ? start : undefined);
    ask({ say: 'Which courier goes first?', note: 'Then choose how many steps it takes. Another courier takes the rest.' });
    table.ask(
      movers.map((pawn) => {
        const step = splits.find((m) => m.steps[0].pawn === pawn)!.steps[0];
        return { label: `The one on ${step.from}`, seat: state.seat, pawn: step, run: () => splitSteps(pawn, splitFirst) };
      }),
      start,
    );
  }
  function splitSteps(pawn: number, back?: () => void) {
    // Past the summit every longer walk ends the same way, so offer each square once.
    const ways = new Map<number, Move[]>();
    for (const m of splits) if (m.steps[0].pawn === pawn) ways.set(m.steps[0].via, [...(ways.get(m.steps[0].via) ?? []), m]);
    const from = splits.find((m) => m.steps[0].pawn === pawn)!.steps[0].from;
    ask({ say: `How far from ${from}?`, note: 'Another courier takes the rest of the 7.' });
    table.ask(
      [...ways.values()].map((list) => {
        const [step] = list[0].steps;
        const n = step.via - from;
        const early = list[0].bumps.filter((b) => b.at === step.to);
        return {
          label: `${n} ${n === 1 ? 'step' : 'steps'}, to ${place(step.via)}`,
          small: extra(step, early),
          steps: [step],
          hits: early,
          run: () => splitRest(list, () => splitSteps(pawn, back)),
        };
      }),
      back,
    );
  }
  function splitRest(list: Move[], back: () => void) {
    const seen = new Set<string>();
    const rest = list.filter((m) => {
      const key = `${m.steps[1].pawn}.${m.steps[1].via}`;
      return !seen.has(key) && !!seen.add(key);
    });
    const [step] = list[0].steps;
    ask({ say: rest.length === 1 ? 'The other courier takes the rest' : 'Which courier takes the rest?', note: `First, ${step.from} to ${place(step.to)}. Then:` });
    table.ask(
      rest.map((move) => {
        const second = move.steps[1];
        const late = move.bumps.filter((b) => b.at === second.to);
        return {
          label: moveLabel(second),
          small: extra(second, late),
          aloud: aloud(moveLabel(second), extra(second, late)),
          seat: state.seat as Seat,
          pawn: second,
          steps: move.steps,
          hits: move.bumps,
          run: () => done(move),
        };
      }),
      back,
    );
  }
  start();
}

const article = (card: string) => (card === 'return' ? 'Return to Sender' : `${card === '8' || card === '11' ? 'an' : 'a'} ${card}`);
const aloud = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('. ');
