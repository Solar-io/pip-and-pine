import type { Game, Id, Mode } from './contract';
import { personalBest, validRecord, type PersonalBest } from './records';

export interface Round {
  state: unknown;
  past: unknown[];
  at: number;
  record?: PersonalBest;
}
export interface Library {
  format: 'pip-and-pine/1';
  mode: Mode;
  slots: Record<string, Round>;
}
export const HISTORY = 40;
export const MAX_BYTES = 2_000_000;
// Replay-based boards include a growing move log in each snapshot. A bounded
// per-table undo budget keeps even long games portable across the library.
function history(past: unknown[], state: unknown) {
  const entries = [...past, state].slice(-HISTORY);
  let bytes = 0;
  for (let i = entries.length - 1; i >= 0; i--) {
    bytes += JSON.stringify(entries[i]).length;
    if (bytes > 20_000) return entries.slice(i + 1);
  }
  return entries;
}
export const empty = (): Library => ({ format: 'pip-and-pine/1', mode: 'solo', slots: {} });
export const slot = (id: Id, mode: Mode) => `${mode}:${id}`;
export function create(game: Game, mode: Mode, previous?: Round, chairs?: number): Round {
  const record = previous && (game.cabinet || game.records) ? personalBest(game.cabinet ?? game, previous.state, previous.record) : undefined;
  const state = previous && game.restart ? game.restart(previous.state, mode, chairs) : game.initial(mode, chairs);
  return { state, past: [], at: Date.now(), ...(record && { record }) };
}

// Keep the latest checkpoint, not the record from when the cabinet was mounted.
export function checkpoint(game: Game, previous: Round, state: unknown): Round {
  const record = personalBest(game.cabinet ?? game, state, previous.record);
  return { state, past: [], at: Date.now(), ...(record && { record }) };
}
export const computer = (g: Game, s: unknown, m: Mode) => m === 'solo' && !!g.cpu && g.turn(s) > 0;

// Snapshot the board only at a human decision, not between extra CPU moves.
export function step(g: Game, round: Round, mode: Mode, action: unknown): Round {
  if (g.result(round.state, mode) !== null) return round;
  const state = g.move(round.state, action);
  if (state === round.state) return round;
  const past =
    g.privateHands || g.noUndo || computer(g, round.state, mode)
      ? round.past
      : history(round.past, round.state);
  return { state, past, at: Date.now() };
}
export function undo(r: Round): Round {
  return r.past.length ? { state: r.past.at(-1), past: r.past.slice(0, -1), at: Date.now() } : r;
}

// Keep the current positions and records ahead of optional undo history. Never
// write a snapshot the import path would refuse on size, including the review wrapper.
export function portable(book: Library, review = false) {
  const encode = (value: Library) => {
    const text = JSON.stringify(value);
    const backup = review ? JSON.stringify({ harborReview: value }) : text;
    return new TextEncoder().encode(backup).length <= MAX_BYTES ? { text, backup } : null;
  };
  const whole = encode(book);
  if (whole) return whole;
  const slots = Object.fromEntries(Object.entries(book.slots).map(([k, r]) => [k, { ...r, past: [] }]));
  return encode({ ...book, slots });
}

// File imports stay all-or-nothing. Only startup can opt into slot recovery.
export function decode(text: string, games: Game[]): Library {
  return readLibrary(text, games);
}

export function recover(text: string, games: Game[]) {
  const skipped = new Set<string>();
  const book = readLibrary(text, games, skipped);
  return { book, skipped: [...skipped] };
}

function readLibrary(text: string, games: Game[], skipped?: Set<string>): Library {
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw Error('This backup is too large.');
  const data = JSON.parse(text);
  if (
    data?.format !== 'pip-and-pine/1' ||
    !['solo', 'together'].includes(data.mode) ||
    !data.slots ||
    typeof data.slots !== 'object' ||
    Array.isArray(data.slots)
  )
    throw Error('Not a supported backup.');
  const book = empty();
  book.mode = data.mode;
  for (const [key, entry] of Object.entries(data.slots)) {
    const [mode, id] = key.split(':') as [Mode, Id];
    const game = games.find((g) => g.id === id && g.modes.includes(mode));
    // A validator may throw on malformed nested data. Catch at the slot boundary,
    // never trust a key from disk as a display name, and never relax validation.
    try {
      const r = entry as Round;
      if (
        !game ||
        slot(id, mode) !== key ||
        !Number.isSafeInteger(r?.at) ||
        r.at < 0 ||
        r.at > 8.64e15 ||
        !Array.isArray(r.past) ||
        r.past.length > (game.privateHands || game.noUndo ? 0 : HISTORY) ||
        (Object.hasOwn(r, 'record') && !validRecord(game, r.record)) ||
        !game.valid(r.state, mode) ||
        r.past.some((p) => !game.valid(p, mode) || game.result(p, mode) !== null || computer(game, p, mode))
      ) {
        throw Error('Invalid game in backup.');
      }
      book.slots[key] = { state: r.state, past: r.past, at: r.at };
      if (r.record) book.slots[key].record = { best: r.record.best, gold: r.record.gold };
    } catch (error) {
      if (!skipped) throw error;
      skipped.add(game && slot(id, mode) === key ? `${game.name} (${mode === 'solo' ? 'Solo' : 'Together'})` : 'Unknown game');
    }
  }
  return book;
}
