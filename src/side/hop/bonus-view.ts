// The visitors' games on screen. Every piece is a real button or a square holding a token
// picture (data-token, painted by the art each frame), so touch, mouse and keys all work.
// How it is laid out is all in side.css, under "bonus".
import type { Token } from '../art';
import { cups, cupsGrade, desk, deskGrade, deskOver, fall, flip, found, fruit, MISSES, orchard, orchardGrade, orchardOver, ROWS, TICK, type GameId } from './bonus';

export function chip(token: Token | '', size: number) {
  const el = document.createElement('canvas');
  el.className = 'side-token';
  el.setAttribute('aria-hidden', 'true');
  el.dataset.token = token;
  el.style.width = el.style.height = `${size}px`;
  // As sharp as the screen, within reason: these are repainted every frame.
  el.width = el.height = size * Math.max(2, Math.min(3, Math.ceil(globalThis.devicePixelRatio || 2)));
  return el;
}

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text = '') => {
  const el = document.createElement(tag);
  el.className = name;
  el.textContent = text;
  return el;
};
const press = (name: string, label: string, run: () => void) => {
  const el = element('button', name);
  el.type = 'button';
  el.setAttribute('aria-label', label);
  el.addEventListener('click', run);
  return el;
};

export interface Table {
  root: HTMLElement;
  key(e: KeyboardEvent): void;
  destroy(): void;
}

