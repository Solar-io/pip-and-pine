// The page: the thumbs on an iPad or a phone, the cards, and what is kept.
import { expect, test } from 'bun:test';
import { mountOvercrest } from '../src/overcrest/session';
import type { Sim } from '../src/overcrest/sim';
import { initial, type OvercrestState } from '../src/overcrest/state';
import { onPage, type Node, type Page } from './harbor-dom';

const view = () => ({ draw() {}, destroy() {} });
const art = { makeView: view, carPortrait() {} };
const place = (el: Node, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height });
};
const find = (page: Page, selector: string) => page.body.querySelector(selector)!;
const touch = (el: Node, type: string, pointerId: number, clientX = 0, clientY = 0) => {
  const event = { pointerId, clientX, clientY, preventDefault() {} };
  for (const handler of el.handlers[type] ?? []) handler(event as any);
};

function app(run: (page: Page, root: HTMLElement, queries: string[]) => Promise<void> | void, fine = false) {
  return onPage(async (page, root) => {
    const queries: string[] = [];
    page.window.matchMedia = ((query: string) => {
      queries.push(query);
      return { matches: query.includes('fine') ? fine : false };
    }) as any;
    const frames = { requestAnimationFrame: page.window.requestAnimationFrame, cancelAnimationFrame: page.window.cancelAnimationFrame };
    Object.assign(globalThis, frames);
    try {
      await run(page, root, queries);
    } finally {
      for (const name of Object.keys(frames)) Reflect.deleteProperty(globalThis, name);
    }
  });
}

test.each([[1032, 1290], [1376, 954], [390, 844], [844, 390]])('three fingers steer, drift and boost at %d×%d touch', (w, h) =>
  app(async (page, root, queries) => {
    let saved = initial();
    const session = mountOvercrest(root, saved, (s) => (saved = s), art);
    page.button('Promenade Dash').fire('click');
    page.button('Start').fire('click');
    const side = find(page, 'section.side'), surface = find(page, '.side-touch');
    place(side, 0, 0, w, h);
    place(surface, 0, 0, w, h);
    place(find(page, '.oc-drift'), w - 126, h - 130, 100, 100);
    place(find(page, '.oc-boost'), w - 126, h - 250, 100, 100);
    await page.pass(100);
    expect([side.dataset.view, side.dataset.running]).toEqual(['race', 'true']);

    touch(surface, 'pointerdown', 1, w * 0.2, h - 100);
    touch(surface, 'pointermove', 1, w * 0.2 + 60, h - 100);
    touch(surface, 'pointerdown', 2, w - 76, h - 80);
    touch(surface, 'pointerdown', 3, w - 76, h - 200);
    await page.pass(100);
    expect(find(page, '.oc-wheel').dataset.on).toBe('true');
    expect([find(page, '.oc-drift').dataset.on, find(page, '.oc-boost').dataset.on]).toEqual(['true', 'true']);
    touch(surface, 'pointerup', 2);
    await page.pass(100);
    expect([find(page, '.oc-drift').dataset.on, find(page, '.oc-boost').dataset.on]).toEqual(['false', 'true']);
    // No width test decides what a touch screen gets.
    expect(queries.filter((q) => q.includes('width'))).toEqual([]);
    expect(page.body.textContent).not.toContain('Arrows');
    session.destroy();
    expect(find(page, 'section.side')).toBeNull();
  }));

test('a race left half run comes back to the grid, and pausing holds it', () =>
  app(async (page, root) => {
    let saved: OvercrestState = initial();
    const first = mountOvercrest(root, saved, (s) => (saved = s), art);
    page.button('Promenade Dash').fire('click');
    page.button('Start').fire('click');
    await page.pass(500);
    first.pause();
    expect(find(page, 'section.side').dataset.running).toBe('false');
    expect(find(page, 'div.side-cover').dataset.kind).toBe('pause');
    expect(saved.event).toBe('harbor-1');
    first.destroy();
    const again = mountOvercrest(root, saved, (s) => (saved = s), art);
    expect(find(page, 'div.side-cover').dataset.kind).toBe('grid');
    page.button('Career').fire('click');
    expect(saved.event).toBeNull();
    again.destroy();
  }));

