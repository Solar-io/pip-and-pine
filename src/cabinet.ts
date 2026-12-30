import { star as classic } from './action/star';
import { atDock, campaign } from './patrol';
import { hangar } from './patrol/hangar';
import { riverControls } from './race/arena/controls';
import { inRiver } from './race/arena';
import { fieldOrders } from './field-orders';
import { runnerSetup } from './runner';
import type { Run } from './runner/model';
import { phonePlay } from './phone-play';
import { duoKeys, duoPads } from './duo-pads';
import { reportButton } from './bug';
import { arcadeSound, playMusic } from './sound';
import { itemNames } from './race/drive/items';
import { bindTouch, classicGuides, touchArea, touchCoach, touchHint } from './touch';
import { modern as modernRace } from './race/pine';
import type { Bleed, Cabinet, Game, Input, Key, Keys, Session } from './contract';

// Adapt the listing to the turn-based catalog, but never put frames on its undo stack.
export function cartridge(cabinet: Cabinet): Game {
  return {
    ...cabinet,
    cabinet,
    rules: ['pinewatch', 'quarry', 'lanes'].includes(cabinet.id)
      ? [`Press Start when you are ready. With Auto on, each later wave follows by itself after ${cabinet.id === 'quarry' ? 'ten' : 'five'} seconds, even at 2×. An open menu holds it back, and Start skips the wait. Turn Auto off to start every wave yourself; this device remembers. A game you reopen always waits for you.`, ...cabinet.rules]
      : cabinet.rules,
    noUndo: true,
    turn: () => 0,
    move: (s) => s,
    render() {
      throw Error('Mount a cabinet through the arcade host.');
    },
  };
}
const keymap: Record<string, Key> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'a',
  KeyX: 'b',
};
const arrows: Partial<Record<Key, string>> = { left: '←', right: '→', up: '↑', down: '↓' };
// The side controls make the field wider only for landscape-shaped games.
export function rotationAdvice(cart?: Cabinet) {
  return cart && (cart.width / cart.height >= 1.25 || ['quarry','pinewatch','lanes'].includes(cart.id)) ? 'Rotate your phone for a wider view' : '';
}
// A hint breaks between its instructions; only a column too narrow for one may break inside it.
// The coach on the start cover gives each instruction a line of its own, so it needs no dots.
function phrases(line: HTMLElement, text: string, dot = ' ·') {
  const parts = text.split(' · ');
  parts.forEach((part, i) => {
    const phrase = document.createElement('bdi'); // a plain wrapper: spans on a cover are its buttons
    phrase.textContent = part + (i < parts.length - 1 ? dot : '');
    line.append(...(i ? [' ', phrase] : [phrase]));
  });
}

