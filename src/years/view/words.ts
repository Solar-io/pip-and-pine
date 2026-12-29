// What the panel says. No DOM here, so every sentence can be tested against real matches.
// Sentences are in the past tense, so "You" and a rival's name read the same way.
import { GIFT, NOTE, NOTE_DUE } from '../board';
import { cardStory } from '../cards';
import { borrowing } from '../say';
import type { Effect, Engine, Event, Seat, Shown, Space, State } from '../types';
import { lookOf, KINDS } from './road';

export const usd = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US');
const listed = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const PLACES = ['', '1st', '2nd', '3rd', '4th'];
/** "a Baker", "an Engineer" */
const some = (word: string) => `${/^[AEIOU]/.test(word) ? 'an' : 'a'} ${word}`;
export const isYou = (s: State, seat: Seat) => s.mode === 'solo' && seat === 0;
const whom = (who: string) => (who === 'You' ? 'you' : who);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const has = (who: string) => (who === 'You' ? 'You have' : `${who} has`);
const owns = (who: string) => (who === 'You' ? 'Your' : `${who}’s`);

/** Where this game differs from the one people already know. For setup and How to play. */
export const departures = [
  'Loans are automatic, and are settled at the end.',
  'Keepsakes stay closed until everyone has retired.',
  'Everyone retires to the same place. Getting there early pays a bonus.',
  'There is no insurance and no stock to buy.',
];

/** Milliseconds at Normal speed. Harbor's one speed setting stretches or shortens them all. */
export const PACE = {
  intro: 900, camera: 800, wheel: 1700, number: 650, space: 340, passing: 500, land: 250, money: 700,
  rival: 1500, shared: 1100, yours: 700, open: 2800, big: 1700, chest: 900, toast: 1700,
};

