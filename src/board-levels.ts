import type { Game } from './contract';
import { boardPicker } from './board-picker';
import { seeded } from './tiles/grid';

type Level = 'easy' | 'normal' | 'hard';
type Strength = { level: Level; seed: number };
type Choice = { type: 'strength'; level: Level };
const level = (x: unknown): x is Level => x === 'easy' || x === 'normal' || x === 'hard';

// Only new solo games have a strength. An unmarked game is either Together or
// a saved match against the original computer: keep playing it as it was.
export function boardLevels<S extends { history: number[] | string }, A extends number | string>(
  game: Game<S, A>,
  reply: (s: S, level: 'easy' | 'normal', random: () => number) => A,
): Game<S & Partial<Strength>, A | Choice> {
  return {
    ...game,
    rules: [...game.rules, 'Playing solo? Choose Easy, Normal or Hard before your first move. Hard is the original computer. New game lets you choose again.'],
    initial(mode) {
      const state = game.initial(mode);
      return mode === 'solo' ? { ...state, level: 'easy', seed: seeded().seed } : state;
    },
    valid(value, mode) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
      if (!Object.hasOwn(value, 'level')) return game.valid(value, mode);
      const { level: choice, seed, ...state } = value as Strength;
      return mode === 'solo' && level(choice) && Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32 &&
        game.valid(state, mode);
    },
    move(s, action) {
      if (typeof action === 'object') {
        if (!action || action.type !== 'strength' || !level(action.level) || action.level === s.level ||
            !s.level || s.history.length) return s;
        return { ...s, level: action.level };
      }
      const next = game.move(s, action);
      return next === s || !s.level ? next : { ...next, level: s.level, seed: s.seed };
    },
    cpu(s) {
      if (!s.level || s.level === 'hard') return game.cpu!(s);
      // Vary new matches without letting Undo or a reload reroll a reply.
      const bits = s.seed! ^ Math.imul(s.history.length, 0x9e3779b1);
      const rng = seeded(Math.imul(bits ^ (bits >>> 16), 0x45d9f3b));
      return reply(s, s.level, () => rng.roll(2 ** 32) / 2 ** 32);
    },
    render(root, state, ctx) {
      const session = game.render(root, state, ctx);
      if (ctx.mode === 'solo') {
        const editable = state.level && !ctx.busy && !state.history.length;
        boardPicker(root, state.level ?? 'hard', editable ? level => ctx.dispatch({ type: 'strength', level }) : undefined);
      }
      return session;
    },
  };
}
