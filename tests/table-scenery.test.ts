import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { games } from '../src/catalog';
import type { Id } from '../src/contract';
import { boards } from '../src/scenery/boards';
import { cards } from '../src/scenery/cards';
import { diceWords } from '../src/scenery/dice-words';
import { edges, furnish, onStage, sceneOf, scenes } from '../src/scenery/frame';
import type { Scene } from '../src/scenery/kit';
import { puzzles } from '../src/scenery/puzzles';

// The tables that had no place of their own. Every other game already draws its own.
const groups = {
  cards: [cards, 'klondike freecell spider golf blackjack pyramid tripeaks pairs eights color draw holdem stud'],
  boards: [boards, 'checkers four reversi kalah dots tictactoe gomoku morris chess backgammon fleet'],
  puzzles: [puzzles, 'sudoku mines pegs slide lights mahjong cove jewels orchard'],
  diceWords: [diceWords, 'yacht pig shut farkle peaks dewdrop loom'],
} as const;
const all = Object.entries(scenes) as [Id, Scene][];

const channel = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = (hex: string) =>
  [1, 3, 5].reduce((sum, at, i) => sum + channel(parseInt(hex.slice(at, at + 2), 16)) * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

test('each scene belongs to a plain table and sits in its own group file', () => {
  for (const [name, [scenesHere, ids]] of Object.entries(groups)) {
    const allowed = ids.split(' ');
    for (const id of allowed) expect(games.some((g) => g.id === id && !g.flood), id).toBe(true);
    for (const id of Object.keys(scenesHere)) expect(allowed, `${id} in ${name}`).toContain(id);
  }
  for (const id of ['klondike', 'chess', 'sudoku', 'yacht'] as const) expect(sceneOf(id), id).toBeDefined();
});

describe('a scene is constant drawing', () => {
  for (const [id, scene] of all) {
    test(id, () => {
      for (const svg of [scene.land, scene.mark ?? '']) {
        expect(svg).not.toMatch(/NaN|undefined|Infinity|\[object|\$\{/);
        // Shapes and paint only: no script, link, picture, text, style, id or motion.
        for (const [, tag] of svg.matchAll(/<\/?([\w-]+)/g)) expect('g path rect circle ellipse polygon line polyline'.split(' ')).toContain(tag!);
        for (const [, name] of svg.matchAll(/\s([\w:-]+)=/g))
          expect(name!).toMatch(/^(d|x|y|x1|y1|x2|y2|r|rx|ry|cx|cy|points|width|height|transform|opacity|(fill|stroke|clip)(-[a-z]+)*)$/);
        const open: string[] = [];
        for (const [, end, tag, self] of svg.matchAll(/<(\/?)([\w-]+)[^>]*?(\/?)>/g)) {
          if (end) expect(open.pop()).toBe(tag!);
          else if (!self) open.push(tag!);
        }
        expect(open).toEqual([]);
      }
      expect(scene.land.length).toBeLessThan(24_000);
      expect(scene.mark ?? '').not.toMatch(/#[0-9a-f]{3}/i); // one colour, from the frame
      expect((scene.weave ?? '').replace(/url\("data:image\/svg\+xml,[^"]*"\)/g, '')).not.toContain('url(');
    });
  }
});

describe('words can be read', () => {
  for (const [id, scene] of all) {
    test(id, () => {
      for (const key of ['sky', 'cloth', 'lit', 'rim', 'plate'] as const) expect(scene[key], key).toMatch(/^#[0-9a-f]{6}$/i);
      expect(scene.land.toLowerCase()).toContain(scene.sky.toLowerCase()); // no seam above the drawing
      // --words on the surface, and the gold count on a plate: see scenery.css.
      for (const ground of [scene.cloth, scene.lit, scene.plate]) expect(contrast('#fff6df', ground), ground).toBeGreaterThan(4.5);
      expect(contrast('#ffda8c', scene.plate)).toBeGreaterThan(4.5);
      expect(edges(scene)).toEqual([scene.sky, scene.cloth]);
    });
  }
});

describe('the frame', () => {
  class Box {
    classes = new Set<string>();
    paint: Record<string, string> = {};
    attrs: Record<string, string> = {};
    kids: Box[] = [];
    parent?: Box;
    innerHTML = '';
    constructor(public tag: string) {}
    classList = { add: (...names: string[]) => names.forEach((n) => this.classes.add(n)) };
    style = { setProperty: (name: string, value: string) => void (this.paint[name] = value) };
    set className(names: string) { this.classes = new Set(names.split(' ')); }
    setAttribute(name: string, value: string) { this.attrs[name] = value; }
    append(...boxes: Box[]) { for (const b of boxes) { b.parent = this; this.kids.push(b); } }
    before(box: Box) { box.parent = this.parent; this.parent!.kids.splice(this.parent!.kids.indexOf(this), 0, box); }
    querySelector(id: string) { return this.kids.find((k) => `#${k.attrs.id}` === id) ?? null; }
  }
  const real = globalThis.document;
  beforeAll(() => { globalThis.document = { createElement: (tag: string) => new Box(tag) } as unknown as Document; });
  afterAll(() => { globalThis.document = real; });
  const furnished = (scene: Scene) => {
    const room = new Box('div');
    for (const id of ['outcome', 'table']) { const box = new Box('div'); box.attrs.id = id; room.append(box); }
    furnish(room as unknown as HTMLElement, scene);
    return room;
  };

  test('hangs a hidden view beside the game and leaves the table alone', () => {
    const room = furnished(sceneOf('chess')!);
    expect(room.kids.map((k) => k.attrs.id ?? [...k.classes].join())).toEqual(['outcome', 'sc-view', 'table']);
    expect(room.kids[1]!.attrs['aria-hidden']).toBe('true');
    expect(room.kids[2]!.kids).toEqual([]);
    expect([...room.classes]).toEqual(['pp-scenic']);
    expect(room.paint['--cloth']).toBe(sceneOf('chess')!.cloth);
    expect(room.paint['--weave']).toContain('url("data:');
  });

  test('perches the status row only when asked, and falls back to felt', () => {
    const { weave, ...plain } = sceneOf('chess')!;
    const room = furnished({ ...plain, perch: true });
    expect(room.classes.has('sc-perch')).toBe(true);
    expect(room.paint['--weave']).toStartWith('repeating-linear-gradient');
  });

  test('stages a scenic table everywhere and any other only for a finger', () => {
    expect(onStage('klondike', false)).toBe(true);
    expect(onStage('harbor', false)).toBe(false); // paints its own place
    expect(onStage('harbor', true)).toBe(true);
  });
});

test('the scenery sheets are built in, and touch nothing outside a scenic room', async () => {
  const build = await Bun.file('scripts/build.ts').text();
  for (const name of ['scenery', 'cards', 'boards', 'puzzles', 'dice-words']) {
    expect(build).toContain(`'scenery/${name}'`);
    const css = (await Bun.file(`src/scenery/${name}.css`).text()).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/animation|@keyframes|transition/); // nothing for reduced motion to stop
    expect(css.replace(/url\("data:[^"]*"\)/g, '')).not.toContain('url(');
    for (const [, selector] of css.matchAll(/([^{}]+)\{/g))
      if (!selector!.trim().startsWith('@')) expect(selector).toMatch(/\.pp-scenic|\.sc-/);
  }
});