/** What someone did there, for the spaces that are not a stop. */
const DID: Record<string, string> = {
  'You win a scholarship': 'won a scholarship',
  'You meet your best friend': 'met a best friend',
  Textbooks: 'bought textbooks',
  'Summer job at the cider press': 'worked at the cider press',
  'Your room floods': 'had a flooded room',
  'You join the marching band': 'joined the marching band',
  'A very late library book': 'returned a very late library book',
  'Your robot wins the science fair': 'won the science fair with a robot',
  'First-week bonus': 'earned a first-week bonus',
  'Work boots': 'bought work boots',
  'You paint your first wagon': 'painted a first wagon',
  'You open the shop early': 'opened the shop early',
  'You drop the cash box in the river': 'dropped the cash box in the river',
  'You order a cake': 'ordered a cake',
  'You swim in the lake at midnight': 'swam in the lake at midnight',
  'Your wagon gets a ticket': 'got a wagon ticket',
  'You sell your old bicycle': 'sold an old bicycle',
  'You need a band for the dance': 'hired a band for the dance',
  'Honeymoon by the sea': 'had a honeymoon by the sea',
  'You mail 200 thank-you notes': 'mailed 200 thank-you notes',
  'You fix the big machine': 'fixed the big machine',
  'The dog eats a sock': 'took the dog in about a sock',
  'First picnic as a family': 'had a first family picnic',
  'Shelves for every wall': 'ordered shelves for every wall',
  'Bumper crop of peaches': 'sold a bumper crop of peaches',
  'You build a treehouse together': 'built a treehouse with the family',
  'Prize for best scarecrow': 'won the prize for best scarecrow',
  'The school play': 'went to the school play',
  'Camping in the rain': 'camped in the rain',
  'Lamp oil and notebooks': 'bought lamp oil and notebooks',
  'Top of the class': 'came top of the class',
  'You sleep through the exam': 'slept through the exam',
  'You finish what you started': 'finished night school',
  'You tutor the mayor': 'tutored the mayor',
  'Your invention sells': 'sold an invention',
  'Piano lessons': 'took piano lessons',
  'A bridge to your island': 'ordered a bridge to an island',
  'Leaf fights in the yard': 'had leaf fights in the yard',
  'Honey for the whole winter': 'bought honey for the whole winter',
  'You are named best in the valley': 'was named best in the valley',
  'You win the pie auction': 'won the pie auction',
  'You break an arm in the corn maze': 'broke an arm in the corn maze',
  'The family reunion': 'went to the family reunion',
  'You sell knitted hats': 'sold knitted hats',
  'Skating on the pond': 'went skating on the pond',
  'A quiet, tidy winter': 'had a quiet, tidy winter',
  'You find a buyer for the old barn': 'sold the old barn',
  'Cocoa with the neighbors': 'had cocoa with the neighbors',
  'You strike silver': 'struck silver',
  'An avalanche takes the wagon': 'lost a load to an avalanche',
  'A bear eats everything': 'met a bear that ate everything',
  'You rescue a lost prince': 'rescued a lost prince',
  'You wager against the wind': 'wagered against the wind',
  'You name a star': 'named a star',
  'Grandchildren in the snow': 'played in the snow with the grandchildren',
  'Presents for everyone': 'bought presents for everyone',
  'Your memoirs sell': 'sold some memoirs',
  'The whole town waves': 'waved to the whole town',
};
const STOPS = { road: 'reached a fork in the road', graduation: 'graduated', wedding: 'got married', house: 'went house hunting', retire: 'reached the lodge' };
/** "Marlowe won the pie auction" */
function did(who: string, space: Space): string {
  if (space.stop) return `${who} ${STOPS[space.stop]}`;
  if (space.kind === 'payday') return `${who} stopped on Payday`;
  if (space.kind === 'card') return `${who} stopped at the mailbox`;
  if (space.kind === 'tax') return `${who} stopped at the tax office`;
  if (space.kind === 'baby') return `${who} had ${space.babies === 2 ? 'twins' : 'a baby'}`;
  const what = DID[space.label] ?? `stopped at “${space.label}”`;
  return `${who} ${who.toLowerCase() === 'you' ? what.replace(/^was /, 'were ') : what}`;
}
/** Every line the rules log about landing, told as what happened there. */
function retell(engine: Engine, line: string): string {
  const at = line.indexOf(' stopped at ');
  const space = at < 0 ? undefined : engine.spaces.find((s) => s.label === line.slice(at + 12));
  return space ? did(line.slice(0, at), space) : line;
}
/** What a keepsake remembers: "The day Finch swam in the lake at midnight" */
export function memory(who: string, space: Space): string {
  if (space.kind === 'card') return 'An old photograph';
  if (space.kind === 'baby') return 'The day the wagon was full';
  return `The day ${did(whom(who), space)}`;
}
/** The match log, newest first, in fewer lines: what happened and what it cost belong together. */
export function digest(engine: Engine, log: readonly string[]): string[] {
  const lines: string[] = [];
  let open = ''; // who just stopped somewhere, while the next line may finish the sentence
  // Lines alike for several players, being gathered into the last one.
  let group = null as { key: string; names: string[]; loans: string[] } | null;
  for (let i = log.length - 1; i >= 0; i--) {
    const line = log[i];
    const last = lines.length ? lines[lines.length - 1] : '';
    const who = line.split(' ')[0];
    const what = line.slice(who.length + 1);
    const text = retell(engine, line);
    const found = what.match(/^opened “(.*)”: (\S+)$/);
    if (found) {
      const space = engine.spaces.find((s) => s.label === found[1]);
      lines.push(`${who} opened a keepsake: ${found[2]}. ${space ? memory(who, space) : found[1]}`);
      open = '';
      group = null;
      continue;
    }
    if (/^(spun \d+( for the house sale)?|sold the house)$/.test(what)) continue;
    const alike = what.match(/^(?:paid (.+) (\$[\d,]+) as a wedding gift|started with (\$[\d,]+))(?: \((took .+)\))?$/);
    if (alike) {
      const [, to, gift, start, loan] = alike;
      const key = start ? `started ${start}` : `${to} ${gift}`;
      if (group?.key === key) lines.pop();
      else group = { key, names: [], loans: [] };
      const many = group.names.push(group.names.length ? whom(who) : who) > 1;
      if (loan) group.loans.push(`${whom(who)} ${loan}`);
      const said = start
        ? `${listed(group.names)} ${many ? 'each ' : ''}started with ${start}`
        : `${listed(group.names)} ${many ? 'each ' : ''}paid ${to} ${gift} as a wedding gift`;
      lines.push(group.loans.length ? `${said} (${group.loans.join(', ')})` : said);
      open = '';
      continue;
    }
    group = null;
    // The stop before it is already told as the wedding.
    if (what === 'got married' && last === did(who, engine.spaces.find((s) => s.stop === 'wedding')!)) continue;
    const [, plain, loan = ''] = what.match(/^(.*?)( \(took .+\))?$/)!;
    if (text !== line) {
      // Paydays and cards have a line of their own.
      open = / stopped (on Payday|at the mailbox)$/.test(text) ? '' : who;
      if (open) lines.push(text);
    } else if (open === who && /^(collected|paid|got a raise|took a|retired)/.test(plain) && !/ for a house$/.test(plain)) {
      const more = plain.replace(/ for (?!getting).*/, '') + loan;
      lines[lines.length - 1] = `${last.replace(/ and retired$/, ', retired')} and ${more}`;
      if (!/^retired/.test(plain)) open = '';
    } else {
      open = '';
      if (/^now (have|has) \d/.test(what) && last.startsWith(`${who} had `)) continue;
      const price = what.startsWith('bought the ') && last.startsWith(`${who} paid `) && last.match(/(\$[\d,]+) for a house( \(took .+\))?$/);
      if (price) {
        lines[lines.length - 1] = `${line} for ${price[1]}${price[2] ?? ''}`;
        // The stop before it says no more than this does.
        if (lines[lines.length - 2] === did(who, engine.spaces.find((s) => s.stop === 'house')!)) lines.splice(-2, 1);
        continue;
      }
      // An opened keepsake already said the sum.
      if (/^collected .* for a keepsake$/.test(what) && last.startsWith(`${who} opened `)) continue;
      lines.push(line.replace(/ collected (\$[\d,]+) for the house$/, ' sold the house for $1'));
    }
  }
  return lines.reverse();
}

