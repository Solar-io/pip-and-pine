import { sections, type Game, type Id, type Mode, type Session, type ShelfApi } from './contract';
import { personalBest, bestLabel } from './records';
import { checkpoint, create, decode, recover, portable, empty, step, undo, slot, computer, MAX_BYTES } from './library';
import { games } from './catalog';
import { present } from './farkle-pace';
import { rememberPine, renderFarkle, type FarkleState } from './farkle';
import { organize, browse } from './sections';
import { mount, rotationAdvice } from './cabinet';
import { star as classic } from './action/star';
import { coil } from './race/coil';
import { inRiver } from './race/arena';
import { rally } from './race/rally';
import { modern as modernRace } from './race/pine';
import { campaign } from './patrol';
import { audioSettings, audioVolume, dealSound, endSound, playMusic, setAudio, setVolume, tableSound } from './sound';
import { leaveScreen, screenControl } from './screen';
import { trial, medalEarned } from './medals';
import { classicGuides, keyboardNote, touchHint } from './touch';
import { reportButton } from './bug';
import { shelf } from './shelf';
import { createReporter } from './reports';
import { createUsage } from './usage';
import { createPlayed } from './played';
import { aboutHtml } from './about';
import { beforeUpdate, dropBeforeUpdate, keepBeforeUpdate, noteBackup, reminderDue } from './backup';
import { chosen, keepSize, offered, pace, pacePicker, seatPicker } from './seats';
import { tint } from './tint';
import { edges, furnish, onStage, sceneOf } from './scenery/frame';
import type { Run } from './runner/model';
let filter = browse();
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// A single-title review uses an isolated catalog and save key, never a player's library.
declare const HARBOR_REVIEW: boolean;
declare const PREVIEWS: Record<Id, string>;
declare const VERSION: string;
const pitches: Partial<Record<Id, string>> = {
  klondike:
    'Stack cards in descending order, alternating red and black, to uncover the cards beneath. Build all four suits from ace to king to win.',
  golf: 'Clear seven columns by playing a card one rank above or below the top discard. Can you clear the table before the deck runs out?',
  four: 'Take turns dropping discs into the columns. Line up four across, down or diagonally before your opponent does.',
  reversi:
    'Trap a row of your opponent’s discs between two of yours to flip them to your color. Whoever has the most discs at the end wins.',
  kalah:
    'Pick up all the stones in a pit and drop them one by one around the board. Land in your own store for another turn and collect more stones than your opponent.',
  eights:
    'Match the top card by rank or suit, or play an eight to change the suit. Be first to empty your hand.',
};
const app = document.querySelector<HTMLElement>('#app')!;
const modal = document.querySelector<HTMLDialogElement>('dialog')!;
const notice = document.querySelector<HTMLElement>('#notice')!;
const key = HARBOR_REVIEW ? 'pip-and-pine:harbor-review:1' : 'pip-and-pine:library:1';
const file = HARBOR_REVIEW || location.protocol === 'file:';
declare const REPORT_CONFIG: object | null;
declare const REPORT_SITE: string;
// Only the named site may upload or count. A downloaded file must remain self-contained.
const hosted = !!REPORT_CONFIG && !file && new URL('./', location.href).href === REPORT_SITE;
const usage = createUsage({ hosted, storage: () => localStorage, navigator, url: location.href });
const played = createPlayed({
  hosted,
  hostname: location.hostname,
  webdriver: navigator.webdriver,
  storage: () => localStorage,
  fetch: (url, init) => fetch(url, init),
  url: location.href,
  hidden: () => document.hidden,
});
const reporter = hosted ? createReporter({
  ...REPORT_CONFIG,
  displayName: 'Pip & Pine',
  categories: [{ id: 'gameplay', label: 'Gameplay' }, { id: 'library', label: 'Library and saves' }, { id: 'other', label: 'Other' }],
  // A game shelf can reveal other players’ activity. Send only reviewed text.
  capture: async () => { throw Error('game screens are private'); },
}) : null;
if (reporter?.canUpload) {
  void reporter.flushOutbox();
  window.addEventListener('online', () => void reporter.flushOutbox());
  // A server outage need not trigger a browser online event. Respect the outbox backoff.
  window.setInterval(() => void reporter.flushOutbox(), 5 * 60_000);
}
let offline = file;
let book = empty();
let current: Game | null = null;
let session: Session | undefined;
let generation = 0;
let shelfY = 0;
let pending: number | undefined;
let writable = true;
let prior: string | null = null;
const el = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
const paths = {
  music: 'M9 17V5l11-2v12M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3M9 9l11-2',
  effects: 'M11 4L6 9H3v6h3l5 5ZM15 9q3 3 0 6m3-9q6 6 0 12',
  screen: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  close: 'M6 6l12 12M6 18L18 6',
  undo: 'M9 4L3 10l6 6M3 10h11a6 6 0 0 1 0 12',
  home: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  settings: 'm10 2-.6 2.4-2.1 1.2L5 5l-2 3.5 1.7 1.8v3.4L3 15.5 5 19l2.3-.6 2.1 1.2L10 22h4l.6-2.4 2.1-1.2 2.3.6 2-3.5-1.7-1.8v-3.4L21 8.5 19 5l-2.3.6-2.1-1.2L14 2ZM12 8.7a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6',
  fresh: 'M20 10a8 8 0 1 0-2 8M20 4v6h-6',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
  play: 'M7 4l12 8-12 8z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
};
function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="${paths[name]}"/></svg>`;
}
function warn(message: string) {
  notice.hidden = false;
  notice.textContent = message;
}
function readonly(message: string) {
  writable = false;
  warn(message + ' Playing in memory only. Export a backup before leaving.');
}
const originalKey = key + ':original';
let original: string | null = null;
let damaged = false;
let unreadable = false;
try {
  prior = localStorage.getItem(key);
  original = localStorage.getItem(originalKey);
  if (!HARBOR_REVIEW) keepBeforeUpdate(localStorage, prior, VERSION);
  if (prior !== null) {
    try {
      const recovered = recover(prior, games);
      book = recovered.book;
      if (recovered.skipped.length) {
        damaged = true;
        const names = recovered.skipped.slice(0, 3).join(', ');
        const more = recovered.skipped.length > 3 ? ` and ${recovered.skipped.length - 3} more` : '';
        warn(`Skipped damaged saves: ${names}${more}. Open Settings to save the original or import a backup.`);
      }
    } catch {
      // Storage works, but the envelope is not safe to replace on an ordinary move.
      damaged = unreadable = true;
      warn('Can’t read these saves. Playing in memory only. Open Settings to import a backup or start fresh.');
    }
  }
} catch {
  readonly('Can’t access local saves.');
}
function store(next = book, replacing = false) {
  if (!writable || (unreadable && !replacing)) return false;
  try {
    if (localStorage.getItem(key) !== prior || localStorage.getItem(originalKey) !== original) {
      readonly('This library changed in another tab. Reload to see those changes.');
      return false;
    }
    const copy = portable(next, HARBOR_REVIEW);
    if (!copy) {
      warn('Library too large to save. The last saved games are safe. Open Settings to export that backup.');
      return false;
    }
    const { text } = copy;
    // Keep one untouched copy before automatic repair. If it won’t fit, leave
    // the damaged version on disk and still allow an explicit restore/reset.
    if (damaged && !replacing && prior !== null) {
      if (original !== null && prior !== original) {
        unreadable = true;
        warn('Two damaged copies kept. Export your progress from Settings and import it to resume saving.');
        return false;
      }
      try {
        localStorage.setItem(originalKey, prior);
        original = prior;
      } catch {
        unreadable = true;
        warn('Not enough room to keep the original. Export your progress, then import a backup or start fresh.');
        return false;
      }
    }
    try {
      localStorage.setItem(key, text);
    } catch {
      // Today's games matter more than the copy from before the update.
      dropBeforeUpdate(localStorage);
      localStorage.setItem(key, text);
    }
    prior = text;
    damaged = unreadable = false;
    return true;
  } catch {
    unreadable = true;
    warn('This browser couldn’t save your changes. Export a backup before leaving.');
    return false;
  }
}
function replaceLibrary(next: typeof book) {
  if (!store(next, true)) return;
  book = next;
  filter = browse();
  shelfY = 0;
  notice.hidden = true;
  notice.textContent = '';
  dropBeforeUpdate(localStorage);
  try {
    localStorage.removeItem(originalKey);
    original = null;
  } catch {
    warn('Library replaced, but this browser could not remove the old recovery copy.');
  }
  home();
}
function dismiss() {
  modal.close();
  modal.replaceChildren();
}
function dialog(title: string, content: string, eyebrow = 'Pip & Pine', wide = false) {
  session?.pause();
  modal.className = wide ? 'pp-wide' : '';
  modal.innerHTML = `<button id="pp-close" aria-label="Close" class="pp-icon">${icon('close')}</button><div class="pp-kicker">${eyebrow}</div><h2 id="pp-title"></h2>${content}`;
  el('pp-title').textContent = title;
  el('pp-close').onclick = dismiss;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
modal.onclick = (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dismiss();
  }
};
function confirmAction(title: string, copy: string, label: string, yes: () => void) {
  dialog(
    title,
    '<p></p><div class="pp-row"><button class="pp-button" id="cancel">Cancel</button><button class="pp-button pp-primary" id="yes"></button></div>',
  );
  modal.querySelector('p')!.textContent = copy;
  el('yes').textContent = label;
  el('cancel').onclick = dismiss;
  el('yes').onclick = () => {
    dismiss();
    yes();
  };
}
function medalNote(game: Game) {
  const t = trial(game.id, game === current ? book.slots[activeKey()].state : undefined);
  return t ? `<div class="pp-trial"><b>★ ${t.title}</b><span>${t.goal}</span></div>` : '';
}
function rules(game: Game, back?: () => void) {
  // A preview always describes a fresh game. In play, teach the saved controls.
  const state = !back && game === current ? book.slots[activeKey()]?.state : undefined;
  const previous = state == null ? undefined : (
    game.id === 'star' && !campaign(state) ? { rules: classic.rules, hint: classicGuides.star.hint } :
    game.id === 'coil' && !inRiver(state) ? { rules: coil.rules, hint: classicGuides.coil.hint } :
    game.id === 'rally' && !modernRace(state) ? { rules: rally.rules, hint: classicGuides.rally.hint } :
    undefined
  );
  const gesture = previous?.hint ?? touchHint(game.id);
  const steps = previous?.rules ?? (state && game.rulesFor ? game.rulesFor(state) : game.rules);
  dialog(
    game.name,
    `${gesture ? `<p class="pp-touch-guide"><b>Touch:</b> ${gesture}</p>` : ''}${medalNote(game)}<ol class="pp-steps">${steps.map((r) => `<li>${r}</li>`).join('')}</ol><button class="pp-button pp-primary" id="understood">${back ? 'Back to preview' : 'Back to game'}</button>`,
    'How to play',
  );
  el('understood').onclick = back || dismiss;
  modal.append(reportButton('pp-text pp-report'));
}
/** Like How to play, this pauses the session and leaves the saved match alone. */
function preferences(game: Game) {
  dialog('Settings', '<div id="rival-speed"></div><div id="choices"></div><button class="pp-button pp-primary" id="done">Back to game</button>', game.name);
  if (game.seats?.solo && book.mode === 'solo') el('rival-speed').append(pacePicker());
  game.preferences?.(el('choices'));
  el('done').onclick = dismiss;
}
function audience(game: Game, mode: Mode, chairs = chosen(game, mode)) {
  if (game.id === 'spades') return mode === 'together' ? '2 teams of 2 · Pass & play' : 'With Juniper vs. 2 rivals';
  if (game.seats?.[mode] && chairs) {
    if (mode === 'together') return `${chairs} players · ${game.privateHands ? 'Pass & play' : 'Shared screen'}`;
    return chairs === 1 ? 'Solo' : `You vs. ${chairs - 1} rival${chairs > 2 ? 's' : ''}`;
  }
  if (game.id === 'years' || game.id === 'harbor' || game.id === 'pebble' || game.id === 'ribbon' || game.id === 'post') return mode === 'together' ? '2–4 players · Shared board' : 'You vs. 1–3 rivals';
  return mode === 'together'
    ? game.privateHands
      ? '2 players · Pass & play'
      : '2 players · Shared board'
    : game.cpu
      ? 'You vs. computer'
      : 'Solo';
}
function preview(game: Game) {
  const advice = rotationAdvice(game.cabinet);
  dialog(
    game.name,
    `<div class="pp-preview"><div class="pp-shot"><img src="${PREVIEWS[game.id]}" alt="Example of ${game.name} in progress"></div><div class="pp-details"><p>${game.pitch ?? pitches[game.id] ?? game.blurb}</p>
    ${medalNote(game)}
    ${advice ? `<p class="arc-rotate">${advice}</p>` : ''}
    ${hideHands(game) ? '<p class="pp-small">Pass the device between turns. A cover screen hides each turn until the next player is ready.</p>' : ''}
    ${keyboardNote(game, book.mode) ? `<p class="pp-touch-guide pp-needs"><b>${keyboardNote(game, book.mode)}.</b> There are no two-player touch controls.</p>` : ''}
    <div id="seat-choice"></div>
    <button class="pp-button pp-primary" id="play">${icon('play')} Play</button>
    <button class="pp-button" id="learn">${icon('book')} How to play</button></div></div>`,
    `${audience(game, book.mode)} · ${game.minutes}`,
    true,
  );
  // The dialog's header names the table, so it follows the choice.
  const picker = seatPicker(game, book.mode, n => {
    modal.querySelector('.pp-kicker')!.textContent = `${audience(game, book.mode, n)} · ${game.minutes}`;
  });
  if (picker) el('seat-choice').append(picker);
  el('play').onclick = () => {
    dismiss();
    start(game, true);
  };
  el('learn').onclick = () => rules(game, () => preview(game));
}
function cancelTurn() {
  session?.destroy();
  session = undefined;
  generation++;
  window.clearTimeout(pending);
}
function home() {
  const returning = !!current;
  if (!current?.cabinet || current.mountSession) session?.pause();
  cancelTurn();
  if (current && (current.flood || sceneOf(current.id))) tint();
  current = null;
  played.at('shelf');
  leaveScreen();
  playMusic(null);
  dismiss();
  document.title = 'Pip & Pine';
  const { mode } = book;
  const available = games.filter((g) => g.modes.includes(mode));
  const saved: Partial<Record<Id, number>> = {};
  const awards: NonNullable<ShelfApi['awards']> = {};
  for (const g of available) {
    const r = book.slots[slot(g.id, mode)];
    if (!r) continue;
    const best = (g.cabinet || g.records) && personalBest(g.cabinet ?? g, r.state, r.record);
    if (best) awards[g.id] = { label: bestLabel(g.id, best), gold: best.gold };
    const records = g.restart && (g.id !== 'star' || campaign(r.state));
    if (records || g.result(r.state, mode) === null) saved[g.id] = r.at;
  }
  app.replaceChildren();
  const wrap = document.createElement('div');
  app.append(wrap);
  const api: ShelfApi = {
    games: available,
    mode,
    saved,
    awards,
    offline,
    settings,
    switchMode(m) {
      filter = browse();
      book.mode = m;
      store();
      shelfY = 0;
      home();
    },
    play(id) {
      const game = available.find((g) => g.id === id)!;
      if (saved[id] != null) start(game, false);
      else preview(game);
    },
  };
  shelf(wrap, api);
  if (HARBOR_REVIEW) {
    const label = document.createElement('p');
    label.className = 'pp-review';
    label.textContent = 'Review · ' + audience(available[0], mode);
    wrap.querySelector('.ps-games')!.before(label);
  } else organize(wrap, api, filter);
  shelfFooter(wrap);
  if (returning) window.scrollTo(0, filter.section === 'All games' && !filter.query ? 0 : shelfY);
}
function activeKey() {
  return slot(current!.id, book.mode);
}
function audioControl(button: HTMLButtonElement, kind: 'music' | 'effects') {
  const label = kind === 'music' ? 'Music' : 'Sound effects';
  button.hidden = !window.AudioContext;
  button.setAttribute('aria-label', label);
  const paint = () => {
    const on = audioSettings()[kind];
    button.setAttribute('aria-pressed', String(on));
    button.title = `${label}: ${on ? 'on' : 'off'}`;
    button.querySelector('span')!.textContent = `${kind === 'music' ? 'Music' : 'FX'} ${on ? 'on' : 'off'}`;
  };
  button.onclick = () => {
    setAudio(kind, !audioSettings()[kind]);
    if (kind === 'effects' && audioSettings().effects) tableSound('four', null);
    paint();
  };
  paint();
}
/** The table-size choice beside New game and Play again, preset to the table in play. */
function offerSeats(game: Game, after: Element) {
  if (offered(game, book.mode).length < 2) return;
  keepSize(game, book.mode, game.chairs!(book.slots[activeKey()].state));
  after.after(seatPicker(game, book.mode)!);
}
const byTouch = window.matchMedia?.('(pointer: coarse)');
function setStage(room: HTMLElement) {
  room.classList.toggle('pp-stage', onStage(room.dataset.game as Id, !!byTouch?.matches));
}
byTouch?.addEventListener('change', () => {
  const stage = app.querySelector<HTMLElement>('.pp-room[data-stage]');
  if (stage) setStage(stage);
});
function start(game: Game, fresh: boolean) {
  cancelTurn();
  if (!current) {
    shelfY = window.scrollY;
    history.pushState({ table: true }, '', '#table');
  }
  // One count per sit-down: New game and Play again at the same table are not another.
  if (current !== game) usage.play(game.id);
  current = game;
  played.at(game.id);
  playMusic(game.cabinet ? null : game.id);
  document.title = `${game.name} · Pip & Pine`;
  if (fresh) {
    const k = activeKey();
    book.slots[k] = create(game, book.mode, book.slots[k], chosen(game, book.mode));
    store();
  }
  const chairs = game.chairs?.(book.slots[activeKey()].state);
  window.scrollTo(0, 0);
  const scene = sceneOf(game.id);
  if (game.flood && matchMedia('(max-width: 800px), (max-height: 530px)').matches) tint(game.flood);
  if (scene && matchMedia('(max-width: 800px), (max-height: 599.98px)').matches) tint(edges(scene));
  // The arcade and the flooded tables size themselves; stage.css sets every other one on a stage.
  const stage = !game.flood && ![...sections.Arcade, ...sections['Tower defense']].some((id) => id === game.id);
  app.innerHTML = `<div class="pp-room${game.flood ? ' pp-flood' : ''}" data-game="${game.id}"><header class="pp-bar">
    <button id="library" class="pp-tool" aria-label="Games" title="Games">${icon('home')}<span>Games</span></button>
    <div class="pp-heading"><h1>${game.name}</h1><span>${audience(game, book.mode, chairs)}</span></div>
    <div class="pp-play-tools">
      <button id="sound" class="pp-tool">${icon('effects')}<span></span></button>
      <button id="music" class="pp-tool">${icon('music')}<span></span></button>
      <button id="fullscreen" class="pp-tool">${icon('screen')}<span>Full screen</span></button>
    </div>
    <div class="pp-tools"><button class="pp-tool" id="how" aria-label="How to play" title="How to play">${icon('book')}<span>How to play</span></button>
    ${game.preferences || (game.seats?.solo && book.mode === 'solo') ? `<button class="pp-tool" id="options" aria-label="Settings" title="Settings">${icon('settings')}<span>Settings</span></button>` : ''}
    ${game.privateHands || game.noUndo ? '' : `<button class="pp-tool" id="undo" aria-label="Undo" title="Undo">${icon('undo')}<span>Undo</span></button>`}
    ${(game.cpuBeats || game.seats) && book.mode === 'solo' ? '<div id="skip-slot"></div>' : ''}
    <button class="pp-tool" id="new" aria-label="New game" title="New game">${icon('fresh')}<span>New game</span></button></div></header>
    <div id="outcome" aria-live="polite"></div><div id="table"></div><div role="status" id="screen-note"></div></div>`;
  const room = app.querySelector<HTMLElement>('.pp-room')!;
  if (scene) furnish(room, scene);
  room.toggleAttribute('data-stage', stage);
  if (stage) setStage(room);
  audioControl(el('sound'), 'effects');
  audioControl(el('music'), 'music');
  screenControl(el('fullscreen'));
  el('library').onclick = leave;
  el('how').onclick = () => rules(game);
  if (document.getElementById('options')) el('options').onclick = () => preferences(game);
  el('new').onclick = () => {
    confirmAction(
      'Start a new game?',
      game.renew ?? (game.restart
        ? 'This replaces the current match. Your record stays.'
        : 'This replaces the current round. Your other tables stay as they are.'),
      'New game',
      () => start(game, true),
    );
    offerSeats(game, modal.querySelector('p')!);
  };
  if (!game.privateHands && !game.noUndo)
    el('undo').onclick = () => {
      const k = activeKey();
      book.slots[k] = undo(book.slots[k]);
      playMusic(game.id);
      store();
      draw(false);
    };
  draw(hideHands(game), undefined, !fresh);
  if (fresh && !game.cabinet && !game.records) dealSound(game.id);
}
function leave() {
  if (history.state?.table) history.back();
  else home();
}
window.addEventListener('popstate', () => {
  if (current) home();
  if (location.hash === '#table') history.replaceState(null, '', location.pathname + location.search);
});
function hideHands(game: Game) {
  return !!game.privateHands && book.mode === 'together';
}
/** Play again from 500 m, on the crash card, for as long as a head start is in hand. */
function offerHeadStart(game: Game, run: Run) {
  let button = document.querySelector<HTMLButtonElement>('#headstart');
  if (!run.boosts) return button?.remove();
  if (!button) {
    button = document.createElement('button');
    button.id = 'headstart';
    button.className = 'pp-button';
    el('rematch').after(button);
    button.onclick = () => {
      start(game, true);
      for (const part of ['.run-head', '.arc-cover']) el('table').querySelector<HTMLButtonElement>(part)!.click();
    };
  }
  button.textContent = `Head start (${run.boosts})`;
}
function draw(covered: boolean, handoff?: 'farkle' | 'result' | { summary: string }, restored = false, skipped = false) {
  const showFarkle = handoff === 'farkle';
  cancelTurn();
  const g = current!,
    mode = book.mode,
    k = activeKey(),
    r = book.slots[k],
    token = generation;
  const done = g.result(r.state, mode);
  // Detach previous controls, including their event handlers and any private hand.
  const root = el<HTMLElement>('table');
  root.replaceChildren();
  if (!g.privateHands && !g.noUndo) el('undo').disabled = !r.past.length;
  const result = el('outcome');
  result.replaceChildren();
  if (done !== null) {
    playMusic(null);
    // Reopening a finished table stays quiet; finishing one gets its tune.
    if (!restored) endSound(done);
    result.innerHTML =
      '<div class="pp-result"><strong></strong><button id="rematch" class="pp-button pp-primary">Play again</button></div>';
    result.querySelector('strong')!.textContent = done;
    const challenge = g.cabinet && trial(g.id, r.state);
    if (g.cabinet && challenge) {
      const medal = document.createElement('div');
      medal.className = 'pp-trial';
      const earned = medalEarned(g.cabinet, r.state);
      medal.dataset.earned = String(earned);
      medal.textContent = earned ? `★ ${challenge.title} earned` : `For gold: ${challenge.goal}`;
      result.append(medal);
    }
    el('rematch').onclick = () => {
      start(g, true);
      if (g.id === 'runner') el('table').querySelector<HTMLButtonElement>('.arc-cover')?.click();
    };
    offerSeats(g, el('rematch'));
    if (g.id === 'runner') offerHeadStart(g, r.state as Run);
    window.scrollTo(0, 0);
    if (g.privateHands && !g.publicFinish) return;
  }
  if (done === null && hideHands(g) && covered && !g.open?.(r.state)) {
    const player = g.turn(r.state) + 1;
    root.innerHTML = `<section class="pp-pass"><div aria-hidden="true" class="pp-backs"><i></i><i></i><i></i></div><div class="pp-kicker">Screen covered</div><h2>Pass to Player ${player}</h2><p>Only Player ${player} should see this screen.</p><button id="reveal" class="pp-button pp-primary">Reveal my turn ${icon('arrow')}</button></section>`;
    el('reveal').onclick = () => {
      if (token === generation) draw(false);
    };
    g.cover?.(root.firstElementChild as HTMLElement, r.state);
    return;
  }
  const cpu = !done && computer(g, r.state, mode);
  // Familiar games expose the modern hooks even when dispatched to an old save.
  const race = g.id === 'pebble' || g.id === 'post';
  const beats = mode === 'solo' && (!race || Object.hasOwn(r.state as object, 'version')) ? g.cpuBeats : undefined;
  // Tables without their own script still take each rival turn one visible step at a time.
  const stepped = mode === 'solo' && !!g.seats && !beats && g.id !== 'farkle';
  const holding = handoff === 'result';
  function commit(action: unknown) {
    if (token !== generation || holding) return;
    const next = step(g, r, mode, action);
    if (next === r) return;
    if (g.id === 'farkle' && mode === 'solo') next.state = rememberPine(r.state as FarkleState, next.state as FarkleState);
    tableSound(g.id, action, r.state, next.state);
    book.slots[k] = next;
    store();
    // Save the resolved turn immediately; briefly keep the losing throw on screen.
    const passed = g.turn(r.state) !== g.turn(next.state);
    const busted = g.id === 'farkle' && action === 'roll' && (next.state as FarkleState).bust;
    // The next choice opens with a read of any pending dice/card. A settled
    // move gets its own hold even if a Rush or a six keeps Pine in play.
    const hold = beats && cpu && (passed || g.id === 'color' || (race && action !== 'roll' && action !== 'draw'));
    if (beats && !cpu && passed) window.scrollTo(0, 0);
    // Skip only this computer turn. Never carry it through a new human decision.
    draw(hideHands(g) && (passed || !!g.open?.(r.state)), busted ? 'farkle' : hold ? 'result' : undefined, false, cpu && skipped);
  }
  // Hurry the computer turn on this board: the Skip button, or a tap on the table.
  function offerSkip(table: HTMLElement, clock: Session & { skip(): void }) {
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'pp-skip';
    skip.textContent = 'Skip';
    skip.setAttribute('aria-label', g.seats ? 'Skip the rivals’ turns' : 'Skip Pine’s turn');
    if (!skipped && done === null) el('skip-slot').append(skip);
    function fastForward() {
      if (token !== generation || modal.open || document.hidden || done !== null) return;
      skipped = true;
      clock.skip();
    }
    skip.onclick = fastForward;
    // The listener is on the current board, not its persistent parent: the tap
    // which just committed a human move cannot hit the newly mounted board.
    table.addEventListener('click', fastForward);
    session = {
      pause: clock.pause,
      destroy() {
        table.removeEventListener('click', fastForward);
        skip.remove();
        clock.destroy();
      },
    };
  }
  if (g.cabinet || g.mountSession) {
    const save = (state: unknown, finished: boolean) => {
      if (token !== generation) return;
      book.slots[k] = g.cabinet || g.records ? checkpoint(g, book.slots[k], state) : { state, past: [], at: Date.now() };
      store();
      // A maze or reef chosen from the finished map is a live game again.
      if (finished || ((g.id === 'glow' || g.id === 'reef') && done !== null && g.result(state, mode) === null)) draw(false);
      // A head start bought in the shop on the crash card shows up there at once.
      else if (g.id === 'runner' && done !== null) offerHeadStart(g, state as Run);
    };
    session = g.mountSession ? g.mountSession(root, r.state, save) : mount(root, g.cabinet!, r.state, save, !restored);
    return;
  }
  if (g.id === 'farkle') {
    // One turn session owns CPU decisions and the bust handoff. The shell's
    // persistent live region survives every table replacement.
    const audible = document.createElement('span');
    audible.className = 'pp-audible';
    if (done === null) result.append(audible);
    // A computer is on screen while it plays, and while its losing throw is shown.
    const chairs = g.chairs!(r.state);
    const rival = mode === 'solo' && (cpu || (showFarkle && (g.turn(r.state) + chairs - 1) % chairs > 0));
    const turn = renderFarkle(root, r.state as FarkleState, {
      mode, restored, busy: showFarkle || cpu || done !== null,
      dispatch: action => { if (token === generation && !showFarkle && done === null) commit(action); },
    }, {
      audible,
      summary: typeof handoff === 'object' ? handoff.summary : undefined,
      pace: pace().scale,
      fast: skipped,
      pass: summary => { if (token === generation) draw(false, { summary }, false, skipped && rival); },
    });
    session = turn;
    if (rival && turn) offerSkip(root.firstElementChild as HTMLElement, turn);
    return;
  }
  const mounted = g.render(root, r.state, {
    mode,
    restored,
    busy: holding || cpu || done !== null,
    confirmConcession: (copy, action) => {
      if (cpu || done !== null || token !== generation) return;
      confirmAction('Concede this match?', copy, 'Concede', () => commit(action));
    },
    dispatch: (a) => {
      if (!cpu && token === generation) commit(a);
    },
  });
  if (mounted) {
    if (token === generation) session = mounted;
    else mounted.destroy();
  }
  if ((beats && (holding || cpu)) || (stepped && cpu)) {
    const action = holding ? undefined : g.cpu!(r.state);
    const speed = g.seats ? pace() : undefined;
    const sequence = beats
      ? beats(root, r.state, action).map(b => speed ? { ms: b.ms * speed.scale, show: b.show } : b)
      : [{ ms: speed!.ms * (g.dwell?.(r.state) ?? 1), show() {} }];
    const table = root.firstElementChild as HTMLElement;
    offerSkip(table, present(table, sequence, () => {
      if (token !== generation || done !== null) return;
      if (holding) draw(false, undefined, false, skipped && cpu);
      else commit(action);
    }, skipped));
    return;
  }
  if (cpu)
    pending = window.setTimeout(
      () => {
        if (token === generation) commit(g.cpu!(r.state));
      },
      g.id === 'tictactoe' ? 100 : g.id === 'pig' ? 1250 : 550,
    );
}
function cover() {
  if (!current?.cabinet || current.mountSession) session?.pause();
  if (current && hideHands(current)) draw(true);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cover();
  else usage.visit();
});
window.addEventListener('pagehide', cover);
window.addEventListener('blur', cover);
if (played.on) {
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'touchstart', 'touchmove'])
    document.addEventListener(type, () => played.input(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) played.leave();
    else void played.send();
  });
  window.addEventListener('pagehide', () => played.leave());
  window.addEventListener('online', () => void played.send());
  window.setInterval(() => played.tick(), 15_000);
}
function download(text: string, name: string, mime: string) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(new Blob([text], { type: mime }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function settings() {
  const raw = damaged ? prior : original;
  const earlier = original !== null && original !== raw ? original : null;
  const old = HARBOR_REVIEW ? null : beforeUpdate(localStorage);
  dialog(
    'Your library',
    `<h3>${file ? 'Offline file' : offline ? 'Ready offline' : 'Offline copy'}</h3>
    <p class="pp-small">${file ? 'Keep this file to play without a connection. Browser saves may not follow if you move it.' : offline ? 'Reopen this page in the same browser without a connection, or save a copy for another device.' : 'Save the full game collection as one HTML file. Open it in a browser, even without Wi-Fi.'}</p>
    ${file ? '' : '<button class="pp-button" id="download">Save offline copy</button>'}
    ${window.AudioContext ? `<h3>Volume</h3>
    ${(['music', 'effects'] as const).map((kind) => `<p><label>${kind === 'music' ? 'Music' : 'Sound effects'} <input type="range" id="volume-${kind}" min="0" max="100" step="5" value="${audioVolume(kind)}"></label></p>`).join('')}
    <p class="pp-small">Music and effects are on. The buttons at the top of any game switch them off and back on.</p>` : ''}
    <h3>Touch &amp; full screen</h3>
    <p class="pp-small">Tap the four corners icon in any game. Tap again to exit. If the browser keeps its bars, open the hosted site in Safari on iPhone and choose Share → Add to Home Screen → Open as Web App, then launch from the new icon. On Android, choose Install app or Add to Home screen. Rotate for a wider arcade view.</p>
    <h3>Saved games</h3><p class="pp-small">${writable && !unreadable ? 'Progress saves automatically in this browser.' : 'Playing in memory only. Export before leaving.'} ${HARBOR_REVIEW ? 'Review backups are separate from the full library. Export before moving this file.' : 'A backup includes hidden hands and fleets and your selected mode. Keep it private.'}</p>
    <div class="pp-row"><button class="pp-button" id="backup">Export backup</button><button class="pp-button" id="restore">Import backup</button><input id="pick" type="file" accept="application/json,.json" hidden></div>
    ${raw === null ? '' : '<p class="pp-small">Keep a private copy of the original damaged data before replacing your library.</p><button class="pp-button" id="original">Save original data</button>'}
    ${earlier === null ? '' : '<button class="pp-button" id="earlier">Save earlier original</button>'}
    ${old === null ? '' : '<p class="pp-small">Trouble since the last update? Save this copy, then import it. Anything played since the update is lost.</p><button class="pp-button" id="old">Save games from before the update</button>'}
    <div><button class="pp-text" id="fresh">Start fresh</button></div>
    ${hosted ? `<h3>Privacy</h3><p><label class="pp-switch"><input type="checkbox" id="counts"${usage.choice().on ? ' checked' : ''}> Share anonymous play counts and time played</label></p>
    <p class="pp-small">Tells us how many devices play, which games are started and for how long. No name or account; play time goes with a random number that changes daily.</p>` : ''}
    <p id="feedback" role="status"></p><div class="pp-row"><button class="pp-text" id="about">About & privacy</button><button class="pp-text" id="report" data-report>Report a bug or idea</button></div>`,
  );
  if (window.AudioContext) {
    for (const kind of ['music', 'effects'] as const) {
      const slider = el<HTMLInputElement>('volume-' + kind);
      slider.oninput = () => setVolume(kind, slider.valueAsNumber);
      // A sample on release, so the new level can be heard.
      if (kind === 'effects') slider.onchange = () => tableSound('four', null);
    }
  }
  if (hosted) {
    const share = el<HTMLInputElement>('counts');
    share.onchange = () => {
      usage.choose(share.checked);
      if (!share.checked) played.clear();
    };
  }
  if (raw !== null) el('original').onclick = () => download(raw, 'original-saves.json', 'application/json');
  if (earlier !== null) el('earlier').onclick = () => download(earlier, 'earlier-saves.json', 'application/json');
  if (old !== null) el('old').onclick = () => download(old, 'pip-and-pine-before-update.json', 'application/json');
  el('fresh').onclick = () => confirmAction(
    'Start fresh?',
    'Delete all games, personal bests and recovery data in this library on this device? Export a backup first if you want to keep them. This cannot be undone.',
    'Start fresh',
    () => replaceLibrary(empty()),
  );
  el('backup').onclick = () => {
    let copy = portable(book, HARBOR_REVIEW);
    if (!copy && prior !== null) {
      try { copy = portable(recover(prior, games).book, HARBOR_REVIEW); } catch { /* Never export an invalid backup. */ }
      if (copy) el('feedback').textContent = 'Library too large. Exported the last saved positions, not your latest moves.';
    }
    if (!copy) {
      el('feedback').textContent = 'Library exceeds the backup limit. No backup was exported.';
      return;
    }
    download(copy.backup, HARBOR_REVIEW ? 'harbor-review.json' : 'pip-and-pine.json', 'application/json');
    noteBackup(localStorage);
    document.querySelector('.pp-remind')?.remove();
  };
  el('restore').onclick = () => el('pick').click();
  el<HTMLInputElement>('pick').onchange = async (e) => {
    const pick = e.target as HTMLInputElement,
      f = pick.files?.[0];
    pick.value = '';
    if (!f) return;
    try {
      if (f.size > MAX_BYTES) throw Error();
      const text = await f.text();
      const next = decode(HARBOR_REVIEW ? JSON.stringify(JSON.parse(text)?.harborReview) : text, games);
      if (!pick.isConnected || !modal.open) return;
      confirmAction(
        'Replace your library?',
        `This replaces your ${HARBOR_REVIEW ? 'Harbor review matches and records' : 'current games, personal bests and selected mode'} with the backup (${Object.keys(next.slots).length} saved ${Object.keys(next.slots).length === 1 ? 'table' : 'tables'}).${raw === null ? '' : ' This also removes any damaged originals.'}`,
        'Import',
        () => replaceLibrary(next),
      );
    } catch {
      if (pick.isConnected) el('feedback').textContent = 'Invalid or unsupported backup. No games changed.';
    }
  };
  if (!file)
    el('download').onclick = async () => {
      try {
        const response = await fetch('./index.html');
        if (!response.ok) throw Error();
        download(await response.text(), 'Pip-and-Pine.html', 'text/html');
      } catch {
        if (modal.open && document.getElementById('feedback'))
          el('feedback').textContent = 'Could not save this copy. Reconnect and try again.';
      }
    };
  el('about').onclick = about;
}
function about() {
  dialog('About Pip & Pine', aboutHtml({ version: VERSION, canReport: !!reporter?.canUpload, canCount: hosted, harbor: HARBOR_REVIEW }));
}
// The form covers the page but is not a <dialog>, so a paused game would still hear its
// keys: a P typed in a note would start the game again.
let form: { root?: Element } | null = null;
document.addEventListener('keydown', (e) => { if (form?.root?.isConnected) e.stopImmediatePropagation(); });
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('[data-report]')) void report(); });
async function report() {
  if (reporter?.canUpload) {
    dismiss();
    try {
      form = await reporter.open();
      if (form) return;
    } catch { /* Keep the manual route available if the reporter cannot open. */ }
  }
  dialog(
    'Report a bug or idea',
    `<p class="pp-small">${REPORT_SITE ? 'Copy your description, then open the game site below. Choose Bug or idea at the top and paste your text. No account or email required.' : 'This source build cannot send reports. Copy your description to share with the person who provided this build.'} Do not include saves or personal details.</p><textarea id="report-text" aria-label="Report text" rows="6"></textarea><button class="pp-button pp-primary" id="copy">Copy report text</button>`,
  );
  const box = el<HTMLTextAreaElement>('report-text');
  if (REPORT_SITE) {
    const address = document.createElement('a');
    address.href = REPORT_SITE;
    address.target = '_blank';
    address.rel = 'noopener noreferrer';
    address.textContent = REPORT_SITE;
    address.style.overflowWrap = 'anywhere';
    box.before(address);
  }
  box.value = `Pip & Pine ${VERSION}\n${navigator.platform}\n\n`;
  box.focus();
  el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(box.value);
      el('copy').textContent = 'Copied';
    } catch {
      box.select();
      el('copy').textContent = 'Select Copy on your device';
    }
  };
}
// Say what broke and what to do, instead of a button that silently stops working.
window.addEventListener('error', (event) => {
  if (!event.error) return;
  warn(`Something went wrong (${String(event.message).slice(0, 160)}). Reload the page. If it happens again, choose Bug or idea on the games page and include this message.`);
});
// The backup reminder and the terms sit under the shelf.
function shelfFooter(wrap: HTMLElement) {
  if (HARBOR_REVIEW) return;
  if (writable && !unreadable && reminderDue(localStorage, Object.keys(book.slots).length > 0)) {
    const note = document.createElement('div');
    note.className = 'pp-remind';
    note.innerHTML = '<p>Your games are saved only on this device. A backup keeps them safe.</p><button class="pp-button" id="remind-backup">Back up</button> <button class="pp-text" id="remind-later">Later</button>';
    wrap.append(note);
    el('remind-backup').onclick = settings;
    el('remind-later').onclick = () => {
      noteBackup(localStorage);
      note.remove();
    };
  }
  const terms = document.createElement('p');
  terms.className = 'pp-terms';
  terms.innerHTML = 'Provided “as is”. By playing you accept the terms. <button class="pp-text" id="terms">About, privacy &amp; terms</button>';
  wrap.append(terms);
  el('terms').onclick = about;
}
if (location.hash === '#table') history.replaceState(null, '', location.pathname + location.search);
home();
usage.visit();
void played.send();
if (!file && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then(() => navigator.serviceWorker.ready)
    .then(async (reg) => {
      if (reg.scope !== new URL('./', location.href).href) return;
      offline = true;
      if (
        !current &&
        !modal.open &&
        !document.activeElement?.matches('input,button') &&
        !document.querySelector('.ps-offline')
      )
        home();
    })
    .catch(() => { if (notice.hidden) warn('Offline reload unavailable. Save an offline copy from your library.'); });
}
