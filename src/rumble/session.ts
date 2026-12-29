// The whole game on screen: the tour and garage laid over the arena, the race, and what it paid.
import type { Session } from '../contract';
import { arcadeSound, audioSettings, playMusic } from '../sound';
import { STEP, nitroCapacity, pointAt, standings, wrapAngle } from '../trucks';
import { bodies, bosses, events, eventOf, FIELD, lineup, ME, paints, towns, type Body, type Event as Night, type Look } from './career';
import type { Hearing } from './cues';
import { openGl } from './gl/scene';
import { createStage, type Stage } from './gl/stage';
import { controls } from './input';
import { createMinimap } from './minimap';
import { done, flip, hang, lap, outOfTime, earned, placeOf, rivalsOf, startHeat, tick, trackOf, type Call, type Heat } from './race';
import type { Result } from './result';
import { beaten, bodyOpen, buy, nextUp, open, parts, prices, settle, snapshot, townOpen, wins, type RumbleState } from './state';
import { layouts } from './tracks';

type View = 'tour' | 'garage' | 'race' | 'paused' | 'flag' | 'results' | 'dark';
type Choice = [label: string, run: () => void, primary?: boolean];
export const ordinal = (n: number) => ['1st', '2nd', '3rd'][n - 1] ?? `${n}th`;
export const money = (n: number) => '$' + n.toLocaleString('en-US');
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const NUMBER = 27; // the player's own