const PLACE = { road: 'the signpost', graduation: 'graduation', wedding: 'the wedding', house: 'house hunting', retire: 'the lodge' };
const TOWARD = {
  payday: 'Payday', gain: 'good news', pay: 'a bill', fee: 'a shop', tax: 'taxes', raise: 'a raise', baby: 'a new baby',
  card: 'the mailbox', keepsake: 'a keepsake', stop: 'a stop',
};
/** In a sentence: "Rolling 4 spaces, to the mailbox." */
const placeOf = (space: Space) => (space.stop ? PLACE[space.stop] : TOWARD[space.kind]);
export const rolling = (left: number, space: Space) => `Rolling ${count(left, 'more space')}, to ${placeOf(space)}.`;

/** What a space is and does, for someone looking around. */
export function describe(engine: Engine, s: State, board: Shown, id: number): { name: string; does: string } {
  const space = engine.spaces[id];
  const look = lookOf(space, id);
  let does = KINDS[look].does;
  if (space.kind === 'gain') does = `Collect ${usd(space.amount!)}.`;
  else if (space.kind === 'pay') does = `Pay ${usd(space.amount!)}.`;
  else if (space.kind === 'keepsake') does = 'Take a keepsake. It stays closed until the end.';
  else if (space.kind === 'baby' && space.babies === 2) does = 'Two children climb aboard.';
  else if (space.kind === 'fee') {
    const career = engine.careers[space.career!].name;
    const owner = board.career.indexOf(space.career!);
    const sum = usd(space.amount!);
    if (owner < 0) does = `Pay the ${career} ${sum}. Nobody has that career, so it goes to the bank.`;
    else if (isYou(s, owner as Seat)) does = `Others pay you ${sum}, because you are the ${career}.`;
    else does = `Pay ${engine.name(s, owner as Seat)}, the ${career}, ${sum}.`;
  } else if (space.stop === 'retire') does = 'The end of the road. The first three home collect a bonus.';
  else if (space.stop) does = 'Everyone stops here, then spins again.';
  if (id === 0) does = 'Every wagon sets off from here.';
  return { name: space.label.replace(/: .*/, ''), does };
}
/** Who is in a wagon and what they own. */
export function aboard(engine: Engine, s: State, board: Shown, seat: Seat): { name: string; does: string } {
  const who = engine.name(s, seat);
  const job = board.career[seat];
  const house = board.house[seat];
  const held = [
    job === null ? '' : `${engine.careers[job].name}, ${usd(pay(engine, board, seat))} pay`,
    [board.spouse[seat] ? 'married' : '', board.children[seat] ? count(board.children[seat], 'child', 'children') : ''].filter(Boolean).join(', '),
    house === null ? '' : engine.houses[house].name,
    [
      board.keepsakes[seat].length ? count(board.keepsakes[seat].length, 'keepsake') : '',
      board.loans[seat] ? `${count(board.loans[seat], 'loan')} to settle` : '',
    ].filter(Boolean).join(', '),
    board.place[seat] ? `${PLACES[board.place[seat]]} to retire` : '',
  ].filter(Boolean).map((part) => part[0].toUpperCase() + part.slice(1));
  return { name: `${owns(who)} wagon`, does: held.length ? `${held.join('. ')}.` : 'Just the driver so far.' };
}
/** The next payday, from the board as drawn. */
export function pay(engine: Engine, board: Shown, seat: Seat) {
  const job = board.career[seat];
  return job === null ? 0 : engine.careers[job].pay + engine.careers[job].raise * board.raises[seat];
}

