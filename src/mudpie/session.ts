// The derby on screen: circuit, score, thumbs, and the paper cards between races.
import type { Session } from '../contract';
import { arcadeSound, audioSettings, playMusic } from '../sound';
import { tint } from '../tint';
import { type Race, STEP, idle, createRace, standings, step } from '../trucks';
import { type Kid, badge, button, closing, el, gains, heading, money, podium, season, shop, takings, turntable, verdict } from './cards';
import { type Cue, Earshot } from './cues';
import { type Zone, controls } from './input';
import { type View, clearing, frame as fit } from './layout';
import { type Mudpie, COUNT, buy, carryOn, champion, clock, lap, lineUp, night, ordinal, place, rivals, snapshot, table, tick, track, upgrade } from './model';
import { type Paint, mountPaint } from './paint';
import { perils } from './perils';
import { rival } from './rivals';
import { type Circuit, plans } from './tracks';

type Choice = [label: string, run: () => void];

export function mountMudpie(root: HTMLElement, saved: Mudpie, save: (state: Mudpie, finished: boolean) => void): Session {
  const s = upgrade(structuredClone(saved));
  const persist = () => save(snapshot(s), false);
  const sound = arcadeSound('mudpie');
  const ears = new Earshot();
  const abort = new AbortController();
  const { signal } = abort;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let thumbs = navigator.maxTouchPoints > 0 && !matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- The page
  const canvas = el('canvas', 'mp-canvas');
  canvas.setAttribute('role', 'img');
  const knob = el('div', 'mp-stick', el('i'));
  const marks = new Map<Zone, HTMLElement>(
    (['gas', 'drift', 'nitro'] as const).map((name) => [name, el('div', 'mp-key', el('i'), el('b', '', name[0].toUpperCase() + name.slice(1)))]),
  );
  for (const [name, mark] of marks) mark.dataset.key = name;
  const touch = el('div', 'mp-touch', knob, el('div', 'mp-keys', ...marks.values()));
  touch.setAttribute('aria-hidden', 'true');
  const position = el('strong', 'mp-place'),
    laps = el('span', 'mp-lap'),
    running = el('span', 'mp-order'),
    coins = el('span', 'mp-coins'),
    bottle = el('span', 'mp-bottle', el('i'), el('b', '', 'Nitro'));
  running.setAttribute('aria-hidden', 'true');
  bottle.setAttribute('aria-hidden', 'true');
  const menu = button('mp-stop', '', () => pause());
  menu.setAttribute('aria-label', 'Pause');
  menu.append(el('i'));
  const hud = el('header', 'mp-hud', el('div', 'mp-left', position, laps, running), el('div', 'mp-right', coins, bottle, menu));
  const lights = el('div', 'mp-lights', el('i'), el('i'), el('i'), el('strong'));
  lights.setAttribute('aria-hidden', 'true');
  const tip = el('p', 'mp-tip');
  tip.setAttribute('role', 'status');
  const layer = el('div', 'mp-layer');
  const stage = el('section', 'mudpie', canvas, touch, hud, lights, tip, layer);
  stage.setAttribute('aria-label', 'Mudpie Derby');
  stage.dataset.touch = String(thumbs);
  root.append(stage);

  // --- What is being shown
  const c = canvas.getContext('2d')!;
  let view: View,
    ratio = 1,
    size = '',
    live = false, // a race, and nobody has paused it
    hold = 0, // the breath between Resume and driving
    owed = 0,
    last = 0,
    time = 0,
    request = 0,
    unsaved = 0,
    card = '', // which card is up
    halt: (() => void) | undefined;
  let on: Circuit,
    paint: Paint, // set by the first scene
    shown: Race; // the race on the field, which outlasts the one being scored
  let scored = '',
    nitro = false,
    aim: number | null = null,
    after = 0; // seconds since the flag

  const probe = el('div', 'mp-inset');
  stage.append(probe);
  let stale = true,
    looked = 0;
  function measure() {
    // Asking the page for its size every frame would cost more than the trucks do.
    if (!stale && time - looked < 1) return;
    stale = false;
    looked = time;
    const w = stage.clientWidth || window.innerWidth,
      h = stage.clientHeight || window.innerHeight;
    const r = Math.min(2, window.devicePixelRatio || 1);
    const edge = getComputedStyle(probe);
    const [top, right, bottom, left] = [edge.paddingTop, edge.paddingRight, edge.paddingBottom, edge.paddingLeft].map((v) => parseFloat(v) || 0);
    const now = [w, h, r, top, right, bottom, left, thumbs].join();
    if (now === size) return;
    const turned = !!size && w > h === view.turned;
    size = now;
    ratio = r;
    view = fit(w, h, { top, right, bottom, left }, thumbs);
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    stage.dataset.wings = String(view.wings);
    stage.dataset.upright = String(view.turned);
    stage.style.setProperty('--field-left', `${view.left}px`);
    stage.style.setProperty('--field-top', `${view.top}px`);
    stage.style.setProperty('--field-bottom', `${view.h - view.top - view.tall}px`);
    for (const [sign, wide, tall] of [[tip, Math.min(w - 12, view.turned ? 372 : 400), 32], [lights, 158, 62]] as const) {
      const spot = clearing(view, on, wide, tall);
      sign.style.left = `${spot.x}px`;
      sign.style.top = `${spot.y}px`;
    }
    paint.resize(view, r);
    scored = '';
    draw();
    tint(canvas);
    if (turned && live) pause();
  }
  for (const type of ['resize', 'orientationchange']) window.addEventListener(type, () => (stale = true), { signal });
  // A finger on a machine that also has a mouse: bring up the marks for thumbs.
  touch.addEventListener(
    'pointerdown',
    (e) => {
      if (thumbs || e.pointerType !== 'touch') return;
      thumbs = stale = true;
      stage.dataset.touch = 'true';
    },
    { signal },
  );
  /** Set the scene for the race on the card, or the one being driven. */
  function scene() {
    on = track(s);
    shown = s.race ?? createRace(on, [{ upgrades: s.upgrades }, ...rivals(s.round, s.cups)], plans[s.round].laps);
    if (size) paint.free();
    paint = mountPaint(plans[s.round].id, on, calm);
    canvas.setAttribute('aria-label', `${plans[s.round].name}, seen from above`);
    size = '';
    stale = true;
    measure();
  }
  const pad = controls(touch, knob, marks, () => live, () => ({ view, steering: s.steering, autoGas: s.autoGas }), signal);

  // --- The clock
  function draw(part = 1) {
    paint.draw(c, shown, time, part, { aim: live ? aim : null, nitro, still: !live && !after, names: s.phase === 'race' && s.count > 0, spills: s.spills });
  }
  function frame(now: number) {
    request = requestAnimationFrame(frame);
    measure();
    const passed = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    time += passed;
    const cues: Cue[] = [];
    if (live || after) {
      owed += passed;
      while (owed >= STEP) {
        owed -= STEP;
        if (live) race(cues);
        else if (after) coast();
      }
    } else owed = 0;
    draw(live || after ? owed / STEP : 1);
    sound(ears.hear(live && !hold ? shown : null, on, cues, nitro));
    if (live || after) score();
  }
  function race(cues: Cue[]) {
    const input = pad.read();
    aim = input.aim;
    if (hold > 0) {
      hold -= STEP;
      return;
    }
    const before = s.count;
    const mine = tick(s, input);
    nitro = mine.nitro;
    if (before > 0) {
      if (Math.ceil(before) !== Math.ceil(s.count)) cues.push(s.count > 0 ? 'light' : 'go');
      return;
    }
    paint.note(shown);
    cues.push(...ears.events(shown, on));
    unsaved += STEP;
    if (s.phase === 'race') {
      if (unsaved > 4) {
        unsaved = 0;
        persist();
      }
      return;
    }
    // The flag. The field rolls on behind the card.
    after = STEP;
    stop();
    persist();
    playMusic(null);
    cues.push(s.outcome!.order[0] === 0 ? 'win' : 'home');
    result();
  }
  function coast() {
    after += STEP;
    if (calm || after > 25) return;
    const evening = night(s);
    step(on, shown, shown.trucks.map((t, i) => (i ? rival(on, shown, i, evening) : { ...idle, brake: Math.hypot(t.vx, t.vy) > 6, gas: false })));
    perils(on, shown, s.spills, STEP, Math.max(0, 1 - evening.stage / 2));
    paint.note(shown);
  }
  function stop() {
    live = false;
    aim = null;
    nitro = false;
    pad.reset();
    stage.dataset.live = 'false';
  }
  function drive(breath: number) {
    clear();
    hold = breath;
    owed = 0;
    unsaved = 0;
    live = true;
    after = 0;
    scored = '';
    stage.dataset.live = 'true';
    if (document.activeElement instanceof HTMLElement && stage.contains(document.activeElement)) document.activeElement.blur();
    playMusic('mudpie');
    score();
  }

  // --- Score line, starting lights and the one-line coach
  const text = (node: HTMLElement, words: string) => {
    if (node.textContent !== words) node.textContent = words;
  };
  function score() {
    const you = shown.trucks[0];
    const order = standings(shown);
    const now = [order.join(''), s.race ? lap(s) : 0, you.cash, s.phase].join();
    if (now !== scored) {
      const was = scored;
      scored = now;
      if (s.race) {
        text(position, ordinal(place(s)));
        text(laps, `Lap ${lap(s)}/${shown.laps}`);
        laps.dataset.last = String(lap(s) === shown.laps && shown.laps > 1);
      }
      if (!was.startsWith(order.join(''))) running.replaceChildren(...order.map((i) => badge(i)));
      text(coins, String(you.cash));
      coins.setAttribute('aria-label', `${you.cash} coins`);
    }
    const left = `${Math.round((you.nitro / (2 + you.upgrades.nitro * 0.5)) * 40) * 2.5}%`;
    if (bottle.style.getPropertyValue('--left') !== left) for (const mark of [bottle, marks.get('nitro')!]) mark.style.setProperty('--left', left);
    const count = s.phase === 'race' ? s.count : 0;
    const go = live && s.phase === 'race' && !count && shown.time < 0.9;
    lights.dataset.on = count > 0 ? String(Math.min(3, Math.max(0, 4 - Math.ceil(count)))) : go ? 'go' : '';
    text(lights.lastElementChild as HTMLElement, go ? 'Go!' : '');
    text(tip, live ? coach() : '');
  }
  const keyed = () => !thumbs || pad.keyboard();
  function coach(): string {
    if (hold > 0) return 'Ready?';
    const you = shown.trucks[0];
    if (you.finish !== null) return '';
    if (s.spills[0].left > 0) return s.spills[0].kind === 'flip' ? 'Over you go!' : 'Spun out!';
    if (you.wrong > 0.9) return 'Wrong way. Turn round.';
    // The first race teaches three things, one at a time, and stops as soon as they are known.
    if (s.season > 1 || s.round > 1 || s.drifts >= 3) return '';
    const byKey = keyed();
    if (s.count > 0 || shown.time < 5)
      return byKey ? (s.autoGas ? 'Steer with the left and right arrows.' : 'Up is gas. Left and right steer.')
        : s.steering === 'wheel' ? 'Slide your left thumb sideways to steer.' : 'Push your left thumb the way you want to go.';
    if (you.drifting) return you.charge >= 0.4 ? 'Gold! Let go for a boost.' : 'Keep turning and hold on…';
    if (s.drifts < 3 && Math.floor(shown.time / 9) % 2 === 0) return byKey ? 'In a bend, hold Space. Let go on gold.' : 'In a bend, hold Drift. Let go on gold.';
    if (you.nitro > 1.9 && shown.time > 12) return byKey ? 'Hold X on a straight for nitro.' : 'Hold Nitro on a straight.';
    return '';
  }

  // --- Cards
  function clear() {
    halt?.();
    halt = undefined;
    card = '';
    stage.dataset.card = '';
    layer.replaceChildren();
  }
  function deal(name: string, title: string, ...kids: Kid[]) {
    clear();
    card = name;
    stage.dataset.card = name;
    const made = el('div', `mp-card mp-${name}`, ...kids);
    made.setAttribute('role', 'group');
    made.setAttribute('aria-label', title);
    layer.append(made);
    made.querySelector<HTMLElement>('.mp-primary')?.focus({ preventScroll: true });
    text(tip, '');
    return made;
  }
  const primary = (label: string, run: () => void) => button('mp-primary', label, run);
  // The shell's own controls stay the single source of rules, sound and leaving.
  const shell = (id: string) => () => document.getElementById(id)?.click();
  const choices = (...list: Choice[]) => el('div', 'mp-menu', ...list.map(([label, run]) => button('', label, run)));

  function garage() {
    const plan = plans[s.round];
    const best = s.best[s.round];
    const first = !s.places.length && !s.cash && s.season === 1;
    // The truck gets whatever height the counter leaves, and stays outside when that is nothing.
    const { clientWidth: w, clientHeight: h } = stage;
    const tall = h <= 460 ? 128 : w >= 820 || first ? 178 : Math.min(178, h - 704);
    const hero = turntable(Math.max(90, tall) * 1.45, Math.max(90, tall), s.round, calm);
    const facts = el('p', 'mp-facts', el('span', '', `${plan.laps} laps`), best !== null && el('span', '', `Your best ${clock(best)}`));
    const about = el('div', 'mp-about', el('p', 'mp-eyebrow', heading(s)), el('h2', '', plan.name), el('p', 'mp-note', plan.note), facts);
    const buying = (part: Parameters<typeof buy>[1]) => {
      if (!buy(s, part)) return;
      sound(ears.hear(null, on, ['spanner'], false));
      hero.jolt();
      persist();
      // Redraw the counter in place so that focus and the turntable stay put.
      const counter = shop(s, buying);
      made.querySelector('.mp-shop')!.replaceWith(counter);
      made.querySelector('.mp-till')!.replaceWith(till());
      const again = counter.querySelector<HTMLButtonElement>(`[data-part='${part}']`);
      (again && !again.disabled ? again : made.querySelector<HTMLElement>('.mp-primary'))?.focus({ preventScroll: true });
    };
    const till = () => el('div', 'mp-till', el('h3', '', 'Garage'), money(s.cash));
    const made = deal(
      'garage',
      `${plan.name}. Garage`,
      el('div', 'mp-front', tall >= 90 && hero.canvas, about, !!s.places.length && season(s, null)),
      el(
        'div', 'mp-back',
        first ? el('p', 'mp-first', 'Four trucks, one muddy field. Win prize money to spend on your truck between races.') : till(),
        !first && shop(s, buying),
        primary(first ? 'Start the season' : 'Race', () => {
          lineUp(s);
          shown = s.race!;
          persist();
          drive(0);
        }),
        // Beside Race once there is a season to drop; the shell asks first.
        choices(...(first ? [] : [['New game', shell('new')] as Choice]), ['How to play', shell('how')], ['Options', options], ['All games', shell('library')]),
      ),
    );
    halt = hero.stop;
    playMusic('mudpie');
  }
  function result() {
    const [title, line] = verdict(s);
    const { order } = s.outcome!;
    const last = s.places.length >= plans.length;
    const made = deal(
      'result', title,
      el('p', 'mp-eyebrow', `${plans[s.round].name} · Race ${s.round + 1} of ${plans.length}`),
      el('h2', '', title),
      el('p', 'mp-note', line),
      season(s, gains(s.outcome!)),
      takings(s),
      primary(last ? 'Prize-giving' : 'To the garage', () => {
        carryOn(s);
        persist();
        after = 0;
        if (s.phase === 'cup') cup();
        else {
          scene();
          garage();
        }
      }),
    );
    made.dataset.won = String(order[0] === 0);
    // Thumbs are still coming off the glass: a tap meant for Drift must not turn the page.
    made.inert = true;
    const open = window.setTimeout(() => {
      made.inert = false;
      made.querySelector<HTMLElement>('.mp-primary')?.focus({ preventScroll: true });
    }, 650);
    halt = () => window.clearTimeout(open);
  }
  function cup() {
    const [title, line] = closing(s);
    const won = champion(s);
    const wide = Math.min(300, stage.clientWidth - 90);
    const made = deal(
      'cup', title,
      podium(wide, stage.clientHeight < 480 ? 140 : 200, table(s), won, calm),
      el('div', 'mp-speech', el('h2', '', title), el('p', 'mp-note', line)),
      season(s, null),
      primary('Next season', () => {
        carryOn(s);
        persist();
        scene();
        garage();
      }),
      choices(['All games', shell('library')]),
    );
    made.dataset.won = String(won);
    if (won) sound(ears.hear(null, on, ['win'], false));
  }
  const toggle = (label: () => string, run: () => void): HTMLButtonElement => {
    const made = button('', label(), () => {
      run();
      made.textContent = label();
    });
    return made;
  };
  function settings() {
    return el(
      'div', 'mp-menu',
      toggle(() => `Steering: ${s.steering === 'point' ? 'point' : 'wheel'}`, () => {
        s.steering = s.steering === 'point' ? 'wheel' : 'point';
        persist();
      }),
      toggle(() => `Gas: ${s.autoGas ? 'automatic' : 'by hand'}`, () => {
        s.autoGas = !s.autoGas;
        stage.dataset.gas = String(s.autoGas);
        persist();
      }),
      toggle(() => `Sound ${audioSettings().effects ? 'on' : 'off'}`, shell('sound')),
      toggle(() => `Music ${audioSettings().music ? 'on' : 'off'}`, () => {
        shell('music')();
        if (card === 'pause') playMusic(null);
      }),
      button('', 'Full screen', shell('fullscreen')),
      button('', 'How to play', shell('how')),
    );
  }
  function options() {
    deal('pause', 'Options', el('h2', '', 'Options'), primary('Back to the garage', garage), settings());
  }
  function pause() {
    if (!live) return;
    stop();
    playMusic(null);
    persist();
    paused();
  }
  function paused() {
    const { name, laps: n } = plans[s.round];
    const menu = settings();
    menu.append(button('', 'New game', shell('new')), button('', 'All games', shell('library')));
    deal('pause', 'Paused', el('h2', '', 'Paused'), el('p', 'mp-note', `${name}, lap ${lap(s)} of ${n}.`), primary('Resume', () => drive(s.count > 0 ? 0 : 1)), menu);
  }

  window.addEventListener(
    'keydown',
    (e) => {
      // Space held through the flag must not press whatever button the card has put under it.
      if (e.repeat && (e.code === 'Space' || e.code === 'Enter') && stage.contains(e.target as Node)) e.preventDefault();
      if ((e.code !== 'Escape' && e.code !== 'KeyP') || e.repeat || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (live) pause();
      else if (card === 'pause') layer.querySelector<HTMLElement>('.mp-primary')?.click();
    },
    { signal },
  );

  // --- Pick up where the save left off
  stage.dataset.gas = String(s.autoGas);
  stage.dataset.live = 'false';
  scene();
  score();
  if (s.phase === 'race') {
    if (s.count > 0) s.count = COUNT;
    paused();
  } else if (s.phase === 'result') result();
  else if (s.phase === 'cup') cup();
  else garage();
  request = requestAnimationFrame(frame);

  return {
    pause() {
      if (live) pause();
      else persist();
    },
    destroy() {
      live = false;
      halt?.();
      cancelAnimationFrame(request);
      abort.abort();
      tint();
      paint.free();
      stage.remove();
    },
  };
}