export function mountGame(id: GameId, seed: number, finish: (grade: number) => void): Table {
  const root = element('div', `side-bonus side-bonus-${id}`);
  const status = element('p', 'side-bonus-status');
  status.setAttribute('aria-live', 'polite');
  const board = element('div', 'side-board');
  const controls = element('div', 'side-bonus-controls');
  root.append(status, board, controls);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  // Nothing moves while the page is away or the shell has a sheet open over the game.
  const held = () => document.hidden || !!document.querySelector('dialog[open]');
  const later = (run: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (held()) later(run, ms);
      else run();
    }, ms);
    timers.add(timer);
  };
  const done = (grade: number, words: string) => {
    status.textContent = words;
    controls.replaceChildren(press('side-primary side-collect', 'Collect', () => finish(grade)));
    const button = controls.querySelector('button')!;
    button.textContent = 'Collect';
    button.focus({ preventScroll: true });
  };
  const go = (label: string, run: () => void) => {
    const button = press('side-primary side-go', label, () => {
      button.remove();
      run();
    });
    button.textContent = label;
    controls.append(button);
    queueMicrotask(() => button.focus({ preventScroll: true }));
  };
  let key: Table['key'] = () => {};

  if (id === 'cups') {
    const rounds = cups(seed);
    let round = 0,
      right = 0,
      picking = false;
    const at = [0, 1, 2]; // the slot each cup stands in
    const cupsEl = [0, 1, 2].map((i) => {
      const el = press('side-cupper', '', () => choose(i));
      el.append(chip('cup', 88));
      board.append(el);
      return el;
    });
    const show = (i: number, token: Token) => (cupsEl[i].querySelector('canvas')!.dataset.token = token);
    const place = () => cupsEl.forEach((el, i) => {
      el.style.setProperty('--slot', String(at[i]));
      el.setAttribute('aria-label', `Cup ${at[i] + 1}`);
      el.dataset.slot = String(at[i]);
    });
    const cupAt = (slot: number) => at.indexOf(slot);
    const ready = () => {
      picking = false;
      const r = rounds[round];
      [0, 1, 2].forEach((i) => show(i, 'cup'));
      show(cupAt(r.under), 'cup-lifted');
      status.textContent = `Round ${round + 1} of 3. There is the acorn.`;
      go('Shuffle', () => {
        show(cupAt(r.under), 'cup');
        status.textContent = 'Watch…';
        board.style.setProperty('--pace', `${r.pace}ms`);
        r.swaps.forEach(([a, b], n) =>
          later(() => {
            const one = cupAt(a),
              two = cupAt(b);
            at[one] = b;
            at[two] = a;
            place();
          }, 250 + n * r.pace),
        );
        later(() => {
          picking = true;
          status.textContent = 'Which cup?';
        }, 250 + r.swaps.length * r.pace);
      });
    };
    const choose = (i: number) => {
      if (!picking) return;
      picking = false;
      const answer = found(rounds[round]);
      const good = at[i] === answer;
      right += +good;
      show(cupAt(answer), 'cup-lifted');
      status.textContent = good ? 'Yes, there it is.' : 'Not that one.';
      later(() => {
        if (++round < rounds.length) ready();
        else done(cupsGrade(right), `${right} of 3 found.`);
      }, 1100);
    };
    key = (e) => {
      const slot = ['1', '2', '3'].indexOf(e.key);
      if (slot >= 0) choose(cupAt(slot));
    };
    place();
    ready();
  } else if (id === 'stamps') {
    const d = desk(seed);
    const cards = d.cards.map((_, i) => {
      const el = press('side-stamp', `Stamp ${i + 1}`, () => {
        flip(d, i);
        draw();
      });
      el.append(chip('stamp-back', 72));
      board.append(el);
      return el;
    });
    const draw = () => {
      cards.forEach((el, i) => {
        const open = d.solved[i] || d.up.includes(i);
        el.querySelector('canvas')!.dataset.token = open ? `stamp-${d.cards[i]}` : 'stamp-back';
        el.dataset.up = String(open);
        el.dataset.solved = String(d.solved[i]);
        el.setAttribute('aria-label', `Stamp ${i + 1}: ${open ? ['disc', 'square', 'triangle', 'diamond', 'cross', 'star'][d.cards[i]] : 'face down'}`);
      });
      const left = MISSES - d.misses;
      status.textContent = `${d.solved.filter(Boolean).length / 2} of 6 pairs · ${left} wrong tries left`;
      if (deskOver(d) && !controls.childElementCount) done(deskGrade(d), left > 0 ? 'All sorted!' : 'The desk is in a muddle.');
    };
    key = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key];
      if (!step) return;
      e.preventDefault();
      const from = cards.indexOf(document.activeElement as HTMLButtonElement);
      cards[from < 0 ? 0 : (from + step + 12) % 12].focus({ preventScroll: true });
    };
    draw();
  } else {
    const o = orchard(seed);
    const cells = Array.from({ length: ROWS * 3 }, (_, n) => {
      const lane = n % 3,
        row = Math.floor(n / 3);
      // The whole column is the target, so a thumb need not aim at the basket.
      const el = press('side-plot', `Lane ${lane + 1}, row ${row + 1}`, () => move(lane));
      el.tabIndex = row === ROWS - 1 ? 0 : -1;
      el.append(chip('', 44));
      board.append(el);
      return el;
    });
    const draw = () => {
      cells.forEach((el, n) => {
        const lane = n % 3,
          row = Math.floor(n / 3);
        const basket = row === ROWS - 1 && lane === o.lane;
        el.querySelector('canvas')!.dataset.token = basket ? 'basket' : fruit(o, row, lane);
        el.dataset.basket = String(basket);
      });
      status.textContent = `Acorns in the basket: ${o.score}`;
    };
    const move = (lane: number) => {
      o.lane = Math.max(0, Math.min(2, lane));
      draw();
    };
    const tick = () => {
      fall(o);
      draw();
      if (orchardOver(o)) done(orchardGrade(o), `${o.score} ${o.score === 1 ? 'acorn' : 'acorns'}. ${o.score >= 10 ? 'Well caught!' : 'Ten wins a prize.'}`);
      else later(tick, TICK);
    };
    key = (e) => {
      const lane = e.key === 'ArrowLeft' ? o.lane - 1 : e.key === 'ArrowRight' ? o.lane + 1 : ['1', '2', '3'].indexOf(e.key);
      if (lane < 0 && !e.key.startsWith('Arrow')) return;
      e.preventDefault();
      move(lane);
    };
    draw();
    go('Shake the tree', () => later(tick, TICK));
  }

  return {
    root,
    key,
    destroy() {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      root.remove();
    },
  };
}