/** The road ahead of a wagon, up to `most` spaces, ending at the first stop. */
export function ahead(engine: Engine, at: number, way: number | null, most = 10): number[] {
  const path: number[] = [];
  for (let id = way ?? engine.spaces[at].next[0]; id !== undefined && path.length < most; id = engine.spaces[id].next[0]) {
    path.push(id);
    if (engine.spaces[id].kind === 'stop') break;
  }
  return path;
}
export function nextStop(engine: Engine, at: number, way: number | null): string {
  const path = ahead(engine, at, way, 200);
  if (!path.length) return '';
  const place = placeOf(engine.spaces[path[path.length - 1]]);
  return `Next stop: ${place}, ${count(path.length, 'space')} on.`;
}

/** Where a spin ends: the last space of the moves that follow it, and how many spaces that is. */
export function journey(events: readonly Event[], i: number): { to: number; spaces: number } | null {
  let to = -1;
  let spaces = 0;
  for (const e of events.slice(i)) {
    if (e.type === 'move') {
      to = e.path[e.path.length - 1];
      spaces += e.path.length;
    } else if (e.type === 'land' || e.type === 'turn') break;
  }
  return spaces ? { to, spaces } : null;
}
/** A mailbox card in two parts: what happened, and what it does to you. */
export function split(engine: Engine, card: number): { story: string; order: string } {
  const { text, effect } = engine.cards[card];
  const story = cardStory(card);
  return { story, order: effect.do === 'duel' ? `The higher spin wins ${usd(effect.amount)}` : text.slice(story.length + 1) };
}

/**
 * How many events play as one moment. Every guest's gift, everyone's children and every settled
 * loan are told together; a sale goes with its money and a chest with what was in it.
 */
export function together(events: readonly Event[], i: number): number {
  const e = events[i];
  if (e.type === 'open') return events[i + 1]?.type === 'cash' ? 2 : 1;
  if (e.type === 'spin' && e.use === 'duel') return events[i + 1]?.type === 'spin' ? 2 : 1;
  if (e.type !== 'cash' && e.type !== 'loan') return 1;
  let end = i;
  while (events[end]?.type === 'loan') end++;
  const first = events[end];
  if (first?.type !== 'cash') return 1;
  if (first.why === 'home') return end - i + (events[end + 1]?.type === 'house' ? 2 : 1);
  if (!['start', 'wedding', 'card', 'children', 'loans'].includes(first.why)) return end - i + 1;
  let sums = 0;
  for (end = i; ; end++) {
    const x = events[end];
    if (x?.type === 'cash' && x.why === first.why) sums++;
    else if (x?.type !== 'loan' && !(x?.type === 'settle' && first.why === 'loans')) break;
  }
  if (sums > 1 || first.why === 'loans') return end - i;
  while (events[i]?.type === 'loan') i++, sums++;
  return sums; // the loans and the one payment
}

