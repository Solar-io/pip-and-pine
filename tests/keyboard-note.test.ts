import { expect, test } from 'bun:test';
import { games } from '../src/catalog';
import { gameBox } from '../src/shelf';
import { keyboardNote } from '../src/touch';
import type { Mode, ShelfApi } from '../src/contract';
import { onTable } from './table-dom';

const bell = games.find((g) => g.id === 'thunderbell')!;
const device = (page: { window?: object }, touch: boolean) =>
  Object.assign(page.window!, { matchMedia: (q: string) => ({ matches: touch && q.includes('coarse') }) });

test('Thunderbell alone needs a keyboard for two, and only where there is nothing but touch', () => {
  expect(games.filter((g) => g.keys).map((g) => g.id)).toEqual(['thunderbell']);
  onTable((page) => {
    for (const touch of [true, false]) {
      device(page, touch);
      expect(keyboardNote(bell, 'together')).toBe(touch ? 'Needs a keyboard' : '');
      expect(keyboardNote(bell, 'solo')).toBe('');
    }
  });
});

// The card is written as markup, which the small test page does not parse: stand in for it.
function card(touch: boolean, mode: Mode) {
  const notes: { className: string; textContent: string; id: string }[] = [];
  const attributes: Record<string, string> = {};
  const element = () => {
    const parts = new Map<string, object>();
    return {
      className: '', textContent: '', id: '', innerHTML: '', dataset: {},
      setAttribute: (k: string, v: string) => (attributes[k] = v),
      before: (n: (typeof notes)[number]) => notes.push(n),
      querySelector(selector: string) {
        if (!parts.has(selector)) parts.set(selector, element());
        return parts.get(selector);
      },
    };
  };
  const before = { document: globalThis.document, window: globalThis.window };
  Object.assign(globalThis, { document: { createElement: element }, window: {} });
  try {
    device(globalThis, touch);
    gameBox(bell, { mode, saved: {} } as ShelfApi);
  } finally {
    Object.assign(globalThis, before);
  }
  return { said: notes.find((n) => n.className === 'ps-needs')?.textContent ?? '', described: attributes['aria-describedby'] };
}

test.each([
  [true, 'together', 'Needs a keyboard', 'ps-info-thunderbell ps-needs-thunderbell'],
  [true, 'solo', '', 'ps-info-thunderbell'],
  [false, 'together', '', 'ps-info-thunderbell'],
] as const)('the shelf card says so before Play (touch only: %p, %s)', (touch, mode, said, described) => {
  expect(card(touch, mode)).toEqual({ said, described });
});
