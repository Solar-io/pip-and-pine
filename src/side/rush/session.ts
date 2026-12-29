// Act select, the run, and the cover panels between.
import type { Session } from '../../contract';
import { arcadeSound, audioSettings, playMusic } from '../../sound';
import { mountHost } from '../host';
import { follow, newCamera, runner } from './camera';
import type { RushArt } from './contract';
import { drawWorld } from './draw';
import { opening } from './boss';
import { rushReader } from './input';
import { savedPost, worldPost, type BossKind, type Level } from './level';
import { levelById, levels, places } from './levels';
import { ACTS, BIG, begin, bigCount, bigTotal, cleared, clock, complete, unlocked, type RushState } from './state';
import { createWorld, freeLift, MERCY, step, type Pad, type World } from './world';

type Choice = [label: string, run: () => void, primary?: boolean, off?: boolean];
const bossNames: Record<BossKind, string> = { crab: 'Snapper', frog: 'Croaker', winch: 'Winch', grinder: 'Grinder', pike: 'Pike' };
// What each machine asks for while it moves, and while it rests.
const moving: Partial<Record<BossKind, string>> = { crab: 'Jump over it!', frog: 'Leave the shadow, hop the ripples', grinder: 'Dodge the shadows, jump the wheel' };
const resting: Record<'crab' | 'frog' | 'grinder', string> = { crab: 'Jump or roll into it!', frog: 'Jump on its head!', grinder: 'Roll into it!' };

