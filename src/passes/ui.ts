import type { Session } from '../contract';
import { playMusic } from '../sound';
import { difficulties, type Campaign, type Difficulty } from './model';
import { maps } from './maps';
import { atlas, settle, stars, startBattle, unlocked } from './progress';
import { icon, print } from './prints';
import { orders } from './orders';

function score(value: number) {
  const row = document.createElement('span');
  row.className = 'pw-stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${value} of 3 stars`);
  for (let i = 0; i < 3; i++) {
    const star = document.createElement('span');
    star.className = i < value ? 'earned' : '';
    star.innerHTML = icon('star');
    row.append(star);
  }
  return row;
}
function record(s: Campaign, map: number, d: Difficulty) {
  const best = s.records[map]?.[d];
  if (!best) return 'No win yet';
  return `${best.stars === 3 ? 'Unbroken pass · Gold' : 'Best'} · ${best.lives} hearts`;
}
function button(order: string, label: string, action: () => void, primary = false) {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.order = order;
  el.textContent = label;
  el.onclick = action;
  if (primary) {
    el.className = 'pw-go';
    el.insertAdjacentHTML('beforeend', icon('arrow'));
  }
  return el;
}

export function mountCampaign(
  root: HTMLElement,
  initial: Campaign,
  checkpoint: (s: Campaign) => void,
): Session {
  const state = structuredClone(initial);
  let dead = false,
    session: Session | undefined;
  const wrap = document.createElement('section');
  wrap.className = 'pw';
  root.replaceChildren(wrap);
  const save = () => {
    if (!dead) checkpoint(structuredClone(state));
  };
  function enter(map: number) {
    if (dead || !startBattle(state, map, state.difficulty)) return;
    save();
    render(false);
  }
  function render(restored: boolean) {
    session?.destroy();
    session = undefined;
    playMusic(null);
    wrap.replaceChildren();
    wrap.dataset.view = state.screen;
    delete wrap.dataset.running;
    if (!restored) window.scrollTo(0, 0);
    const map = state.map;
    const d = state.difficulty;
    if (state.screen === 'battle' && state.battle) {
      session = orders(wrap, state.battle, restored, save, () => {
        if (dead) return;
        settle(state);
        save();
        render(false);
      });
      return;
    }
    if (state.screen === 'debrief' && state.battle) {
      const b = state.battle;
      const won = b.result === 'won',
        next = won && map + 1 < maps.length && unlocked(state, map + 1);
      wrap.innerHTML = `<div class="pw-result">${print(map)}<div><small></small><h2 tabindex="-1"></h2><p></p><strong></strong><nav></nav></div></div>`;
      const heading = wrap.querySelector('h2')!;
      const defeat = b.crownEscaped ? 'The Crown escaped' : 'The pass fell';
      heading.textContent = !won ? defeat : next ? 'Pass defended' : 'All five passes held';
      if (won) heading.after(score(stars(b)));
      wrap.querySelector('small')!.textContent = `${maps[map].name} · ${d}`;
      wrap.querySelector('p')!.textContent =
        `Wave ${b.wave} · ${b.kills} defeated · ${b.lives}/${b.maxLives} hearts`;
      wrap.querySelector('strong')!.textContent =
        `${record(state, map, d)}${next ? ` · ${maps[map + 1].name} open` : ''}`;
      const nav = wrap.querySelector('nav')!;
      if (next) nav.append(button('next', `Next · ${maps[map + 1].name}`, () => enter(map + 1), true));
      nav.append(
        button('retry', won ? 'Play again' : 'Retry', () => enter(map), !next),
        button('atlas', 'Campaign', () => {
          if (dead || state.screen !== 'debrief') return;
          atlas(state);
          save();
          render(false);
        }),
      );
      heading.focus({ preventScroll: true });
      return;
    }
    wrap.innerHTML = `<div class="pw-atlas"><header><div><small>Pinewatch campaign</small><h2>The Five Passes</h2></div><div role="group" aria-label="Difficulty" class="pw-level"></div></header><div class="pw-trail" role="group" aria-label="Choose a pass"></div><div class="pw-brief" aria-live="polite"><div><h3></h3><p></p><strong></strong></div><div class="pw-depart"></div></div><footer>Defeat the Crown and keep a heart. Half earns two stars, all earn gold.</footer></div>`;
    const trail = wrap.querySelector('.pw-trail')!,
      levels = wrap.querySelector('.pw-level')!;
    for (const level of difficulties) {
      const key = document.createElement('button');
      key.textContent = level;
      key.dataset.difficulty = level;
      key.onclick = () => {
        if (!dead && state.screen === 'atlas') {
          state.difficulty = level;
          update();
          save();
        }
      };
      levels.append(key);
    }
    const passes = maps.map(({ name }, i) => {
      const open = unlocked(state, i);
      const key = document.createElement('button');
      key.dataset.pass = String(i);
      key.innerHTML = `${print(i)}<span class="pw-number">${open ? String(i + 1) : icon('lock')}</span><span class="pw-title"></span><span class="pw-rank"></span>`;
      key.querySelector('.pw-title')!.textContent = name;
      key.disabled = !open;
      if (!open) key.querySelector('.pw-rank')!.textContent = `Win ${maps[i - 1].name}`;
      key.onclick = () => {
        if (!dead && state.screen === 'atlas' && open) {
          state.map = i;
          update();
          save();
        }
      };
      trail.append(key);
      return key;
    });
    const go = button('start', 'Defend', () => enter(state.map), true);
    const best = document.createElement('span');
    wrap.querySelector('.pw-depart')!.append(go, best);
    function update() {
      const { difficulty, map } = state;
      for (const el of levels.querySelectorAll('button'))
        el.setAttribute('aria-pressed', String(el.dataset.difficulty === difficulty));
      passes.forEach((key, i) => {
        key.setAttribute('aria-pressed', String(i === map));
        if (!key.disabled)
          key.querySelector('.pw-rank')!.replaceChildren(score(state.records[i]?.[difficulty]?.stars ?? 0));
      });
      wrap.querySelector('h3')!.textContent = maps[map].name;
      wrap.querySelector('p')!.textContent = maps[map].brief;
      wrap.querySelector('strong')!.textContent = maps[map].hazard.effect;
      go.setAttribute('aria-label', `Defend ${maps[map].name} on ${difficulty}`);
      best.textContent = `${difficulty} · ${record(state, map, difficulty)}`;
    }
    update();
    if (!restored) passes[map].focus({ preventScroll: true });
  }
  render(true);
  return {
    pause() {
      session?.pause();
    },
    destroy() {
      dead = true;
      session?.destroy();
      wrap.remove();
    },
  };
}
