import type { Session } from '../contract';
import { arcadeSound, playMusic, tableSound } from '../sound';
import { WaveClock } from '../waves';
import { paintField } from './art';
import { apply, canLaunch, forecast, tick } from './combat';
import { gap, maps, project } from './maps';
import { waves } from './formations';
import { leadAim } from './targeting';
import {
  HEIGHT,
  WIDTH,
  kinds,
  tools,
  maxLevel,
  ranger,
  ranks,
  refund,
  towerLevel,
  towerRank,
  powers,
  priorities,
  spells,
  blockCooldown,
  type Aim,
  type Battle,
  type Command,
  type Overlay,
  type Point,
  type Rank,
  type Tower,
} from './model';
import { icon } from './prints';
import { coarse } from '../handheld';
import { shelfFoot } from '../room';
import { reportButton } from '../bug';
import { tint } from '../tint';
import { passes } from '../yonder';

const aims: Aim[] = ['Hero', 'Block', ...powers];
const shortcuts = ['H', 'B', '1', '2', '3'];
const tips = {
  Hero: 'Tap it, then tap where the ranger should go',
  Block: 'Block the road',
  ...Object.fromEntries(powers.map((p) => [p, spells[p].effect])),
} as Record<Aim, string>;
// What to do next, once the ranger, the block or a power is in hand.
const asks: Record<Aim, string> = {
  Hero: 'Tap where the ranger should go',
  Block: 'Tap the road to block it',
  Flare: 'Tap the raiders to burn their armor',
  Squall: 'Tap the raiders to blow them back',
  Briar: 'Tap the raiders to hold them still',
};
// The fox stands on its map point. This is the middle of the figure a finger aims for.
const figure = ([x, y]: Point): Point => [clamp(x, WIDTH - 25, 25), clamp(y, HEIGHT - 18, 49) - 18];
// How far a press on the ranger must travel to be a drag and not a tap, in screen pixels.
const DRAG = 14;
const clamp = (v: number, limit: number, least = 0) => Math.min(limit, Math.max(least, v));
function text(node: Element, value: string) {
  if (node.textContent !== value) node.textContent = value;
}
function position(node: HTMLElement, [x, y]: Point) {
  node.style.left = `${(100 * x) / WIDTH}%`;
  node.style.top = `${(100 * y) / HEIGHT}%`;
}
const seconds = (cool: number) => `${Number(cool.toFixed(2))}s`;
// What a rank does, as numbers a player can compare.
function facts(kind: Tower['kind'], r: Rank): [string, string][] {
  const list: [string, string][] = [
    ['damage', String(r.damage)],
    ['range', String(r.range)],
    ['every', seconds(r.cool)],
  ];
  if (kind !== 'Ember' && (r.targets ?? 1) > 1) list.push(['targets', String(r.targets)]);
  if (r.splash) list.push([kind === 'Ember' ? 'blast' : 'chill area', String(r.splash)]);
  return list;
}
/** "damage 25→35 · range 146→160", only what the next level changes. */
export function gains(kind: Tower['kind'], from: Rank, to: Rank) {
  const before = new Map(facts(kind, from));
  return facts(kind, to)
    .filter(([name, value]) => before.get(name) !== value)
    .map(([name, value]) => `${name} ${before.get(name) ?? 1}→${value}`)
    .join(' · ');
}
export const stats = (kind: Tower['kind'], r: Rank) =>
  facts(kind, r)
    .map(([name, value]) => `${name} ${value}`)
    .join(' · ');
function key(name: string, label: string, action: () => void) {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.order = name;
  el.title = label;
  el.setAttribute('aria-label', label);
  el.onclick = action;
  return el;
}