export function mountPearlRush(root: HTMLElement, saved: RushState, save: (state: RushState, finished: boolean) => void, art: RushArt): Session {
  const state = structuredClone(saved);
  const persist = () => save(structuredClone(state), false);
  const sfx = arcadeSound('rush');
  let world: World | undefined;
  let cover: HTMLElement | undefined;
  let kind = ''; // which cover is up
  let wait = 0; // the pause after a fall or a finish
  let toast = 0;
  let shown = '';
  const camera = newCamera();

  const host = mountHost<Pad>(root, 'Pearl Rush', { step: tick, paint, halt: () => (kind ? undefined : pause()) }, rushReader);
  const { side, hud, layer } = host;
  side.dataset.game = 'rush';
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

  const time = make('span', 'rush-time'),
    pearls = make('span', 'rush-pearls'),
    big = make('span', 'rush-big'),
    title = make('strong', 'side-level');
  const menu = button('side-pause', 'Ⅱ', () => (kind ? undefined : pause()));
  menu.setAttribute('aria-label', 'Pause');
  hud.append(time, pearls, big, title, menu);

  function refresh() {
    menu.hidden = !world;
    const boss = world?.boss && world.boss.state !== 'wait' && world.boss.state !== 'dead' ? world.boss : undefined;
    const seconds = world ? Math.floor(world.ticks / 60) : -1;
    const next = [seconds, world?.pearls, world?.big, world?.level.id, boss?.hp].join('|');
    if (next === shown) return;
    shown = next;
    time.textContent = world ? clock(world.ticks).slice(0, -3) : '';
    pearls.textContent = world ? `○ ${world.pearls}` : '';
    pearls.setAttribute('aria-label', `${world?.pearls ?? 0} pearls`);
    const found = bigCount(world?.big ?? 0);
    big.textContent = world ? `◆ ${found}/5` : '';
    big.setAttribute('aria-label', `${found} of 5 big pearls`);
    title.textContent = boss ? `${bossNames[boss.kind]} ${'●'.repeat(boss.hp)}${'○'.repeat(boss.max - boss.hp)}` : (world?.level.name ?? 'Pearl Rush');
  }

  function panel(name: string, heading: string, lines: string[], choices: Choice[], small = '', body?: HTMLElement) {
    close();
    kind = name;
    cover = make('div', 'side-cover');
    cover.setAttribute('role', 'group');
    cover.setAttribute('aria-label', heading);
    cover.dataset.kind = name;
    cover.append(make('h2', 'side-title', heading));
    for (const line of lines) cover.append(make('p', '', line));
    if (small) cover.append(make('small', '', small));
    if (body) cover.append(body);
    const list = make('div', 'side-menu');
    for (const [label, run, primary, off] of choices) {
      const el = button(primary ? 'side-primary' : '', label, run);
      el.disabled = !!off;
      list.append(el);
    }
    cover.append(list);
    layer.append(cover);
    (cover.querySelector<HTMLButtonElement>('.side-primary') ?? list.querySelector('button'))?.focus({ preventScroll: true });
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

  // The clock and the big pearls in hand go with the save.
  function keep() {
    if (!state.run || !world || world.status !== 'play') return;
    state.run.post = savedPost(world.level, world.post);
    state.run.time = world.ticks;
    state.run.big = world.big;
    state.run.helped ||= world.helped;
  }
  function pause() {
    host.run(false);
    playMusic(null);
    keep();
    persist();
    const back: Choice = ['Resume', resume, true];
    panel('pause', 'Paused', [], world ? [back, ['Act select', select], ...extras()] : [back, ...extras()]);
  }
  function resume() {
    close();
    playMusic('rush');
    if (world) host.run(true);
  }

  const done = (id: string) => Object.hasOwn(state.records, id);
  const next = () => levels.find((l) => unlocked(state, l.id) && !done(l.id)) ?? levels[0];
  const actName = (l: Level) => (l.act === 1 ? 'Act 1' : l.boss ? `Act 2 · ${bossNames[l.boss.kind]}` : 'Act 2');
  // Each act's picture is painted once a visit, one a frame and the next act first, so that the
  // list is there at once and its buttons never wait for the paint.
  const pictures = new Map<string, HTMLCanvasElement>();
  let unpainted: { el: HTMLCanvasElement; level: Level; as: 'shut' | 'open' | 'next' }[] = [];
  function picture(level: Level, as: 'shut' | 'open' | 'next') {
    const known = pictures.get(level.id + as);
    if (known) return known;
    const el = make('canvas', '');
    el.setAttribute('aria-hidden', 'true');
    pictures.set(level.id + as, el);
    unpainted[as === 'next' ? 'unshift' : 'push']({ el, level, as });
    return el;
  }
  function develop() {
    const job = unpainted.shift();
    if (!job) return;
    const { el, level, as } = job,
      w = el.clientWidth,
      h = el.clientHeight,
      sharp = Math.min(2, window.devicePixelRatio || 1),
      ctx = w && h ? el.getContext('2d') : null;
    if (ctx) {
      el.width = Math.round(w * sharp);
      el.height = Math.round(h * sharp);
      ctx.scale(sharp, sharp);
      art.card(ctx, level.theme, level.act, w, h, as);
      el.dataset.ready = '';
    } else pictures.delete(level.id + as);
    requestAnimationFrame(develop);
  }
  // One row a place, its two acts side by side.
  function map() {
    const body = make('div', 'rush-map'),
      upNext = next();
    for (const theme of Object.keys(places) as Level['theme'][]) {
      const row = make('div', 'rush-place');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', places[theme]);
      row.append(make('h3', '', places[theme]));
      for (const l of levels.filter((l) => l.theme === theme)) {
        const best = done(l.id) ? state.records[l.id] : undefined,
          open = unlocked(state, l.id);
        const note = best?.time ? `${clock(best.time)} · ${best.pearls}○ · ${bigCount(best.big)}◆` : best ? `✓ · ${bigCount(best.big)}◆` : open ? 'Ready' : 'Locked';
        const el = button(l === upNext ? 'side-primary' : '', '', () => enter(l.id));
        el.dataset.act = l.id;
        el.disabled = !open;
        el.append(picture(l, l === upNext ? 'next' : open ? 'open' : 'shut'), make('b', '', actName(l)), make('span', '', note));
        el.setAttribute('aria-label', `${places[theme]}, ${actName(l)}: ${l.name}. ${note}`);
        row.append(el);
      }
      body.append(row);
    }
    return body;
  }
  function select() {
    world = undefined;
    state.run = null;
    close();
    host.run(false);
    sfx({ live: false, cues: [] });
    playMusic('rush');
    persist();
    refresh();
    const found = bigTotal(state);
    panel(
      'select',
      'Pearl Rush',
      ['A greedy pike has the river’s pearls. Pim is fast enough to get them back.'],
      extras(),
      `${cleared(state)} of ${ACTS} acts cleared · ${found} of ${BIG} big pearls`,
      map(),
    );
    // The act to play next is in view, wherever down the list it is.
    const lit = cover?.querySelector<HTMLElement>('.side-primary');
    if (cover && lit) cover.scrollTop = lit.offsetTop + lit.offsetHeight / 2 - cover.clientHeight / 2;
    requestAnimationFrame(develop);
  }

  function load() {
    const run = state.run!;
    world = createWorld(levelById(run.act)!, { post: worldPost(levelById(run.act)!, run.post), ticks: run.time, big: run.big, aid: world?.level.id === run.act ? world.aid : undefined });
    camera.set = false;
    wait = 0;
    toast = 0;
    refresh();
  }
  const help = 'Left thumb runs; pull down to roll or wind up. Right thumb jumps. Keys: arrows, Space.';
  function show(heading: string, go: string) {
    host.run(false);
    panel(
      go === 'Start' ? 'start' : 'resume',
      heading,
      [`${places[world!.level.theme]} · ${actName(world!.level)}`, world!.level.tip],
      [
        [go, resume, true],
        ...(go === 'Start' ? [] : [fresh]),
        ['Act select', select],
        ['How to play', shell('how')],
        ['All games', shell('library')],
      ],
      help,
    );
  }
  function enter(id: string) {
    begin(state, id);
    world = undefined; // help earned on the last go does not carry into this one
    load();
    persist();
    show(world!.level.name, 'Start');
  }

  function won() {
    const w = world!;
    const at = levels.findIndex((l) => l.id === w.level.id);
    const took = w.ticks,
      had = w.pearls,
      found = w.big;
    const helped = state.run!.helped || w.helped;
    const beat = complete(state, took, had, found);
    host.run(false);
    persist();
    const lines = [
      w.level.name,
      `Time ${clock(took)}${beat.time ? ' · new best' : ''}`,
      `${had} pearls${beat.pearls ? ' · new best' : ''} · ${bigCount(found)} of 5 big pearls`,
      ...(helped ? ['Pim had a helping hand'] : []),
    ];
    if (at === ACTS - 1) panel('finale', 'Every pearl home', ['The pike sinks, and the river shines again.', ...lines.slice(1)], [['Act select', select, true]], `${bigTotal(state)} of ${BIG} big pearls found.`);
    else
      panel('clear', w.level.boss ? `${bossNames[w.level.boss.kind]} broken` : 'Act clear', lines, [
        ['Next act', () => enter(levels[at + 1].id), true],
        ['Run it again', () => enter(w.level.id)],
        ['Act select', select],
      ]);
  }

  // A fall costs the pearls in hand and sends Pim to the last post; the clock keeps running.
  function fallen() {
    const run = state.run!;
    load();
    world!.ticks = run.time;
  }

  function tick(pad: Pad) {
    const w = world;
    if (!w || !state.run) return;
    if (wait > 0) {
      wait -= 1 / 60;
      if (wait <= 0) {
        if (w.status === 'clear') won();
        else fallen();
      }
      return;
    }
    toast = Math.max(0, toast - 1 / 60);
    step(w, pad);
    sfx(w);
    if (w.cues.includes('checkpoint')) {
      toast = 1.6;
      keep();
      persist();
    }
    if (w.status === 'dead') {
      Object.assign(state.run, { post: savedPost(w.level, w.post), time: w.ticks, big: w.big, helped: state.run.helped || w.helped });
      persist();
      wait = 1;
    } else if (w.status === 'clear') wait = 0.6;
    refresh();
  }

  // One line of help: what this spot asks for.
  function lesson(w: World) {
    const h = w.hero,
      b = w.boss;
    if (b?.state === 'open') return b.kind === 'winch' || b.kind === 'pike' ? (opening(b) === 'high' ? 'Jump into it!' : 'Stop, pull down, let go: ram it!') : resting[b.kind];
    if (b?.state === 'warn' || b?.state === 'attack') {
      const line = moving[b.kind];
      if (line) return line;
    }
    if (w.stuck > 2) {
      const out = w.level.sluices.some((s, i) => h.x > s.from && h.x < s.to && w.aid.lifts.includes(i));
      return !out ? 'Pull down, then let go' : freeLift(w.level) || w.stuck >= MERCY ? 'Hop on the springs!' : 'Pull down to work the springs';
    }
    return w.level.signs.find((s) => h.x >= s.from && h.x < s.to)?.text;
  }

  function paint(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
    const w = world;
    if (!w) {
      // The act you would play next, drifting by behind the list.
      const level = next();
      camera.set = false;
      const screen = follow(camera, width, height, { x: 800 - Math.abs(((t * 40) % 1200) - 600), feet: 600, speed: 0 }, level.bottom, true);
      const view = { x: camera.x, y: camera.y, w: screen.w, h: screen.h, t };
      ctx.save();
      ctx.scale(screen.scale, screen.scale);
      ctx.translate(-view.x, -view.y);
      art.backdrop(ctx, level.theme, view, level.height, level.act);
      for (const track of level.tracks) if (track.points[0].x < view.x + view.w) art.track(ctx, level.theme, track, view);
      ctx.restore();
      camera.set = false;
      return;
    }
    const boss = w.boss && w.boss.state !== 'wait' && w.boss.state !== 'dead' ? w.boss : undefined;
    const screen = follow(camera, width, height, runner(w), w.level.bottom, false, boss?.x);
    const pixel = ctx.getTransform?.().a || 1;
    // Whole device pixels, so edges never shimmer.
    const grain = screen.scale * pixel;
    const x = Math.round(camera.x * grain) / grain,
      y = Math.round(camera.y * grain) / grain;
    ctx.save();
    ctx.scale(screen.scale, screen.scale);
    ctx.translate(-x, -y);
    drawWorld(ctx, art, w, { x, y, w: screen.w, h: screen.h, t: w.t });
    ctx.restore();
    const line = lesson(w);
    if (line) {
      ctx.save();
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const long = Math.min(width - 24, ctx.measureText(line).width + 32),
        top = height > width ? height * 0.25 : 62;
      ctx.fillStyle = '#0b2a2ce6';
      ctx.beginPath();
      ctx.roundRect(width / 2 - long / 2, top, long, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(line, width / 2, top + 19, long - 24);
      ctx.restore();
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
    show(world!.level.name, 'Carry on');
  } else select();

  return {
    pause() {
      if (host.running() && world && wait <= 0) pause();
      else {
        if (host.running()) {
          // Caught between a fall or finish and what follows: settle it first.
          wait = 0;
          if (world?.status === 'clear') won();
          else fallen();
          if (!kind) pause();
        }
        keep();
        persist();
      }
    },
    destroy() {
      close();
      host.destroy();
    },
  };
}
