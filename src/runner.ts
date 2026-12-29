import type { Cabinet } from './contract';
import { advance, setHeadStart, startRun, upgrade, validRun } from './runner/course';
import { grovesToShield, height, names, paces, PLACE, placeAt, type Run, width } from './runner/model';
import { portrait } from './runner/portrait';
import { buy, defaults, equip, fresh, items, type Kind, MAX_BOOSTS, mission, owns, shopping } from './runner/shop';
import { paintWorld } from './runner/world';

export const runner: Cabinet<Run> = {
  id: 'runner', name: 'Ember Dash', modes: ['solo'], minutes: 'Endless',
  blurb: 'Seven wild places, a beast at your heels and embers to spend.',
  pitch: 'Carry the embers from the forest bridge through mine, river and rooftops. Stumble once and something big comes after you. Spend what you gather on new runners, trails and gear.',
  rules: [
    'Pick a pace: Breeze is already quick, Gust is faster and Gale is the fastest. Faster paces also jump and slide more quickly. The road speeds up as you run. Beat your best score for each pace.',
    'Swipe left or right for one lane. Drag farther to cross two, or turn your swipe to chain moves. Keyboard: arrows or WASD. P or Esc pauses and resumes.',
    'Every obstacle wants one of three things. Jump it: swipe up, or press ↑ or Space. Slide under it: swipe down, or press ↓. Or go around it. Time your move for when your feet reach the obstacle.',
    'The road changes every 500 m: Forest bridge, Ember mine, River raft, Rooftops, Owl dusk, Crumbling heights and the golden Ember gate, then round again. Watch for barrels that roll into the next lane, owls that swoop across and lanes that fall away.',
    'Your first hit is a stumble: a great beast is right behind you for eight seconds, and a second hit in that time ends the run. Stay clear and it drops back.',
    'At a fork, cross in the left lane for the Grove. The first Grove of a run gives a shield that takes one hit for you, and so does every third Grove after it: the sign shows how close you are. The centre and right take the harder Ridge, where each ember counts twice, in your score and in your bank, until the next fork.',
    'You earn a point per metre plus 10 points for each ember. Every ember also goes into your bank, two for each one on the Ridge, whatever happens to the run. Before a run, or after one, open the Shop for new runners, trails, an ember magnet, a sturdy shield that takes two hits and a one-use head start at 500 m.',
    'Three missions are always open. Finish one for a reward in embers and a new one takes its place. Missions, bank, purchases and records stay through Play again and New game. Choose New game to switch pace.',
  ],
  width, height,
  controls: { left: 'Move left', right: 'Move right', up: 'Jump', down: 'Slide', a: 'Jump' },
  hint: '← → Change lanes · ↑ Jump · ↓ Slide · P Pause',
  initial: () => startRun(),
  restart: (s) => startRun(s.pace, s),
  valid: validRun,
  result: (s) => s.crash ? `${names[s.crash]} · ${Math.floor(s.distance)} m · ${s.score} pts` : null,
  status: (s) => `${s.score} pts · ${Math.floor(s.distance)} m · ${s.embers} embers`,
  tick: advance,
  paint: paintWorld,
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** A count of embers, with the ember drawn rather than named. */
function price(count: number, className = 'run-price') {
  const node = el('span', className);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-25 -30 50 54');
  svg.setAttribute('aria-hidden', 'true');
  for (const [d, ink] of [
    ['M0 21C-13 21-24 7-13-9L-10-3Q2-16-3-27Q11-21 11-6L16-11C24 2 15 21 0 21Z', 'flame'],
    ['M0 16Q-15 13-8 0L-6 6L3-14Q13 2 8 10Z', 'core'],
  ] as const) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', `run-${ink}`);
    svg.append(path);
  }
  node.append(svg, count.toLocaleString('en-US'), el('i', '', ' embers'));
  return node;
}

