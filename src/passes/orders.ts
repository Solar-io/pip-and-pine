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
import { tint } from '../tint';
import { passes } from '../yonder';

const aims: Aim[] = ['Hero', 'Block', ...powers];
const shortcuts = ['H', 'B', '1', '2', '3'];
const tips = {
  Hero: 'Ranger fights on its own; tap to move its post',
  Block: 'Block the road',
  ...Object.fromEntries(powers.map((p) => [p, spells[p].effect])),
} as Record<Aim, string>;
const clamp = (v: number, limit: number) => Math.min(limit, Math.max(0, v));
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
  let followBlock = false,
    overlay: Overlay = {},
    cursor: Point = [WIDTH / 2, HEIGHT / 2],
    selected = 0;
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
    <div class="pw-stage"><canvas width="${WIDTH * 2}" height="${HEIGHT * 2}" aria-label="Battlefield"></canvas><div class="pw-sites" role="group" aria-label="Tower sites"></div><div class="pw-wheel" role="group" hidden></div></div>
    <div class="pw-equipped" role="group" aria-label="Hero, road block and powers"></div>
    <div class="pw-message" role="status"></div>
    <div class="pw-send"><button data-order="auto" title="Start waves automatically after five seconds (A)" aria-label="Auto waves" aria-pressed="false">Auto</button><button data-order="wave" class="pw-go" title="Send wave (W)"></button></div>
    <div class="pw-aim" hidden><button data-order="cancel">Cancel</button><button data-order="confirm" class="pw-go"></button></div>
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
    confirm = order('confirm'),
    pauseKey = order('pause'),
    pace = order('speed');
  const lives = get('.pw-lives b'),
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
  const hero = key('intercept', 'Move hero', () => {
    if (running) selectAim('Hero');
  });
  hero.className = 'pw-hit';
  // A roaming hero can stand exactly on a site. Keep the site on top and
  // leave the dedicated Hero control available to move away.
  board.prepend(hero);
  const equipment = aims.map((name, i) => {
    const duration = name === 'Hero' ? 0 : name === 'Block' ? blockCooldown : spells[name].cooldown;
    const label = `${name} · ${tips[name]}${duration ? ` · ${duration}s cooldown` : ''} (${shortcuts[i]})`;
    const el = key(name, label, () => selectAim(name));
    el.innerHTML = `${icon(name)}<span></span><b></b>`;
    el.querySelector('span')!.textContent = name === 'Hero' ? 'Ranger' : name;
    if (name === 'Hero') {
      const note = document.createElement('em');
      note.textContent = 'auto-fights';
      el.querySelector('span')!.after(note);
    }
    equipped.append(el);
    return { el, name, counter: el.querySelector('b')! };
  });
  function noticeFor(value: string, time = 2300) {
    notice = value;
    noticeUntil = performance.now() + time;
  }
  function clear() {
    followBlock = false;
    overlay = {};
    wheel.hidden = true;
    wheel.replaceChildren();
    aimBar.hidden = true;
    board.inert = false;
    equipped.hidden = false;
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
      noticeFor('Order unavailable');
      update();
      return false;
    }
    const { site, aim } = overlay;
    clear();
    noticeFor(success);
    if (cmd.type === 'launch') clock.advance(performance.now(), false);
    else if ('site' in cmd) tableSound('pinewatch', cmd);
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
        if (overlay.site === site && wheel.contains(el)) command(cmd, `${name} · ${detail}`);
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
        if (overlay.site === site && wheel.contains(sell)) command({ type: 'sell', site }, `Sold · +${back} gold`);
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
  function selectAim(aim: Aim) {
    if (!running || order(aim).disabled) return;
    clear();
    overlay = { aim };
    aimBar.hidden = false;
    send.hidden = true;
    equipped.hidden = true;
    board.inert = true;
    field.classList.add('pw-targeting');
    confirm.textContent = aim === 'Hero' ? 'Move' : aim === 'Block' ? 'Block' : `Cast ${aim}`;
    followBlock = aim === 'Block';
    if (!followBlock) placeSight(aim === 'Hero' ? b.hero.at : leadAim(b));
    draw();
    confirm.focus({ preventScroll: true });
  }
  function target(point: Point) {
    if (!overlay.aim) return;
    followBlock = false;
    placeSight(point);
    draw();
  }
  function placeSight(point: Point) {
    cursor = point;
    const road = project(b.map, point);
    const valid = overlay.aim !== 'Block' || road.gap <= 60;
    overlay.cursor = overlay.aim === 'Block' && valid ? road.at : point;
    confirm.disabled = !valid;
  }
  stage.addEventListener(
    'click',
    (event) => {
      if (!running || event.target !== canvas) return;
      const r = canvas.getBoundingClientRect();
      const point: Point = [
        ((event.clientX - r.left) * WIDTH) / r.width,
        ((event.clientY - r.top) * HEIGHT) / r.height,
      ];
      if (overlay.aim) return target(point);
      if (overlay.site !== undefined) return cancel();
      const i = map.sites.findIndex((p) => gap(point, p) < 36);
      if (i !== -1) return open(i, false);
      if (!hero.hidden && gap(point, b.hero.at) < 30) selectAim('Hero');
    },
    opts,
  );
  function commitAim() {
    const { aim, cursor: at } = overlay;
    if (!running || !aim || !at || confirm.disabled) return;
    if (aim === 'Hero') command({ type: 'move', at }, 'Hero dispatched');
    else if (aim === 'Block') command({ type: 'block', at }, 'Road blocked');
    else command({ type: 'cast', at, power: aim }, `${aim} cast`);
  }
  confirm.onclick = commitAim;
  order('cancel').onclick = cancel;
  function launch() {
    if (!running || !canLaunch(b)) return;
    if (command({ type: 'launch' }, `Wave ${b.wave + 1} underway`)) {
      noticeFor('Your ranger fights raiders inside the teal circle by itself. Tap Ranger to move it.', 6000);
      explainUntil = noticeUntil;
      update();
    }
  }
  wave.onclick = launch;
  auto.onclick = () => {
    if (!running) return;
    clock.toggle();
    clock.advance(performance.now(), canLaunch(b));
    auto.setAttribute('aria-pressed', String(clock.auto));
    noticeFor(clock.auto ? 'Auto · 5 seconds between waves' : 'Manual waves');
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
    text(
      wave,
      b.live
        ? `Wave ${b.wave}`
        : ready
          ? `Send ${b.wave + 1}${clock.seconds ? ` · ${clock.seconds}s` : ''}`
          : 'Build first',
    );
    const { aim, site } = overlay;
    const prompt = aim
      ? confirm.disabled
        ? 'Choose a point on the road'
        : aim === 'Hero'
        ? 'Tap a spot, then Move. The ranger guards the circle there by itself.'
        : `${tips[aim]} · Tap to aim, then confirm`
      : site !== undefined
        ? b.towers[site]
          ? b.towers[site]!.branch === null
            ? 'Choose a path or change target'
            : towerLevel(b.towers[site]!) < maxLevel
              ? 'Upgrade, sell or change target'
              : 'Max level · sell or change target'
          : 'Choose a tower'
        : !b.towers.some(Boolean)
          ? 'Tap a site to build'
          : b.live
            ? b.hero.revive
              ? `Ranger down · back in ${Math.ceil(b.hero.revive)}s`
              : `Ranger Lv ${b.hero.level} · ${Math.ceil(b.hero.hp)}/${b.hero.maxHp} HP · guards its circle on its own`
            : map.hazard.effect;
    if (b.hero.level > rank) {
      rank = b.hero.level;
      riseUntil = performance.now() + 2500;
      const { damage, health, range } = ranger(rank);
      noticeFor(`Ranger level ${rank}! Damage ${damage} · health ${health} · reach ${range}`, 3500);
      tableSound('pinewatch', { type: 'upgrade' });
    }
    overlay.levelUp = performance.now() < riseUntil;
    const needsHero = b.wave === 0 && project(b.map, b.hero.at).gap >= 28;
    const firstOrder = !aim && site === undefined && b.wave === 0 && (needsHero || !ready);
    field.classList.toggle('pw-guide', firstOrder);
    const guide = !needsHero
      ? 'Tap a numbered site to build a tower'
      : ready
        ? 'Place your hero on the road'
        : 'Place your hero on the road and build a tower';
    // Small landscape screens hide the status line; this one has to be seen.
    field.classList.toggle('pw-explain', performance.now() < explainUntil);
    text(message, firstOrder ? guide : notice && performance.now() < noticeUntil ? notice : prompt);
    for (const { el, name, counter } of equipment) {
      const left = Math.ceil(name === 'Hero' ? b.hero.revive : b.cooldown[name]);
      el.disabled = left > 0 || (name !== 'Hero' && !b.live);
      text(counter, left > 0 ? `${left}s` : name === 'Hero' ? `Lv ${b.hero.level}` : '');
    }
    for (const el of wheel.querySelectorAll<HTMLButtonElement>('[data-cost]'))
      el.disabled = Number(el.dataset.cost) > b.gold;
    hero.hidden = b.hero.revive > 0;
    if (!hero.hidden) position(hero, b.hero.at);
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
    if (followBlock) placeSight(leadAim(b, speed));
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
      clear();
      save();
      dirty = false;
    }
    if (overlay.aim === 'Hero' && b.hero.revive > 0) clear();
    if (clock.advance(now, canLaunch(b))) launch();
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
    clock.advance(prev, canLaunch(b));
    layout();
    sites[selected].focus({ preventScroll: true });
    raf = requestAnimationFrame(frame);
  }
  pauseKey.onclick = () => pause();
  order('forecast').onclick = () => pause(true);
  order('resume').onclick = resume;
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
      if (overlay.aim)
        return target([clamp(cursor[0] + dx * step, WIDTH), clamp(cursor[1] + dy * step, HEIGHT)]);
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
    if (k === 'enter' && overlay.aim && (focus === confirm || focus === document.body)) {
      e.preventDefault();
      return commitAim();
    }
    const i = shortcuts.indexOf(k.toUpperCase());
    if (i >= 0) {
      e.preventDefault();
      return selectAim(aims[i]);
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
