import { die } from '../familiar';
import type { Context, Seat } from '../contract';
import { other, who, letters, type Teams } from './common';
import { map } from './art';
import { home, runs, race, shelters, wall, type Dash } from './pebble';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function button(text: string, key: string, ctx: Context<string>, play = () => ctx.dispatch(key)) {
  const b = el('button', 'rl-go', text);
  b.type = 'button';
  b.dataset.move = key;
  b.disabled = ctx.busy;
  b.onclick = () => {
    if (!ctx.busy && !b.disabled) play();
  };
  return b;
}

function layout(
  root: HTMLElement,
  ctx: Context<string>,
  kind: 'dash',
  seat: Seat,
  count: number,
  over: boolean,
  status: string,
  board: HTMLElement,
  scores: string[],
) {
  const game = el('section', `rl-table rl-${kind}`);
  const header = el('div', 'rl-head');
  header.append(
    el('strong', `rl-team${seat}`, over ? 'Finished' : `${who(seat, ctx.mode)} · ${seat ? 'Blue' : 'Orange'}`),
    el('span', '', `Round ${1 + Math.floor(Math.max(0, count - Number(over)) / 2)}`),
  );
  const slate = el('div', 'rl-slate');
  scores.forEach((line, i) => {
    const stat = el('div', `rl-team${i}`);
    stat.append(el('b', '', `${who(i as Seat, ctx.mode)} · ${i ? 'Blue' : 'Orange'}`), el('span', '', line));
    slate.append(stat);
  });
  const report = el('div', 'rl-report', status);
  report.setAttribute('role', 'status');
  const rack = el('div', 'rl-rack');
  const panel = el('div', 'rl-panel');
  panel.append(report, rack);
  const scene = el('div', 'rl-scene');
  scene.append(board, slate);
  game.append(header, scene, panel);
  root.replaceChildren(game);
  return rack;
}

const stone = (n: number) => (n === home ? 'Home' : n ? `${n}` : 'Camp');
const cover = (n: number) => shelters.includes(n);
function tally(teams: Teams, shields: Teams, end: number) {
  return teams.map((team, i) =>
    team
      .map((n, j) => {
        const piece = n === end ? 'Home' : `${n}`;
        const shield = shields[i][j] && n !== end;
        return `${letters[j]} ${piece}${shield ? '*' : ''}`;
      })
      .join(' · '),
  );
}
const setback = (hits: string[]) => (hits.length ? ` · Bump ${hits.join(', ')}` : '');
const bump = (hits: string[]) => (hits.length ? ` · Hit ${hits.map((x) => x[0]).join('+')}` : '');

export function drawDash(root: HTMLElement, s: Dash, ctx: Context<string>) {
  const raceway = race(s.log)!;
  const { board, recovering, last, seat, over } = raceway;
  const runnerNames = (key: string) => key.replace('J', '').split('');
  const landed = (key: string, team: number[]) =>
    runnerNames(key)
      .map((l) => `${l} → ${stone(team[letters.indexOf(l)])}`)
      .join(' · ');
  const prev = other(seat);
  const status = last
    ? `${who(prev, ctx.mode)}${last.jump ? ' jumped' : ''}: ${landed(last.key, board[prev])}${setback(last.hits)}`
    : 'First team with all four home wins.';
  const rack = layout(
    root,
    ctx,
    'dash',
    seat,
    s.log.length,
    over,
    status,
    map('dash', board, recovering),
    tally(board, recovering, home),
  );
  if (over) return;
  const tray = el('div', 'rl-tray');
  const dice = s.dice.length ? s.dice : s.log.length ? s.log.at(-1)!.slice(0, 2).split('').map(Number) : [];
  if (dice.length) {
    if (!s.dice.length) tray.append(el('small', '', 'Last roll'));
    tray.append(...dice.map(die));
  }
  rack.append(tray);
  if (!s.dice.length) {
    tray.append(button(ctx.busy ? 'Rolling…' : 'Roll dice', 'roll', ctx));
    rack.append(
      el(
        'p',
        'rl-hint',
        'Camp → 32 · Gold shelters are safe. Split to build walls or take a 5+ across 15 to jump.',
      ),
    );
    return;
  }
  tray.append(
    el('b', '', `${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]} · ${ctx.busy ? 'choosing…' : 'pick a runner'}`),
  );
  const team = board[seat],
    options = runs(raceway, seat, dice);
  const tabs = el('div', 'rl-lineup'),
    moves = el('div', 'rl-moves');
  const runners = team.map((n, i) => {
    const b = button(`${letters[i]} · ${stone(n)}`, `runner-${letters[i]}`, ctx, () => select(i));
    b.disabled ||= n === home;
    const badges = [wall(team, n) && 'Wall', recovering[seat][i] && 'Shield'].filter(Boolean);
    if (badges.length) b.append(el('small', '', badges.join(' + ')));
    return b;
  });
  tabs.append(...runners);
  function select(index: number) {
    runners.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    moves.replaceChildren();
    for (const m of options) {
      const names = runnerNames(m.key);
      const first = names[0] === letters[index];
      const equal = dice[0] === dice[1];
      if (!first && !(equal && names.includes(letters[index]))) continue;
      const places = names.map((l) => m.board[seat][letters.indexOf(l)]);
      const risks = places.map((n, i) => {
        if (cover(n)) return 'Safe';
        const shield = m.recovering[seat][letters.indexOf(names[i])];
        return wall(m.board[seat], n) ? (shield ? 'Shield wall' : 'Wall') : shield ? 'Shield' : 'Open';
      });
      const b = button(landed(m.key, m.board[seat]), m.key, ctx);
      const how = m.jump ? 'Jump +3' : names.length === 2 ? 'Split' : 'Full';
      b.append(el('small', '', `${how}${m.blocked ? ' · Blocked' : ''} · ${risks.join('/')}${bump(m.hits)}`));
      if (m.hits.length)
        b.setAttribute(
          'aria-label',
          `${landed(m.key, m.board[seat])} · ${how} · ${risks.join('/')}${setback(m.hits)}`,
        );
      b.dataset.risk = places.every(cover) ? 'safe' : 'open';
      b.dataset.runner = letters[index];
      if (m.jump) b.classList.add('rl-jump');
      moves.append(b);
    }
  }
  moves.setAttribute('aria-live', 'polite');
  select(team.findIndex((n) => n !== home));
  rack.append(
    tabs,
    moves,
    el(
      'p',
      'rl-hint',
      'Selected runner gets the first die or both. Gold = safe · Pair = wall · * = shield until next gold.',
    ),
  );
}