export function orders(
  wrap: HTMLElement,
  b: Battle,
  restored: boolean,
  save: () => void,
  finish: () => void,
): Session {
  const map = maps[b.map],
    abort = new AbortController(),
    opts = { signal: abort.signal };
  const clock = new WaveClock(),
    sound = arcadeSound('pinewatch');
  let running = false,
    dead = false,
    raf = 0,
    prev = 0,
    bank = 0,
    lastSave = 0,
    dirty = false,
    speed = 1;
  // The sight rides with the leading raider until the player points somewhere else.
  let following = false,
    offRoad = false,
    byKeys = false,
    overlay: Overlay = {},
    cursor: Point = [WIDTH / 2, HEIGHT / 2],
    selected = 0;
  // A finger or button held on the map, and the click its release is about to make.
  let press: { id: number; from: Point; ranger: boolean } | undefined,
    pointer: Point = [-1, -1],
    spent = 0;
  let notice = '',
    noticeUntil = 0,
    explainUntil = 0,
    rank = b.hero.level,
    riseUntil = 0;
  wrap.innerHTML = `<div class="pw-field">
    <div class="pw-mission"><small></small><h3></h3><p></p></div>
    <header class="pw-stats">
      <strong class="pw-place"></strong>
      <span class="pw-lives">${icon('heart')}<b></b></span><span class="pw-gold">${icon('coin')}<b></b></span>
      <button data-order="forecast" title="Wave forecast and enemy armor" aria-label="Wave forecast and enemy armor">${icon('flag')}<span></span></button>
      <div class="pw-time"><button data-order="speed" title="Change speed (X)">1×</button><button data-order="pause" aria-label="Pause (P)" title="Pause (P)">${icon('pause')}</button><button data-order="exit" aria-label="Exit full screen" title="Exit full screen">${icon('exit')}</button></div>
    </header>
    <div class="pw-stage" tabindex="-1"><canvas width="${WIDTH * 2}" height="${HEIGHT * 2}" aria-label="Battlefield"></canvas><div class="pw-sites" role="group" aria-label="Tower sites"></div><div class="pw-wheel" role="group" hidden></div></div>
    <div class="pw-equipped" role="group" aria-label="Ranger, road block and powers"></div>
    <div class="pw-message" role="status"></div>
    <div class="pw-send"><button data-order="auto" title="Auto: the next wave follows by itself (A)" aria-label="Auto waves" aria-pressed="${clock.auto}">Auto</button><button data-order="wave" class="pw-go">${icon('play')}<span></span></button></div>
    <div class="pw-aim" hidden><button data-order="cancel" title="Cancel (C)">${icon('close')}Cancel</button></div>
    <div class="pw-cover" hidden><div><small></small><h3></h3><p></p><strong></strong><button class="pw-go" data-order="resume">Resume ${icon('arrow')}</button></div></div>
  </div>`;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => wrap.querySelector<T>(selector)!;
  const order = (name: string) => get<HTMLButtonElement>(`[data-order="${name}"]`);
  const field = get('.pw-field'),
    stage = get('.pw-stage'),
    canvas = get<HTMLCanvasElement>('canvas'),
    ctx = canvas.getContext('2d')!;
  const cover = get('.pw-cover'),
    wheel = get('.pw-wheel'),
    equipped = get('.pw-equipped'),
    message = get('.pw-message'),
    aimBar = get('.pw-aim'),
    send = get('.pw-send');
  const wave = order('wave'),
    auto = order('auto'),
    pauseKey = order('pause'),
    pace = order('speed');
  const waveLabel = wave.querySelector('span')!,
    lives = get('.pw-lives b'),
    gold = get('.pw-gold b'),
    preview = get('[data-order="forecast"] span');
  const board = get('.pw-sites');
  get('.pw-place').textContent = map.name;
  get('.pw-mission small').textContent = `Pass ${b.map + 1} · ${b.difficulty}`;
  get('.pw-mission h3').textContent = map.name;
  get('.pw-mission p').textContent = map.hazard.effect;
  field.dataset.map = String(b.map);
  const sites = map.sites.map((point, i) => {
    const el = document.createElement('button');
    el.dataset.site = String(i);
    el.className = 'pw-hit';
    position(el, point);
    board.append(el);
    el.onclick = (event) => {
      if (!running) return;
      if (overlay.aim) return target(point);
      open(i, event.detail === 0);
    };
    return el;
  });
  const hero = key('intercept', 'Move the ranger', () => selectAim('Hero'));
  hero.className = 'pw-hit';
  // A roaming ranger can stand exactly on a site. Keep the site on top and
  // leave the Ranger button available to move away.
  board.prepend(hero);
  const equipment = aims.map((name, i) => {
    const duration = name === 'Hero' ? 0 : name === 'Block' ? blockCooldown : spells[name].cooldown;
    const label = `${name === 'Hero' ? 'Ranger' : name} · ${tips[name]}${duration ? ` · ${duration}s cooldown` : ''} (${shortcuts[i]})`;
    const el = key(name, label, () => selectAim(name));
    el.setAttribute('aria-pressed', 'false');
    el.innerHTML = `${icon(name)}<span></span><b></b>`;
    el.querySelector('span')!.textContent = name === 'Hero' ? 'Ranger' : name;
    equipped.append(el);
    return { el, name, counter: el.querySelector('b')! };
  });
  function noticeFor(value: string, time = 2300) {
    notice = value;
    noticeUntil = performance.now() + time;
  }
  /** For the player who seems lost: shown on a small landscape screen as well. */
  function explain(value: string, time = 3500) {
    noticeFor(value, time);
    explainUntil = noticeUntil;
  }
  function clear() {
    following = offRoad = byKeys = false;
    press = undefined;
    overlay = {};
    wheel.hidden = true;
    wheel.replaceChildren();
    aimBar.hidden = true;
    board.inert = false;
    send.hidden = false;
    field.classList.remove('pw-targeting');
    notice = '';
  }
  function cancel() {
    const { site, aim } = overlay;
    clear();
    if (site !== undefined) sites[site].focus({ preventScroll: true });
    if (aim) order(aim).focus({ preventScroll: true });
    draw();
  }
  function command(cmd: Command, success: string) {
    if (!running || dead || b.result) return false;
    if (!apply(b, cmd)) {
      noticeFor('Not there. Try another spot');
      update();
      return false;
    }
    const { site, aim } = overlay;
    clear();
    noticeFor(success);
    if ('site' in cmd) tableSound('pinewatch', cmd);
    save();
    dirty = false;
    draw();
    if (site !== undefined) sites[site].focus({ preventScroll: true });
    else if (aim) sites[selected].focus({ preventScroll: true });
    return true;
  }
  function placeWheel() {
    if (overlay.site === undefined || wheel.hidden) return;
    const [x, y] = map.sites[overlay.site],
      w = stage.clientWidth,
      h = stage.clientHeight;
    // Keep the pad and its range in view. Portrait phones dock orders below
    // the map; when space is tight in landscape, hug the opposite edge.
    const px = (x * w) / WIDTH;
    const offset = Math.max(28, w * 0.06);
    const left = clamp(
      px < w / 2 ? px + offset : px - offset - wheel.offsetWidth,
      Math.max(0, w - wheel.offsetWidth),
    );
    const top = clamp((y * h) / HEIGHT - wheel.offsetHeight / 2, Math.max(0, h - wheel.offsetHeight));
    wheel.style.left = `${left}px`;
    wheel.style.top = `${top}px`;
  }
  function open(site: number, focus: boolean) {
    if (!running) return;
    if (overlay.site === site) return cancel();
    clear();
    selected = site;
    overlay = { site };
    const tower = b.towers[site];
    const label = !tower
      ? 'Build'
      : tower.branch === null
        ? `${tower.kind} · Lv 1`
        : `${tools[tower.kind].paths[tower.branch][0]} · Lv ${towerLevel(tower)}${towerLevel(tower) === maxLevel ? ' MAX' : ''}`;
    const title = document.createElement('strong');
    title.textContent = `${label} · ${site + 1}`;
    wheel.setAttribute('aria-label', title.textContent);
    const close = key('close', 'Close orders (C)', cancel);
    close.innerHTML = icon('close');
    const choices = document.createElement('div');
    choices.className = 'pw-choices';
    wheel.append(title, close, choices);
    function choice(
      name: string,
      price: number,
      detail: string,
      cmd: Command,
      kind?: (typeof kinds)[number],
    ) {
      const el = key(name, `${name} · ${price} gold · ${detail}`, () => {
        if (overlay.site === site && wheel.contains(el))
          command(cmd, cmd.type === 'build' ? `${name} built` : `${name} · ${detail}`);
      });
      el.dataset.cost = String(price);
      el.innerHTML = `${kind ? icon(kind) : ''}<b></b><span></span><strong>${icon('coin')}<span></span></strong>`;
      el.querySelector('b')!.textContent = name;
      el.querySelector('span')!.textContent = detail;
      el.querySelector('strong span')!.textContent = String(price);
      choices.append(el);
    }
    if (!tower) {
      for (const kind of kinds)
        choice(kind, tools[kind].cost, `Range ${tools[kind].range}`, { type: 'build', site, kind }, kind);
    } else {
      const tool = tools[tower.kind];
      const now = towerRank(tower),
        level = towerLevel(tower);
      const current = document.createElement('p');
      current.className = 'pw-now';
      current.textContent =
        tower.branch === null
          ? `Now: ${stats(tower.kind, now)}`
          : `${tool.paths[tower.branch][1]}. ${stats(tower.kind, now)}`;
      wheel.insertBefore(current, choices);
      if (tower.branch === null) {
        for (const branch of [0, 1] as const) {
          const [name, detail] = tool.paths[branch];
          const next = ranks[tower.kind].paths[branch][0];
          choice(name, next.price, `Lv 2: ${detail}. ${gains(tower.kind, now, next)}`, {
            type: 'upgrade',
            site,
            branch,
          });
        }
      } else if (level < maxLevel) {
        const next = towerRank(tower, level + 1);
        choice(`Level ${level + 1}`, next.price, `Next: ${gains(tower.kind, now, next)}`, {
          type: 'upgrade',
          site,
          branch: tower.branch,
        });
      } else {
        const detail = document.createElement('span');
        detail.textContent = `Level ${maxLevel} · Max level`;
        choices.append(detail);
      }
      const row = document.createElement('div');
      row.className = 'pw-policy';
      const targetKey = key('target', 'Cycle target priority', () => {
        if (overlay.site !== site || !wheel.contains(targetKey)) return;
        const priority = priorities[(priorities.indexOf(tower.priority) + 1) % priorities.length];
        if (command({ type: 'target', site, priority }, `Target · ${priority}`)) {
          open(site, false);
          order('target').focus({ preventScroll: true });
        }
      });
      targetKey.textContent = `Target · ${tower.priority}`;
      targetKey.setAttribute('aria-label', `Target ${tower.priority}. Change priority`);
      const back = refund(tower);
      const sell = key('sell', `Sell for ${back} gold`, () => {
        if (overlay.site === site && wheel.contains(sell)) command({ type: 'sell', site }, `Sold for ${back} gold`);
      });
      if (b.towers.filter(Boolean).length === 1)
        sell.dataset.cost = String(Math.min(...kinds.map((k) => tools[k].cost)) - back);
      sell.textContent = `Sell +${back}`;
      row.append(targetKey, sell);
      wheel.append(row);
    }
    wheel.hidden = false;
    draw();
    placeWheel();
    if (focus)
      (
        choices.querySelector<HTMLButtonElement>('button:enabled') ??
        wheel.querySelector<HTMLButtonElement>('.pw-policy button') ??
        close
      ).focus({ preventScroll: true });
  }
  // Pick up the ranger, a block or a power. The next tap on the map puts it down.
  function selectAim(aim: Aim, keys = document.activeElement?.matches(':focus-visible') ?? false) {
    if (!running || order(aim).disabled) return;
    if (overlay.aim === aim) return cancel();
    clear();
    overlay = { aim };
    byKeys = keys;
    aimBar.hidden = false;
    send.hidden = true;
    board.inert = true;
    field.classList.add('pw-targeting');
    cursor = b.hero.at;
    if (aim !== 'Hero') following = true;
    // A tap needs no sight on the ranger's own feet. The arrow keys need somewhere to start.
    else if (keys) placeSight(cursor);
    draw();
    stage.focus({ preventScroll: true });
  }
  function target(at: Point) {
    if (!overlay.aim) return;
    following = false;
    placeSight(at);
    draw();
  }
  function point(at: Point) {
    byKeys = false;
    target(at);
  }
  function placeSight(point: Point) {
    cursor = point;
    const road = project(b.map, point);
    offRoad = overlay.aim === 'Block' && road.gap > 60;
    overlay.cursor = overlay.aim === 'Block' && !offRoad ? road.at : point;
  }
  function place() {
    const { aim, cursor: at } = overlay;
    if (!running || !aim || !at) return;
    // Setting the ranger down where it stands is a change of mind.
    if (aim === 'Hero') return gap(at, b.hero.to) < 1 ? cancel() : command({ type: 'move', at }, 'Ranger on the way');
    if (aim !== 'Block') return command({ type: 'cast', at, power: aim }, `${aim} cast`);
    if (!offRoad) command({ type: 'block', at }, 'Road blocked');
    else {
      noticeFor('Not on the road. Tap the road');
      update();
    }
  }
  function spot(event: MouseEvent): Point {
    const r = canvas.getBoundingClientRect();
    return [((event.clientX - r.left) * WIDTH) / r.width, ((event.clientY - r.top) * HEIGHT) / r.height];
  }
  const within = ([x, y]: Point) => x >= 0 && y >= 0 && x <= WIDTH && y <= HEIGHT;
  // Lifting the finger puts the order down, so it can slide to an exact spot first.
  // The ranger can also be dragged straight from where it stands.
  stage.addEventListener(
    'pointerdown',
    (event) => {
      spent = 0;
      if (!running || !event.isPrimary || event.button !== 0) return;
      const from: Point = [event.clientX, event.clientY];
      if (overlay.aim) {
        press = { id: event.pointerId, from, ranger: false };
        stage.setPointerCapture(event.pointerId);
        point(spot(event));
      } else if (event.target === hero) press = { id: event.pointerId, from, ranger: true };
    },
    opts,
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      const now: Point = [event.clientX, event.clientY];
      // Browsers repeat a still pointer after the page moves under it. That is not aiming.
      if (!running || !event.isPrimary || !gap(now, pointer)) return;
      pointer = now;
      if (press?.ranger && !overlay.aim && gap(press.from, now) > DRAG) {
        const held = press;
        selectAim('Hero', false);
        press = held;
        stage.setPointerCapture(held.id);
      }
      if (overlay.aim && (press || event.pointerType === 'mouse') && within(spot(event))) point(spot(event));
    },
    opts,
  );
  stage.addEventListener(
    'pointerup',
    (event) => {
      if (press?.id !== event.pointerId) return;
      press = undefined;
      if (!running || !overlay.aim) return;
      // The click that follows belongs to this tap, not to whatever is now under it.
      spent = performance.now() + 500;
      // Sliding off the map keeps the order in hand.
      if (!within(spot(event))) return;
      point(spot(event));
      place();
    },
    opts,
  );
  stage.addEventListener('pointercancel', () => (press = undefined), opts);
  field.addEventListener(
    'click',
    (event) => {
      if (performance.now() >= spent) return;
      spent = 0;
      event.stopPropagation();
      event.preventDefault();
    },
    { ...opts, capture: true },
  );
  stage.addEventListener(
    'click',
    (event) => {
      if (!running || event.target !== canvas) return;
      const at = spot(event);
      if (overlay.aim) {
        point(at);
        return void place();
      }
      if (overlay.site !== undefined) return cancel();
      const i = map.sites.findIndex((p) => gap(at, p) < 36);
      if (i !== -1) return open(i, false);
      if (!hero.hidden && gap(at, figure(b.hero.at)) < 36) return selectAim('Hero');
      if (!b.hero.revive && b.towers.some(Boolean)) explain('To move the ranger, tap it first');
    },
    opts,
  );
  order('cancel').onclick = cancel;
  function launch() {
    // An open menu or a ranger in hand stays as it is: the wave does not need the screen.
    if (!running || !apply(b, { type: 'launch' })) return;
    clock.advance(performance.now(), true, false);
    if (b.wave === 1)
      explain('Your ranger fights by itself. Tap it to move it.', 7000);
    save();
    dirty = false;
    draw();
  }
  wave.onclick = launch;
  // Only an idle table counts down. Choosing a tower or a spot holds the wave back.
  const idle = () => canLaunch(b) && overlay.site === undefined && !overlay.aim;
  auto.onclick = () => {
    if (!running) return;
    clock.toggle();
    clock.advance(performance.now(), b.live, idle());
    auto.setAttribute('aria-pressed', String(clock.auto));
    explain(clock.auto ? 'Auto on: the next wave follows by itself' : 'Auto off: press Start for each wave');
    update();
  };
  pace.onclick = () => {
    if (running) {
      speed = 3 - speed;
      pace.textContent = `${speed}×`;
    }
  };
  order('exit').onclick = () => document.getElementById('fullscreen')?.click();
  // Resize the painting, not the field coordinates. Art uses the backing
  // aspect to keep its actors round. Hit testing stays in 880 × 490 units.
  function fit() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    const backing = 2 * Math.round((HEIGHT * width) / height);
    if (canvas.width !== backing) canvas.width = backing;
    placeWheel();
    draw();
  }
  const landscape = matchMedia('(orientation: landscape)');
  const small = matchMedia('(max-height: 530px)');
  const phone = matchMedia(coarse);
  // Held upright the map is a strip across the middle. Its country fills the rest of the
  // screen behind the orders. In landscape the map itself already does.
  const sheet = document.createElement('canvas');
  sheet.className = 'pw-scene';
  sheet.setAttribute('aria-hidden', 'true');
  function country() {
    if (getComputedStyle(field).position !== 'fixed') {
      sheet.remove();
      return tint();
    }
    if (field.classList.contains('pw-wide')) {
      sheet.remove();
      return tint(canvas);
    }
    if (!sheet.isConnected) field.prepend(sheet);
    const box = sheet.getBoundingClientRect(),
      map = stage.getBoundingClientRect(),
      k = map.width / WIDTH,
      density = Math.min(2, window.devicePixelRatio || 1);
    if (!k || !box.height) return;
    sheet.width = Math.round(box.width * density);
    sheet.height = Math.round(box.height * density);
    const c = sheet.getContext('2d')!,
      x = map.left - box.left,
      y = map.top - box.top;
    c.setTransform(k * density, 0, 0, k * density, x * density, y * density);
    passes(
      c,
      { left: -x / k, top: -y / k, right: (box.width - x) / k, bottom: (box.height - y) / k },
      b.map,
      WIDTH,
      HEIGHT,
      b.map === 0,
      0.5,
    );
    tint(sheet);
  }
  function layout() {
    // A phone or tablet keeps the pass on the whole screen while paused, with the shelf toolbar over it.
    const still = !running && phone.matches,
      foot = still ? shelfFoot(wrap) : 0;
    field.classList.toggle('pw-still', still);
    if (foot) wrap.style.setProperty('--shelf', `${foot}px`);
    else wrap.style.removeProperty('--shelf');
    field.classList.toggle(
      'pw-wide',
      (running || still) &&
        landscape.matches &&
        (small.matches || phone.matches || document.documentElement.classList.contains('pp-focus')),
    );
    fit();
    country();
  }
  const screen = new MutationObserver(layout);
  screen.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  small.addEventListener('change', layout, opts);
  phone.addEventListener('change', layout, opts);
  const observer = new ResizeObserver(layout);
  observer.observe(stage);
  const bar = wrap.closest('.pp-room')?.querySelector('.pp-bar');
  if (bar) observer.observe(bar);
  function update() {
    text(lives, String(b.lives));
    text(gold, String(b.gold));
    const report = forecast(b);
    const forecastButton = preview.parentElement!;
    const phase = b.live ? 'Wave' : 'Next';
    const compact = field.classList.contains('pw-wide') && small.matches;
    const short = report.replace(
      /(North|South|West|East|Upper|Lower): /g,
      (_, lane: string) => `${lane[0]}: `,
    );
    const number = b.wave + Number(!b.live && !b.result);
    const finalWave = number === waves[b.map].length;
    const summary = finalWave ? `${number} · Defeat the Crown` : compact ? short : `${phase} ${report}`;
    text(preview, summary);
    if (forecastButton.title !== report) {
      forecastButton.title = report;
      forecastButton.setAttribute('aria-label', `${phase} ${report}. View forecast and armor`);
    }
    const ready = canLaunch(b);
    wave.disabled = !ready;
    wave.title = ready ? `Start wave ${number} (W)` : '';
    text(
      waveLabel,
      b.live ? `Wave ${b.wave}` : ready ? `Start${clock.seconds ? ` · ${clock.seconds}s` : ''}` : 'Build first',
    );
    const { aim, site } = overlay;
    const prompt = aim
      ? byKeys
        ? `Arrow keys to aim, Enter to ${aim === 'Hero' ? 'go' : aim === 'Block' ? 'block' : 'cast'}`
        : asks[aim]
      : site !== undefined
        ? b.towers[site]
          ? b.towers[site]!.branch === null
            ? 'Choose an upgrade'
            : towerLevel(b.towers[site]!) < maxLevel
              ? 'Upgrade or sell'
              : 'This tower is as strong as it gets'
          : 'Choose a tower'
        : b.live
          ? b.hero.revive
            ? `Ranger down · back in ${Math.ceil(b.hero.revive)}s`
            : `Ranger Lv ${b.hero.level} · ${Math.ceil(b.hero.hp)}/${b.hero.maxHp} HP`
          : clock.rolling
            ? 'Build or upgrade. The next wave follows by itself'
            : 'Build or upgrade, then press Start';
    if (b.hero.level > rank) {
      rank = b.hero.level;
      riseUntil = performance.now() + 2500;
      const { damage, health, range } = ranger(rank);
      noticeFor(`Ranger level ${rank}! Damage ${damage} · health ${health} · reach ${range}`, 3500);
      tableSound('pinewatch', { type: 'upgrade' });
    }
    overlay.levelUp = performance.now() < riseUntil;
    // Until the first wave, one line says what to do next.
    const opening = !aim && site === undefined && b.wave === 0;
    field.classList.toggle('pw-guide', opening);
    const guide = !b.towers.some(Boolean)
      ? 'Tap a number to build a tower'
      : project(b.map, b.hero.at).gap >= 28
        ? 'Move your ranger near the road, or press Start'
        : 'Build more, or press Start';
    // Small landscape screens hide the status line; this one has to be seen.
    field.classList.toggle('pw-explain', performance.now() < explainUntil);
    text(message, notice && performance.now() < noticeUntil ? notice : opening ? guide : prompt);
    for (const { el, name, counter } of equipment) {
      if (el.getAttribute('aria-pressed') !== String(aim === name)) el.setAttribute('aria-pressed', String(aim === name));
      const left = Math.ceil(name === 'Hero' ? b.hero.revive : b.cooldown[name]);
      el.disabled = left > 0 || (name !== 'Hero' && !b.live);
      text(counter, left > 0 ? `${left}s` : name === 'Hero' ? `Lv ${b.hero.level}` : '');
    }
    for (const el of wheel.querySelectorAll<HTMLButtonElement>('[data-cost]'))
      el.disabled = Number(el.dataset.cost) > b.gold;
    hero.hidden = b.hero.revive > 0;
    if (!hero.hidden) position(hero, figure(b.hero.at));
    sites.forEach((el, i) => {
      const tower = b.towers[i];
      const name = tower
        ? `${tower.kind}${tower.branch === null ? '' : ' · ' + tools[tower.kind].paths[tower.branch][0]} · ${tower.priority}`
        : 'Build tower';
      const label = `Site ${i + 1} · ${name}`;
      if (el.title !== label) {
        el.title = label;
        el.setAttribute('aria-label', label);
      }
    });
  }
  function draw() {
    overlay.levelUp = performance.now() < riseUntil;
    if (following) placeSight(leadAim(b, overlay.aim === 'Block' ? speed : undefined));
    ctx.save();
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.beginPath();
    paintField(ctx, b, overlay);
    ctx.restore();
    update();
    if (running) sound({ lives: b.lives, live: b.live, fx: b.effects });
  }
  function frame(now: number) {
    if (!running) return;
    if (document.hidden || document.querySelector('dialog[open]')) return pause();
    bank += Math.max(0, Math.min((now - prev) / 1000, 0.1)) * speed;
    prev = now;
    const live = b.live;
    while (bank >= 1 / 60) {
      tick(b, 1 / 60);
      bank -= 1 / 60;
      if (live) dirty = true;
      if (b.result) {
        running = false;
        tint();
        sound({ lives: b.lives, live: b.live, fx: b.effects });
        finish();
        return;
      }
    }
    if (live !== b.live) {
      // A power has nothing left to hit. An open menu or a ranger in hand carries on.
      if (overlay.aim && overlay.aim !== 'Hero') clear();
      save();
      dirty = false;
    }
    if (overlay.aim === 'Hero' && b.hero.revive > 0) clear();
    if (clock.advance(now, b.live, idle())) launch();
    if (dirty && now - lastSave >= 1000) {
      save();
      dirty = false;
      lastSave = now;
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function pausedView(details = false) {
    clear();
    cover.hidden = false;
    wrap.dataset.running = 'false';
    for (const el of field.children) if (el instanceof HTMLElement && el !== cover) el.inert = true;
    get('.pw-cover small').textContent = `${map.name} · ${b.difficulty}`;
    get('.pw-cover h3').textContent = details ? (b.live ? 'Current wave' : 'Next wave') : 'Paused';
    get('.pw-cover p').textContent = forecast(b);
    const armor = new Map(
      b.enemies.filter((e) => e.armor > 0).map((e) => [e.kind, Math.round(e.armor * 100) / 100]),
    );
    get('.pw-cover strong').textContent = [
      map.hazard.effect,
      ...Array.from(armor, ([kind, value]) => `${kind} · ${value} armor`),
    ].join(' / ');
    layout();
    if (!document.hidden && !document.querySelector('dialog[open]'))
      order('resume').focus({ preventScroll: true });
  }
  function pause(details = false) {
    if (!running || dead) return;
    running = false;
    clock.pause(performance.now());
    cancelAnimationFrame(raf);
    playMusic(null);
    if (dirty) {
      save();
      dirty = false;
    }
    pausedView(details);
  }
  function resume() {
    if (dead || running || document.hidden || document.querySelector('dialog[open]')) return;
    running = true;
    wrap.dataset.running = 'true';
    cover.hidden = true;
    for (const el of field.children) if (el instanceof HTMLElement) el.inert = false;
    playMusic('pinewatch');
    prev = lastSave = performance.now();
    bank = 0;
    clock.advance(prev, b.live, idle());
    layout();
    sites[selected].focus({ preventScroll: true });
    raf = requestAnimationFrame(frame);
  }
  pauseKey.onclick = () => pause();
  order('forecast').onclick = () => pause(true);
  order('resume').onclick = resume;
  order('resume').after(reportButton('pw-report'));
  function keyboard(e: KeyboardEvent) {
    if (
      dead ||
      e.defaultPrevented ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      document.querySelector('dialog[open]')
    )
      return;
    const k = e.key.toLowerCase(),
      direction = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].indexOf(k);
    if (e.repeat && direction < 0) {
      if (k === 'enter' || k === ' ') e.preventDefault();
      return;
    }
    if (k === 'p') {
      e.preventDefault();
      return running ? pause() : resume();
    }
    if (!running) return;
    const focus = document.activeElement;
    if (k === 'c' || k === 'escape') {
      if (overlay.aim || overlay.site !== undefined) {
        e.preventDefault();
        cancel();
      }
      return;
    }
    if (direction >= 0) {
      e.preventDefault();
      const step = e.shiftKey ? 4 : 20,
        dx = [-1, 1, 0, 0][direction],
        dy = [0, 0, -1, 1][direction];
      if (overlay.aim) {
        byKeys = true;
        return target([clamp(cursor[0] + dx * step, WIDTH), clamp(cursor[1] + dy * step, HEIGHT)]);
      }
      if (!wheel.hidden) {
        const buttons = Array.from(wheel.querySelectorAll<HTMLButtonElement>('button:enabled'));
        buttons[
          (buttons.indexOf(focus as HTMLButtonElement) + dx + dy + buttons.length) % buttons.length
        ].focus();
      } else {
        const index = sites.indexOf(focus as HTMLButtonElement);
        selected = index < 0 ? selected : (index + dx + dy + sites.length) % sites.length;
        sites[selected].focus({ preventScroll: true });
      }
      return;
    }
    if ((k === 'enter' || k === ' ') && overlay.aim && [stage, document.body, order(overlay.aim)].includes(focus as HTMLElement)) {
      e.preventDefault();
      return void place();
    }
    const i = shortcuts.indexOf(k.toUpperCase());
    if (i >= 0) {
      e.preventDefault();
      return selectAim(aims[i], true);
    }
    const action = ({ a: auto, x: pace, w: wave, f: order('forecast') } as Record<string, HTMLButtonElement>)[
      k
    ];
    if (action) {
      e.preventDefault();
      action.click();
    }
  }
  window.addEventListener('keydown', keyboard, opts);
  const stop = () => pause();
  window.addEventListener('pagehide', stop, opts);
  window.addEventListener('blur', stop, opts);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    opts,
  );
  matchMedia('(orientation: portrait)').addEventListener('change', stop, opts);
  if (restored || document.hidden) pausedView();
  else resume();
  return {
    pause: stop,
    destroy() {
      dead = true;
      running = false;
      tint();
      observer.disconnect();
      screen.disconnect();
      abort.abort();
      cancelAnimationFrame(raf);
      playMusic(null);
    },
  };
}