export function mountRumble(root: HTMLElement, saved: RumbleState, save: (state: unknown, finished: boolean) => void): Session {
  const state = structuredClone(saved);
  // A race saved on the old courses can't be picked up again; the tour carries on without it.
  if (state.heat && !('course' in state.heat)) state.heat = null;
  const persist = () => save(snapshot(state), false);
  const sfx = arcadeSound('rumble');
  const hearing: Hearing = { cues: [], speed: 0, load: 0, slide: false, air: false, rival: 0 };
  const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();
  const { signal } = abort;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text = '', parent?: HTMLElement) => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text) el.textContent = text;
    parent?.append(el);
    return el;
  };
  const button = (name: string, text: string, run: () => void, parent?: HTMLElement) => {
    const el = make('button', name, text, parent);
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  };

  // ---- The screen ----------------------------------------------------------------
  const page = make('section', 'rumble', '', root);
  page.setAttribute('aria-label', 'Rumble Bowl');
  const canvas = make('canvas', 'rb-canvas', '', page);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Monster trucks racing in a stadium');
  const surface = make('div', 'rb-touch', '', page);
  const pad = (name: string, text: string) => {
    const el = make('i', `rb-pad ${name}`, '', surface);
    el.setAttribute('aria-hidden', 'true');
    make('b', '', text, el);
    return el;
  };
  const stick = make('i', 'rb-stick', '', surface);
  stick.setAttribute('aria-hidden', 'true');
  const slidePad = pad('rb-slide', 'Slide'),
    nitroPad = pad('rb-nitro', 'Nitro');
  const hud = make('header', 'rb-hud', '', page);
  const score = make('div', 'rb-score', '', hud);
  const place = make('strong', 'rb-place', '', score),
    lapText = make('span', 'rb-lap', '', score);
  const tank = make('div', 'rb-tank', '', score);
  tank.setAttribute('role', 'img');
  make('span', '', 'Nitro', tank);
  const fuel = make('i', '', '', tank);
  const pauseButton = button('rb-pause', '', () => pause(), hud);
  pauseButton.setAttribute('aria-label', 'Pause');
  const call = make('p', 'rb-call', '', page);
  call.setAttribute('role', 'status');
  const count = make('p', 'rb-count', '', page);
  count.setAttribute('aria-hidden', 'true');
  const tip = make('p', 'rb-tip', '', page);
  const map = createMinimap(make('canvas', 'rb-map', '', page));
  const layer = make('div', 'rb-layer', '', page);

  // ---- State of play ---------------------------------------------------------------
  let view: View = 'tour';
  let picked: Night = state.heat ? eventOf(state.heat.event)! : nextUp(state);
  let town = picked.town;
  let heat: Heat | null = null;
  let loaded: Night | undefined,
    due = 0;
  let stage: Stage | undefined;
  let result: Result | undefined;
  let flagAt = 0;
  let width = 0,
    height = 0,
    ratio = 1,
    quality = 0,
    stale = true;
  let last = 0,
    owed = 0,
    raf = 0,
    slow = 0,
    timed = 0;
  let lost = false;
  const levels = [2, 1.5, 1.2, 1];

  const look = (): Look => ({ body: state.body, ...paintOf(state.paint), number: NUMBER });
  const paintOf = (i: number) => ({ paint: paints[i].paint, trim: paints[i].trim });
  const running = () => view === 'race';
  const pads = controls({ surface, stick, slide: slidePad, nitro: nitroPad }, running, signal);

  function show(next: View) {
    view = next;
    page.dataset.view = next;
    stale = true;
  }

  // ---- Panels ------------------------------------------------------------------------
  function panel(name: string, heading: string) {
    layer.replaceChildren();
    const el = make('div', `rb-panel rb-${name}`, '', layer);
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', heading);
    return el;
  }
  const focus = (el?: Element | null) => (el as HTMLElement | undefined)?.focus({ preventScroll: true });

  // The shell's own controls stay the single source of rules, sound and leaving.
  const shell = (id: string) => () => document.getElementById(id)?.click();
  function audio(id: 'sound' | 'music', parent: HTMLElement) {
    const which = id === 'sound' ? 'effects' : 'music';
    const label = () => `${id === 'sound' ? 'Sound' : 'Music'} ${audioSettings()[which] ? 'on' : 'off'}`;
    const el = button('', label(), () => {
      shell(id)();
      el.textContent = label();
    }, parent);
  }

  function lock() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3 7h10v7H3z');
    svg.append(path);
    return svg;
  }

  function tour(refocus = '') {
    show('tour');
    playMusic('rumble');
    heat = null;
    const here = towns[town];
    const nights = events.filter((e) => e.town === town);
    const el = panel('tour', 'Tour');
    const top = make('div', 'rb-top', '', el);
    const names = make('div', '', '', top);
    make('h2', 'rb-title', here.name, names);
    make('p', 'rb-sub', here.arena, names);
    cash(top);

    const row = make('div', 'rb-towns', '', el);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Towns');
    towns.forEach((t, i) => {
      const free = townOpen(state, i);
      const b = button('', '', () => {
        if (!townOpen(state, i)) return;
        town = i;
        const list = events.filter((e) => e.town === i && open(state, e));
        pick(list.find((e) => state.best[e.id] !== 1) ?? list[0]);
        tour('.rb-towns [aria-pressed="true"]');
      }, row);
      b.append(['Marlow', 'Calloway', 'Cinder', 'Juniper'][i]);
      if (!free) b.append(lock());
      b.disabled = !free;
      b.setAttribute('aria-pressed', String(i === town));
      b.setAttribute('aria-label', free ? t.name : `${t.name}, locked. Win the final before it.`);
    });

    const list = make('div', 'rb-events', '', el);
    for (const e of nights) {
      const free = open(state, e);
      const best = state.best[e.id];
      const b = button('rb-event', '', () => {
        pick(e);
        tour(`[data-event="${e.id}"]`);
      }, list);
      b.dataset.event = e.id;
      b.disabled = !free;
      b.setAttribute('aria-pressed', String(e === picked));
      const words = make('span', '', '', b);
      make('strong', '', e.name, words);
      make('small', '', free ? `${layouts[e.layout].road} · ${e.laps} laps` : 'Finish both heats in the top three', words);
      const tag = make('em', 'rb-tag', !free ? 'Locked' : best === 1 ? 'Won' : best ? `Best ${ordinal(best)}` : e.boss ? 'Final' : 'New', b);
      tag.dataset.tone = !free ? 'off' : best === 1 ? 'good' : best ? 'plain' : 'new';
    }
    const boss = bosses[here.boss];
    make(
      'p',
      'rb-note',
      picked.boss
        ? beaten(state, town)
          ? `You beat ${boss.driver}. ${boss.truck} is in your garage.`
          : `${boss.driver} drives ${boss.truck}. Win and the truck is yours${towns[town + 1] ? `, and ${towns[town + 1].name} opens` : ''}.`
        : here.line,
      el,
    );
    const go = make('div', 'rb-go', '', el);
    const race = button('rb-primary', 'Race', () => begin(picked), go);
    const ready = affordable();
    const shop = button('rb-second', 'Garage', () => garage(), go);
    if (ready) shop.dataset.ready = 'true';
    if (ready) shop.setAttribute('aria-label', 'Garage, upgrade ready');
    const more = make('div', 'rb-more', '', el);
    if (state.raced || state.cash) button('', 'New tour', shell('new'), more);
    button('', 'How to play', shell('how'), more);
    audio('sound', more);
    audio('music', more);
    button('', 'All games', shell('library'), more);
    focus(refocus ? el.querySelector(refocus) : race);
  }
  function pick(e: Night) {
    picked = e;
    town = e.town;
    due = performance.now() + (loaded ? 90 : 0);
  }
  const affordable = () => parts.some((p) => (prices[state.upgrades[p.id]] ?? Infinity) <= state.cash);
  function cash(parent: HTMLElement) {
    const el = make('p', 'rb-cash', money(state.cash), parent);
    make('span', '', 'to spend', el);
    return el;
  }

  function garage(refocus = '') {
    show('garage');
    const el = panel('garage', 'Garage');
    const top = make('div', 'rb-top', '', el);
    const names = make('div', '', '', top);
    make('h2', 'rb-title', 'Garage', names);
    make('p', 'rb-sub', truckName(state.body), names);
    cash(top);

    const row = make('div', 'rb-bodies', '', el);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Trucks');
    bodies.forEach((body, i) => {
      const free = bodyOpen(state, body);
      const b = button('', ['Pickup', 'Hay', 'Van', 'Bull', 'Crown'][i], () => {
        state.body = body;
        persist();
        stage?.dress(look());
        garage(`.rb-bodies [aria-pressed="true"]`);
      }, row);
      if (!free) b.append(lock());
      b.disabled = !free;
      b.setAttribute('aria-pressed', String(body === state.body));
      b.setAttribute('aria-label', free ? truckName(body) : `${truckName(body)}, locked. Beat ${bosses[i - 1].driver} to win it.`);
    });
    const tins = make('div', 'rb-paints', '', el);
    tins.setAttribute('role', 'group');
    tins.setAttribute('aria-label', 'Paint');
    paints.forEach((p, i) => {
      const b = button('', '', () => {
        state.paint = i;
        persist();
        stage?.dress(look());
        garage(`.rb-paints [aria-pressed="true"]`);
      }, tins);
      b.style.setProperty('--paint', p.paint);
      b.style.setProperty('--trim', p.trim);
      b.setAttribute('aria-label', p.name);
      b.setAttribute('aria-pressed', String(i === state.paint));
    });

    const list = make('div', 'rb-parts', '', el);
    for (const part of parts) {
      const level = state.upgrades[part.id],
        price = prices[level];
      const line = make('div', 'rb-part', '', list);
      const words = make('span', '', '', line);
      make('strong', '', part.name, words);
      make('small', '', part.does, words);
      const pips = make('span', 'rb-pips', '', line);
      pips.setAttribute('role', 'img');
      pips.setAttribute('aria-label', `Level ${level} of 4`);
      for (let i = 0; i < 4; i++) make('i', i < level ? 'on' : '', '', pips);
      const b = button('rb-buy', price === undefined ? 'Best' : money(price), () => {
        if (!buy(state, part.id)) return;
        hearing.cues.push('trick');
        sfx(hearing);
        hearing.cues = [];
        persist();
        garage(`[data-part="${part.id}"]`);
      }, line);
      b.dataset.part = part.id;
      b.disabled = price === undefined || price > state.cash;
      b.setAttribute('aria-label', price === undefined ? `${part.name} is as good as it gets` : `Upgrade ${part.name} for ${money(price)}`);
    }
    const go = make('div', 'rb-go', '', el);
    const back = button('rb-primary', 'Done', () => tour('.rb-second'), go);
    const again = refocus && el.querySelector<HTMLButtonElement>(refocus);
    focus(again && !again.disabled ? again : back);
  }
  const truckName = (body: Body) => (body === 'pickup' ? 'Pinecone' : bosses[bodies.indexOf(body) - 1].truck);

  function pause() {
    if (view !== 'race') return;
    show('paused');
    pads.reset();
    playMusic(null);
    persist();
    paused('Paused', `${picked.name} · ${ordinal(placeOf(heat!))} on lap ${lap(heat!, picked)} of ${picked.laps}`);
  }
  function paused(heading: string, line: string) {
    const el = panel('stop', heading);
    make('h2', 'rb-title', heading, el);
    make('p', 'rb-sub', line, el);
    const menu = make('div', 'rb-menu', '', el);
    const resume = button('rb-primary', 'Resume', carryOn, menu);
    button('', 'Restart race', () => begin(picked), menu);
    button('', 'Leave race', leave, menu);
    button('', 'How to play', shell('how'), menu);
    button('', 'Full screen', shell('fullscreen'), menu);
    audio('sound', menu);
    audio('music', menu);
    button('', 'New tour', shell('new'), menu);
    button('', 'All games', shell('library'), menu);
    focus(resume);
  }
  function carryOn() {
    layer.replaceChildren();
    show('race');
    owed = 0;
    playMusic('rumble');
  }
  function leave() {
    state.heat = heat = null;
    persist();
    tour();
    loaded = undefined; // the grid goes back to how it was before the race
    due = 0;
  }

  // ---- Racing ------------------------------------------------------------------------
  function ready(e: Night, h: Heat) {
    map.load(trackOf(e), lineup(e, look()), ME);
    beat = 0;
    if (loaded !== e) stage?.load(e, trackOf(e), h.race, look());
    else stage?.enter(h.race);
    loaded = e;
    due = 0;
  }
  function begin(e: Night) {
    if (!stage || lost) return;
    picked = e;
    town = e.town;
    heat = state.heat = startHeat(e, state.upgrades);
    result = undefined;
    told.clear();
    say();
    hint();
    ready(e, heat);
    persist();
    carryOn();
    refresh(true);
  }
  const told = new Set<string>();
  let calling = 0,
    tipping = 0;
  function say(c?: Call) {
    call.textContent = c?.text ?? '';
    call.dataset.tone = c?.tone ?? '';
    calling = c ? 1.5 : 0;
    if (c && !calm) {
      call.classList.remove('rb-pop');
      void call.offsetWidth;
      call.classList.add('rb-pop');
    }
  }
  function hint(key = '', text = '', seconds = 4.2) {
    if (key) {
      if (told.has(key) || tipping > 0) return;
      told.add(key);
    }
    tip.textContent = text;
    tipping = text ? seconds : 0;
  }
  // The first few races teach each move at the moment it is useful, and then stop.
  function coach(h: Heat) {
    if (state.raced > 2) return;
    const me = h.race.trucks[ME];
    const touch = pads.touch();
    if (h.count > 0) return hint('steer', touch ? 'Drag anywhere on the left to steer. The gas is held for you.' : 'Steer with the arrows or A and D. The gas is held for you.', 5);
    if (me.air && hang(me) > 1.05 && me.pitch === 0) return hint('flip', touch ? 'Hold Flip until you’re the right way up' : 'Hold Space to flip, let go once you’re the right way up', 2.4);
    const track = trackOf(picked);
    const speed = Math.hypot(me.vx, me.vy);
    const bend = Math.abs(wrapAngle(pointAt(track, me.s + 30).angle - pointAt(track, me.s).angle));
    if (!me.air && bend > 0.75 && speed > 17) hint('slide', touch ? 'Turn and hold Slide, then straighten up for a boost' : 'Turn and hold Space to slide, then straighten up for a boost');
    else if (!me.air && bend < 0.2 && h.race.time > 14 && me.nitro > 1) hint('nitro', touch ? 'Hold Nitro on the straights. A landed flip refills it' : 'Hold Shift for nitro on the straights. A landed flip refills it');
  }

  function cueRace(h: Heat) {
    if (view === 'results') return; // the race goes on behind the panel, quietly
    const me = h.race.trucks[ME];
    for (const e of h.race.events) {
      const mine = e.truck === ME;
      const other = h.race.trucks[e.truck];
      const near = mine || Math.hypot(other.x - me.x, other.y - me.y) < 20;
      if (!near) continue;
      const cue =
        e.kind === 'land' ? (e.value > 8 ? 'land' : e.value > 3 ? 'thud' : '')
        : e.kind === 'jump' ? (e.value > 4 && mine ? 'jump' : '')
        : e.kind === 'bump' ? (e.value > 7 ? 'bump' : 'tap')
        : e.kind === 'pickup' ? (mine ? (trackOf(picked).pickups[e.value].kind === 'cash' ? 'coin' : 'can') : '')
        : e.kind === 'lap' ? (mine ? (e.value === h.race.laps - 1 ? 'last' : 'lap') : '')
        : e.kind === 'finish' ? (mine ? (e.value === 1 ? 'win' : 'over') : '')
        : e.kind === 'boost' ? (mine ? 'boost' : '')
        : e.kind === 'trick' ? (mine ? 'trick' : '')
        : e.kind === 'reset' ? ''
        : e.kind === 'wipe' ? 'botch'
        : e.kind === 'botch' ? ''
        : e.kind;
      if (cue) hearing.cues.push(cue);
    }
    hearing.speed = view === 'race' || view === 'flag' ? Math.max(6, Math.hypot(me.vx, me.vy)) : 0;
    hearing.load = (me.boost > 0 ? 0.6 : 0) + (firing ? 0.8 : 0);
    hearing.slide = me.drifting;
    hearing.air = me.air;
    let near = 40;
    h.race.trucks.forEach((t, i) => i !== ME && (near = Math.min(near, Math.hypot(t.x - me.x, t.y - me.y))));
    hearing.rival = 1 - near / 40;
    sfx(hearing);
    hearing.cues = [];
  }

  let firing = false,
    beat = 0, // seconds of slow motion left after a wipeout
    digit = -1;
  function step() {
    const h = heat!;
    const me = h.race.trucks[ME];
    const input = pads.read(STEP, { track: trackOf(picked), truck: me });
    if (view === 'race' && h.count === 0) {
      const now = input.nitro && me.nitro > 0 && !me.air;
      if (now && !firing) hearing.cues.push('nitro');
      firing = now;
    } else firing = false;
    stage!.before();
    const calls = tick(picked, h, input);
    stage!.heard(h.race.events);
    if (!calm && view === 'race' && h.race.events.some((e) => e.kind === 'wipe' && e.truck === ME)) beat = 0.7;
    const n = h.count > 0 ? Math.min(3, Math.ceil(h.count)) : 0;
    if (n !== digit) {
      digit = n;
      count.textContent = n ? String(n) : h.race.time < 0.2 ? 'Go!' : '';
      if (n) hearing.cues.push('light');
      else if (h.race.time < 0.2) hearing.cues.push('go');
    }
    if (h.count === 0 && h.race.time > 0.9 && count.textContent) count.textContent = '';
    cueRace(h);
    if (view !== 'race') return;
    if (h.havoc.wipes[ME] && state.raced < 3) hint('wipe', 'Wiped out? You’re back in a moment. Dodge the fire, barrels and swinging ball');
    if (calls.length) say(calls[calls.length - 1]);
    else if (me.wrong > 0.7 && calling <= 0) say({ text: 'Turn round', tone: 'bad' });
    if (calling > 0 && (calling -= STEP) <= 0) say();
    if (tipping > 0 && (tipping -= STEP) <= 0) hint();
    coach(h);
    if (h.race.events.some((e) => e.kind === 'lap' && e.truck === ME)) persist();
    if (done(h)) flagged(h);
  }
  function flagged(h: Heat) {
    const late = outOfTime(h);
    const at = late ? FIELD : placeOf(h);
    const order = standings(h.race);
    const time = h.race.trucks[ME].finish;
    result = settle(state, picked, at, h.crowd, earned(h, picked));
    persist();
    finish = { order: late ? [...order.filter((i) => i !== ME), ME] : order, time };
    // Somebody else takes the wheel for the lap of honour.
    const me = h.race.trucks[ME];
    me.ai = { skill: 0.4, drift: false, slow: 0, reverse: 0, tries: 0, mark: me.progress, since: 0 };
    say({ text: late ? 'Out of time' : at === 1 ? 'You win!' : `${ordinal(at)} place`, tone: at <= 3 && !late ? 'good' : 'plain' });
    hint();
    flagAt = 2.8;
    pads.reset();
    show('flag');
  }
  let finish: { order: number[]; time: number | null } = { order: [], time: null };

  function results() {
    show('results');
    playMusic(null);
    say();
    const r = result!;
    const el = panel('results', 'Result');
    const win = r.place === 1;
    const top = make('div', 'rb-top', '', el);
    const names = make('div', '', '', top);
    make(
      'h2',
      'rb-title',
      r.crowned ? 'Champion!' : finish.time === null ? 'Out of time' : win ? (picked.boss ? `You beat ${bosses[towns[picked.town].boss].driver}!` : 'You won!') : `${ordinal(r.place)} place`,
      names,
    );
    make('p', 'rb-sub', `${picked.name}${finish.time === null ? '' : ` · ${clock(finish.time)}`}`, names);
    const pay = make('p', 'rb-cash', `+${money(r.prize + r.crowd)}`, top);
    make('span', '', r.crowd ? `prize ${money(r.prize)}, crowd ${money(r.crowd)}` : `prize ${money(r.prize)}`, pay);

    const seats = rivalsOf(picked);
    const list = make('ol', 'rb-order', '', el);
    finish.order.forEach((i) => {
      const li = make('li', i === ME ? 'me' : '', '', list);
      const dot = make('i', '', '', li);
      const who = seats[i];
      dot.style.background = who?.paint ?? paints[state.paint].paint;
      make('span', '', who ? who.driver : 'You', li);
      make('small', '', who ? who.truck : truckName(state.body), li);
    });
    const news: string[] = [];
    if (r.crowned) news.push(wins(state) < events.length ? 'The Rumble Bowl is yours. Now win every race on the tour for gold.' : 'You won every race on the tour.');
    if (r.unlocked) news.push(`${truckName(r.unlocked)} is yours to drive.`);
    for (const e of r.opened) if (!e.boss && events.find((x) => x.town === e.town) === e) news.push(`${towns[e.town].name} is open.`);
    if (r.opened.some((e) => e.boss)) news.push(`${bosses[towns[picked.town].boss].driver} is waiting in the final.`);
    if (finish.time === null && !r.prize) news.push('No prize this time: it starts at half the laps. Have another go.');
    if (!news.length && !win && r.place > 3 && !picked.boss) news.push('A top-three finish gets you into the final.');
    if (!news.length && !win && picked.boss) news.push(`Win the final to move on.${affordable() ? ' An upgrade would help.' : ''}`);
    if (news.length) make('p', 'rb-note', news.join(' '), el);

    const go = make('div', 'rb-go', '', el);
    const next = nextUp(state);
    const on = next !== picked && (r.place <= 3 || !!r.opened.length);
    const first = on
      ? button('rb-primary', r.opened.includes(next) && next.town !== picked.town ? 'Next town' : 'Next race', () => {
          pick(next);
          tour();
        }, go)
      : button('rb-primary', 'Race again', () => begin(picked), go);
    const shop = button('rb-second', 'Garage', () => {
      if (on) pick(next);
      garage();
    }, go);
    if (affordable()) {
      shop.dataset.ready = 'true';
      shop.setAttribute('aria-label', 'Garage, upgrade ready');
    }
    const more = make('div', 'rb-more', '', el);
    if (on) button('', 'Race again', () => begin(picked), more);
    button('', 'Tour', () => {
      pick(picked);
      tour();
    }, more);
    button('', 'All games', shell('library'), more);
    focus(first);
  }

  // ---- Instruments ---------------------------------------------------------------------
  let shown = '';
  function refresh(force = false) {
    const h = heat;
    if (!h) return;
    const me = h.race.trucks[ME];
    const at = view === 'flag' && result ? result.place : placeOf(h);
    const key = `${at}|${lap(h, picked)}|${me.air}`;
    if (key !== shown || force) {
      shown = key;
      place.textContent = ordinal(at);
      make('small', '', `/${FIELD}`, place);
      lapText.textContent = `Lap ${lap(h, picked)} of ${picked.laps}`;
      slidePad.firstElementChild!.textContent = me.air ? 'Flip' : 'Slide';
      slidePad.dataset.air = String(me.air);
    }
    map.draw(h.race.trucks);
    const full = me.nitro / nitroCapacity(me.upgrades);
    fuel.style.transform = `scaleX(${full.toFixed(3)})`;
    tank.setAttribute('aria-label', `Nitro ${Math.round(full * 10) * 10}%`);
    nitroPad.dataset.empty = String(me.nitro <= 0.02);
    if (me.air) {
      const f = flip(me);
      slidePad.style.setProperty('--turned', String(Math.min(1, f.turns % 1 || (f.turns ? 1 : 0))));
      slidePad.dataset.safe = String(f.turns > 0.5 && f.safe);
    } else if (slidePad.dataset.safe) {
      slidePad.style.removeProperty('--turned');
      delete slidePad.dataset.safe;
    }
  }

  // ---- Every frame -----------------------------------------------------------------------
  function size() {
    const box = page.getBoundingClientRect();
    const w = Math.round(box.width) || window.innerWidth,
      h = Math.round(box.height) || window.innerHeight;
    const r = Math.min(levels[quality], window.devicePixelRatio || 1);
    if (w === width && h === height && r === ratio) return;
    const turned = !!width && w > h !== width > height;
    width = w;
    height = h;
    ratio = r;
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    stale = true;
    if (turned) pause();
  }
  // Drop the resolution, then the dust, if the phone can't keep up. A phone saving its battery
  // is held to 30 frames whatever we draw, so a step that didn't help is taken back.
  let tried: { mean: number; from: number } | undefined,
    settled = false;
  function watch(passed: number) {
    if (view !== 'race' || settled || passed > 0.09) return;
    slow += passed;
    if (++timed < 50) return;
    const mean = slow / timed;
    slow = timed = 0;
    if (tried && mean > tried.mean * 0.93) {
      quality = tried.from;
      settled = true;
      return;
    }
    tried = undefined;
    if (mean < 0.0215) return;
    const dpr = window.devicePixelRatio || 1;
    let next = quality + 1;
    while (next < levels.length - 1 && levels[next] >= dpr) next++;
    if (next < levels.length && levels[next] < dpr) {
      tried = { mean, from: quality };
      quality = next;
    } else {
      stage?.thrift(0.45);
      settled = true;
    }
  }
  // The part of the screen no panel covers. The camera eases the truck into the middle of it.
  let free: [number, number] | undefined;
  function room(passed: number): [number, number] {
    const el = layer.firstElementChild;
    const want: [number, number] = !el ? [1, 1] : width > height ? [1 - el.clientWidth / width, 1] : [1, 1 - el.clientHeight / height];
    const k = free && !calm && view !== 'paused' ? 1 - Math.exp(-5 * passed) : 1;
    return (free = [0, 1].map((i) => (free?.[i] ?? 1) + (want[i] - (free?.[i] ?? 1)) * k) as [number, number]);
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (lost || !stage) return;
    size();
    const passed = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    if (view === 'dark') return;
    if ((view === 'tour' || view === 'garage') && (loaded !== picked || due) && now >= due) {
      const h = startHeat(picked, state.upgrades);
      parade = h;
      stage.load(picked, trackOf(picked), h.race, look());
      loaded = picked;
      due = 0;
    }
    const live = view === 'race' || view === 'flag' || view === 'results';
    if (live && heat) {
      // A short slow beat as the truck goes over.
      owed += passed * (beat > 0 ? 0.4 : 1);
      if (beat > 0) beat = Math.max(0, beat - passed);
      while (owed >= STEP && (view === 'race' || view === 'flag' || view === 'results')) {
        owed -= STEP;
        step();
      }
      refresh();
      watch(passed);
      if (view === 'flag' && (flagAt -= passed) <= 0) results();
    }
    if (view === 'paused' && !stale) return;
    stale = false;
    const h = heat;
    const boss = picked.boss && view === 'tour' && !beaten(state, town) ? FIELD - 1 : ME;
    stage.paint({
      aspect: width / height,
      width: canvas.width,
      height: canvas.height,
      dt: view === 'paused' ? 0 : passed,
      blend: live ? Math.min(1, owed / STEP) : 1,
      mode: view === 'race' || view === 'paused' ? 'chase' : view === 'flag' || view === 'results' ? 'win' : 'show',
      free: room(passed),
      havoc: (h && loaded === picked ? h : parade)?.havoc,
      lights: !h || view === 'tour' || view === 'garage' ? 0 : h.count > 0 ? 5 - Math.min(4, Math.ceil(h.count + 0.01)) : h.race.time < 1.6 ? 5 : 0,
      live: live || view === 'paused',
      star: view === 'tour' || view === 'garage' ? boss : undefined,
    });
  }
  let parade: Heat | undefined;

  // ---- Lights out, lights on -----------------------------------------------------------------
  function dark(heading: string, lines: string[], choices: Choice[]) {
    show('dark');
    const el = panel('stop', heading);
    make('h2', 'rb-title', heading, el);
    for (const line of lines) make('p', 'rb-note', line, el);
    const menu = make('div', 'rb-menu', '', el);
    for (const [label, run, primary] of choices) button(primary ? 'rb-primary' : 'rb-wide', label, run, menu);
    focus(menu.querySelector('button'));
  }
  let waiting: number | undefined;
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      lost = true;
      if (view === 'race') pause();
      persist();
      playMusic(null);
      layer.dataset.lost = 'true';
      waiting = window.setTimeout(
        () =>
          dark('The picture went away', ['Your browser closed the 3D view, usually to save memory. Nothing is lost: your tour and this race are saved.', 'Reload the page, or open the game again from the shelf.'], [
            ['Reload', () => location.reload(), true],
            ['All games', shell('library')],
          ]),
        3500,
      );
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      window.clearTimeout(waiting);
      delete layer.dataset.lost;
      lost = false;
      stage!.rebuild();
      stale = true;
      last = 0;
      if (view !== 'dark') return;
      if (heat) {
        show('paused');
        paused('Paused', 'The picture is back.');
      } else tour();
    },
    { signal },
  );
  // The focus ring is for people using keys; a thumb already knows what it pressed.
  window.addEventListener('keydown', () => (page.dataset.keys = 'true'), { signal, capture: true });
  window.addEventListener('pointerdown', () => delete page.dataset.keys, { signal, capture: true });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (view === 'race') pause();
        else if (view === 'paused') carryOn();
        else if (view === 'garage') tour('.rb-second');
      }
    },
    { signal },
  );

  const gl = openGl(canvas);
  if (gl) {
    try {
      stage = createStage(gl, calm);
    } catch {
      stage = undefined;
    }
  }
  if (!stage) {
    dark(
      'This game needs 3D graphics',
      ['Rumble Bowl draws its trucks with WebGL 2, and this browser has it switched off or doesn’t have it.', 'Try updating the browser, turning on hardware acceleration in its settings, or opening the game in another browser. Your saved tour is safe.'],
      [['All games', shell('library'), true]],
    );
  } else {
    size();
    if (state.heat) {
      heat = state.heat;
      loaded = undefined;
      ready(picked, heat);
      refresh(true);
      show('paused');
      paused('Welcome back', `${picked.name} · ${ordinal(placeOf(heat))} on lap ${lap(heat, picked)} of ${picked.laps}`);
    } else tour();
    raf = requestAnimationFrame(frame);
  }

  return {
    pause() {
      if (view === 'race') pause();
      else persist();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(waiting);
      abort.abort();
      stage?.destroy();
      // Hand the card back at once; browsers only allow a few of these.
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      page.remove();
    },
  };
}