test('the line pays once and shows the order', () =>
  app(async (page, root) => {
    let saved: OvercrestState = initial();
    const session = mountOvercrest(root, saved, (s) => (saved = s), art);
    page.button('Promenade Dash').fire('click');
    page.button('Start').fire('click');
    await page.pass(400_000); // nobody at the wheel
    expect(find(page, 'div.side-cover').dataset.kind).toBe('result');
    expect(find(page, 'ol.oc-results').children.length).toBe(6);
    expect(saved).toMatchObject({ event: null, credits: 200, stars: {} });
    session.pause();
    expect(saved.credits).toBe(200);
    session.destroy();
  }));

test('without WebGL there is a plain message and a way back', () =>
  app((page, root) => {
    const session = mountOvercrest(root, initial(), () => {}, { ...art, makeView: () => null as any });
    expect(find(page, 'div.side-cover').dataset.kind).toBe('nogl');
    page.button('All games');
    session.destroy();
  }));

test('a place still shut is marked locked and its events cannot be entered', () =>
  app((page, root) => {
    const session = mountOvercrest(root, initial(), () => {}, art);
    const tab = page.button('Redstone Mesa');
    expect(tab.dataset.locked).toBe('true');
    expect(page.button('Saltwind Harbor').dataset.locked).toBeUndefined();
    tab.fire('click');
    const events = page.body.querySelectorAll('button.oc-event');
    expect(events.length).toBe(3);
    expect(events.every((card) => card.disabled)).toBe(true);
    session.destroy();
  }));

// The page as built, with the race itself in hand by way of the picture that draws it.
const watched = (seen: { race?: Sim }) => ({ ...art, makeView: () => ({ draw: (race: unknown) => void (seen.race = race as Sim), destroy() {} }) });
const texts = (page: Page, selector: string) => page.body.querySelectorAll(selector).map((el) => el.textContent);
const rows = (page: Page) => find(page, 'div.oc-sign').all().filter((n) => n.tag === 'li').map((row) => [row.dataset.met, row.textContent]);
// The save after harbour, with the stunt show two stars in and the brawl one.
const started = (): OvercrestState => ({ ...initial(), stars: { 'harbor-1': 3, 'harbor-2': 1, 'harbor-3': 2 } });

test('the grid names a goal for each star and marks the ones already won', () =>
  app((page, root) => {
    const session = mountOvercrest(root, started(), () => {}, art);
    page.button('Redstone Mesa').fire('click');
    page.button('Dust-Up').fire('click');
    expect(rows(page)).toEqual([['false', 'Wreck 2 rivals'], ['false', 'Wreck 3 rivals'], ['false', 'Wreck 5 rivals without being wrecked']]);
    page.button('Career').fire('click');
    page.button('Saltwind Harbor').fire('click');
    page.button('Gull Show').fire('click');
    expect(rows(page)).toEqual([
      ['true', 'Score 2,500 points from air tricksWon'],
      ['true', 'Score 3,500 points from air tricksWon'],
      ['false', 'Score 4,500 points from air tricksNext'],
    ]);
    session.destroy();
  }));

test('the career list says which goal is next at each event', () =>
  app((page, root) => {
    const session = mountOvercrest(root, started(), () => {}, art);
    page.button('Saltwind Harbor').fire('click');
    expect(texts(page, 'span.oc-aim').map((t) => t.trim())).toEqual(['All 3 goals done', 'Next goal Wreck 4 rivals', 'Next goal Score 4,500 from air tricks']);
    page.button('Redstone Mesa').fire('click');
    expect(texts(page, 'span.oc-aim')[0]).toBe('Goal Finish in the top 3');
    // A place still shut asks for stars; it has no goal to chase yet.
    page.button('Lantern City').fire('click');
    expect(texts(page, 'span.oc-aim')).toEqual([]);
    session.destroy();
  }));

