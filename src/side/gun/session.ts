// Stage select, the fight, and the cover panels between.
import type { Session } from '../../contract';
import { arcadeSound, audioSettings, playMusic } from '../../sound';
import { frame } from '../camera';
import { mountHost } from '../host';
import { weakpoint } from './boss';
import type { GunArt, Weapon } from './contract';
import { drawWorld } from './draw';
import { gunReader, seatNames, type GunPad } from './input';
import { stages, stageById } from './levels';
import type { BossKind } from './parse';
import { begin, carryOn, company, complete, lose, unlocked, LIVES, type RustwoodState } from './state';
import { createWorld, crew, look, step, HEARTS, type World } from './world';

type Choice = [label: string, run: () => void, primary?: boolean, off?: boolean];

// Two sets of thumbs need a tablet's room. A mouse and keyboard need none.
export const roomForTwo = () => !globalThis.matchMedia?.('(pointer: coarse)').matches || Math.min(globalThis.innerWidth, globalThis.innerHeight) >= 600;
const byTouch = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const gunNames: Record<Weapon, string> = { pebble: 'Pebble', fan: 'Fan', beam: 'Lance', seeker: 'Seeker', blaze: 'Blaze' };
const bossNames: Record<BossKind, string> = { sawjaw: 'Sawjaw', crane: 'The Walking Crane', engine: 'Ironhide Engine', slag: 'Slag Crane', core: 'Furnace Heart', tipper: 'The Ore Hog' };