export interface Telling {
  who: Seat;
  say: string;
  note?: string;
  hold: number; // how long to leave it up, at Normal speed
  aloud?: string; // what the picture shows, for the live region
}
const guestsOf = (s: State, host: Seat) => s.players.map((_, i) => ((host + i) % s.players.length) as Seat).slice(1);
/** What the wheel is about to decide, said while it turns. */
export function foretell(engine: Engine, s: State, board: Shown, seat: Seat, use: 'move' | 'gifts' | 'home'): string {
  const who = engine.name(s, seat);
  if (use === 'move') return `The number is how many spaces ${whom(who)} ${who === 'You' ? 'drive' : 'drives'}.`;
  if (use === 'gifts') return `Every other player will pay ${whom(who)} ${usd(GIFT)} times the number.`;
  const { name, high, low } = engine.houses[board.house[seat]!];
  return `The bank pays ${usd(high)} for the ${name} on 6 or more, ${usd(low)} on 5 or less.`;
}

/** Who gets the money on a mailbox card, or why nobody does. */
function effects(who: string, effect: Effect, kids: number, paid: boolean): string {
  if (!('amount' in effect) || effect.do === 'claim' || effect.do === 'duel') return '';
  const sum = usd(Math.abs(effect.amount));
  const gain = effect.amount > 0;
  const you = who === 'You';
  const gets = gain ? (you ? 'collect' : 'collects') : you ? 'pay' : 'pays';
  const owns = you ? 'You have' : `${who} has`;
  switch (effect.do) {
    case 'money':
      return `${who} ${gets} ${sum}. Nobody else does.`;
    case 'each':
      return gain ? `Every other player pays ${whom(who)} ${sum}.` : `${who} ${gets} every other player ${sum}.`;
    case 'home':
      return paid
        ? `${owns} a house, so ${whom(who)} ${gets} ${sum}. Nobody else does.`
        : `Only a homeowner ${gain ? 'collects' : 'pays'} the ${sum}. ${owns} no house, so no money moves.`;
    case 'children':
      return paid
        ? `${owns} ${count(kids, 'child', 'children')}, so ${whom(who)} ${gets} ${usd(Math.abs(effect.amount) * kids)}.`
        : `Only a parent ${gain ? 'collects' : 'pays'}. ${owns} no children, so no money moves.`;
  }
}

