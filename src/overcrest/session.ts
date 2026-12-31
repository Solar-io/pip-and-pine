// Career, garage, the race and its cards. The picture is the view's business;
// this builds the page around it, as laid out at the end of contract.ts.
import type { Session } from '../contract';
import { mountHost } from '../side/host';
import { arcadeSound, audioSettings, engineSound, playMusic, sirenSound } from '../sound';
import type { CarDef, CarId, Pad, PlaceId } from './contract';
import { CARS, CAR_IDS } from './cars';
import { eventById, EVENTS, figure, goalText, MAX_LEVEL, MAX_STARS, ordinal, placeName, PLACES, STATS, UNLOCK, UPGRADE_PRICES, type EventDef } from './events';
import { aim, cheer, shortGoal } from './goals';
import { thumbReader, type ThumbReader } from './input';
import { createRace, met, position, stars, step, type Sim } from './sim';
import { buy, levels, open, settle, total, upgrade, welcome, type OvercrestState } from './state';
import { TRACKS } from './tracks';
import { carPortrait, makeView } from './view';

const picture = { makeView, carPortrait };

type Choice = [label: string, run: () => void, primary?: boolean];
const clockText = (t: number) => {
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};
const starText = (n: number) => '★★★'.slice(0, n) + '☆☆☆'.slice(n);
const CHEER = 1.8; // seconds the goal sign and the big words celebrate a star
const STAT_NAMES = { speed: 'Speed', accel: 'Acceleration', grip: 'Grip', nitro: 'Nitro' };

