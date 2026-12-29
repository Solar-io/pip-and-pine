// The map, the levels and the cover panels between them.
import type { Session } from '../../contract';
import { arcadeSound, audioSettings, playMusic } from '../../sound';
import { MAP_H, MAP_W, type MapScene, type SideArt, type SideMapArt, type SideTokenArt, type Token } from '../art';
import { follow, frame, type Camera } from '../camera';
import { mountHost } from '../host';
import type { Pad } from '../input';
import { visitors } from './bonus';
import { chip, mountGame, type Table } from './bonus-view';
import { drawWorld } from './draw';
import { BAG, ITEMS, items } from './items';
import { level as findLevel, levels } from './levels';
import { carryOn, complete, filled, finished, lose, placeOf, places, reward, roads, route, sealCount, SEALS, startOptions, stow, unlocked, useItem, won, worldName, worldOf, type TansyState } from './state';
import { createWorld, step, type World } from './world';

type Choice = [label: string, run: () => void, primary?: boolean];
const place = placeOf;
const WALK_SPEED = 230;

export function mountTansy(root: HTMLElement, saved: TansyState, save: (state: TansyState, finished: boolean) => void, art: SideArt & SideMapArt & SideTokenArt): Session {
  const state = filled(saved);
  const persist = () => save(structuredClone(state), false);
  const sfx = arcadeSound('tansy');
  let world: World | undefined;
  let cover: HTMLElement | undefined;
  let kind = ''; // which cover is up
  let wait = 0; // the pause after a fall or a delivery
  let shown = '';
  const camera: Camera = { x: 0, y: 0, set: false };
  const hero = { ...place(state.at), walking: false };
  let path: string[] = [];
  let lastT = 0;
  let spot = { s: 1, x: 0, y: 0 };
  let placed = '';
  let table: Table | undefined; // the visitor's game on screen

  const host = mountHost(root, 'Tansy’s Trail', { step: tick, paint, halt: () => (kind ? undefined : pause()) });
  const { side, hud, layer, signal } = host;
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

  // HUD
  const lives = make('span', 'side-lives'),
    acorns = make('span', 'side-acorns'),
    seals = make('span', 'side-seals'),
    title = make('strong', 'side-level');
  const menu = button('side-pause', 'Ⅱ', () => (kind ? undefined : pause()));
  menu.setAttribute('aria-label', 'Pause');
  hud.append(lives, acorns, seals, title, menu);

  // Map overlay: a real button on every open place.
  const chart = make('div', 'side-map');
  const nodes = new Map(
    places.map((p) => {
      const el = button('side-node', p.name, () => go(p.id));
      chart.append(el);
      return [p.id, el] as const;
    }),
  );
  // The visitor stands beside whichever place they have wandered to.
  const caller = button('side-visitor', '', () => callOn());
  const callerFace = chip('magpie', 48);
  caller.append(callerFace);
  // Along the foot of the map: the play button, and the courier's bag.
  const dock = make('div', 'side-dock');
  const enter = button('side-enter', '', () => arrive());
  const greet = button('side-greet', '', () => offer());
  const bag = make('div', 'side-bag');
  bag.setAttribute('role', 'group');
  bag.setAttribute('aria-label', 'Bag');
  const note = make('p', 'side-note');
  note.setAttribute('aria-live', 'polite');
  const slots = Array.from({ length: BAG }, (_, i) => {
    const el = button('side-slot', '', () => spend(i));
    el.append(chip('', 36));
    bag.append(el);
    return el;
  });
  dock.append(note, enter, greet, bag);
  chart.append(caller, dock);
  side.insertBefore(chart, hud);

  function refresh() {
    const id = world?.level.id ?? state.at;
    const found = world ? world.seals : 0;
    const next = [
      state.lives,
      world ? Math.min(99, state.acorns) : state.acorns,
      world ? found : sealCount(state),
      world ? world.level.name : worldName[worldOf(state.at) - 1],
      id,
    ].join('|');
    if (next === shown) return;
    shown = next;
    lives.textContent = `♥ ${state.lives}`;
    lives.setAttribute('aria-label', `${state.lives} lives`);
    acorns.textContent = `◒ ${state.acorns}`;
    acorns.setAttribute('aria-label', `${state.acorns} acorns`);
    const count = sealCount({ seals: { x: found } });
    seals.textContent = world ? '◆'.repeat(count) + '◇'.repeat(3 - count) : `◆ ${sealCount(state)}/${SEALS}`;
    seals.setAttribute('aria-label', world ? `${count} of 3 golden seals` : `${sealCount(state)} of ${SEALS} golden seals`);
    title.textContent = world ? world.level.name : worldName[worldOf(state.at) - 1];
  }

  function panel(name: string, heading: string, lines: string[], choices: Choice[], small = '') {
    close();
    kind = name;
    cover = make('div', 'side-cover');
    cover.setAttribute('role', 'group');
    cover.setAttribute('aria-label', heading);
    cover.dataset.kind = name;
    cover.append(make('h2', 'side-title', heading));
    for (const line of lines) cover.append(make('p', '', line));
    if (small) cover.append(make('small', '', small));
    const list = make('div', 'side-menu');
    for (const [label, run, primary] of choices) list.append(button(primary ? 'side-primary' : '', label, run));
    cover.append(list);
    layer.append(cover);
    dock.hidden = true;
    list.querySelector('button')?.focus({ preventScroll: true });
  }
  function close() {
    table?.destroy();
    table = undefined;
    cover?.remove();
    cover = undefined;
    kind = '';
  }

  // The shell's own controls stay the single source of rules, sound and leaving.
  const shell = (id: string) => () => document.getElementById(id)?.click();
  const soundChoice = (id: 'sound' | 'music'): Choice => {
    const which = id === 'sound' ? 'effects' : 'music';
    const label = () => `${id === 'sound' ? 'Sound' : 'Music'} ${audioSettings()[which] ? 'on' : 'off'}`;
    return [
      label(),
      () => {
        shell(id)();
        const found = [...(cover?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.startsWith(id === 'sound' ? 'Sound' : 'Music'));
        if (found) found.textContent = label();
        if (id === 'music') playMusic(null);
      },
    ];
  };
  const fresh: Choice = ['New game', shell('new')];
  const extras = (): Choice[] => [
    fresh,
    ['How to play', shell('how')],
    soundChoice('sound'),
    soundChoice('music'),
    ['Full screen', shell('fullscreen')],
    ['All games', shell('library')],
  ];

  function pause() {
    host.run(false);
    playMusic(null);
    persist();
    const back: Choice = ['Resume', resume, true];
    panel('pause', 'Paused', [], world ? [back, ['World map', toMap], ...extras()] : [back, ...extras()]);
  }
  function resume() {
    close();
    playMusic('tansy');
    if (world) host.run(true);
    else showEnter();
  }

  function begin(id: string) {
    const def = findLevel(id)!;
    const again = state.run?.level === id;
    if (!again) state.run = { level: id, checkpoint: false };
    state.at = id;
    world = createWorld(def, startOptions(state, id));
    world.acorns = state.acorns;
    camera.set = false;
    wait = 0;
    path = [];
    side.dataset.view = 'level';
    chart.hidden = true;
    refresh();
    persist();
  }
  const help = 'Left thumb moves · Right thumb jumps · Upper right throws. Keys: arrows, Space, X.';
  function intro(id: string, again: boolean) {
    begin(id);
    const def = world!.level;
    host.run(false);
    panel(
      again ? 'resume' : 'start',
      def.name,
      [def.tip],
      [
        [again ? 'Carry on' : 'Start', resume, true],
        ...(again ? [fresh] : []),
        ['World map', toMap],
        ['How to play', shell('how')],
        ['All games', shell('library')],
      ],
      help,
    );
  }

  // After a Continue: back to the mailbox where one was reached, else the map.
  function onward() {
    if (state.run) intro(state.run.level, true);
    else toMap();
  }

  function toMap() {
    world = undefined;
    // A mailbox reached is kept: the bag can be used and the level taken up again from it.
    if (!state.run?.checkpoint) state.run = null;
    close();
    host.run(false);
    sfx({ live: false, cues: [] }); // the boss's drums stay at the keep
    side.dataset.view = 'map';
    chart.hidden = false;
    Object.assign(hero, place(state.at), { walking: false });
    path = [];
    placed = '';
    playMusic('tansy');
    persist();
    refresh();
    showEnter();
  }
  function showEnter() {
    const p = place(state.at);
    dock.hidden = !!kind || !!world;
    enter.hidden = !!path.length;
    enter.textContent =
      p.kind === 'quay' ? (p.world === 1 ? 'Sail to the Saltwind Isles' : 'Sail back to the wood') : p.kind === 'house' ? `Knock at ${p.name}` : `Play ${p.name}`;
    const who = state.visitor && worldOf(state.visitor.at) === p.world ? state.visitor : null;
    greet.hidden = !!path.length || who?.at !== state.at;
    caller.hidden = !who;
    if (who) {
      const name = visitors[who.game].name;
      greet.textContent = `Play with ${name}`;
      caller.setAttribute('aria-label', `${name[0].toUpperCase()}${name.slice(1)} is visiting ${place(who.at).name}`);
      callerFace.dataset.token = visitors[who.game].who;
    }
    slots.forEach((el, i) => {
      const item = state.bag[i];
      el.querySelector('canvas')!.dataset.token = item ?? '';
      el.disabled = !item;
      el.setAttribute('aria-label', item ? `Use ${items[item].name}: ${items[item].does}` : 'Empty pocket');
    });
    placed = '';
    for (const [id, el] of nodes) {
      el.hidden = !unlocked(state, id) || worldOf(id) !== p.world;
      el.setAttribute('aria-current', String(id === state.at));
      el.setAttribute('aria-label', `${place(id).name}${state.done.includes(id) ? ', cleared' : ''}`);
    }
  }
  function spend(slot: number) {
    if (world || kind || path.length) return;
    const item = state.bag[slot];
    if (!item) return;
    const used = useItem(state, slot);
    note.textContent = used ? `${items[item].name}: ${items[item].does}` : `No need for the ${items[item].name.toLowerCase()} just now.`;
    if (used) {
      sfx({ live: false, cues: ['power'] });
      persist();
    }
    showEnter();
  }
  function callOn() {
    if (world || kind || !state.visitor) return;
    if (state.visitor.at === state.at && !path.length) return offer();
    go(state.visitor.at);
  }
  function portrait(who: Token) {
    const face = chip(who, 84);
    face.classList.add('side-face');
    cover!.prepend(face);
  }
  function offer() {
    const who = state.visitor;
    if (world || kind || path.length || who?.at !== state.at) return;
    const game = visitors[who.game];
    panel('visitor', game.title, [game.how, 'Win acorns, a thing for your bag, or a life. Losing costs nothing.'], [
      ['Let’s play', () => play(), true],
      ['Not now', resume],
    ]);
    portrait(game.who);
  }
  function play() {
    const who = state.visitor!;
    panel('bonus', visitors[who.game].title, [], [['Leave the table', resume]]);
    table = mountGame(who.game, Math.floor(Math.random() * 2 ** 31), (grade) => {
      const packed = state.bag.length;
      const prize = reward(state, grade);
      persist();
      shown = '';
      refresh();
      panel('prize', grade > 0 ? 'Well played!' : 'Good try', [prize], [['Back to the map', resume, true]]);
      portrait(state.bag.length > packed ? state.bag.at(-1)! : grade > 0 ? 'acorn' : visitors[who.game].who);
    });
    cover!.insertBefore(table.root, cover!.querySelector('.side-menu'));
  }
  function go(id: string) {
    if (world || kind) return;
    note.textContent = '';
    if (id === state.at && !path.length) return arrive();
    // Set off from wherever the hero is heading.
    const way = route(state, state.at, id);
    if (!way.length) return;
    path = way;
    showEnter();
  }
  function arrive() {
    if (world || kind || path.length) return;
    const p = place(state.at);
    if (p.kind === 'quay') return sail();
    if (p.kind !== 'house') return intro(p.id, false);
    if (state.stocked) {
      state.stocked = false;
      state.power = 'glide';
      const extra = ITEMS[(state.clears + 1) % ITEMS.length];
      const packed = stow(state, extra) ? ` “And a ${items[extra].name.toLowerCase()} for your bag.”` : '';
      persist();
      panel('house', p.name, [`“Take my maple cap, courier. Run until it hums, then leap.”${packed}`], [['Thank you', resume, true]]);
    } else panel('house', p.name, ['Nobody home. Deliver somewhere and come back.'], [['Back to the map', resume, true]]);
  }

  function sail() {
    state.at = state.at === 'quay' ? 'landing' : 'quay';
    Object.assign(hero, place(state.at), { walking: false });
    note.textContent = '';
    persist();
    refresh();
    showEnter();
  }

  function fallen() {
    if (!state.lives) {
      host.run(false);
      playMusic(null);
      panel('over', 'Out of lives', ['The post can wait a moment. Your map and seals are safe.'], [
        [
          'Continue with 5 lives',
          () => {
            carryOn(state);
            onward();
          },
          true,
        ],
        ['All games', shell('library')],
      ]);
      return;
    }
    begin(world!.level.id);
  }
  function delivered() {
    const w = world!;
    const id = w.level.id;
    const first = !won(state),
      last = !finished(state);
    complete(state, { level: id, power: w.hero.power, seals: w.seals, secret: w.secret, shield: w.hero.shield });
    host.run(false);
    const count = sealCount({ seals: { x: w.seals } });
    persist();
    if (id === 'keep' && first)
      panel(
        'finale',
        'The trail is open!',
        ['Old Grumblemoss stumps off into the fog, and every mailbox in the wood fills up again.', 'But there is post for the Saltwind Isles. A ferry waits at the quay.'],
        [['To the map', toMap, true]],
        `${sealCount(state)} of ${SEALS} golden seals found. Every cleared level stays open.`,
      );
    else if (id === 'lamp' && last)
      panel(
        'finale',
        'The lamp is lit!',
        ['Old Longshanks flaps away over the sea, and the last letter reaches the isles.'],
        [['To the map', toMap, true]],
        `${sealCount(state)} of ${SEALS} golden seals found. Every cleared level stays open.`,
      );
    else
      panel('clear', w.secret ? 'A hidden trail!' : 'Delivered!', [`${w.level.name} · ${count} of 3 golden seals`], [['To the map', toMap, true]]);
  }

  function tick(pad: Pad) {
    const w = world;
    if (!w) return;
    if (wait > 0) {
      wait -= 1 / 60;
      if (wait <= 0) {
        if (w.status === 'clear') delivered();
        else fallen();
      }
      return;
    }
    step(w, pad);
    sfx(w);
    if (w.extra) {
      state.lives = Math.min(99, state.lives + w.extra);
      w.extra = 0;
    }
    state.acorns = w.acorns;
    if (!w.hero.shield) state.shield = false;
    if (w.cues.includes('parcel')) {
      stow(state, ITEMS[levels.findIndex((l) => l.id === w.level.id) % ITEMS.length]);
      state.taken.push(w.level.id);
      w.full = state.bag.length >= BAG;
      persist();
    }
    const found = w.seals !== (state.seals[w.level.id] ?? 0);
    if (found) state.seals[w.level.id] = w.seals;
    if (w.cues.includes('checkpoint')) {
      state.run = { level: w.level.id, checkpoint: true };
      state.power = w.hero.power;
      persist();
    } else if (found) persist();
    if (w.status === 'dead') {
      lose(state);
      persist();
      wait = 1.1;
    } else if (w.status === 'clear') wait = 0.7;
    refresh();
  }

  // Every little picture inside a button is repainted here, so the art may animate it.
  function tokens(t: number) {
    for (const el of side.querySelectorAll<HTMLCanvasElement>('canvas.side-token')) {
      const g = el.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, el.width, el.height);
      if (el.dataset.token) art.token(g, el.dataset.token as Token, el.width, t);
    }
  }

  function paint(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
    tokens(t);
    const passed = Math.min(0.1, t - lastT);
    lastT = t;
    if (world) {
      const view = frame(width, height);
      const scene = world.scenes[world.at];
      const h = world.hero;
      const wide = scene.grid.cols * 32,
        tall = scene.grid.rows * 32;
      follow(camera, view, { x: h.x + h.w / 2, feet: h.y + h.h, face: h.face, ground: h.ground }, wide, tall);
      world.span = view.w;
      // With a storm behind, its edge is the edge of the screen.
      if (world.level.scroll && world.at === 0) camera.x = Math.max(0, Math.min(wide - view.w, world.scroll));
      // Whole device pixels, so tile seams never shimmer.
      const grain = view.scale * (ctx.getTransform?.().a || 1);
      const x = Math.round(camera.x * grain) / grain,
        y = Math.round(camera.y * grain) / grain;
      ctx.save();
      ctx.scale(view.scale, view.scale);
      ctx.translate(-x, -y);
      drawWorld(ctx, art, world, { x, y, w: view.w, h: view.h, t: world.t });
      ctx.restore();
      (side.querySelector('.side-act') as HTMLElement).hidden = h.power !== 'ember';
      return;
    }
    walk(passed);
    paintMap(ctx, width, height, t);
  }

  function walk(passed: number) {
    if (!path.length || kind) {
      hero.walking = false;
      return;
    }
    hero.walking = true;
    const next = place(path[0]);
    const dx = next.x - hero.x,
      dy = next.y - hero.y;
    const left = Math.hypot(dx, dy),
      go = WALK_SPEED * passed;
    if (left > go) {
      hero.x += (dx / left) * go;
      hero.y += (dy / left) * go;
      return;
    }
    hero.x = next.x;
    hero.y = next.y;
    state.at = path.shift()!;
    if (!path.length) {
      hero.walking = false;
      persist();
      showEnter();
      // Walking up to a visitor is as good as knocking.
      if (state.visitor?.at === state.at) offer();
    }
  }

  function paintMap(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
    // Fill what the screen allows; a narrow phone pans along with Tansy.
    const room = height - (dock.offsetHeight || 66) - 22; // the play button and bag sit below the map
    const s = Math.max(Math.min(width / MAP_W, room / MAP_H), Math.min(1.15, (height * 0.62) / MAP_H), Math.min(0.9, width / MAP_W));
    const pan = (screen: number, world: number, at: number) =>
      world <= screen ? (screen - world) / 2 : Math.min(0, Math.max(screen - world, screen / 2 - at));
    const x = pan(width, MAP_W * s, hero.x * s),
      y = height > width ? Math.max(70, Math.min(room - MAP_H * s, height * 0.42 - (MAP_H * s) / 2)) : pan(room, MAP_H * s, hero.y * s);
    spot = { s, x, y };
    const isle = worldOf(state.at);
    const scene: MapScene = {
      world: isle,
      nodes: places
        .filter((p) => p.world === isle && (p.kind !== 'secret' || state.secret) && (p.id !== 'quay' || won(state)))
        .map((p) => ({
          ...p,
          state: !unlocked(state, p.id) ? 'locked' : state.done.includes(p.id) ? 'done' : 'open',
          seals: sealCount({ seals: { x: state.seals[p.id] ?? 0 } }),
        })),
      paths: roads
        .filter(([a, b]) => worldOf(a) === isle && (state.secret || (a !== 'moon' && b !== 'moon')) && (b !== 'quay' || won(state)))
        .map(([from, to]) => ({ from, to, open: unlocked(state, from) && unlocked(state, to) })),
      at: state.at,
      hero: { x: hero.x, y: hero.y, walking: hero.walking },
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    art.map(ctx, scene, t);
    ctx.restore();
    const key = `${Math.round(x)},${Math.round(y)},${s.toFixed(3)},${state.visitor?.at}`;
    if (key === placed) return;
    placed = key;
    for (const [id, el] of nodes) {
      const p = place(id);
      el.style.left = `${spot.x + p.x * spot.s}px`;
      el.style.top = `${spot.y + p.y * spot.s}px`;
    }
    if (!state.visitor) return;
    const p = place(state.visitor.at);
    caller.style.left = `${spot.x + p.x * spot.s + 34}px`;
    caller.style.top = `${spot.y + p.y * spot.s - 38}px`;
  }

  window.addEventListener(
    'keydown',
    (e) => {
      if (table && !e.repeat && !document.querySelector('dialog[open]')) return table.key(e);
      if (world || kind || e.repeat || document.querySelector('dialog[open]')) return;
      const pocket = ['1', '2', '3', '4'].indexOf(e.key);
      if (pocket >= 0) return spend(pocket);
      const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] } as const)[
        e.code as 'ArrowLeft'
      ];
      if (way) {
        e.preventDefault();
        const from = place(state.at);
        const best = roads
          .flatMap(([a, b]) => (a === from.id ? [b] : b === from.id ? [a] : []))
          .filter((id) => unlocked(state, id))
          .map((id) => {
            const to = place(id);
            const length = Math.hypot(to.x - from.x, to.y - from.y);
            return { id, lean: ((to.x - from.x) * way[0] + (to.y - from.y) * way[1]) / length };
          })
          .sort((a, b) => b.lean - a.lean)[0];
        if (best && best.lean > 0.2 && !path.length) go(best.id);
      } else if ((e.code === 'Enter' || e.code === 'Space') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        arrive();
      }
    },
    { signal },
  );

  // Resume where the save left off.
  if (!state.lives) {
    toMap();
    panel('over', 'Out of lives', ['Your map and seals are safe.'], [
      fresh,
      [
        'Continue with 5 lives',
        () => {
          carryOn(state);
          persist();
          shown = '';
          refresh();
          if (state.run) onward();
          else resume();
        },
        true,
      ],
    ]);
  } else if (state.run) intro(state.run.level, true);
  else {
    side.dataset.view = 'map';
    refresh();
    showEnter();
  }

  return {
    pause() {
      if (host.running() && world && wait <= 0) pause();
      else {
        if (host.running()) {
          host.run(false);
          panel('pause', 'Paused', [], [['Resume', resume, true], ...extras()]);
        }
        persist();
      }
    },
    destroy() {
      close();
      host.destroy();
    },
  };
}
