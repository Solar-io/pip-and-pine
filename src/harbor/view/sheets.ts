// The larger choices: trading, looking after your properties, raising cash, leaving.
import { el } from '../../journeys/table';
import { GROUPS, HOTEL } from '../board';
import type { Action, Engine, Offer, Seat, Side, State } from '../types';
import { homes, tick } from './art';
import { chip, swatch } from './papers';
import type { Act, Panel } from './table';
import { completes, count, family, heldBy, isYou, kin, listed, rentWords, sideWords, upper, usd, verb, wanted, wantsMore } from './words';

const holdings = (engine: Engine, s: State, seat: Seat) =>
  engine.spaces.flatMap((_, i) => (s.lots[i].owner === seat ? [i] : [])).sort((a, b) => order(engine, a) - order(engine, b));
// Colors first, in board order, then ferries and utilities.
const order = (engine: Engine, i: number) =>
  i + (engine.spaces[i].kind === 'ferry' ? 100 : engine.spaces[i].kind === 'utility' ? 200 : 0);

function row(engine: Engine, s: State, i: number, tail: HTMLElement[]) {
  const space = engine.spaces[i];
  const lot = s.lots[i];
  const item = el('li');
  item.style.setProperty('--set', swatch(engine, i));
  const words = el('span', 'hh-what');
  words.append(el('b', '', space.name));
  const all = family(engine.spaces, i).length;
  const mine = heldBy(s.lots, engine.spaces, i, lot.owner!);
  words.append(
    el(
      'small',
      '',
      (lot.mortgaged ? 'Mortgaged, no rent' : `Rent ${rentWords(engine, s, s.lots, i)}`) +
        (lot.houses ? '' : ` · ${mine === all ? 'all' : `${mine} of`} ${all} ${kin(space)}`),
    ),
  );
  item.append(words);
  if (lot.houses) {
    const up = el('span', 'hh-homes');
    up.setAttribute('role', 'img');
    up.setAttribute('aria-label', lot.houses === HOTEL ? 'Hotel' : count(lot.houses, 'house'));
    up.append(...homes(lot.houses));
    item.append(up);
  }
  item.append(...tail);
  return item;
}

function small(label: string, sum: string, key: string, run: () => void, quiet = false) {
  const b = el('button', quiet ? 'hh-quiet' : '', label);
  b.type = 'button';
  b.dataset.key = key;
  b.append(el('b', '', sum));
  b.onclick = run;
  return b;
}

type Change = Extract<Action, { space: number }>;

/** Build, sell, mortgage and pay off. During a debt it lists only what raises cash. */
export function properties(engine: Engine, s: State, change: (a: Change) => void, close: () => void): Panel {
  const may = engine.options(s);
  const debt = s.stage === 'debt' ? s.debts[0] : null;
  const list = el('ul', 'hh-rows');
  for (const i of holdings(engine, s, s.seat)) {
    const { houseCost, price, name } = engine.spaces[i];
    const lot = s.lots[i];
    const tail: HTMLElement[] = [];
    const add = (type: Change['type'], label: string, sum: string, quiet = false) => {
      const b = small(label, sum, `${type}${i}`, () => change({ type, space: i }), quiet);
      b.setAttribute('aria-label', `${label}, ${name}, ${sum}`);
      tail.push(b);
    };
    if (may.build.includes(i)) add('build', lot.houses === HOTEL - 1 ? 'Add hotel' : 'Add house', usd(houseCost!));
    if (may.lift.includes(i)) add('lift', 'Pay off', usd(Math.ceil((price! * 11) / 20)));
    if (may.sell.includes(i)) add('sell', lot.houses === HOTEL ? 'Sell hotel' : 'Sell house', `+${usd(houseCost! / 2)}`, !debt);
    if (may.mortgage.includes(i)) add('mortgage', 'Mortgage', `+${usd(price! / 2)}`, !debt);
    list.append(row(engine, s, i, tail));
  }
  if (debt) {
    const cash = s.players[s.seat].cash;
    const short = debt.amount - cash;
    const owed = debt.to === null ? 'the bank' : isYou(s, debt.to) ? 'you' : engine.name(s, debt.to);
    const broke = may.plain.includes('bankrupt');
    const meter = el('div', 'hh-meter');
    meter.setAttribute('role', 'img');
    meter.setAttribute('aria-label', `${usd(cash)} of ${usd(debt.amount)}`);
    const fill = el('i');
    fill.style.width = `${Math.round((cash / debt.amount) * 100)}%`;
    meter.append(fill);
    return {
      title: `${verb(engine.name(s, s.seat), 'owe')} ${owed} ${usd(debt.amount)}`,
      note: broke
        ? `Selling and mortgaging everything would not raise the missing ${usd(short)}.`
        : `${usd(cash)} in hand. Sell buildings or mortgage properties to raise ${usd(short)} more.`,
      body: [meter, list],
      close,
    };
  }
  // Say what is still in the way of building, once, rather than on every row.
  const mine = holdings(engine, s, s.seat);
  const sets = [...new Set(mine.flatMap((i) => engine.spaces[i].group ?? []))];
  const full = sets.filter((g) => {
    const at = mine.find((i) => engine.spaces[i].group === g)!;
    return heldBy(s.lots, engine.spaces, at, s.seat) === family(engine.spaces, at).length;
  });
  return {
    title: 'Properties',
    note: may.build.length
      ? 'Houses go up evenly across a color. Four houses, then a hotel.'
      : full.length
        ? `${upper(listed(full.map((g) => GROUPS[g])))}: ${engine.problem(s, { type: 'build', space: mine.find((i) => full.includes(engine.spaces[i].group ?? -1))! })}.`
        : 'Own every street of a color to build houses there.',
    body: [list],
    close,
  };
}

