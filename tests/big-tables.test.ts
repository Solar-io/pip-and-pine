import { expect, test } from 'bun:test';
import { bigTableCue } from '../src/audio/table-cues';
import { nameOf } from '../src/cards/art';
import { games } from '../src/catalog';
import type { Game, Mode } from '../src/contract';
import { nameOf as tileName } from '../src/dominoes/pieces';
import { dominoRules } from '../src/dominoes/rules';
import type { Dominoes, Variant } from '../src/dominoes/types';
import { create, decode, empty, slot, step } from '../src/library';
import { ending } from '../src/sound';
import { hearts, spades } from '../src/tricks/rules';
import type { Hearts, Spades } from '../src/tricks/types';
import { onTable } from './table-dom';

const by = (id: string) => games.find(g => g.id === id)!;
const cards = ['spades', 'hearts'] as const;
const legal = (id: string, s: any): any[] => id === 'dominoes' ? dominoRules.legal(s) : id === 'spades' ? spades.legal(s) : hearts.legal(s);

/** A whole match, one decision at a time, with every state on the way. */
function* match(game: Game, mode: Mode, chairs?: number, variant: Variant = 'draw') {
  let s: any = game.initial(mode, chairs);
  for (let i = 0; i < 5000; i++) {
    yield s;
    if (game.result(s, mode) !== null) return;
    const action = s.phase === 'choose' ? { type: 'variant', variant } : s.phase === 'summary' ? { type: 'deal' } : game.cpu!(s);
    const next = game.move(s, action);
    if (next === s) throw Error(`${game.id} stalled in ${s.phase}`);
    s = next;
  }
  throw Error(`${game.id} never ended`);
}

test('three private tables fill the screen, name their chairs and offer the right seats', () => {
  for (const id of ['spades', 'hearts', 'dominoes']) {
    const g = by(id);
    expect(g.modes).toEqual(['solo', 'together']);
    expect([g.privateHands, g.publicFinish, g.noUndo]).toEqual([true, true, true]);
    expect(g.flood).toHaveLength(2);
    expect(g.seats).toEqual(id === 'dominoes' ? { solo: [2, 3, 4], together: [2, 3, 4] } : { solo: [4], together: [4] });
    expect(g.rules.join(' ')).toMatch(/tap[\s\S]*Keyboard/i);
  }
  expect([2, 3, 4].map(n => by('dominoes').chairs!(by('dominoes').initial('together', n)))).toEqual([2, 3, 4]);
});

test('a shared card table shows the player at the screen only their own cards', () => onTable((_page, root, find) => {
  for (const id of cards) {
    const game = by(id);
    let shown = 0;
    for (const s of match(game, 'together') as Iterable<Spades | Hearts>) {
      if (s.hand > 2 && s.phase !== 'over') continue;
      game.render(root, s, { mode: 'together', busy: false, dispatch() {} });
      const seen = new Set(find('[aria-label]').flatMap(n => [...n.attributes['aria-label'].matchAll(/\b([A-Z0-9]+ of (?:clubs|diamonds|hearts|spades))/g)].map(m => m[1])));
      const mine = s.phase === 'over' ? [] : s.hands[s.turn], open = [...mine, ...s.trick.map(t => t.card)].map(nameOf);
      for (const name of seen) expect(open).toContain(name);
      if (s.phase === 'over') expect(find('.tk-card')).toHaveLength(0);
      else expect(find('.tk-card').map(n => Number(n.dataset.card)).sort((a, b) => a - b)).toEqual([...mine].sort((a, b) => a - b));
      // The handoff screen: the trick and nothing else.
      (root as any).replaceChildren();
      game.cover!(root, s);
      expect(find('[aria-label]').map(n => n.attributes['aria-label']).sort()).toEqual(s.phase === 'play' ? s.trick.map(t => nameOf(t.card)).sort() : []);
      shown++;
    }
    expect(shown).toBeGreaterThan(100);
  }
}));