/** What to say for the moment starting at event `i`. `board` is the table just before it. */
export function tell(engine: Engine, before: State, after: State, events: readonly Event[], i: number, board: Shown): Telling | null {
  const e = events[i];
  const { spaces } = engine;
  const name = (seat: Seat) => engine.name(after, seat);
  const solo = after.mode === 'solo';
  /** Your own news can pass quickly; a rival's needs reading. */
  const hold = (seat: Seat, scale = 1) => (solo ? (seat === 0 ? PACE.yours : PACE.rival) : PACE.shared) * scale;
  const line = (who: Seat, say: string, note = '', time = hold(who)): Telling => ({ who, say, note, hold: time });
  switch (e.type) {
    case 'turn':
      if (solo && e.seat !== 0) return line(e.seat, `${owns(name(e.seat))} turn`, `${has(name(e.seat))} ${usd(board.cash[e.seat])}.`, PACE.intro);
      return line(e.seat, isYou(after, e.seat) ? 'Your turn' : `${name(e.seat)}, your turn`, '', 0);
    case 'again':
      return solo && e.seat !== 0 ? line(e.seat, `${name(e.seat)} spins again`, '', 200) : null;
    case 'spin': {
      const who = name(e.seat);
      if (e.use === 'gifts') {
        const guests = guestsOf(after, e.seat).map((seat, k) => (k ? whom(name(seat)) : name(seat)));
        return line(e.seat, `${who} spun ${e.value} for wedding gifts`, `${listed(guests)} ${guests.length > 1 ? 'each pay' : who === 'You' || guests[0] !== 'You' ? 'pays' : 'pay'} ${whom(who)} ${usd(e.value * GIFT)}.`, 500);
      }
      if (e.use === 'home') {
        const { high, low } = engine.houses[board.house[e.seat]!];
        return line(e.seat, `${who} spun ${e.value} for the house`, e.value > 5 ? `6 or more, so it sells for ${usd(high)}.` : `5 or less, so it sells for ${usd(low)}.`, 300);
      }
      if (e.use === 'duel') {
        const other = events[i + 1] as Extract<Event, { type: 'spin' }>;
        const mine = e.value >= other.value;
        return line(mine ? e.seat : other.seat, `${name(mine ? e.seat : other.seat)} won, ${Math.max(e.value, other.value)} to ${Math.min(e.value, other.value)}`,
          e.value === other.value ? `A tie goes to ${whom(who)}, who drew the card.` : '', PACE.rival * 0.8);
      }
      const trip = journey(events, i + 1);
      if (!trip) return line(e.seat, `${who} spun ${e.value}`, '', 0);
      const place = placeOf(spaces[trip.to]);
      return line(e.seat, `${who} spun ${e.value}`, trip.spaces < e.value ? `Everyone stops at ${place}.` : `Rolling ${count(trip.spaces, 'space')}, to ${place}.`, 0);
    }
    case 'move':
      return null;
    case 'land': {
      const who = name(e.seat);
      const space = spaces[e.space];
      const next = events[i + 1] as Event | undefined;
      const say = did(who, space);
      // A rival's choice opens with the same words, and the cards in view.
      if (next?.type === 'deal' && solo && e.seat !== 0) return null;
      // The money came a moment ago, with its own sentence.
      if (space.kind === 'payday') return board.career[e.seat] === null ? line(e.seat, say, 'No career yet, so no pay.') : null;
      if (space.stop === 'graduation') return line(e.seat, say, 'Now for a degree career.', PACE.big);
      if (space.stop === 'house') return line(e.seat, say, 'Three homes are for sale.', hold(e.seat, 0.6));
      if (space.stop === 'wedding') return line(e.seat, `${who} reached the wedding`, 'The whole valley came.', 300);
      if (space.stop === 'retire') return line(e.seat, say, 'The end of the road.', 300);
      if (space.stop === 'road') return line(e.seat, say, 'Everyone stops to pick a road.', hold(e.seat, 0.6));
      // The next event says the rest in the same sentence.
      if (next && ['cash', 'loan', 'keepsake', 'raise', 'family', 'card'].includes(next.type)) return null;
      if (space.kind === 'fee') return line(e.seat, say, `${who === 'You' ? 'You are' : `${who} is`} the ${engine.careers[space.career!].name}, so it costs nothing.`);
      if (space.kind === 'tax') return line(e.seat, say, 'No salary, so no taxes.');
      return line(e.seat, say);
    }
    case 'road': {
      const road = engine.roads.find((r) => r.to === e.to)!;
      return line(e.seat, `${name(e.seat)} took ${road.name}`, road.note, hold(e.seat, 0.8));
    }
    case 'deal': {
      const at = events[i - 1];
      const say = at?.type === 'land' ? did(name(e.seat), spaces[at.space]) : `${name(e.seat)} had a choice of careers`;
      return line(e.seat, say, e.what === 'house' ? 'Three homes are for sale.' : `${count(e.choices.length, 'career')} on offer.`, PACE.open);
    }
    case 'career': {
      const job = engine.careers[e.to];
      const sum = job.pay + job.raise * board.raises[e.seat];
      return line(e.seat, `${name(e.seat)} became ${some(job.name)}`, `It pays ${usd(sum)} every payday.`);
    }
    case 'raise': {
      const who = name(e.seat);
      const at = events[i - 1];
      const job = board.career[e.seat];
      const from = job === null ? 0 : pay(engine, board, e.seat);
      const step = job === null ? 0 : engine.careers[job].raise;
      const note = job === null ? 'It counts from the first job.' : step ? `Pay goes from ${usd(from)} to ${usd(from + step)}.` : `${engine.careers[job].name}s earn a fixed salary, so it waits for a new career.`;
      const kept = at?.type !== 'land' && at?.type !== 'card' && job !== null;
      return line(e.seat, kept ? `${who} stayed ${some(engine.careers[job].name)} and got a raise` : at?.type === 'land' ? `${did(who, spaces[at.space])} and got a raise` : `${who} got a raise`, note);
    }
    case 'card': {
      const { story, order } = split(engine, e.card);
      const { effect } = engine.cards[e.card];
      const paid = events.slice(i + 1).some((x) => x.type === 'cash' && x.why === 'card');
      const note = effects(name(e.seat), effect, board.children[e.seat], paid);
      return { ...line(e.seat, `${name(e.seat)} opened the mailbox`, note, solo && e.seat !== 0 ? PACE.open : 0), aloud: [`${story} ${order}.`, note].filter(Boolean).join(' ') };
    }
    case 'pick':
      return line(e.seat, `${name(e.seat)} chose ${whom(name(e.target))}`, '', hold(e.seat, 0.6));
    case 'loan':
    case 'cash':
      break;
    case 'family': {
      const who = name(e.seat);
      if (e.spouse !== board.spouse[e.seat]) return line(e.seat, `${who} got married`, 'There are two aboard now.', PACE.big);
      const more = e.children - board.children[e.seat];
      const at = events[i - 1];
      const short = at?.type === 'land' && spaces[at.space].babies! > more;
      return line(e.seat, `${who} had ${more > 1 ? 'twins' : 'a baby'}`, short ? 'There was only one seat left in the wagon.' : `${count(e.children, 'child', 'children')} aboard. Each adds $30,000 at the end.`, PACE.big);
    }
    case 'house':
      return e.house === null ? null : line(e.seat, `${name(e.seat)} bought the ${engine.houses[e.house].name}`, 'It sells at the end of the road.', PACE.big);
    case 'keepsake': {
      const who = name(e.seat);
      const at = events[i - 1];
      const space = at?.type === 'land' ? spaces[at.space] : null;
      if (space?.kind === 'baby') return line(e.seat, `${who} took a keepsake`, `${owns(who)} wagon is full, so it is a keepsake instead.`);
      return line(e.seat, space ? `${did(who, space)} and took a keepsake` : `${who} took a keepsake`, 'It stays closed until the end.');
    }
    case 'retire':
      return line(e.seat, `${name(e.seat)} retired ${PLACES[e.place]}`, e.place < 4 ? 'There is a bonus for the first three home.' : 'The last wagon is home.', PACE.big);
    case 'finale':
      return line(after.winners[0] ?? 0, 'Everyone is home', 'Now everything is counted: houses, children, loans, keepsakes.', PACE.rival);
    case 'settle':
      // Only reached when there was no cash at all to take.
      return line(e.seat, engine.lines([e], after)[0]!);
    case 'open': {
      return line(e.seat, `${name(e.seat)} opened a keepsake: ${usd(e.value)}`, `${memory(name(e.seat), spaces[e.space])}.`, 0);
    }
    case 'over': {
      const top = usd(after.players[e.winners[0]].cash);
      const names = e.winners.map((seat, k) => (k ? whom(name(seat)) : name(seat)));
      return line(e.winners[0], names.length > 1 ? `${listed(names)} tied with ${top}` : `${names[0]} won with ${top}`, margin(engine, after), PACE.big * 1.6);
    }
  }
  const group = events.slice(i, i + together(events, i));
  const told = money(engine, before, after, group, events[i - 1], board, hold);
  const loans = group.flatMap((x) => (x.type === 'loan' ? [x] : []));
  if (!told || !loans.length || group.filter((x) => x.type === 'cash').length > 1) return told;
  // One payment and the loan for it are one sentence.
  const amount = loans.reduce((sum, x) => sum + x.amount, 0);
  const owed = `The bank wants ${usd((amount / NOTE) * NOTE_DUE)} back at the end.`;
  return { ...told, say: `${told.say} (${borrowing(amount)})`, note: [told.note, owed].filter(Boolean).join(' ') };
}
/** The gap to second place, and where you came if it was neither first nor second. */
function margin(engine: Engine, s: State): string {
  const rest = s.players.flatMap((p, i) => (s.winners.includes(i as Seat) ? [] : [{ seat: i as Seat, cash: p.cash }])).sort((a, b) => b.cash - a.cash);
  if (!rest.length) return 'A perfect tie.';
  const who = engine.name(s, rest[0].seat);
  const ahead = rest.findIndex(({ cash }) => cash === s.players[0].cash) + s.winners.length;
  const you = isYou(s, 0) && ahead > s.winners.length ? ` You came ${ahead === 2 ? 'third' : 'fourth'}.` : '';
  return `${who} came ${s.winners.length > 1 ? 'next' : 'second'}, ${usd(s.players[s.winners[0]].cash - rest[0].cash)} behind.${you}`;
}