/** What another player holds. Tapping a player opens this. */
export function holdingsPanel(engine: Engine, s: State, seat: Seat, close: () => void, trade?: Act): Panel {
  const list = el('ul', 'hh-rows');
  const all = holdings(engine, s, seat);
  for (const i of all) list.append(row(engine, s, i, []));
  const { cash, passes } = s.players[seat];
  const facts = [`${usd(cash)} in cash`, `${usd(engine.worth(s, seat))} with everything counted`];
  if (passes.length) facts.push(count(passes.length, 'jail pass', 'jail passes'));
  return {
    title: engine.name(s, seat),
    note: `${facts.join(', ')}.${all.length ? '' : ' No properties yet.'}`,
    body: [list],
    acts: trade ? [trade] : [],
    close,
  };
}

// ---------- trading ----------

export interface Draft {
  to: Seat;
  give: Side;
  get: Side;
}
export const blank = (to: Seat): Draft => ({
  to,
  give: { lots: [], cash: 0, passes: 0 },
  get: { lots: [], cash: 0, passes: 0 },
});

/** What a computer rival would answer, asked of the rules without playing the offer. */
function mood(engine: Engine, s: State, offer: Offer): { yes: boolean; why?: string } {
  const asked = engine.act(s, { type: 'offer', offer }).state;
  if (engine.choose(asked).type === 'accept') return { yes: true };
  const said = engine.act(asked, { type: 'decline' }).events.find((e) => e.type === 'answer');
  return { yes: false, why: said?.type === 'answer' ? said.why : undefined };
}