test('each team reads its bid once, with a nil named and one point in the singular', () => onTable((_page, root, find) => {
  const read = (bids: (number | null)[], phase: Spades['phase'] = 'play') => {
    const s = { ...(by('spades').initial('solo') as Spades), phase, bids, tricks: [2, 0, 1, 3] } as Spades;
    by('spades').render(root, s, { mode: 'solo', busy: false, dispatch() {} });
    return find('.tk-team-line').map(n => n.children[0].textContent);
  };
  expect(read([4, 2, 3, 1])).toEqual(['3 of 7 tricks', '3 of 3 tricks']);
  expect(read([4, 0, 0, 0])).toEqual(['2 of 4 + nil', 'Both nil']);
  expect(read([null, 0, null, null], 'bid')).toEqual(['Bidding', 'Pine bid nil']);
  expect(read([4, 0, null, 3], 'bid')).toEqual(['You bid 4', '3 of 3 + nil']);
  const h = { ...(by('hearts').initial('solo') as Hearts), phase: 'play', scores: [1, 2, 0, 14] } as Hearts;
  by('hearts').render(root, h, { mode: 'solo', busy: false, dispatch() {} });
  expect(find('.tb-info').map(n => n.textContent).sort()).toEqual(['0 pts', '1 pt', '14 pts', '2 pts']);
  // The chip counts hearts, not points: the queen alone is 13 points and no heart.
  const heart = (n: number) => [...Array(52).keys()].filter(card => nameOf(card).endsWith('of hearts'))[n];
  const queen = [...Array(52).keys()].find(card => nameOf(card) === 'Q of spades')!;
  by('hearts').render(root, { ...h, taken: [[], [queen], [heart(0), heart(1)], [queen, heart(2)]] } as Hearts, { mode: 'solo', busy: false, dispatch() {} });
  expect(find('.tk-hurt').map(n => n.textContent)).toEqual(['Q♠', '2', '1Q♠']);
}));

test('shared dominoes show the line and one hand; a finished match shows none', () => onTable((_page, root, find) => {
  const game = by('dominoes');
  for (const variant of ['draw', 'block', 'fives'] as const) for (const chairs of [2, 4])
    for (const s of match(game, 'together', chairs, variant) as Iterable<Dominoes>) {
      if (s.hand > 2 && s.phase !== 'over') continue;
      game.render(root, s, { mode: 'together', busy: false, dispatch() {} });
      if (s.phase === 'choose') {
        expect(find('.dm-choice')).toHaveLength(3);
        continue;
      }
      const names = find('.dm-piece, .dm-field .dm-tile').map(n => n.attributes['aria-label'].match(/\d-\d/)![0]).sort();
      expect(names).toEqual([...s.phase === 'play' ? s.hands[s.turn] : [], ...s.line.map(l => l.tile)].map(tileName).sort());
      expect(find('.dm-held .dm-tile')).toHaveLength(s.phase === 'summary' ? s.hands.flat().length : 0);
      expect(find('.dm-stand b').map(n => n.textContent)).toEqual(s.hands.map((_, i) => s.hands[(i + (s.phase === 'play' ? s.turn : 0)) % chairs].length).slice(1).map(String));
      (root as any).replaceChildren();
      game.cover!(root, s);
      const faces = find('.dm-tile').filter(n => !n.has('dm-back'));
      expect(faces.length).toBe(s.phase === 'play' && s.event?.kind === 'play' ? 1 : 0);
    }
}));

