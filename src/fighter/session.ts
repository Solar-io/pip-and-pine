// Picking a fighter, the fight and its score line, and the cards between.
import type { Session } from '../contract';
import { mountHost } from '../side/host';
import { arcadeSound, audioSettings, playMusic } from '../sound';
import { createBrain, think, type Brain } from './ai';
import { LOOKS, ROSTER, STAGE_NAMES, STAGE_W, type FighterArt, type FighterId, type StageId } from './contract';
import { fightReader } from './input';
import { caption, health, pill, plate, power, RIM, round } from './gauges';
import { apart as mark } from './show';
import { APART, createMatch, effects, HP, METER, NEEDED, poseOf, RING, SHOW, step, type Match, type Pad } from './sim';
import { begin, carryOn, challenge, decide, ground, rival, setEasy, settle, FIGHTS, type ThunderbellState } from './state';
import { touchOnly } from '../touch';

type Choice = [label: string, run: () => void, primary?: boolean];
const arenas: StageId[] = ['terrace', 'harbor', 'orchard', 'forge', 'frozen', 'belltower'];
// How far in from each side the thumb controls reach on a short screen.
const PAD = 152,
  BUTTONS = 154;
const SERIF = 'Georgia, serif';

export function mountThunderbell(root: HTMLElement, saved: ThunderbellState, save: (state: ThunderbellState, finished: boolean) => void, art: FighterArt): Session {
  const state = structuredClone(saved);
  const together = state.mode === 'together';
  const persist = () => save(structuredClone(state), false);
  const sfx = arcadeSound('thunderbell');
  let match: Match | undefined;
  let brain: Brain | undefined;
  let cover: HTMLElement | undefined;
  let kind = ''; // which cover is up
  let camera: number | undefined; // world x at the middle of the screen
  let trail: [number, number] = [HP, HP]; // the pale bar that follows real health down
  let shown: [number, number] = [0, 0]; // the power meter, a little behind the real one
  let since: [number, number] = [0, 0]; // when each meter filled, in seconds of paint time
  const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let first: FighterId | undefined; // Player 1's pick, waiting for Player 2's
  let decided = false;
  let finish: HTMLButtonElement | undefined; // the on-screen finisher prompt
  let asked = false; // it has been pressed

  const host = mountHost<[Pad, Pad]>(
    root,
    'Thunderbell',
    { step: tick, paint, halt: () => (kind === 'pause' ? resume() : kind ? undefined : pause()) },
    fightReader({ two: () => together, face: () => match?.bodies[0].face ?? 1 }),
  );
  const { side, hud, layer } = host;
  side.dataset.game = 'thunderbell';
  side.dataset.running = 'false';
  side.dataset.super = 'false';
  side.dataset.players = together ? '2' : '1';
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
  const menu = button('side-pause', 'Ⅱ', () => (kind ? undefined : pause()));
  menu.setAttribute('aria-label', 'Pause');
  menu.hidden = true;
  // What the canvas shows, for anyone who cannot see it.
  const status = make('span', 'tb-status');
  status.setAttribute('role', 'status');
  hud.append(status, menu);

  // ---- Cards ----
  function panel(name: string, heading: string, lines: string[], choices: Choice[], small = '', extra?: HTMLElement) {
    close();
    kind = name;
    cover = make('div', 'side-cover');
    cover.setAttribute('role', 'group');
    cover.setAttribute('aria-label', heading);
    cover.dataset.kind = name;
    cover.append(make('h2', 'side-title', heading));
    for (const line of lines) cover.append(make('p', '', line));
    if (extra) cover.append(extra);
    if (small) cover.append(make('small', '', small));
    const list = make('div', 'side-menu');
    for (const [label, run, primary] of choices) list.append(button(primary ? 'side-primary' : '', label, run));
    cover.append(list);
    layer.append(cover);
    (cover.querySelector<HTMLButtonElement>('.side-primary') ?? cover.querySelector('button'))?.focus?.({ preventScroll: true });
  }
  function close() {
    cover?.remove();
    cover = undefined;
    kind = '';
  }
  function face(id: FighterId, size: number, alt = false) {
    const canvas = make('canvas', 'tb-face');
    canvas.width = canvas.height = size * 2;
    canvas.style.width = canvas.style.height = `${size}px`;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      art.portrait(ctx, id, size, alt);
    }
    return canvas;
  }
  const specials = (id: FighterId) => `${LOOKS[id].specials.join(', ')}`;
  // A fighter's own moves, each beside how it is asked for.
  function moveList(id: FighterId, seat: 0 | 1) {
    const keys = together ? [['R', 'T', 'Y', 'B'], ['I', 'O', 'J', 'M']][seat] : ['U', 'O', ';', 'M'];
    const ways = touchOnly() ? ['Special', 'Swipe up', 'Swipe down', 'SUPER!'] : keys;
    const names = [...LOOKS[id].specials, LOOKS[id].super];
    const list = make('dl', 'tb-moves');
    list.setAttribute('aria-label', `${LOOKS[id].name}'s moves`);
    for (const [i, name] of names.entries()) list.append(make('dt', '', ways[i]), make('dd', '', i === 3 ? `${name} (full meter)` : name));
    list.append(make('dt', '', 'Finisher'), make('dd', '', LOOKS[id].finisher));
    return list;
  }
  // Normal or Easy, for one player. Changing it takes hold from the next fight.
  function level(again: () => void) {
    const row = make('div', 'tb-level');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'How hard');
    for (const [label, note, easy] of [['Normal', 'A real contest', false], ['Easy', 'For little ones', true]] as const) {
      const choice = button('', '', () => {
        setEasy(state, easy);
        persist();
        again();
      });
      choice.dataset.easy = String(easy);
      choice.setAttribute('aria-pressed', String(!!state.easy === easy));
      choice.append(make('strong', '', label), make('span', '', note));
      row.append(choice);
    }
    return row;
  }
  const stack = (...parts: HTMLElement[]) => {
    const box = make('div', 'tb-stack');
    box.append(...parts);
    return box;
  };
  function grid(pick: (id: FighterId) => void) {
    const list = make('div', 'tb-grid');
    for (const id of ROSTER) {
      const card = button('tb-card', '', () => pick(id));
      card.dataset.fighter = id;
      card.setAttribute('aria-label', `${LOOKS[id].name}, ${LOOKS[id].title}. Specials: ${specials(id)}.`);
      card.style.setProperty('--main', LOOKS[id].main);
      card.append(face(id, 58), make('strong', '', LOOKS[id].name), make('span', '', LOOKS[id].title));
      list.append(card);
    }
    return list;
  }
  function versusLine(a: FighterId, b: FighterId) {
    const row = make('div', 'tb-versus');
    for (const [i, id] of [a, b].entries()) {
      const figure = make('figure', '');
      figure.append(face(id, 84, i === 1 && a === b), make('figcaption', '', LOOKS[id].name));
      row.append(figure);
      if (!i) row.append(make('b', '', 'vs'));
    }
    return row;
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
  // Only once there is a climb or a match to drop.
  const fresh = (): Choice[] => (state.run || state.versus ? [['New game', shell('new')]] : []);
  const leave = (): Choice[] => [...fresh(), ['How to play', shell('how')], ['All games', shell('library')]];
  const extras = (): Choice[] => [...fresh(), ['How to play', shell('how')], soundChoice('sound'), soundChoice('music'), ['Full screen', shell('fullscreen')], ['All games', shell('library')]];

  function unprompt() {
    finish?.remove();
    finish = undefined;
    side.dataset.finish = 'false';
    asked = false;
  }
  function idle() {
    unprompt();
    side.dataset.super = 'false';
    match = undefined;
    brain = undefined;
    camera = undefined;
    menu.hidden = true;
    host.run(false);
    sfx({ live: false, cues: [] });
    playMusic('thunderbell');
  }

  function select() {
    if (together) return pickFor(0);
    idle();
    // A climb under way is kept until another fighter is actually picked.
    const climb = state.run;
    persist();
    status.textContent = 'Pick your fighter';
    panel(
      'select',
      'Thunderbell',
      ['Six bouts at the bell festival, then the Bellwarden. Pick your fighter.'],
      climb ? [[`Back to fight ${climb.rung + 1}`, ladder, true], ...leave()] : leave(),
      state.best ? `Best climb: ${state.best} of ${FIGHTS} fights won.${state.clean ? ' The High Bell has rung for you.' : ''}` : '',
      stack(
        level(select),
        grid((id) => {
          if (state.run?.fighter !== id) begin(state, id, Math.random);
          persist();
          ladder();
        }),
      ),
    );
  }
  function pickFor(seat: 0 | 1) {
    idle();
    if (!seat) first = undefined;
    const lines = seat ? [`Player 1 has ${LOOKS[first!].name}. Arrows move; K punch, L kick, ; block.`] : ['Player 1 picks first. W A S D move; F punch, G kick, H block.'];
    if (touchOnly()) lines.unshift('Two players need a keyboard. There are no two-player touch controls.');
    status.textContent = `Player ${seat + 1}, pick your fighter`;
    panel(
      'select',
      `Player ${seat + 1}, pick`,
      lines,
      seat ? [['Back', () => pickFor(0)], ...leave()] : leave(),
      '',
      grid((id) => {
        if (!seat) {
          first = id;
          return pickFor(1);
        }
        challenge(state, [first!, id]);
        persist();
        meet();
      }),
    );
  }
  function ladder() {
    idle();
    const run = state.run!;
    if (run.lost) return lost();
    const foe = rival(run);
    const stage = ground(run.rung);
    const score = run.rounds[0] || run.rounds[1] ? ` · rounds ${run.rounds[0]}–${run.rounds[1]}` : '';
    status.textContent = `Fight ${run.rung + 1} of ${FIGHTS}`;
    panel(
      'ladder',
      `Fight ${run.rung + 1} of ${FIGHTS}`,
      [`${STAGE_NAMES[stage]}${score}`, `${LOOKS[foe].name}: ${LOOKS[foe].title.toLowerCase().replace(/^./, (c) => c.toUpperCase())}.`],
      [['Fight', () => fight([run.fighter, foe]), true], ['Change fighter', select], ...leave()],
      `Yours: ${specials(run.fighter)}, and ${LOOKS[run.fighter].super} on a full meter.`,
      stack(versusLine(run.fighter, foe), level(ladder)),
    );
  }
  function meet() {
    idle();
    const v = state.versus!;
    const [a, b] = v.picks;
    status.textContent = `${LOOKS[a].name} against ${LOOKS[b].name}`;
    panel(
      'ladder',
      'Ready?',
      [`Matches won: Player 1 ${v.matches[0]} · Player 2 ${v.matches[1]}`],
      [['Fight', () => fight(v.picks), true], ['Change fighters', () => pickFor(0)], ...leave()],
      'Player 1: F G H, R T Y for specials, B super, V throws. Player 2: K L ;, I O J for specials, M super, U throws.',
      versusLine(a, b),
    );
  }

  let arena: StageId = 'terrace';
  function fight(pairing: [FighterId, FighterId]) {
    close();
    unprompt();
    const run = state.run,
      v = state.versus;
    const seed = Math.floor(Math.random() * 0xffffffff);
    if (together) {
      match = createMatch(pairing, { seed, humans: [true, true], wins: v!.rounds });
      arena = arenas[(v!.matches[0] + v!.matches[1]) % arenas.length];
      brain = undefined;
    } else {
      match = createMatch(pairing, { seed, humans: [true, false], wins: run!.rounds, easy: state.easy });
      arena = ground(run!.rung);
      brain = createBrain(1, run!.rung, seed, state.easy);
      // Any fight taken on Easy, finished or not, leaves the climb without its medal.
      if (state.easy) {
        run!.eased = true;
        persist();
      }
    }
    trail = [HP, HP];
    shown = [0, 0];
    decided = false;
    camera = undefined;
    menu.hidden = false;
    status.textContent = `${LOOKS[match.bodies[0].id].name} against ${LOOKS[match.bodies[1].id].name}. Fight.`;
    playMusic('thunderbell');
    host.run(true);
  }

  function lost() {
    const run = state.run!;
    unprompt();
    host.run(false);
    playMusic(null);
    status.textContent = `${LOOKS[rival(run)].name} wins`;
    panel(
      'over',
      `${LOOKS[rival(run)].name} wins`,
      [`You reached fight ${run.rung + 1} of ${FIGHTS}. Continue to meet them again.`],
      [
        [
          'Continue',
          () => {
            carryOn(state);
            persist();
            ladder();
          },
          true,
        ],
        ['Change fighter', select],
        ['All games', shell('library')],
      ],
      state.easy ? '' : 'Too tough? Easy is there for the asking.',
      level(lost),
    );
  }
  // The match is over and the bell has had its say.
  function after() {
    const winner = match!.winner!;
    const name = LOOKS[match!.bodies[winner].id].name;
    const champion = match!.bodies[winner].id;
    unprompt();
    side.dataset.super = 'false';
    host.run(false);
    menu.hidden = true;
    status.textContent = `${name} wins`;
    if (together) {
      const v = state.versus!;
      panel(
        'clear',
        `Player ${winner + 1} wins`,
        [`${name} takes it. Matches won: ${v.matches[0]} – ${v.matches[1]}`],
        [['Rematch', () => fight(v.picks), true], ['Change fighters', () => pickFor(0)], ...leave()],
        '',
        face(champion, 96),
      );
    } else if (winner === 1) lost();
    else if (!state.run)
      panel(
        'finale',
        'The High Bell rings',
        [`${name} stands beneath it, and the whole mountain hears.`],
        [['Choose a fighter', select, true], ['All games', shell('library')]],
        state.clean ? 'Climbed on Normal without a single Continue.' : 'Now try it on Normal without a Continue.',
        face(champion, 96),
      );
    else panel('clear', `${name} wins`, [`${FIGHTS - state.run.rung} to go.`], [['Next fight', ladder, true], ['All games', shell('library')]], '', face(champion, 96));
  }

  function pause() {
    if (finish) finish.hidden = true;
    host.run(false);
    playMusic(null);
    persist();
    const back: Choice = ['Resume', resume, true];
    const shown = (match?.bodies.map((b) => b.id) ?? []).slice(0, together ? 2 : 1);
    const who = (id: FighterId, i: number) => {
      const row = make('div', 'tb-who');
      row.append(face(id, 44, i === 1 && shown[0] === id), make('strong', '', LOOKS[id].name));
      if (together) row.append(make('span', '', `Player ${i + 1}`));
      return row;
    };
    panel('pause', 'Paused', [], match ? [back, [together ? 'Change fighters' : 'Change fighter', together ? () => pickFor(0) : select], ...extras()] : [back, ...extras()], '', shown.length ? stack(...shown.flatMap((id, i) => [who(id, i), moveList(id, i as 0 | 1)])) : undefined);
  }
  function resume() {
    close();
    if (finish) finish.hidden = false;
    playMusic('thunderbell');
    if (match) host.run(true);
  }

  // ---- The fight ----
  function tick(pads: [Pad, Pad]) {
    const m = match;
    if (!m) return;
    const mine: [Pad, Pad] = [pads[0], brain ? think(m, brain) : pads[1]];
    if (asked && m.phase === 'finish' && m.winner !== null) mine[m.winner] = { ...mine[m.winner], punch: true };
    step(m, mine);
    sfx(m);
    side.dataset.super = String(!together && m.phase === 'fight' && m.bodies[0].meter >= METER);
    prompt(m);
    // The thumb controls stay away until the finisher has had its turn.
    side.dataset.finish = String(!!finish || (m.rang && m.phase === 'bell'));
    const run = state.run;
    const v = state.versus;
    if (m.winner !== null && !decided) {
      // Scored the moment it is settled, so leaving during the bell changes nothing.
      decided = true;
      if (together) decide(state, m.winner);
      else settle(state, m.winner === 0);
      persist();
    } else if (m.phase === 'intro' && m.t === 1 && m.round > 1) {
      const rounds: [number, number] = [m.wins[0], m.wins[1]];
      if (together && v) v.rounds = rounds;
      else if (run) run.rounds = rounds;
      trail = [HP, HP];
      persist();
    }
    if (m.phase === 'done') return after();
  }

  // A big button for the finisher, up only while the winner may ask for it.
  function prompt(m: Match) {
    if (m.phase !== 'finish' || m.winner === null || !m.humans[m.winner]) return unprompt();
    if (finish) return;
    const who = LOOKS[m.bodies[m.winner].id];
    // Down on the finger going down, so a thumb resting elsewhere cannot swallow it.
    finish = button('tb-finish', '', () => (asked = true));
    finish.addEventListener('pointerdown', () => (asked = true));
    finish.dataset.fighter = m.bodies[m.winner].id;
    finish.style.setProperty('--main', who.main);
    finish.style.setProperty('--time', `${RING / 60}s`);
    const picture = make('canvas', '');
    picture.width = picture.height = 176;
    picture.setAttribute('aria-hidden', 'true');
    const ctx = picture.getContext('2d');
    if (ctx) art.emblem(ctx, m.bodies[m.winner].id, 176);
    const words = make('span', '');
    words.append(make('small', '', together ? `Player ${m.winner + 1}, finish it!` : 'Finish it!'), make('strong', '', who.finisher));
    finish.append(picture, words);
    layer.append(finish);
    // The one button is all there is to do: the thumb controls step aside.
    side.dataset.finish = 'true';
    status.textContent = `Finish it: ${who.finisher}. Press the button, or punch.`;
  }

  // ---- The picture ----
  // The notch and rounded corners, read back from the score line's own padding.
  function insets(): [number, number] {
    if (typeof getComputedStyle !== 'function') return [0, 0];
    const css = getComputedStyle(hud);
    const inset = (v: string) => Math.max(0, (parseFloat(v) || 10) - 10);
    return [inset(css.paddingLeft), inset(css.paddingRight)];
  }
  // Where the two are drawn. For a finisher the winner hops to their mark beside the loser,
  // who stays put; the rules never hear of it. `k` is how far along that is.
  function places(m: Match) {
    const spots = m.bodies.map(({ id, x, y, face }) => ({ id, x, y, face }));
    if (!m.rang || m.winner === null) return { spots, k: 0 };
    const me = spots[m.winner],
      foe = spots[1 - m.winner];
    const way = foe.x === me.x ? me.face : foe.x > me.x ? 1 : -1;
    const hop = m.phase === 'done' ? 1 : Math.min(1, m.t / 22),
      k = hop * hop * (3 - 2 * hop),
      far = foe.x - way * mark(me.id, foe.id) - me.x;
    me.x += far * k;
    me.y = me.y * (1 - k) + Math.sin(hop * Math.PI) * Math.min(26, Math.abs(far) * 0.3);
    foe.y *= 1 - k;
    me.face = way;
    foe.face = -way as 1 | -1;
    return { spots, k };
  }
  function paint(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const m = match;
    const portrait = h > w;
    const narrow = portrait ? 340 : Math.max(430, (300 * w) / h);
    const { spots: bodies, k: close } = m ? places(m) : { spots: undefined, k: 0 };
    const apart = bodies ? Math.abs(bodies[0].x - bodies[1].x) : 200;
    const thumbs = !together && !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    // On its side, the walk pad and the buttons each own a strip the fighters keep out of.
    const lane = thumbs && !portrait && bodies;
    const [safeLeft, safeRight] = insets();
    const left = lane ? (PAD + safeLeft) * (1 - close) : 0,
      right = lane ? (BUTTONS + safeRight) * (1 - close) : 0;
    const half = bodies?.map((b) => LOOKS[b.id].width * 0.8 + 18) ?? [0, 0];
    let view = Math.min(Math.max(narrow, APART + 180), Math.max(narrow, apart + 180));
    if (lane) view = Math.max(view, ((apart + half[0] + half[1]) * w) / (w - left - right));
    if (bodies && close) {
      // In close, with headroom for a stack of pancakes.
      const snug = Math.max(290, apart + (LOOKS[bodies[0].id].width + LOOKS[bodies[1].id].width) / 2 + 112);
      view += ((portrait ? snug : Math.max(snug, (262 * w) / h)) - view) * close;
    }
    const scale = w / view,
      tallView = h / scale;
    // Upright, the floor sits well above the thumbs; on its side, near the bottom.
    const floor = portrait ? Math.min(tallView * 0.64, thumbs ? tallView - 280 / scale : tallView) : tallView - Math.max(44, tallView * 0.15);
    let middle = bodies ? (bodies[0].x + bodies[1].x) / 2 : STAGE_W / 2;
    middle = view < STAGE_W ? Math.min(STAGE_W - view / 2 + 36, Math.max(view / 2 - 36, middle)) : STAGE_W / 2;
    camera = camera === undefined ? middle : camera + (middle - camera) * 0.16;
    if (lane) {
      // Even at the far ends of the stage: the scenery carries on past them.
      const low = Math.max(...bodies.map((b, i) => b.x + half[i])) + right / scale - view / 2,
        high = Math.min(...bodies.map((b, i) => b.x - half[i])) - left / scale + view / 2;
      camera = Math.min(high, Math.max(low, camera));
    }
    const shake = m && m.stop > 4 && m.phase === 'fight' ? ((m.stop % 2) * 2 - 1) * 2.5 : 0;
    const scene = { x: camera - view / 2 + shake, w: view, h: tallView, floor, t, cheer: m?.cheer ?? 0 };
    ctx.save();
    ctx.scale(scale, scale);
    art.stage(ctx, m ? arena : arenas[state.run ? state.run.rung % arenas.length : 0], scene);
    if (m) {
      const draw = (raw: ReturnType<typeof effects>[number]) => {
        // The great bell hangs in the middle of the screen, wherever the bout ended.
        const fx =
          raw.kind === 'bell'
            ? { ...raw, x: camera!, y: Math.min(floor * 0.62, floor - 118), ...(tallView < 300 && { w: raw.w * 0.86, h: raw.h * 0.86 }) }
            : raw.kind === 'finisher'
              ? { ...raw, x: bodies![1 - m.winner!].x, from: bodies![m.winner!].x, face: bodies![m.winner!].face }
              : raw;
        ctx.save();
        ctx.translate(fx.x - scene.x, floor - fx.y);
        art.fx(ctx, fx);
        ctx.restore();
      };
      // Whatever lies on the floor or hangs from the sky goes in behind the two of them.
      const all = effects(m).filter((fx) => !close || fx.kind !== 'dust'), // nobody has a fall in a finisher
        behind = (kind: string) => kind === 'bell' || kind === 'honey';
      for (const fx of all) if (behind(fx.kind)) draw(fx);
      const attacking = m.bodies[0].act === 'attack' || m.bodies[0].act === 'throwing' ? 0 : 1;
      // The one striking is drawn last, in front.
      for (const seat of [1 - attacking, attacking] as (0 | 1)[]) {
        const b = m.bodies[seat];
        const { pose, p } = poseOf(m, seat);
        const at = bodies![seat];
        ctx.save();
        ctx.translate(at.x - scene.x, floor - at.y);
        // Gone into the smoke for a moment.
        if (pose === 'special2' && b.id === 'yew' && b.f > 6 && b.f < 20) ctx.globalAlpha = 0.18;
        art.fighter(ctx, { id: b.id, pose, p, t: t + seat * 1.7, face: at.face, y: at.y, flash: b.flash > 5, full: m.phase === 'fight' && b.meter >= METER, alt: seat === 1 && m.bodies[0].id === b.id, ...(pose === 'finished' && { by: m.bodies[1 - seat].id }) });
        ctx.restore();
      }
      for (const fx of all) if (!behind(fx.kind)) draw(fx);
    }
    ctx.restore();
    if (m) {
      const big = roomy(w, h) ? 1.4 : 1;
      ctx.save();
      ctx.scale(big, big);
      score(ctx, m, w / big, h / big, t, big);
      ctx.restore();
      announce(ctx, m, w, h);
    }
  }

  // A tablet has the space to read the score from across a table.
  const roomy = (w: number, h: number) => w >= 900 && h >= 700;
  // In a screen `big` times smaller than it is; w and h have been shrunk to suit.
  function score(ctx: CanvasRenderingContext2D, m: Match, w: number, h: number, t: number, big: number) {
    // The pause button sits under the clock; its row's padding carries the safe area.
    const pad = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(hud).paddingTop) || 56 : 56;
    const top = Math.max(8, pad / big - 50);
    const edge = Math.max(w > h ? 18 : 8, ...insets().map((v) => v / big));
    const size = w < 520 ? 38 : 50;
    const clock = w < 520 ? 46 : 70;
    const long = Math.min(380, (w - edge * 2 - clock) / 2 - size - 17);
    const names = w < 520 ? 13 : 16;
    ctx.save();
    ctx.textBaseline = 'middle';
    for (const seat of [0, 1] as const) {
      const b = m.bodies[seat];
      const look = LOOKS[b.id];
      const x = seat ? w - edge - size : edge;
      const full = b.meter >= METER,
        way = seat ? -1 : 1,
        from = seat ? x - 11 : x + size + 11;
      ctx.fillStyle = RIM;
      ctx.beginPath();
      ctx.roundRect(x - 3, top - 3, size + 6, size + 6, 10);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, top, size, size, 7);
      ctx.clip();
      ctx.translate(x, top);
      art.portrait(ctx, b.id, size, seat === 1 && m.bodies[0].id === b.id);
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.strokeStyle = full ? '#ffd05c' : '#fff3d6';
      ctx.beginPath();
      ctx.roundRect(x, top, size, size, 7);
      ctx.stroke();
      // The pale part drains after the blow, so its size can be seen.
      trail[seat] = Math.max(b.hp, trail[seat] - 0.45);
      health(ctx, { from, way, y: top + 2, long, high: 14 }, b.hp / HP, trail[seat] / HP);
      ctx.textAlign = seat ? 'right' : 'left';
      ctx.font = `700 ${names}px ${SERIF}`;
      const room = long - NEEDED * 17 - 6,
        name = ctx.measureText(look.name).width > room ? look.name.replace('The ', '') : look.name;
      outlined(ctx, together ? `${name} · P${seat + 1}` : name, from, top + 30, '#fff3d6', room);
      for (let i = 0; i < NEEDED; i++) round(ctx, from + way * (long - 6 - i * 17), top + 30, i < m.wins[seat]);
      // The power meter, under the name, growing from the portrait's side.
      const real = Math.min(1, b.meter / METER),
        high = w < 520 ? 9 : 11;
      shown[seat] += (real - shown[seat]) * (real < shown[seat] ? 0.2 : 0.09);
      if (!full) since[seat] = t;
      power(ctx, { from, way, y: top + 42, long: long * (w < 520 ? 0.6 : 0.66), high }, real, full ? 1 : shown[seat], t - since[seat], t, still);
      if (full && m.phase === 'fight') plate(ctx, 'SUPER!', from - way * 3, top + 42 + high + 18, way, w < 520 ? 13 : 15, still ? 0 : t);
      if (m.combo.seat === seat && m.combo.count > 1 && m.combo.age < 70) {
        ctx.font = `800 ${w < 520 ? 22 : 28}px ${SERIF}`;
        ctx.fillStyle = '#ffd05c';
        outlined(ctx, `${m.combo.count} hits`, seat ? w - edge : edge, top + size + (full ? 60 : 46), '#ffd05c');
      }
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f3a34';
    ctx.beginPath();
    ctx.arc(w / 2, top + size / 2, Math.min(clock, size) / 2, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = RIM;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d99a34';
    ctx.stroke();
    ctx.fill();
    ctx.font = `800 ${w < 520 ? 19 : 28}px ${SERIF}`;
    ctx.fillStyle = m.clock < 600 ? '#ff8a70' : '#fff3d6';
    ctx.fillText(String(Math.ceil(m.clock / 60)), w / 2, top + size / 2 + 1);
    ctx.restore();
  }
  function outlined(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, ink = '#fff3d6', most?: number) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3b1c26';
    ctx.strokeText(text, x, y, most);
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y, most);
  }
  function announce(ctx: CanvasRenderingContext2D, m: Match, w: number, h: number) {
    let big = '',
      small = '';
    const taker = m.taker === null ? '' : LOOKS[m.bodies[m.taker].id].name;
    const rung = m.rang && (m.phase === 'bell' || m.phase === 'done'),
      low = h < 460;
    if (m.phase === 'intro') big = m.t < 60 ? (m.wins[0] === 1 && m.wins[1] === 1 ? 'Final round' : `Round ${m.round}`) : 'Fight!';
    else if (m.phase === 'fight' && m.t < 30) big = 'Fight!';
    else if (m.phase === 'over') {
      big = m.bodies.some((b) => b.hp <= 0) ? 'Bonk!' : 'Time!';
      if (m.t > 45) small = taker ? `${taker} takes the round` : 'A draw';
    } else if (m.phase === 'finish') {
      if (m.humans[m.winner!]) {
        big = 'Finish it!';
        small = together || !touchOnly() ? `${taker}: press punch, kick or special` : 'Tap the big button';
      }
    } else if ((m.phase === 'bell' && !(m.rang && m.t < SHOW / 2)) || m.phase === 'done') {
      // The finisher has the screen to itself first.
      big = `${taker} wins!`;
      if (m.rang && !low) small = LOOKS[m.bodies[m.winner!].id].finisher;
    }
    if (!big) return;
    ctx.font = `800 100px ${SERIF}`;
    // As big as fits: some of them have long names.
    const size = Math.min(roomy(w, h) ? 92 : 64, w / 7.2, h / (rung && low ? 10 : 8), (w * 90) / ctx.measureText(big).width);
    // Once the bell is out, the words go beneath the fighters' feet.
    const y = h > w ? h * (rung ? (h < w * 1.5 ? 0.75 : 0.7) : 0.24) : rung ? (low ? h * 0.94 : h - size * 1.3) : Math.max(h * 0.34, 114 + size / 2); // under the pause button
    ctx.textAlign = 'center';
    ctx.font = `800 ${size}px ${SERIF}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = size / 6;
    ctx.strokeStyle = '#3b1c26';
    ctx.strokeText(big, w / 2, y);
    ctx.fillStyle = '#ffd05c';
    ctx.fillText(big, w / 2, y);
    if (small) caption(ctx, small, w / 2, y + size * 0.72, Math.max(15, size / (rung ? 3 : 3.6)), w - 24, rung);
    if (m.phase === 'finish' && m.humans[m.winner!]) {
      // The window, draining.
      const left = 1 - m.t / RING,
        bar = y + size * 1.24;
      pill(ctx, RIM, w / 2 - 88, bar - 3, 176, 13);
      pill(ctx, left > 0.3 ? '#ffd05c' : '#ff8a5c', w / 2 - 85 * left, bar, 170 * left, 7);
    }
  }

  // Come back to where the save left off.
  if (together) state.versus ? meet() : pickFor(0);
  else state.run ? ladder() : select();

  return {
    pause() {
      if (!kind) pause();
      else persist();
    },
    destroy() {
      sfx({ live: false, cues: [] });
      close();
      host.destroy();
    },
  };
}