export function mountRustwood(root: HTMLElement, saved: RustwoodState, save: (state: RustwoodState, finished: boolean) => void, art: GunArt): Session {
  const state = structuredClone(saved);
  const persist = () => save(structuredClone(state), false);
  const sfx = arcadeSound('rustwood');
  let world: World | undefined;
  let cover: HTMLElement | undefined;
  let kind = ''; // which cover is up
  let wait = 0; // the pause after a fall or a victory
  let toast = 0;
  let shown = '';
  // Where the hero's gun is on the page, for a mouse.
  const gunAt = { x: 0, y: 0 };
  // One ranger or two: as the run was saved, if this screen can hold two.
  let duo = !!state.run?.friend && roomForTwo();
  let squeezed = !!state.run?.friend && !duo;

  const host = mountHost<GunPad>(root, 'Rustwood', { step: tick, paint, halt: () => (kind ? undefined : pause()) }, gunReader(() => gunAt, () => duo));
  const { side, hud, layer, canvas } = host;
  side.dataset.game = 'rustwood';
  side.dataset.running = 'false';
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

  const lives = make('span', 'side-lives'),
    hearts = make('span', 'side-seals'),
    weapon = make('span', 'gun-weapon'),
    title = make('strong', 'side-level');
  const menu = button('side-pause', 'Ⅱ', () => (kind ? undefined : pause()));
  menu.setAttribute('aria-label', 'Pause');
  hud.append(lives, hearts, weapon, title, menu);

  // The second player's hits and gun sit beside the first's.
  const hearts2 = make('span', 'side-seals gun-mate'),
    weapon2 = make('span', 'gun-weapon gun-mate');
  hud.insertBefore(hearts2, title);
  hud.insertBefore(weapon2, title);

  const dots = (hp: number) => '●'.repeat(hp) + '○'.repeat(HEARTS - hp);
  function refresh() {
    const run = state.run;
    const boss = world?.boss;
    menu.hidden = !world;
    side.dataset.players = duo ? '2' : '1';
    const mate = world?.mate;
    const next = [run?.lives, world?.hero.hp, world?.hero.weapon, mate?.hp, mate?.weapon, world?.stage.id, boss?.kind].join('|');
    if (next === shown) return;
    shown = next;
    const count = run?.lives ?? LIVES,
      hp = world?.hero.hp ?? HEARTS;
    lives.textContent = world ? `♥ ${count}` : '';
    lives.setAttribute('aria-label', `${count} lives`);
    hearts.textContent = world ? dots(hp) : '';
    // With two, each set of hearts and the gun after it carry their ranger's name.
    hearts.dataset.who = mate ? seatNames[0] : '';
    hearts2.dataset.who = mate ? seatNames[1] : '';
    hearts.setAttribute('aria-label', `${mate ? `${seatNames[0]}: ` : ''}${hp} of ${HEARTS} hits left`);
    weapon.textContent = world ? gunNames[world.hero.weapon] : '';
    weapon.dataset.weapon = world?.hero.weapon ?? '';
    hearts2.textContent = mate ? dots(mate.hp) : '';
    hearts2.setAttribute('aria-label', mate ? `${seatNames[1]}: ${mate.hp} of ${HEARTS} hits left` : '');
    weapon2.textContent = mate ? gunNames[mate.weapon] : '';
    weapon2.dataset.weapon = mate?.weapon ?? '';
    weapon2.hidden = !mate;
    title.textContent = boss ? bossNames[boss.kind] : (world?.stage.name ?? 'Rustwood');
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
    for (const [label, run, primary, off] of choices) {
      const el = button(primary ? 'side-primary' : '', label, run);
      el.disabled = !!off;
      list.append(el);
    }
    cover.append(list);
    layer.append(cover);
    (list.querySelector<HTMLButtonElement>('.side-primary') ?? list.querySelector('button'))?.focus({ preventScroll: true });
  }
  // One or two, chosen on the card before setting out.
  function choose(again: () => void) {
    if (!cover) return;
    const room = roomForTwo();
    const row = make('div', 'gun-players');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'How many players');
    for (const two of [false, true]) {
      const el = button('', two ? '2 players' : '1 player', () => {
        if (two === duo) return;
        duo = two;
        squeezed = false;
        again();
      });
      el.setAttribute('aria-pressed', String(two === duo));
      el.disabled = two && !room;
      row.append(el);
    }
    const note = !room
      ? 'Two players by touch need a tablet: this screen has no room for two sets of controls.'
      : !duo
        ? ''
        : byTouch()
          ? `${seatNames[0]} has the left half of the screen, ${seatNames[1]} the right.`
          : `${seatNames[0]}: WASD, F fires, G jumps. ${seatNames[1]}: arrows, comma fires, full stop jumps.`;
    const list = cover.querySelector('.side-menu')!;
    cover.insertBefore(row, list);
    if (note) cover.insertBefore(make('small', 'gun-players-note', note), list);
  }
  function close() {
    cover?.remove();
    cover = undefined;
    kind = '';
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
        if (id === 'music') playMusic(null);
      },
    ];
  };
  const fresh: Choice = ['New game', shell('new')];
  const extras = (): Choice[] => [fresh, ['How to play', shell('how')], soundChoice('sound'), soundChoice('music'), ['Full screen', shell('fullscreen')], ['All games', shell('library')]];

  function pause() {
    host.run(false);
    playMusic(null);
    keep();
    persist();
    const back: Choice = ['Resume', resume, true];
    panel('pause', 'Paused', [], world ? [back, ['Stage select', select], ...extras()] : [back, ...extras()]);
  }
  function resume() {
    close();
    playMusic('rustwood');
    if (world) host.run(true);
  }
  // The gun in hand goes with the save.
  function keep() {
    if (state.run && world && world.status === 'play') arms(state.run, world);
  }
  function arms(run: NonNullable<RustwoodState['run']>, w: World) {
    run.weapon = w.hero.weapon;
    if (w.mate) run.friend = w.mate.weapon;
  }

  function select() {
    world = undefined;
    state.run = null;
    close();
    host.run(false);
    sfx({ live: false, cues: [] });
    playMusic('rustwood');
    persist();
    refresh();
    card();
  }
  function card() {
    const next = stages[Math.min(state.cleared.length, stages.length - 1)];
    panel(
      'select',
      'Rustwood',
      ['The salvage machines have gone wrong, and Juniper is the only ranger in.'],
      [
        ...stages.map((s, i): Choice => [`${i + 1} · ${s.name}${s.ride ? ' (ride)' : ''}${state.cleared.includes(s.id) ? ' ✓' : ''}`, () => enter(s.id), s === next, !unlocked(state, s.id)]),
        ...extras(),
      ],
      `${state.cleared.length} of ${stages.length} stages cleared`,
    );
    choose(() => {
      refresh();
      card();
    });
  }

  function load() {
    // A screen with no room for two plays one, but the save keeps the partner.
    if (!squeezed) company(state, duo);
    const run = state.run!;
    world = createWorld(stageById(run.stage)!, { post: run.post, weapon: run.weapon, friend: duo ? run.friend : undefined, screen: world?.screen });
    wait = 0;
    toast = 0;
    refresh();
  }
  const help = 'Left thumb runs and jumps · Right thumb fires and aims. Keys: arrows, J, K.';
  function show(heading: string, go: string) {
    host.run(false);
    panel(
      go === 'Start' ? 'start' : 'resume',
      heading,
      [world!.stage.tip],
      [
        [go, resume, true],
        ...(go === 'Start' ? [] : [fresh]),
        ['Stage select', select],
        ['How to play', shell('how')],
        ['All games', shell('library')],
      ],
      duo ? '' : squeezed && go !== 'Start' ? 'This run had two players. Here it carries on with one, and the save keeps both.' : help,
    );
    choose(() => {
      load();
      persist();
      show(heading, go);
    });
  }
  function enter(id: string) {
    begin(state, id, duo || squeezed);
    load();
    persist();
    show(world!.stage.name, 'Start');
  }

  function over() {
    host.run(false);
    playMusic(null);
    panel('over', 'Out of lives', ['Continue from your last checkpoint with three more.'], [
      [
        'Continue',
        () => {
          carryOn(state);
          load();
          persist();
          resume();
        },
        true,
      ],
      fresh,
      ['Stage select', select],
      ['All games', shell('library')],
    ]);
  }
  function fallen() {
    if (!state.run!.lives) return over();
    load();
  }
  function won() {
    const name = world!.stage.name;
    const done = state.run!.stage;
    complete(state);
    host.run(false);
    persist();
    const tally = `${state.clean.length} of ${stages.length} stages cleared without a Continue.`;
    const ride = stages.at(-1)!;
    if (done === 'storm')
      panel('finale', 'The wood is quiet', ['The Furnace Heart goes cold, and rain puts out what is left. One ore train is still running.'], [
        [`Ride the ${ride.name}`, () => enter(ride.id), true],
        ['Stage select', select],
      ], tally);
    else if (done === ride.id) panel('finale', 'End of the line', ['The Ore Hog lies on its side, and nothing else is running.'], [['Stage select', select, true]], tally);
    else
      panel('clear', 'Stage clear', [name], [
        ['Next stage', () => enter(stages[state.cleared.length].id), true],
        ['Stage select', select],
      ]);
  }

  function tick(pad: GunPad) {
    const w = world;
    if (!w || !state.run) return;
    if (wait > 0) {
      wait -= 1 / 60;
      // Explosions finish while we wait.
      step(w, pad);
      if (wait <= 0) {
        if (w.status === 'clear') won();
        else fallen();
      }
      return;
    }
    toast = Math.max(0, toast - 1 / 60);
    step(w, pad);
    sfx(w);
    if (w.cues.includes('checkpoint') || w.cues.includes('gate')) {
      if (w.cues.includes('checkpoint')) toast = 1.6;
      state.run.post = w.post;
      arms(state.run, w);
      persist();
    }
    if (w.status === 'dead') {
      lose(state);
      persist();
      wait = 1.2;
    } else if (w.status === 'clear') wait = 0.6;
    refresh();
  }

  function paint(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
    const screen = frame(width, height);
    const pixel = ctx.getTransform?.().a || 1;
    if (!world) {
      const stage = stages[Math.min(state.cleared.length, stages.length - 1)];
      ctx.save();
      ctx.scale(screen.scale, screen.scale);
      art.backdrop(ctx, stage.theme, { x: t * 24, y: 0, w: screen.w, h: screen.h, t }, screen.h * 0.8);
      const feet = screen.h * 0.8;
      for (let x = 0; x < screen.w; x += 32)
        for (let y = feet; y < screen.h; y += 32) art.tile(ctx, stage.theme, 'ground', x, y, { up: y > feet, down: true, left: true, right: true }, t);
      ctx.restore();
      return;
    }
    const w = world;
    if (w.screen.w !== screen.w || w.screen.h !== screen.h) {
      w.screen = screen;
      look(w, true);
    }
    const scale = width / w.view.w;
    // Whole device pixels, so tile seams never shimmer.
    const grain = scale * pixel;
    const x = Math.round(w.view.x * grain) / grain,
      y = Math.round(w.view.y * grain) / grain;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);
    drawWorld(ctx, art, w, { x, y, w: w.view.w, h: w.view.h, t: w.t });
    ctx.restore();
    const box = canvas.getBoundingClientRect();
    gunAt.x = box.left + (w.hero.x + w.hero.w / 2 - x) * scale;
    gunAt.y = box.top + (w.hero.y + 18 - y) * scale;
    // The great machine's strength, under the score line.
    if (w.boss && w.boss.state !== 'dead') {
      const weak = weakpoint(w.boss);
      const long = Math.min(280, width - 48),
        left = (width - long) / 2,
        top = hud.getBoundingClientRect().bottom - box.top + 8;
      ctx.fillStyle = '#0b2a2cd9';
      ctx.fillRect(left - 3, top - 3, long + 6, 14);
      ctx.fillStyle = weak.open ? '#ffd05c' : '#ff7b54';
      ctx.fillRect(left, top, (long * weak.hp) / weak.max, 8);
    }
    if (toast > 0) {
      ctx.save();
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b2a2ccc';
      ctx.fillRect(width / 2 - 72, height * 0.18 - 22, 144, 32);
      ctx.fillStyle = '#fff3d6';
      ctx.fillText('Checkpoint', width / 2, height * 0.18);
      ctx.restore();
    }
  }

  // Resume where the save left off.
  if (state.run) {
    load();
    if (!state.run.lives) over();
    else show(world!.stage.name, 'Carry on');
  } else select();

  return {
    pause() {
      if (host.running() && world && wait <= 0) pause();
      else {
        if (host.running()) {
          // Caught between a fall and what follows: settle it first.
          wait = 0;
          if (world?.status === 'clear') won();
          else fallen();
          if (!kind) pause();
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