function money(
  engine: Engine, before: State, after: State, group: readonly Event[], last: Event | undefined, board: Shown, hold: (seat: Seat, scale?: number) => number,
): Telling | null {
  const sums = group.filter((e) => e.type === 'cash');
  const name = (seat: Seat) => engine.name(after, seat);
  const e = sums[0];
  if (!e || e.why === 'start') return null;
  const who = (e.why === 'wedding' ? e.to : (e.from === null ? e.to : e.from)) as Seat;
  const line = (say: string, note = '', time = hold(who), seat = who): Telling => ({ who: seat, say, note, hold: time });
  const sum = usd(e.amount);
  const at = last?.type === 'land' ? engine.spaces[last.space] : e.space === undefined ? null : engine.spaces[e.space];
  // With several payers, each loan is named after the sums.
  const loans = group.flatMap((x, k) => (x.type === 'loan' && sums.length > 1 ? [`${k ? whom(name(x.seat)) : name(x.seat)} ${borrowing(x.amount)}`] : []));
  const borrowed = loans.length ? ` ${capital(listed(loans))}.` : '';
  const each = (seats: (Seat | null)[]) => listed(seats.map((seat, k) => (k ? whom(name(seat!)) : name(seat!))));
  switch (e.why) {
    case 'payday':
      return line(`${name(who)} collected ${sum} pay`, 'Payday.');
    case 'space':
      if (e.from === null) return line(`${did(name(who), at!)} and collected ${sum}`);
      return line(`${did(name(who), at!)} and ${/river|wind/.test(at!.label) ? 'lost' : 'paid'} ${sum}`);
    case 'fee': {
      const job = engine.careers[at!.career!].name;
      if (e.to === null) return line(`${did(name(who), at!)} and paid ${sum}`, `Nobody is the ${job}, so it goes to the bank.`);
      const you = isYou(after, e.to);
      return line(`${did(name(who), at!)} and paid ${whom(name(e.to))} ${sum}`, `${you ? 'You are' : `${name(e.to)} is`} the ${job}.`, Math.max(hold(who), you ? hold(1, 1) : 0));
    }
    case 'tax':
      return line(`${name(who)} paid ${sum} in taxes`, 'Half of one salary.');
    case 'road':
      return line(`${name(who)} paid ${sum} for ${engine.roads.find((r) => r.to === board.way[who])!.name}`, '', hold(who, 0.7));
    case 'house':
      return line(`${name(who)} paid ${sum} for the house`, '', hold(who, 0.4));
    case 'retire':
      return line(`${name(who)} collected ${sum}`, `The bonus for getting home ${PLACES[board.place[who]]}.`);
    case 'wedding':
      return line(`${sums.length > 1 ? 'The guests' : name(e.from!)} gave ${whom(name(who))} ${usd(e.amount * sums.length)}`,
        sums.length > 1 ? `${each(sums.map((x) => x.from))} paid ${sum} each.${borrowed}` : '');
    case 'card': {
      if (sums.length > 1) {
        const all = usd(e.amount * sums.length);
        const other = sums[1];
        // Everyone pays one player, or one player pays everyone.
        if (e.to !== null && e.to === other.to) return line(`${name(e.to)} collected ${all}`, `${each(sums.map((x) => x.from))} paid ${sum} each.${borrowed}`, hold(e.to), e.to);
        return line(`${name(who)} paid ${all}`, `${each(sums.map((x) => x.to))} got ${sum} each.${borrowed}`);
      }
      if (e.from !== null && e.to !== null) {
        // The player who drew the card heads the sentence only when they pay.
        const loud = isYou(after, e.from) || isYou(after, e.to) ? hold(1 as Seat) : hold(e.from);
        return line(`${name(e.from)} paid ${whom(name(e.to))} ${sum}`, '', loud);
      }
      return line(e.from === null ? `${name(who)} collected ${sum}` : `${name(who)} paid ${sum}`);
    }
    case 'home':
      return line(`${name(who)} sold the ${engine.houses[board.house[who]!].name} for ${sum}`, '', PACE.yours);
    case 'children': {
      const parts = sums.map((x) => `${name(x.to!)} ${usd(x.amount)}`);
      return line('Every child adds $30,000', `${listed(parts)}.`, PACE.big, before.seat);
    }
    case 'loans': {
      const parts = group.flatMap((x) => (x.type === 'settle' ? [engine.lines([x], after)[0]!] : []));
      return line('The loans are paid back', `${parts.join('. ')}.`, PACE.big, before.seat);
    }
    default:
      return null;
  }
}