export function mount(
  root: HTMLElement,
  cart: Cabinet,
  initial: unknown,
  save: (state: unknown, done: boolean) => void,
  fresh = false,
): Session {
  const state = structuredClone(initial);
  const flight = cart.id === 'star' && campaign(state) ? state : null;
  if (cart.id === 'star' && !flight) cart = classic;
  const sound = arcadeSound(cart.id);
  const { width, height, grain = 2 } = cart;
  const outer = document.createElement('div');
  outer.className = 'arc';
  outer.style.setProperty('--ratio', String(width / height));
  outer.style.setProperty('--size', `${Math.min(900, width * 1.4)}px`);
  outer.innerHTML = `<div class="arc-hud"><strong></strong><button class="arc-pause">Pause</button></div><div class="arc-stage"><canvas></canvas><button class="arc-cover"><span>▶ Start</span></button></div><div class="arc-pad"><div class="arc-directions"></div><div class="arc-actions"></div></div><div class="arc-hint"></div>`;
  root.replaceChildren(outer);
  // Say what to touch before the clock starts. The style sheet shows this on phones only.
  const before =
    cart === classic ? classicGuides.star
    : cart.id === 'coil' && !inRiver(state) ? classicGuides.coil
    : cart.id === 'rally' && !modernRace(state) ? classicGuides.rally
    : null;
  const coach = before?.coach ?? touchCoach(cart.id);
  if (coach) {
    const note = document.createElement('small');
    note.className = 'arc-coach';
    phrases(note, coach, '');
    outer.querySelector('.arc-cover')!.append(note);
  }
  const advice = rotationAdvice(cart);
  if (advice) {
    const note = document.createElement('small');
    note.className = 'arc-rotate';
    note.textContent = advice;
    outer.querySelector('.arc-cover')!.append(note);
  }
  const canvas = outer.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!,
    cover = outer.querySelector<HTMLButtonElement>('.arc-cover')!,
    pauseButton = outer.querySelector<HTMLButtonElement>('.arc-pause')!,
    hud = outer.querySelector('strong')!;
  // Announce changes to the held pickup, never the frame-by-frame speed.
  const cue = cart.id === 'rally' ? document.createElement('span') : null;
  if (cue) {
    cue.className = 'pp-audible';
    cue.setAttribute('role', 'status');
    outer.append(cue);
  }
  canvas.setAttribute('aria-label', cart.name);
  canvas.width = width * grain;
  canvas.height = height * grain;
  const defense = ['pinewatch', 'quarry', 'lanes'].includes(cart.id);
  let speed = 1;
  if (defense && cart.result(state) === null) {
    outer.classList.add('arc-defense');
    const pace = document.createElement('button');
    pace.className = 'arc-pace';
    pace.title = 'Toggle double speed';
    pace.setAttribute('aria-label', 'Double speed');
    const update = () => {
      pace.textContent = `${speed}×`;
      pace.setAttribute('aria-pressed', String(speed === 2));
    };
    pace.onclick = () => {
      speed = speed === 1 ? 2 : 1;
      update();
    };
    update();
    pauseButton.before(pace);
    // Shown while the game is paused, under Resume.
    cover.after(reportButton('arc-report'));
  }
  // Play listens until the game ends. The picture is laid out for as long as it is on the page.
  const abort = new AbortController(),
    picture = new AbortController(),
    opts = { signal: abort.signal };
  let running = false,
    dead = false,
    dirty = false,
    raf = 0,
    prev = 0,
    bank = 0,
    lastSave = 0;
  const held = new Map<string, Key>(),
    buttons = new Map<Key, HTMLButtonElement>();
  let pressed: Keys = {};
  // A second player, for the cabinets which offer one. Everything else is player one.
  const two = () => !!cart.duo?.active(state);
  const theirs = new Map<string, Key>();
  let pressedToo: Keys = {};
  // Preserve ordered turns, including corners drawn in one swipe between two frames.
  // Resolve Quarry shortcuts on the same timeline as movement. In particular,
  // Right then V in one frame must sell at the destination, not the old cell.
  const turns: (Key | { shortcut: string })[] = [];
  function enqueue(key: Key) {
    if (river) pressed[key] = true;
    else if (cart.id === 'quarry') {
      if (turns.length < 8) turns.push(key);
    } else if (!['brook', 'glow', 'coil', 'runner'].includes(cart.id) || !arrows[key]) pressed[key] = true;
    else if (turns.length < 3) turns.push(key);
  }
  function sync() {
    for (const [k, b] of buttons) b.classList.toggle('arc-down', [...held.values()].includes(k));
  }
  function press(source: string, key: Key) {
    if (!running || held.has(source)) return;
    held.set(source, key);
    enqueue(key);
    sync();
  }
  function release(source: string) {
    held.delete(source);
    theirs.delete(source);
    sync();
  }
  function seat(n: 0 | 1, source: string, key: Key) {
    if (n === 0) return press(source, key);
    if (!running || theirs.has(source)) return;
    theirs.set(source, key);
    pressedToo[key] = true;
  }
  const pads = cart.duo
    ? duoPads(outer, cart.duo, {
        press: seat,
        release,
        running: () => running && !dead,
        signal: picture.signal,
      })
    : null;
  const dragX: number[] = [], dragY: number[] = [];
  let rise = 0;
  let wheel: number | undefined;
  let stow = false;
  const bleed: Bleed = { side: 0, top: 0, bottom: 0 };
  // Rally's wheel appears under the steering thumb, wherever that lands.
  const stick = cart.id === 'rally' ? document.createElement('div') : null;
  const river = cart.id === 'coil' && inRiver(state)
    ? riverControls(outer, canvas, state, () => running && !dead, () => {
        dirty = true;
        flush();
        paint();
      }, (source, on) => on ? press(source, 'a') : release(source), bleed, picture.signal)
    : null;
  const clearTouch = river ? river.clear : bindTouch(outer, canvas, cart, {
    running: () => running && !dead && !two(),
    press, release, signal: abort.signal,
    pulse(key) {
      enqueue(key);
      const mark = buttons.get(key);
      if (area === 'tap' && !arrows[key]) mark?.animate?.([{ filter: 'brightness(1.7)' }, { filter: 'none' }], 260);
    },
    drag: (dx) => dragX.push(dx),
    vertical: (dy) => dragY.push(dy),
    climb: (dy) => { rise += dy; },
    stow: (on) => { stow = on; },
    turn(value, from) {
      wheel = value;
      if (!stick) return;
      stick.classList.toggle('rally-held', value !== undefined);
      stick.style.setProperty('--steer', String(value ?? 0));
      const box = from && outer.getBoundingClientRect();
      stick.style.left = box ? `${from.x - box.left}px` : '';
      stick.style.top = box ? `${from.y - box.top}px` : '';
    },
  });
  const area = touchArea(cart.id);
  const help: string[] = [];
  for (const key of Object.keys(cart.controls) as Key[]) {
    const label = cart.controls[key]!;
    const btn = document.createElement('button');
    btn.dataset.key = key;
    btn.setAttribute('aria-label', label);
    btn.textContent = arrows[key] || label;
    outer.querySelector(arrows[key] ? '.arc-directions' : '.arc-actions')!.append(btn);
    buttons.set(key, btn);
    if (!arrows[key]) help.push(`${key === 'a' ? 'Space' : cart.id === 'rally' ? 'Ctrl' : 'X'}: ${label}`);
    let touched = -Infinity;
    btn.onpointerdown = (e) => {
      touched = e.timeStamp;
      e.preventDefault();
      // The whole screen is listening: this may be a tap on the power or the start of a drag.
      if (area === 'tap' && e.pointerType === 'touch') return;
      btn.setPointerCapture(e.pointerId);
      press(String(e.pointerId), key);
    };
    btn.onlostpointercapture = btn.onpointerup = btn.onpointercancel = (e) => release(String(e.pointerId));
    // Enter, Space and screen readers click without a pointer first.
    btn.onclick = (e) => {
      if (running && (!e.detail || e.timeStamp - touched > 1000)) enqueue(key);
    };
  }
  const hint = outer.querySelector<HTMLElement>('.arc-hint')!;
  const keysHint = cart.hint || [...(cart.controls.left ? ['Arrow keys to move'] : []), ...help].join(' · ');
  const touch = (before?.hint ?? touchHint(cart.id)) || ({
    pinewatch: 'Tap a site to build · Level 2 unlocks orders',
    lanes: 'Tap a lane to guard it · Tap Bloom to clear it',
    quarry: 'Tap a tile to build · In a wave, tap to send your warden',
  } as Partial<Record<Cabinet['id'], string>>)[cart.id];
  const lesson = touch && navigator.maxTouchPoints ? touch : keysHint;
  phrases(hint, lesson);
  /** Show or hide the second player's side. A stopped screen may have just changed it. */
  function sides() {
    if (!cart.duo) return;
    const over = cart.result(state) !== null,
      on = two() && !over;
    outer.toggleAttribute('data-duo', on);
    hint.replaceChildren(); // phrases adds to what is there
    if (!over) phrases(hint, on ? (navigator.maxTouchPoints ? cart.duo.touch : cart.duo.keys) : lesson);
  }
  function command(x: number, y: number) {
    if (!running || !cart.tap) return;
    cart.tap(state, x, y);
    dirty = true;
    paint();
  }
  const phone = phonePlay(outer, canvas, cart, state, command, paint, bleed, picture.signal);
  const setup = document.createElement('div');
  if (cart.setup) {
    setup.className = 'arc-setup';
    cover.after(setup);
  }
  function configure() {
    sides();
    setup.replaceChildren();
    cart.setup?.(setup, state, () => {
      dirty = true;
      flush();
      paint();
    });
    if (cart.pitStop?.(state)) cover.firstElementChild!.textContent = `▶ ${cart.nextFor?.(state) ?? cart.next ?? 'Next race'}`;
  }
  if (stick) {
    // Show the same analog value that drives the kart, not the binary key lights.
    stick.className = 'rally-stick';
    stick.setAttribute('aria-hidden', 'true');
    const rest = document.createElement('div');
    rest.className = 'rally-rest';
    rest.setAttribute('aria-hidden', 'true');
    outer.append(rest, stick);
  }
  if (cart.tap) {
    canvas.style.cursor = 'pointer';
    canvas.onclick = (e) => {
      if (!running) return;
      // Open only after release: a menu opened on pointerdown can receive the same tap twice.
      const r = canvas.getBoundingClientRect();
      const x=((e.clientX-r.left)*width)/r.width, y=((e.clientY-r.top)*canvas.height)/(grain*r.height);
      if (!phone.wheel?.tap(x,y)) command(x,y);
    };
  }
  const panel = flight && hangar(outer, flight, launch => {
    dirty = true;
    flush();
    if (launch) resume();
    else paint();
  });
  const updateRun = cart.id === 'runner' ? runnerSetup(outer, state as Run, () => {
    dirty = true;
    flush();
    paint();
  }) : null;
  function paint() {
    panel?.();
    ctx.save();
    ctx.setTransform(grain, 0, 0, grain, 0, 0);
    ctx.clearRect(0, 0, canvas.width / grain, canvas.height / grain);
    ctx.beginPath();
    if (phone.wheel) ctx.scale(canvas.width/(2*width),1);
    ctx.translate(0, bleed.top);
    cart.paint(ctx, state, bleed);
    phone.wheel?.trace(ctx);
    ctx.restore();
    phone.scenery();
    phone.wheel?.update();
    updateRun?.();
    const text = cart.status(state);
    if (hud.textContent !== text) hud.textContent = text;
    if (cue) {
      const car = state as {charge: boolean; item?: string; threat?: number};
      const owl = (car as { owl?: number[] }).owl?.[0] === 0;
      const pickup = [car.charge && 'Boost ready', car.item, car.threat && 'Incoming Sting', owl && 'Owl overhead']
        .filter(Boolean)
        .join(' · ');
      if (cue.textContent !== pickup) cue.textContent = pickup;
      if ('item' in car) {
        const item = buttons.get('b')!;
        const label = (car.item && itemNames[car.item as keyof typeof itemNames]) || 'Item';
        if (item.textContent !== label) {
          item.textContent = label;
          item.setAttribute('aria-label', label === 'Item' ? 'Item' : `Item: ${label}`);
        }
        item.classList.toggle('rally-ready', !!car.item);
        buttons.get('a')!.classList.toggle('rally-ready', car.charge);
      }
    }
  }
  function flush() {
    if (dirty && !dead) {
      dirty = false;
      save(structuredClone(state), false);
    }
  }
  /** Lay out the still picture: before the first run, whenever the game is paused, and at the end. */
  function rest() {
    phone.fit(false);
    river?.fit();
  }
  function pause() {
    if (!running || dead) return;
    running = false;
    cancelAnimationFrame(raf);
    phone.wheel?.pause();
    clearTouch();
    pads?.clear();
    playMusic(null);
    held.clear();
    theirs.clear();
    pressedToo = {};
    turns.length = 0;
    rise = 0;
    dragX.length = dragY.length = 0;
    pressed = {};
    sync();
    flush();
    cover.hidden = false;
    cover.firstElementChild!.textContent = '▶ Resume';
    pauseButton.disabled = true;
    outer.dataset.running = 'false';
    configure();
    rest();
    paint();
  }
  function frame(now: number) {
    if (!running || dead) return;
    bank += speed * Math.max(0, Math.min((now - prev) / 1000, 0.1));
    prev = now;
    while (bank >= 1 / 60) {
      const keys: Keys = {};
      for (const k of held.values()) keys[k] = true;
      const turn = turns.shift();
      if (typeof turn === 'string') pressed[turn] = true;
      else if (turn) {
        const item = fieldOrders(cart.id, state).actions.find(a => a.shortcut === turn.shortcut);
        if (item && !item.disabled) cart.tap?.(state, item.x, item.y);
      }
      const phase = flight?.phase;
      let other: Input['other'];
      if (two()) {
        const also: Keys = {};
        for (const k of theirs.values()) also[k] = true;
        other = { held: { ...also, ...pressedToo }, pressed: pressedToo };
      }
      cart.tick(state, { held: { ...keys, ...pressed }, pressed, dragX, dragY, rise, wheel, stow, aim: river?.takeAim(), ...(other && { other }) }, 1 / 60);
      dragX.length = dragY.length = 0;
      rise = 0;
      pressed = {};
      pressedToo = {};
      bank -= 1 / 60;
      dirty = true;
      if (flight && phase !== flight.phase) {
        if (atDock(flight)) return pause();
        if (flight.phase === 'boss') flush();
      }
      if (cart.pitStop?.(state)) {
        if (cart.id === 'angler') sound(state);
        return pause();
      }
      if (cart.result(state) !== null) {
        dirty = false;
        running = false;
        pads?.clear();
        playMusic(null);
        if (cart.id === 'runner' || cart.id === 'angler') sound(state);
        save(structuredClone(state), true);
        return;
      }
    }
    phone.wheel?.advance(now);
    paint();
    sound(state);
    if (now - lastSave > 1000) {
      flush();
      lastSave = now;
    }
    raf = requestAnimationFrame(frame);
  }
  function resume() {
    if (dead || running || document.hidden || document.querySelector('dialog[open]') || (flight && atDock(flight))) return;
    if (outer.querySelector('.run-shop:not([hidden])')) return; // P must not start a run behind the shop
    if (cart.pitStop?.(state)) {
      cart.depart?.(state);
      dirty = true;
      flush();
    }
    setup.replaceChildren();
    sides();
    running = true;
    playMusic(cart.id);
    outer.dataset.running = 'true';
    phone.fit(true);
    river?.launch();
    river?.fit();
    paint();
    bank = 0;
    prev = lastSave = performance.now();
    cover.hidden = true;
    pauseButton.disabled = false;
    raf = requestAnimationFrame(frame);
  }
  pauseButton.onclick = pause;
  cover.onclick = resume;
  pauseButton.disabled = true;
  outer.dataset.running = 'false';
  const finished = cart.result(state) !== null;
  if (finished) {
    cover.hidden = true;
    outer.querySelector<HTMLElement>('.arc-pad')!.hidden = true;
    pauseButton.hidden = true;
    hint.textContent = '';
    configure(); // completed cups show the final standings, never a new starting grid
    // On a phone or tablet the last picture keeps the whole screen, under the toolbar and the result.
    outer.classList.add('arc-over');
    rest();
    abort.abort();
    paint();
    return {
      pause() {},
      destroy() {
        dead = true;
        picture.abort();
      },
    };
  }
  configure();
  // A defense game stands still until Start, so a new one opens straight onto the board.
  // One that is reopened may be in the middle of a wave: it waits for Resume.
  if (defense) cover.firstElementChild!.textContent = '▶ Resume';
  window.addEventListener(
    'keydown',
    (e) => {
      // Pine Rally spends its item with Ctrl, so steering must get through while it
      // is down. Letter chords (Ctrl+W, D, S, R…) still belong to the browser.
      const ctrlItem = cart.id === 'rally' && /^Control(Left|Right)$/.test(e.code);
      const chord = cart.id === 'rally' && (ctrlItem || /^(Arrow|Space$)/.test(e.code));
      if (e.metaKey || (e.ctrlKey && !chord) || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat) {
          if (running) pause();
          else resume();
        }
        return;
      }
      if (!running) return;
      if (two()) {
        const hit = duoKeys[e.code];
        if (!hit) return;
        e.preventDefault();
        if (!e.repeat) seat(hit[0], e.code, hit[1]);
        return;
      }
      if (e.code === 'Space' && e.target instanceof HTMLElement && e.target.closest('.field-wheel,.field-wave,.field-auto,.field-exit,#fullscreen')) return;
      if (cart.id === 'quarry' && /^(Digit[1-4]|KeyH|KeyV)$/.test(e.code)) {
        e.preventDefault();
        if (!e.repeat && turns.length < 8) turns.push({ shortcut: e.code });
        return;
      }
      const k = ctrlItem ? 'b' : cart.id === 'rally' && e.code === 'KeyX' ? undefined : keymap[e.code];
      if (!k || !buttons.has(k)) return;
      e.preventDefault();
      if (!e.repeat) press(e.code, k);
    },
    opts,
  );
  window.addEventListener('keyup', (e) => release(e.code), opts);
  window.addEventListener('blur', pause, opts);
  if (navigator.maxTouchPoints) {
    const portrait = matchMedia('(orientation: portrait)');
    portrait.addEventListener('change', pause, opts);
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    opts,
  );
  window.addEventListener('pagehide', pause, opts);
  rest();
  paint();
  if (defense && fresh) resume();
  return {
    pause,
    destroy() {
      pause();
      dead = true;
      abort.abort();
      picture.abort();
      cancelAnimationFrame(raf);
    },
  };
}