// Keep pace selection, missions and the shop outside the canvas. Commit a choice even if
// the player leaves before pressing Start. After the first step a checkpoint can only resume.
export function runnerSetup(outer: HTMLElement, s: Run, commit: () => void) {
  upgrade(s);
  const stage = outer.querySelector('.arc-stage')!;
  const cover = outer.querySelector<HTMLButtonElement>('.arc-cover')!;
  const card = el('div', 'run-card'), record = el('strong');
  const choices = el('div');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Running pace');
  const wallet = el('div', 'run-wallet'), money = el('b');
  const open = el('button', 'run-open', 'Shop'), head = el('button', 'run-head');
  wallet.append(money, head, open);
  card.append(record, choices, wallet);
  const missions = el('section', 'run-missions'), tasks = el('ul');
  missions.append(el('h2', '', 'Missions'), tasks);
  const shop = el('div', 'run-shop');
  shop.setAttribute('role', 'dialog');
  shop.setAttribute('aria-label', 'Shop');
  shop.hidden = true;
  const route = el('span', 'run-route');
  // The place name has its own spot: there is often a fork to announce at the same moment.
  const place = el('span', 'run-place');
  // Two cards on the road before a run. After it they stand together: see .run-desk.
  const desk = el('div', 'run-desk');
  desk.append(card, missions);
  stage.append(desk, place, route, shop);
  if (s.distance > s.from) cover.firstElementChild!.textContent = '▶ Resume';
  for (const pace of [0, 1, 2] as const) {
    const b = el('button', '', paces[pace]);
    b.onclick = () => {
      if (!fresh(s) || cover.hidden || s.pace === pace) return;
      Object.assign(s, startRun(pace, s, undefined, !!s.from));
      commit();
    };
    choices.append(b);
  }
  head.onclick = () => {
    if (setHeadStart(s, !s.from)) commit();
  };

  function show(visible: boolean) {
    shop.hidden = !visible;
    for (const node of [card, missions, cover]) node.inert = visible;
    if (visible) stock();
    else open.focus();
  }
  function stock(focus?: string) {
    const scroll = shop.scrollTop;
    const top = el('div', 'run-shop-top'), close = el('button', 'run-close', 'Done');
    close.onclick = () => show(false);
    top.append(el('h2', '', 'Shop'), price(s.bank), close);
    const shelves = el('div', 'run-shelves');
    shop.replaceChildren(top, shelves);
    const shelf = (title: string, kind: Kind) => {
      const box = el('section', `run-shelf run-${kind}`), goods = el('div', 'run-row');
      box.append(el('h3', '', title), goods);
      shelves.append(box);
      // `label` is a word, or a price in embers.
      const row = (id: string, name: string, note: string, label: string | number, act: (() => boolean) | null, chosen = false) => {
        const b = el('button', 'run-item'), art = el('span', 'run-art'), picture = el('canvas'), words = el('span', 'run-words');
        const tag = el('span', 'run-tag', typeof label === 'string' ? label : act ? 'Buy ' : '');
        b.dataset.item = id;
        b.dataset.state = typeof label === 'number' ? (act ? 'buy' : 'short') : act ? (chosen ? 'chosen' : 'use') : 'owned';
        art.setAttribute('aria-hidden', 'true');
        portrait(picture, kind, id, s.hero);
        art.append(picture);
        if (typeof label === 'number') {
          tag.append(price(label));
          if (!act) tag.append(el('small', '', `${(label - s.bank).toLocaleString('en-US')} to go`));
        }
        words.append(el('b', '', name), el('small', '', note));
        b.append(art, words, tag);
        b.disabled = !act;
        if (kind !== 'gear') b.setAttribute('aria-pressed', String(chosen));
        b.onclick = () => {
          if (!act?.()) return;
          commit();
          stock(id);
        };
        goods.append(b);
      };
      if (kind !== 'gear') {
        const none = defaults[kind];
        row(none, kind === 'hero' ? 'Pip' : 'No trail', kind === 'hero' ? 'The first courier' : 'Just your footprints',
          s[kind] === none ? 'In use' : 'Use', () => equip(s, kind, none), s[kind] === none);
      }
      for (const item of items.filter((i) => i.kind === kind)) {
        const owned = owns(s, item.id);
        const boost = item.id === 'start';
        const full = boost && s.boosts >= MAX_BOOSTS;
        const note = boost && s.boosts ? `${item.note}. You have ${s.boosts}.` : item.note;
        if (owned) {
          if (kind === 'gear') row(item.id, item.name, note, 'Owned', null);
          else row(item.id, item.name, note, s[kind] === item.id ? 'In use' : 'Use', () => equip(s, kind, item.id), s[kind] === item.id);
          continue;
        }
        const short = item.price - s.bank;
        row(item.id, item.name, note, full ? 'Full' : item.price, full || short > 0 ? null : () => buy(s, item.id));
      }
    };
    shelf('Runners', 'hero');
    shelf('Trails', 'wake');
    shelf('Gear', 'gear');
    shop.scrollTop = scroll;
    if (focus) {
      const again = shop.querySelector<HTMLButtonElement>(`[data-item="${focus}"]`);
      (again && !again.disabled ? again : close).focus({ preventScroll: true });
    } else close.focus({ preventScroll: true });
  }
  open.onclick = () => show(true);
  shop.onkeydown = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    show(false);
  };

  // A short word when a mission pays, shown for about two seconds of running.
  let listed = s.missions.map((m) => m.n), paid = '', until = 0;
  return () => {
    if (outer.dataset.running === 'true') {
      const done = listed.filter((n) => !s.missions.some((m) => m.n === n));
      if (done.length) {
        paid = `Mission done  +${done.reduce((sum, n) => sum + mission(n).pay, 0)} embers`;
        until = s.distance + s.speed * 2;
      }
      listed = s.missions.map((m) => m.n);
      const fork = s.rows.find(r => r.fork && r.at >= s.distance);
      let kind = '';
      const left = grovesToShield(s.groves);
      const message = fork && fork.at - s.distance < s.speed * 2.6
        ? `← ${left === 1 ? 'Shield' : `Grove, shield in ${left}`}  /  Ridge ×2 →`
        : s.flash && !s.chase ? (s.shield ? 'Shield cracked' : 'Shield spent')
        : s.chase ? (kind = 'chase', 'Stumbled! Stay clear')
        : s.distance < until ? (kind = 'paid', paid)
        : [s.shield ? (s.spare ? 'Shield ×2' : 'Shield') : s.groves ? `Shield in ${left} ${left === 1 ? 'Grove' : 'Groves'}` : '', s.road === 'ridge' ? 'Ridge ×2' : ''].filter(Boolean).join(' · ');
      if (route.textContent !== message) {
        route.textContent = message;
        route.dataset.kind = kind;
      }
      const name = s.distance >= PLACE && s.distance % PLACE < s.speed * 2 ? placeAt(s.distance).name : '';
      if (place.textContent !== name) {
        place.textContent = name;
        place.dataset.at = `${(Math.floor(s.distance / PLACE) * PLACE).toLocaleString('en-US')} m`;
      }
      return;
    }
    listed = s.missions.map((m) => m.n);
    record.textContent = `${paces[s.pace]}  ·  Best ${s.best[s.pace]}`;
    choices.hidden = !fresh(s);
    Array.from(choices.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === s.pace)));
    money.replaceChildren(price(s.bank));
    open.hidden = !shopping(s);
    // Say when there is something new within reach.
    open.toggleAttribute('data-ready', items.some((i) => i.price <= s.bank && i.id !== 'start' && !owns(s, i.id)));
    head.hidden = !fresh(s) || !(s.boosts || s.from);
    head.textContent = s.from ? 'Start at 500 m ✓' : `Head start (${s.boosts})`;
    head.setAttribute('aria-pressed', String(!!s.from));
    tasks.replaceChildren(...s.missions.map((m) => {
      const goal = mission(m.n), line = el('li'), bar = el('i', 'run-bar');
      bar.style.setProperty('--done', String(m.done / goal.need));
      line.append(el('span', 'run-goal', goal.text), el('small', '', `${m.done.toLocaleString('en-US')}/${goal.need.toLocaleString('en-US')}`),
        price(goal.pay, 'run-price run-pay'), bar);
      return line;
    }));
  };
}
