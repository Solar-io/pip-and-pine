import type { Context, Seat } from '../contract';
import type { Beat } from '../farkle-pace';
import { die } from '../familiar';
import { el } from '../journeys/table';
import { map } from './art';
import { finished, letters, who } from './common';
import { dashMoves, type DashV2 } from './dash-v2';
import { home } from './pebble';

type Race = DashV2;

// Solo recaps come from the validated public landing, never a pending choice.
function bonus(s: Race) {
  return !s.die && s.news.startsWith(s.seat ? 'Blue rolled 6 ' : 'Orange rolled 6 ');
}

function recap(s: Race) {
  const news = s.news.replace(/^(?:Blue|Player 2)/, 'Pine').replace(/^(?:Orange|Player 1)/, 'You');
  return bonus(s) && !s.seat ? `${news} · Roll again` : news;
}

// The host renders a locked board first. It alone saves the action, then
// supplies the new board for the result. Never preview a speculative landing.
export function raceBeats(root: HTMLElement, s: Race, action?: string): Beat[] {
  const game = root.querySelector<HTMLElement>('.rl-direct')!;
  const report = game.querySelector<HTMLElement>('.rl-report')!;
  function beat(phase: 'read' | 'choice' | 'result', ms: number, text: string, pawn?: string): Beat {
    return {
      ms,
      show() {
        game.dataset.beat = phase;
        report.replaceChildren(el('span', '', text));
        if (phase !== 'result') {
          if (s.die) report.append(die(s.die));
        }
        if (pawn) game.querySelector(`[data-pawn="1-${letters.indexOf(pawn)}"]`)?.classList.add('rl-ready');
      },
    };
  }
  if (action === undefined) {
    const again = bonus(s) && s.seat ? ' · Pine rolls again' : '';
    return [beat('result', 700, recap(s) + again)];
  }
  if (action === 'roll') return [beat('read', 220, 'Pine is rolling.')];

  const read = beat('read', 560, `Pine rolled ${s.die}`);
  if (action === 'pass') return [read, beat('choice', 440, 'Pine has no move and must pass.')];
  // Show the card and selected pawn, never a landing before it commits.
  const pawn = action[0];
  return [read, beat('choice', 440, `Pine chooses runner ${pawn}.`, pawn)];
}

export function raceView(root: HTMLElement, s: DashV2, ctx: Context<string>) {
  const goal = home;
  const over = s.teams.some((team) => finished(team, goal) === 4);
  const kind = 'dash';
  const solo = ctx.mode === 'solo';
  const pine = solo && (ctx.busy || s.seat === 1);
  const actor = pine ? 1 : s.seat;
  const name = (seat: Seat) => solo && seat === 1 ? 'Pine' : who(seat, ctx.mode);
  const moves = over || pine || ctx.busy ? [] : dashMoves(s);
  const game = el('section', `rl-table rl-${kind} rl-direct`);
  const header = el('div', 'rl-head');
  header.append(
    el(
      'strong',
      `rl-team${actor}`,
      over ? 'Finished' : `${name(actor)} · ${actor ? 'Blue' : 'Orange'}`,
    ),
    el('span', '', 'First to get all 4 home'),
  );
  const scene = el('div', 'rl-scene');
  const board = map(kind, s.teams);
  const slate = el('div', 'rl-slate');
  for (const i of [0, 1] as Seat[]) {
    const team = el('div', `rl-team${i}`);
    const positions = s.teams[i].map((v, j) => `${letters[j]} ${v === goal ? '✓' : v || '–'}`).join(' · ');
    team.append(
      el('b', '', `${name(i)} · ${finished(s.teams[i], goal)}/4 home`),
      el('span', '', positions),
    );
    slate.append(team);
  }
  scene.append(board, slate);
  const panel = el('div', 'rl-panel');
  const status = el('div', 'rl-report');
  status.setAttribute('role', 'status');
  if (over) status.textContent = 'Race complete';
  else if (pine) status.textContent = 'Pine’s turn';
  else if (s.die)
    status.append(
      die(s.die),
      el(
        'span',
        '',
        moves[0]?.key === 'pass' ? `Rolled ${s.die} · No move` : `Rolled ${s.die} · Choose a runner`,
      ),
    );
  else if (ctx.busy) status.textContent = 'Race in progress';
  else status.textContent = 'Roll, then choose a runner.';
  panel.append(status);
  const controls = el('div', 'rl-moves');
  // Several swap targets can belong to the same courier. Pick that courier
  // first, then expose only its targets, not a matrix of every possible pair.
  function choices(pawn?: number) {
    controls.replaceChildren();
    const action = (label: string, click: () => void, key?: string, runner?: number) => {
      const b = el('button', 'rl-go', label);
      if (key) b.dataset.move = key;
      if (runner !== undefined) b.dataset.courier = String(runner);
      b.disabled = ctx.busy;
      b.onclick = (event) => {
        if (ctx.busy) return;
        click();
        if (event.detail === 0) root.querySelector<HTMLButtonElement>('.rl-moves button:enabled')?.focus();
      };
      controls.append(b);
    };
    if (pawn !== undefined) action('← Change courier', () => choices());
    const seen = new Set<number>();
    for (const m of moves) {
      if (pawn !== undefined && m.pawn !== pawn) continue;
      if (m.pawn >= 0) board.querySelector(`[data-pawn="${s.seat}-${m.pawn}"]`)?.classList.add('rl-ready');
      if (pawn === undefined && moves.some((n) => n !== m && n.pawn === m.pawn)) {
        if (!seen.has(m.pawn))
          action(
            `${letters[m.pawn]} · Choose rival ›`,
            () => choices(m.pawn),
            undefined,
            m.pawn,
          );
        seen.add(m.pawn);
      } else action(m.label, () => ctx.dispatch(m.key), m.key);
    }
  }
  choices();
  panel.append(controls);
  if (!over && !ctx.busy)
    panel.append(
      el(
        'div',
        'rl-hint',
        s.misses[s.seat] === 2
          ? 'Any roll can leave camp now.'
          : 'A 6 can leave camp. After every 6, move and roll again.',
      ),
    );
  if (s.news && !ctx.busy) {
    const news = solo ? recap(s) : bonus(s) ? `${s.news} · Roll again` : s.news;
    panel.append(el('div', 'rl-hint rl-recap', news));
    if (solo && s.priorBlue)
      panel.append(el('div', 'rl-hint rl-recap', s.priorBlue.replace(/^Blue/, 'Pine')));
  }
  game.append(header, scene, panel);
  root.replaceChildren(game);
}