export function mountOvercrest(root: HTMLElement, saved: OvercrestState, save: (state: OvercrestState, finished: boolean) => void, art = picture): Session {
  const state = welcome(structuredClone(saved));
  const persist = () => save(structuredClone(state), false);
  const sfx = arcadeSound('overcrest');
  let race: Sim | undefined;
  let cover: HTMLElement | undefined;
  let kind = ''; // which cover is up
  let place: PlaceId = 'harbor'; // behind the menus
  let viewing: CarId = state.car; // in the garage
  let done = 0; // seconds since the line
  let paid: { stars: number; credits: number } | undefined; // banked as the line is crossed
  let cheered = { stars: 0, until: 0 }; // the most goals met this run, and the race time to stop celebrating
  let view: ReturnType<typeof makeView> = null;

  let reader!: ThumbReader;
  const host = mountHost<Pad>(
    root,
    'Overcrest',
    {
      step: tick,
      own: paint,
      halt: () => (kind === 'pause' ? resume() : kind ? undefined : pause()),
    },
    (surface, live, signal) => (reader = thumbReader()(surface, live, signal) as ThumbReader),
  );
  const { side, hud, layer, canvas } = host;
  side.dataset.game = 'overcrest';
  side.dataset.running = 'false';
  side.dataset.view = 'menu';
  view = art.makeView(canvas);

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text = '') => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    el.textContent = text;
    return el;
  };
  const button = (name: string, text: string, run: () => void) => {
    const el = make('button', name, text);
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  };

  const star = (won: boolean) => {
    const el = make('i', 'oc-star');
    el.dataset.met = String(won);
    el.setAttribute('aria-hidden', 'true');
    return el;
  };

  // ---- The dashboard ----
  const [pos, time, progress, speed, nitro, goal, shout] = ['pos', 'time', 'progress', 'speed', 'nitro', 'goal', 'shout'].map((name) => {
    const el = make(name === 'pos' ? 'strong' : name === 'goal' ? 'div' : 'span', `oc-${name}`);
    hud.append(el);
    return el;
  });
  const goalHead = make('small', '', 'Goal'), goalStars = make('span', 'oc-pips'), goalLine = make('strong', '');
  const goalCount = make('span', 'oc-count'), goalFigure = make('b', ''), goalUnit = make('small', '');
  const pips = [1, 2, 3].map(() => star(false));
  goalStars.append(...pips);
  goalCount.append(goalFigure, goalUnit);
  goal.append(goalHead, goalStars, goalLine, goalCount);
  const police = make('span', 'oc-police');
  police.setAttribute('role', 'status');
  police.dataset.on = 'false';
  hud.append(police);
  const menu = button('side-pause', 'Ⅱ', () => (kind ? undefined : pause()));
  menu.setAttribute('aria-label', 'Pause');
  menu.hidden = true;
  hud.append(menu);
  const write = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  function dashboard(sim: Sim) {
    const p = sim.racers[0];
    write(pos, `${ordinal(position(sim))} /${sim.racers.length}`);
    write(time, clockText(sim.time));
    progress.style.setProperty('--p', Math.min(1, p.s / TRACKS[sim.track].length).toFixed(3));
    write(speed, `${Math.round(p.speed * 3.6)} km/h`);
    nitro.style.setProperty('--n', p.nitro.toFixed(2));
    nitro.dataset.full = String(p.nitro >= 0.999);
    const won = sim.time < cheered.until ? cheered.stars : 0;
    const now = won ? cheer(sim, won) : aim(sim);
    write(goalHead, won ? 'Goal done!' : 'Goal');
    write(goalLine, now.text);
    write(goalFigure, now.count);
    write(goalUnit, now.unit);
    pips.forEach((pip, i) => (pip.dataset.met = String(i < now.stars)));
    goal.dataset.won = String(!!won);
    goal.dataset.share = String(now.share !== undefined);
    goal.style.setProperty('--share', (now.share ?? 0).toFixed(3));
    const count = sim.time < 0 ? String(Math.ceil(-sim.time)) : sim.time < 0.8 ? 'Go!' : '';
    const words = count || (won ? `${won} star${won > 1 ? 's' : ''}!` : sim.shout.age < 1.4 ? sim.shout.text : '');
    write(shout, words);
    const cop = sim.cop?.phase !== 'wrecked' ? sim.cop : undefined, left = !!cop && cop.side < 0; // its side, not where it is this instant
    // Said once when it sets off, and again only when there is something to do.
    const warning = !cop ? '' : `${left ? '◀ ' : ''}Police!${cop.phase === 'ram' && !cop.target ? ' Swerve!' : ''}${left ? '' : ' ▶'}`;
    write(police, warning);
    police.dataset.on = String(!!cop);
    police.dataset.side = left ? 'left' : 'right';
    shout.dataset.on = String(!!words);
  }

  // ---- Cards ----
  function close() {
    cover?.remove();
    cover = undefined;
    kind = '';
  }
  function panel(name: string, heading: string, body: HTMLElement[], choices: Choice[]) {
    close();
    kind = name;
    cover = make('div', 'side-cover');
    cover.setAttribute('role', 'group');
    cover.setAttribute('aria-label', heading);
    cover.dataset.kind = name;
    cover.append(make('h2', 'side-title', heading), ...body);
    const list = make('div', 'side-menu');
    for (const [label, run, primary] of choices) list.append(button(primary ? 'side-primary' : '', label, run));
    cover.append(list);
    layer.append(cover);
    (cover.querySelector<HTMLButtonElement>('.side-primary') ?? cover.querySelector('button'))?.focus?.({ preventScroll: true });
  }
  const line = (text: string, name = '') => make('p', name, text);
  // The goals on their green sign: a star each, filled in once won.
  function sign(event: EventDef, won: number, head: string, tag: (i: number) => string, words = goalText) {
    const el = make('div', 'oc-sign'), list = make('ol', '');
    event.goals.forEach((_, i) => {
      const row = make('li', '');
      row.dataset.met = String(i < won);
      row.append(star(i < won), make('span', '', words(event, i + 1)));
      if (tag(i)) row.append(make('em', '', tag(i)));
      list.append(row);
    });
    el.append(make('small', '', head), list);
    return el;
  }
  // The shell's own controls stay the single source of rules, sound and leaving.
  const shell = (id: string) => () => document.getElementById(id)?.click();
  const soundChoice = (id: 'sound' | 'music'): Choice => {
    const which = id === 'sound' ? 'effects' : 'music';
    const name = id === 'sound' ? 'Sound' : 'Music';
    const label = () => `${name} ${audioSettings()[which] ? 'on' : 'off'}`;
    return [
      label(),
      () => {
        shell(id)();
        const found = [...(cover?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.startsWith(name));
        if (found) found.textContent = label();
        if (id === 'music') playMusic(kind === 'pause' ? null : 'overcrest');
      },
    ];
  };
  const leave = (): Choice[] => [['How to play', shell('how')], soundChoice('sound'), soundChoice('music'), ['Full screen', shell('fullscreen')], ['All games', shell('library')]];

  function idle() {
    race = undefined;
    menu.hidden = true;
    host.run(false);
    side.dataset.view = 'menu';
    engineSound(null);
    playMusic('overcrest');
  }

  function career() {
    idle();
    state.event = null;
    persist();
    const places = make('div', 'oc-places');
    for (const id of PLACES) {
      const shut = total(state) < UNLOCK[id];
      const tab = button('', shut ? `${placeName(id)} · ${UNLOCK[id]}★` : placeName(id), () => {
        place = id;
        career();
      });
      tab.setAttribute('aria-pressed', String(id === place));
      if (shut) {
        tab.dataset.locked = 'true';
        tab.setAttribute('aria-label', `${placeName(id)}, locked: opens at ${UNLOCK[id]} stars`);
      }
      places.append(tab);
    }
    const events = make('div', 'oc-events');
    for (const e of EVENTS.filter((e) => e.place === place)) {
      const card = button('oc-event', '', () => grid(e));
      card.disabled = !open(state, e);
      const best = state.stars[e.id] ?? 0;
      const goal = make('span', card.disabled ? '' : 'oc-aim');
      if (card.disabled) goal.textContent = `Opens at ${UNLOCK[e.place]} stars`;
      else goal.append(make('em', '', best === 3 ? 'All 3 goals done' : best ? 'Next goal' : 'Goal'), best === 3 ? '' : ` ${shortGoal(e, best + 1)}`);
      card.append(make('strong', '', e.name), goal, make('b', 'oc-stars', starText(best)));
      events.append(card);
    }
    panel('career', 'Overcrest', [line(`${state.credits} credits · ${total(state)} of ${MAX_STARS} stars`, 'oc-credits'), places, events], [
      ['Garage', garage, true],
      ...leave(),
    ]);
  }

  function portrait(car: CarDef, width: number, height: number) {
    const el = make('canvas', 'oc-portrait');
    el.width = width * 2;
    el.height = height * 2;
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.setAttribute('aria-hidden', 'true');
    const ctx = el.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      art.carPortrait(ctx, car, width, height);
    }
    return el;
  }
  function garage() {
    // Picking a car draws the page again: stay where the reader was.
    const before = kind === 'garage' ? [cover?.scrollTop, cover?.querySelector('.oc-cars')?.scrollTop] : [];
    idle();
    const cars = make('div', 'oc-cars');
    for (const id of CAR_IDS) {
      const car = CARS[id];
      const owned = state.owned.includes(id);
      const card = button('oc-car', '', () => {
        viewing = id;
        if (owned) state.car = id;
        persist();
        garage();
      });
      card.setAttribute('aria-pressed', String(id === viewing));
      card.append(portrait(car, 96, 56), make('strong', '', car.name), make('span', '', state.car === id ? 'Driving' : owned ? 'In the garage' : `${car.price} credits`));
      cars.append(card);
    }
    const car = CARS[viewing];
    const owned = state.owned.includes(viewing);
    const stats = make('div', 'oc-stats');
    const have = levels(state, viewing);
    for (const stat of STATS) {
      const value = car.stats[stat] + have[stat];
      const bar = make('span', 'oc-stat', `${STAT_NAMES[stat]} ${value}`);
      bar.style.setProperty('--v', (value / (10 + MAX_LEVEL)).toFixed(2));
      stats.append(bar);
      if (!owned) continue;
      const price = UPGRADE_PRICES[have[stat]];
      const up = button('oc-upgrade', price === undefined ? `${STAT_NAMES[stat]} is at its best` : `Upgrade ${STAT_NAMES[stat].toLowerCase()} · ${price}`, () => {
        if (!upgrade(state, stat)) return;
        persist();
        garage();
      });
      up.disabled = price === undefined || state.credits < price;
      stats.append(up);
    }
    panel('garage', 'Garage', [line(`${state.credits} credits`, 'oc-credits'), cars, line(car.blurb), stats], [
      ...(owned ? [] : ([[`Buy ${car.name} · ${car.price}`, () => {
        if (!buy(state, viewing)) return;
        persist();
        garage();
      }, true]] as Choice[])),
      ['Back', career, owned],
    ]);
    const buying = [...cover!.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.startsWith('Buy '));
    if (buying) buying.disabled = state.credits < car.price;
    cars.scrollTop = before[1] ?? 0;
    if (before[0]) cover!.scrollTop = before[0];
  }

  // ---- The race ----
  function grid(event: EventDef) {
    idle();
    place = event.place;
    state.event = event.id;
    persist();
    const best = state.stars[event.id] ?? 0;
    // Each control stays in one piece when the line wraps.
    const help = make('p', 'oc-help');
    help.append(...(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
      ? ['Arrows or A and D steer.', 'Shift, Z or Down drifts.', 'Space, X or Up burns nitro.']
      : ['Left thumb drags to steer.', 'Right thumb holds Drift and Nitro.']).flatMap((words) => [make('span', '', words), ' ']));
    panel(
      'grid',
      event.name,
      [
        line(`${placeName(event.place)} · ${CARS[state.car].name}`),
        sign(event, best, 'Your goals: a star for each', (i) => (i < best ? 'Won' : best && i === best ? 'Next' : '')),
        help,
      ],
      [['Start', () => start(event), true], ['Garage', garage], ['Career', career], ['All games', shell('library')]],
    );
  }
  function start(event: EventDef) {
    close();
    state.event = event.id;
    persist();
    race = createRace(event, state.car, levels(state), Math.floor(Math.random() * 0xffffffff));
    done = 0;
    paid = undefined;
    cheered = { stars: 0, until: 0 };
    side.dataset.view = 'race';
    menu.hidden = false;
    dashboard(race);
    playMusic('overcrest');
    sfx(race);
    host.run(true);
  }
  // Scored the moment it is settled, so leaving in the run-off changes nothing.
  function bank(sim: Sim) {
    const won = stars(sim);
    paid = { stars: won, credits: settle(state, sim.event, won, sim.takedowns) };
    persist();
  }
  function finish(sim: Sim) {
    const event = sim.event;
    const won = paid!.stars;
    const placed = position(sim);
    host.run(false);
    menu.hidden = true;
    side.dataset.view = 'menu';
    engineSound(null);
    const list = make('ol', 'oc-results');
    const order = sim.racers.map((r, i) => ({ r, i, at: position(sim, i) })).sort((a, b) => a.at - b.at);
    for (const { r, i } of order) {
      const row = make('li', '', r.finished ? `${r.name} · ${clockText(r.finished)}` : r.name);
      if (!i) row.dataset.you = 'true';
      list.append(row);
    }
    const earned = make('div', 'oc-earned', `+${paid!.credits} credits`);
    const summary = event.kind === 'race' ? `You finished ${ordinal(placed)}.`
      : event.kind === 'stunt' ? `You scored ${figure(sim.score)} points from air tricks.`
      : `You wrecked ${sim.takedowns} rival${sim.takedowns === 1 ? '' : 's'}${sim.crashes && sim.takedowns >= event.goals[2] ? ', but you were wrecked too' : ''}.`;
    const goals = sign(event, won, `${won} of 3 goals done`, (i) => (i < won ? 'Done' : 'Missed'),
      // The line above has just said where the points come from.
      event.kind === 'stunt' ? (e, n) => `Score ${figure(e.goals[n! - 1])} points` : goalText);
    const next = EVENTS[EVENTS.indexOf(event) + 1];
    const onward: Choice[] = won && next && open(state, next) ? [['Next event', () => grid(next), true], ['Again', () => grid(event)]] : [['Try again', () => grid(event), true]];
    panel('result', won ? `${event.name}: done` : 'Not this time', [line(summary), goals, list, earned], [...onward, ['Garage', garage], ['Career', career]]);
  }

  function pause() {
    if (!race || kind === 'result') return;
    if (paid) return finish(race);
    host.run(false);
    playMusic(null);
    engineSound(null);
    persist();
    // A race's goals wait for the line; the others are done as they are reached.
    const event = race.event, won = event.kind === 'race' ? 0 : met(race);
    panel('pause', 'Paused', [line(event.name), sign(event, won, 'Your goals: a star for each', (i) => (i < won ? 'Done' : ''))], [['Resume', resume, true], ['Restart', () => start(event)], ['Quit race', career], ...leave()]);
  }
  function resume() {
    close();
    playMusic('overcrest');
    if (race) host.run(true);
  }

  function tick(pad: Pad) {
    if (!race) return;
    step(race, pad);
    sfx(race);
    const reached = race.event.kind === 'race' ? stars(race) : met(race);
    if (reached > cheered.stars) {
      cheered = { stars: reached, until: race.time + CHEER };
      sfx({ cues: ['star'] });
    }
    if (!race.racers[0].finished) return;
    if (!paid) bank(race);
    if ((done += 1 / 60) > 1.2) finish(race);
  }
  function paint(width: number, height: number, clock: number, ratio: number) {
    if (race) {
      dashboard(race);
      reader.show(race.racers[0].nitro);
      if (host.running()) {
        engineSound(race.racers[0].speed);
        const cop = race.cop?.phase !== 'wrecked' ? race.cop : undefined;
        sirenSound(cop ? 1 / (1 + Math.abs(cop.s - race.racers[0].s) / 40) : null, race.time);
      }
    }
    view?.draw(race, race?.track ?? place, clock, width, height, ratio);
  }

  // Come back to where the save left off.
  const waiting = eventById(state.event);
  place = waiting?.place ?? [...PLACES].reverse().find((id) => total(state) >= UNLOCK[id])!;
  if (!view) {
    host.run(false);
    panel('nogl', 'Overcrest needs 3D', [line('This browser could not start WebGL, which draws the race. Try another browser, or turn hardware acceleration on. Your career is saved.')], [['All games', shell('library'), true]]);
  } else if (waiting) grid(waiting);
  else career();

  return {
    pause() {
      if (!kind) pause();
      else persist();
    },
    destroy() {
      engineSound(null);
      close();
      view?.destroy();
      host.destroy();
    },
  };
}
