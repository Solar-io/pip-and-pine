import type { Game } from './contract';

// The book still stores one slot per title and mode. Never reinterpret a live
// move log under different rules. A restart always goes through the new game.
export function familiar(second: Game, original: Game, third?: Game): Game {
  const current = third ?? second;
  const edition = (s: { version?: unknown }) => {
    if (!Object.hasOwn(s, 'version')) return original;
    return s.version === 3 && third ? third : second;
  };
  return {
    ...current,
    valid: (s, mode) => {
      if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
      if (!Object.hasOwn(s, 'version')) return original.valid(s, mode);
      if (!('version' in s)) return false;
      if (s.version === 2) return second.valid(s, mode);
      return s.version === 3 && !!third && third.valid(s, mode);
    },
    rulesFor: (s) => edition(s).rulesFor?.(s) ?? edition(s).rules,
    move: (s, action) => edition(s).move(s, action),
    turn: (s) => edition(s).turn(s),
    cpu: (s) => edition(s).cpu!(s),
    result: (s, mode) => edition(s).result(s, mode),
    render(root, s, ctx) {
      const game = edition(s);
      const session = game.render(root, s, ctx);
      if (game !== current) {
        const note = document.createElement('p');
        note.className = 'ft-original';
        note.textContent = `${game === original ? 'Original' : 'Previous'} rules · Finish this match or choose New game for the new rules.`;
        root.firstElementChild?.prepend(note);
      }
      return session;
    },
  };
}

export function die(value: number) {
  const block = document.createElement('span');
  block.className = 'rl-die';
  block.setAttribute('aria-label', `Die ${value}`);
  block.setAttribute('role', 'img');
  const pips = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
  for (const dot of pips[value - 1]) {
    const pip = document.createElement('i');
    pip.style.gridArea = `${Math.ceil(dot / 3)} / ${1 + ((dot - 1) % 3)}`;
    block.append(pip);
  }
  return block;
}