test('lit cards play, dim cards explain themselves, and nothing works out of turn', () => onTable((_page, root, find) => {
  for (const id of cards) {
    const game = by(id);
    let plays = 0, refused = 0;
    for (const s of match(game, 'solo') as Iterable<Spades | Hearts>) {
      if (s.hand > 1) break;
      const sent: any[] = [], busy = s.turn !== 0;
      const paint = (stop = busy) => game.render(root, s, { mode: 'solo', busy: stop, dispatch: a => sent.push(a) });
      paint();
      if (s.phase !== 'play') continue;
      if (busy) {
        expect(find('.tk-can, .tk-cannot')).toHaveLength(0);
        find('.tk-card')[0]?.click();
        expect(sent).toHaveLength(0);
        continue;
      }
      const can = legal(id, s);
      expect(find('.tk-can').map(n => Number(n.dataset.card)).sort((a, b) => a - b)).toEqual([...can].sort((a, b) => a - b));
      find('.tk-can')[0].click();
      expect(game.move(s, sent[0])).not.toBe(s);
      plays++;
      paint();
      const dim = find('.tk-cannot')[0];
      if (!dim) continue;
      sent.length = 0;
      dim.click();
      expect(sent).toHaveLength(0);
      expect(find('.tb-prompt')[0].textContent.length).toBeGreaterThan(20);
      refused++;
    }
    expect([plays, refused > 0]).toEqual([13, true]);
  }
}));

test('bidding offers nil to thirteen, and passing takes exactly three cards', () => onTable((_page, root, find) => {
  let bid = by('spades').initial('solo') as Spades;
  while (bid.turn !== 0) bid = by('spades').move(bid, by('spades').cpu!(bid));
  const sent: any[] = [];
  by('spades').render(root, bid, { mode: 'solo', busy: false, dispatch: a => sent.push(a) });
  expect(find('.tk-pick').map(n => n.textContent)).toEqual(['Nil', ...Array.from({ length: 13 }, (_, i) => String(i + 1))]);
  find('.tk-pick')[0].click();
  find('.tk-bid .tb-button')[0].click();
  expect(sent).toEqual([{ type: 'bid', bid: 0 }]);
  expect(find('.tb-tag').map(n => n.textContent)).toEqual(['Partner']);

  let pass = by('hearts').initial('solo') as Hearts;
  while (pass.turn !== 0) pass = by('hearts').move(pass, by('hearts').cpu!(pass));
  sent.length = 0;
  by('hearts').render(root, pass, { mode: 'solo', busy: false, dispatch: a => sent.push(a) });
  for (const i of [0, 5, 9]) {
    expect(find('.tk-pass .tb-button')[0].disabled).toBe(true);
    find('.tk-hand .tk-card')[i].click();
  }
  find('.tk-hand .tk-card')[12].click(); // a fourth is refused
  expect(find('.tk-marked')).toHaveLength(3);
  find('.tk-pass .tb-button')[0].click();
  expect(sent).toHaveLength(1);
  expect(sent[0].cards).toHaveLength(3);
  expect(by('hearts').move(pass, sent[0])).not.toBe(pass);
}));

test('a domino with one home plays at once; with more it asks which end', () => onTable((_page, root, find) => {
  const game = by('dominoes');
  const count = { one: 0, more: 0, drew: 0, passed: 0 };
  for (let round = 0; round < 4; round++) for (const s of match(game, 'solo', 2, round % 2 ? 'fives' : 'draw') as Iterable<Dominoes>) {
    if (s.phase !== 'play' || s.turn !== 0) continue;
    const sent: any[] = [];
    const paint = () => { sent.length = 0; game.render(root, s, { mode: 'solo', busy: false, dispatch: a => sent.push(a) }); };
    paint();
    const moves = dominoRules.legal(s);
    if (!moves.length) {
      expect(find('.dm-can')).toHaveLength(0);
      find('.dm-yard')[0].click();
      expect(game.move(s, sent[0])).not.toBe(s);
      count[sent[0].type === 'draw' ? 'drew' : 'passed']++;
      continue;
    }
    for (const tile of new Set(moves.map(m => m.tile))) {
      paint();
      const homes = moves.filter(m => m.tile === tile);
      find(`.dm-piece[data-tile="${tile}"]`)[0].click();
      if (homes.length === 1) {
        expect(sent).toEqual([{ type: 'play', tile, end: homes[0].end }]);
        count.one++;
        continue;
      }
      expect(sent).toHaveLength(0);
      const slots = find('.dm-slot');
      expect(slots.map(n => n.dataset.end).sort()).toEqual(homes.map(m => m.end).sort());
      expect(slots.map(n => n.textContent).filter(Boolean).sort()).toEqual(homes.filter(m => m.score).map(m => `+${m.score}`).sort());
      slots[0].onclick!({ stopPropagation() {}, target: slots[0], preventDefault() {} } as any);
      expect(game.move(s, sent[0])).not.toBe(s);
      count.more++;
    }
  }
  expect(Math.min(count.one, count.more, count.drew)).toBeGreaterThan(3);
}));