test('the goal sign counts wrecks, cheers each star once and moves on to the next', () =>
  app(async (page, root) => {
    const seen: { race?: Sim } = {};
    const session = mountOvercrest(root, initial(), () => {}, watched(seen));
    page.button('Quayside Bumpers').fire('click');
    page.button('Start').fire('click');
    await page.pass(4500); // past the countdown and "Go!"
    const goal = find(page, 'div.oc-goal'), shout = find(page, 'span.oc-shout');
    const stars = () => goal.querySelectorAll('i.oc-star').map((s) => s.dataset.met);
    expect([goal.textContent, goal.dataset.won]).toEqual(['GoalWreck 3 rivals0/3wrecked', 'false']);
    seen.race!.takedowns = 2;
    await page.pass(50);
    expect(goal.textContent).toBe('GoalWreck 3 rivals2/3wrecked');
    expect(stars()).toEqual(['false', 'false', 'false']);
    seen.race!.takedowns = 3;
    await page.pass(100);
    expect([goal.textContent, goal.dataset.won, shout.textContent, shout.dataset.on]).toEqual(['Goal done!Wreck 3 rivals3/3wrecked', 'true', '1 star!', 'true']);
    expect(stars()).toEqual(['true', 'false', 'false']);
    await page.pass(2000);
    expect([goal.textContent, goal.dataset.won]).toEqual(['GoalWreck 4 rivals3/4wrecked', 'false']);
    expect(shout.textContent).not.toContain('star');
    session.destroy();
  }));

test('a place in a race is only cheered at the line', () =>
  app(async (page, root) => {
    const seen: { race?: Sim } = {};
    const session = mountOvercrest(root, initial(), () => {}, watched(seen));
    page.button('Promenade Dash').fire('click');
    page.button('Start').fire('click');
    await page.pass(4500); // past the countdown and "Go!"
    const goal = find(page, 'div.oc-goal');
    seen.race!.racers[0].s = 3000; // out in front
    await page.pass(100);
    expect([goal.textContent, goal.dataset.won]).toEqual(['GoalStay in 1st place1stright now', 'false']);
    seen.race!.racers[0].s = 1e5;
    await page.pass(100);
    expect([goal.textContent, goal.dataset.won, find(page, 'span.oc-shout').textContent]).toEqual(['Goal done!Finish 1st1stplace', 'true', '3 stars!']);
    session.destroy();
  }));

test('the result shows which goals were met and which were missed', () =>
  app(async (page, root) => {
    const seen: { race?: Sim } = {};
    let saved = initial();
    const session = mountOvercrest(root, saved, (s) => (saved = s), watched(seen));
    page.button('Quayside Bumpers').fire('click');
    page.button('Start').fire('click');
    await page.pass(4500); // past the countdown and "Go!"
    // Enough wrecks for all three, but the third asks for a clean car as well.
    Object.assign(seen.race!, { takedowns: 5, crashes: 1 });
    seen.race!.racers[0].s = 1e5;
    await page.pass(2500);
    const card = find(page, 'div.side-cover');
    expect(card.dataset.kind).toBe('result');
    expect(rows(page)).toEqual([['true', 'Wreck 3 rivalsDone'], ['true', 'Wreck 4 rivalsDone'], ['false', 'Wreck 5 rivals without being wreckedMissed']]);
    expect(card.textContent).toContain('2 of 3 goals done');
    expect(card.textContent).toContain('You wrecked 5 rivals, but you were wrecked too.');
    expect(saved.stars).toEqual({ 'harbor-2': 2 });
    session.destroy();
  }));

test('a stunt show result lists its three scores', () =>
  app(async (page, root) => {
    const seen: { race?: Sim } = {};
    const session = mountOvercrest(root, initial(), () => {}, watched(seen));
    page.button('Gull Show').fire('click');
    page.button('Start').fire('click');
    await page.pass(4500);
    seen.race!.score = 2500;
    seen.race!.racers[0].s = 1e5;
    await page.pass(2500);
    expect(rows(page)).toEqual([['true', 'Score 2,500 pointsDone'], ['false', 'Score 3,500 pointsMissed'], ['false', 'Score 4,500 pointsMissed']]);
    expect(find(page, 'div.side-cover').textContent).toContain('You scored 2,500 points from air tricks.');
    session.destroy();
  }));