export function trade(
  engine: Engine,
  s: State,
  draft: Draft,
  redraw: () => void,
  send: (offer: Offer) => void,
  close: () => void,
): Panel {
  const partners = engine.options(s).tradeWith;
  const me = s.actor;
  const offer: Offer = { from: me, to: draft.to, give: draft.give, get: draft.get };
  const them = engine.name(s, draft.to);
  const mine = engine.name(s, me);

  const tabs = el('div', 'hh-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Trade with');
  for (const seat of partners) {
    const b = el('button', `hh-own-${seat}`);
    b.type = 'button';
    b.dataset.key = `with${seat}`;
    b.setAttribute('aria-pressed', String(seat === draft.to));
    b.append(chip(engine, s, seat), engine.name(s, seat));
    b.onclick = () => {
      if (seat === draft.to) return;
      draft.to = seat;
      draft.get = blank(seat).get;
      redraw();
    };
    tabs.append(b);
  }

  const column = (side: Side, seat: Seat, title: string, key: string) => {
    const box = el('div');
    box.append(el('h3', '', title));
    const player = s.players[seat];
    const step = el('div', 'hh-step');
    const input = el('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.value = usd(side.cash);
    input.dataset.key = `${key}cash`;
    input.setAttribute('aria-label', `Cash, ${title}`);
    const take = (n: number) => (side.cash = Math.max(0, Math.min(player.cash, n)));
    const put = (n: number) => {
      take(n);
      redraw();
    };
    input.onfocus = () => input.select();
    input.oninput = () => take(Number(input.value.replace(/\D/g, '')) || 0);
    // Redraw a moment later, so a tap on another button is not lost under it.
    input.onchange = () => window.setTimeout(() => input.isConnected && redraw(), 250);
    const nudge = (by: number, sign: string, name: string) => {
      const b = el('button', '', sign);
      b.type = 'button';
      b.dataset.key = key + name;
      b.setAttribute('aria-label', `${name} cash, ${title}`);
      b.disabled = by < 0 ? side.cash === 0 : side.cash >= player.cash;
      // Land on round fifties, whatever was typed.
      b.onclick = () => put(by < 0 ? Math.ceil(side.cash / 50 - 1) * 50 : Math.floor(side.cash / 50 + 1) * 50);
      return b;
    };
    const label = el('label', '', 'Cash');
    label.append(input);
    step.append(nudge(-1, '−', 'Less'), label, nudge(1, '+', 'More'));
    box.append(step);

    const list = el('div', 'hh-pick');
    for (const i of holdings(engine, s, seat)) {
      const space = engine.spaces[i];
      const built = space.group !== undefined && family(engine.spaces, i).some((j) => s.lots[j].houses);
      const b = el('button');
      b.type = 'button';
      b.dataset.key = key + i;
      b.style.setProperty('--set', swatch(engine, i));
      b.setAttribute('aria-pressed', String(side.lots.includes(i)));
      b.disabled = built;
      const words = el('span', '', space.name);
      const all = family(engine.spaces, i).length;
      words.append(
        el(
          'small',
          '',
          built ? 'has buildings' : s.lots[i].mortgaged ? 'mortgaged' : `${heldBy(s.lots, engine.spaces, i, seat)} of ${all} · ${usd(space.price!)}`,
        ),
      );
      b.append(words, tick());
      b.onclick = () => {
        side.lots = side.lots.includes(i) ? side.lots.filter((j) => j !== i) : [...side.lots, i];
        redraw();
      };
      list.append(b);
    }
    if (!list.children.length) list.append(el('p', 'hh-nothing', 'No properties'));
    box.append(list);

    if (player.passes.length) {
      const b = el('button', 'hh-passpick', side.passes ? count(side.passes, 'jail pass', 'jail passes') : 'Add a jail pass');
      b.type = 'button';
      b.dataset.key = `${key}pass`;
      b.setAttribute('aria-pressed', String(side.passes > 0));
      b.onclick = () => {
        side.passes = (side.passes + 1) % (player.passes.length + 1);
        redraw();
      };
      box.append(b);
    }
    return box;
  };
  const swap = el('div', 'hh-swap');
  swap.append(
    column(draft.give, me, `${mine} give${mine === 'You' ? '' : 's'}`, 'give'),
    column(draft.get, draft.to, `${them} give${them === 'You' ? '' : 's'}`, 'get'),
  );

  const sum = el('div', 'hh-total');
  const wrong = engine.problem(s, { type: 'offer', offer });
  const empty = !draft.give.lots.length && !draft.get.lots.length && !draft.give.passes && !draft.get.passes;
  sum.append(
    el(
      'p',
      '',
      empty && !draft.give.cash && !draft.get.cash
        ? `Pick what each side gives. Tap a street or add cash.`
        : upper(`${sideWords(engine, draft.give)} for ${sideWords(engine, draft.get)}.`),
    ),
  );
  if (wrong && !empty) sum.append(el('p', 'hh-verdict', `${wrong}.`));
  if (!wrong) {
    for (const seat of [me, draft.to]) {
      const sets = completes(engine, s, offer, seat);
      if (sets.length)
        sum.append(el('p', '', `${engine.name(s, seat)} would own every ${listed(sets.map((g) => GROUPS[g]))} street.`));
    }
    if (s.mode === 'solo') {
      const { yes, why } = mood(engine, s, offer);
      const more = yes ? null : wanted(engine, s, offer);
      sum.append(
        el(
          'p',
          `hh-verdict ${yes ? 'hh-yes' : ''}`,
          yes
            ? `${them} would say yes.`
            : more
              ? wantsMore(them, more)
              : why === 'gives-set'
                ? `${them} would say no: it hands you a full color.`
                : why === 'needs-it'
                  ? `${them} would say no: that color matters to ${them}.`
                  : `${them} would say no, whatever cash you add.`,
        ),
      );
    }
  }
  return {
    title: 'Trade',
    body: [tabs, swap],
    foot: sum,
    acts: [
      {
        label: s.mode === 'solo' ? 'Offer this trade' : `Offer it to ${them}`,
        go: true,
        off: !!wrong,
        run: () => send(structuredClone(offer)),
      },
      { label: 'Cancel', run: close },
    ],
    close,
  };
}