test('matches in progress survive a backup in both modes', () => {
  const book = empty();
  for (const id of ['spades', 'hearts', 'dominoes']) for (const mode of ['solo', 'together'] as const) {
    const game = by(id), key = slot(game.id, mode);
    let round = create(game, mode, undefined, id === 'dominoes' ? 3 : 4);
    for (let i = 0; i < 140 && game.result(round.state, mode) === null; i++) {
      const s = round.state as any;
      round = step(game, round, mode, s.phase === 'choose' ? { type: 'variant', variant: 'fives' } : s.phase === 'summary' ? { type: 'deal' } : game.cpu!(s));
      expect(round.past).toEqual([]);
      if (i % 7) continue;
      book.slots[key] = round;
      expect(decode(JSON.stringify(book), games)).toEqual(book);
    }
  }
  const broken = structuredClone(book) as any;
  broken.slots['solo:spades'].state.scores = ['<img src=x>', 0];
  expect(() => decode(JSON.stringify(broken), games)).toThrow();
});

test('the end sounds like a win only when you, or somebody at the screen, won', () => {
  const heard: Record<string, Set<string>> = {};
  for (let i = 0; i < 24; i++) for (const id of ['spades', 'hearts', 'dominoes']) for (const mode of ['solo', 'together'] as const) {
    const game = by(id);
    let last: any;
    for (const s of match(game, mode, undefined, 'fives')) last = s;
    const line = game.result(last, mode)!;
    expect(`${line}: ${ending(line)}`).toBe(`${line}: ${mode === 'together' || line.startsWith('You') ? 'win' : 'lose'}`);
    (heard[`${id} ${mode}`] ??= new Set()).add(ending(line));
  }
  expect(Object.keys(heard)).toHaveLength(6);
});

test('each move has its own short sound', () => {
  const hear = (id: 'spades' | 'hearts' | 'dominoes', action: any, before: any, after: any) => {
    const notes: string[] = [];
    expect(bigTableCue(id, action, (voice, _hz, level, delay = 0) => {
      expect(level).toBeLessThan(.2);
      expect(delay).toBeLessThan(1.5);
      notes.push(voice);
    }, before, after)).toBe(true);
    return notes.join(' ');
  };
  const seenBones = new Map<string, string>();
  for (const s of match(by('dominoes'), 'solo', 3, 'fives') as Iterable<Dominoes>) {
    if (s.phase !== 'play') continue;
    const action = dominoRules.cpu(s), after = dominoRules.move(s, action);
    seenBones.set(action.type + (after.event?.scored ? '+' : ''), hear('dominoes', action, s, after));
  }
  expect(seenBones.get('play+')).toContain('bell');
  expect(seenBones.get('play')).not.toContain('bell');
  expect(seenBones.get('draw')).not.toBe(seenBones.get('play'));
  for (const id of cards) {
    const game = by(id), sounds = new Set<string>();
    for (const s of match(game, 'solo') as Iterable<any>) {
      if (s.hand > 2) break;
      const action = s.phase === 'summary' ? { type: 'deal' } : game.cpu!(s);
      sounds.add(hear(id, action, s, game.move(s, action)));
    }
    expect(sounds.size).toBeGreaterThan(4);
  }
  expect(bigTableCue('chess', { type: 'play' }, () => { throw Error('not this table'); }, {}, {})).toBe(false);
});
