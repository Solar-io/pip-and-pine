import type { Game, Mode } from './contract';
import type { Beat } from './farkle-pace';
import { die, fit, standings } from './dice';
import { chairName, seatStrip } from './seats';
const yachtRows = [
  'Ones',
  'Twos',
  'Threes',
  'Fours',
  'Fives',
  'Sixes',
  'Choice',
  'Four of a kind',
  'Full house',
  'Little straight',
  'Big straight',
  'Yacht',
];
type Sheet = (number | null)[];
// One sheet per chair. Two chairs remember Pine's last row as `lastPine`;
// three or four remember each chair's last row in `lasts`.
type State = {
  sheets: Sheet[];
  dice: number[];
  kept: boolean[];
  rolls: number;
  turn: number;
  lastPine?: number;
  lasts?: (number | null)[];
};
type Action = 'roll' | { keep: number } | { score: number };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const sum = (s: Sheet) => s.reduce<number>((a, b) => a + (b || 0), 0);
const reset = () => ({ rolls: 0, dice: [] as number[], kept: range(5).map(() => false) });
export function points(dice: number[], index: number) {
  const counts = range(6).map((i) => dice.filter((d) => d === i + 1).length);
  if (index < 6) return counts[index] * (index + 1);
  switch (index) {
    case 6:
      return sum(dice);
    case 7:
      return (counts.findIndex((v) => v >= 4) + 1) * 4;
    case 8:
      return counts.includes(3) && counts.includes(2) ? sum(dice) : 0;
    case 9:
      return counts.slice(0, 5).every((v) => v === 1) ? 30 : 0;
    case 10:
      return counts.slice(1).every((v) => v === 1) ? 30 : 0;
    case 11:
      return counts.includes(5) ? 50 : 0;
    default:
      return 0;
  }
}
export function peakScore(dice: number[], index: number) {
  if (index < 6) return points(dice, index);
  const values = new Set(dice);
  const n = Math.max(...dice.map((v) => dice.filter((d) => v === d).length));
  const straight = (len: number) => [1, 2, 3].some((v) => range(len).every((i) => values.has(v + i)));
  switch (index) {
    case 6:
      return n >= 3 ? sum(dice) : 0;
    case 7:
      return n >= 4 ? sum(dice) : 0;
    case 8:
      return n === 3 && values.size === 2 ? 25 : 0;
    case 9:
      return straight(4) ? 30 : 0;
    case 10:
      return straight(5) ? 40 : 0;
    case 11:
      return n === 5 ? 50 : 0;
    case 12:
      return sum(dice);
    default:
      return 0;
  }
}
function scorecard(peak: boolean): Game<State, Action> {
  const rows = peak
    ? [
        ...yachtRows.slice(0, 6),
        'Three of a kind',
        'Four of a kind',
        'Full house',
        'Short straight',
        'Long straight',
        'Five of a kind',
        'Chance',
      ]
    : yachtRows;
  const blank = () => rows.map(() => null);
  const scoreDice = peak ? peakScore : points;
  const upperBonus = (upper: number) => peak && upper >= 63 ? 35 : 0;
  const bonus = (sheet: Sheet) => upperBonus(sum(sheet.slice(0, 6)));
  const total = (sheet: Sheet) => sum(sheet) + bonus(sheet);
  // The same row describes a proposed score and the entry saved on the sheet.
  function entry(sheet: Sheet, i: number, points: number) {
    const upper = sum(sheet.slice(0, 6)) - (sheet[i] ?? 0);
    const earned = i < 6 ? upperBonus(upper + points) - upperBonus(upper) : 0;
    return `${rows[i]} · ${points}${earned ? ` + ${earned} bonus = ${points + earned}` : ''}`;
  }
  const lastRow = (s: State, j: number) =>
    s.sheets.length === 2 ? (j === 1 ? s.lastPine : undefined) : (s.lasts?.[j] ?? undefined);
  // Solo only: what the rival in chair j last wrote down.
  function recap(s: State, j: number) {
    const i = lastRow(s, j);
    return !j || i === undefined ? '' : `${chairName(j, 'solo')} scored ${entry(s.sheets[j], i, s.sheets[j][i]!)}`;
  }
  // The chair that played before the one now holding the dice.
  const before = (s: State) => (s.turn + s.sheets.length - 1) % s.sheets.length;
  // Keeps share a dice array. Even identical rolls and restored throws get new arrays.
  const readRolls = new WeakSet<number[]>();
  function finish(s: State, m: Mode) {
    if (s.sheets.some((sheet) => sheet.includes(null))) return null;
    const totals = s.sheets.map(total);
    return totals.length === 1 ? `Final score · ${totals[0]}` : standings(totals, m);
  }
  const bounds = peak
    ? [5, 10, 15, 20, 25, 30, 30, 30, 25, 30, 40, 50, 30]
    : [5, 10, 15, 20, 25, 30, 30, 24, 28, 30, 30, 50];
  return {
    id: peak ? 'peaks' : 'yacht',
    name: peak ? 'Peak Dice' : 'Yacht',
    modes: ['solo', 'together'],
    minutes: '10–15 min',
    noUndo: true,
    blurb: peak
      ? 'Fill thirteen rows and earn a bonus for the top six.'
      : 'Keep your best dice and fill a scorecard in twelve turns.',
    pitch: peak
      ? 'Roll five dice up to three times and choose one of thirteen combinations to score. Aim for five of a kind or chase the 35-point bonus.'
      : 'Roll five dice, keep the ones you like and reroll the rest up to twice. Pick a different scoring row every turn and finish with the best total you can.',
    rules: peak
      ? [
          'Roll five dice. Tap dice to keep or release them before rolling again. You have up to three rolls per turn.',
          'Choose an unused row to bank the shown score, even if zero. Ones through Sixes count matching dice only. Earn 35 bonus points at 63 or more in those six rows.',
          'Three or four of a kind scores all dice if the minimum count is met. Full house (three plus two) scores 25. Four consecutive values score 30 and five score 40.',
          'Five equal dice score 50. Chance scores the sum. This house variant has no joker or repeat bonuses. Highest total after thirteen rounds wins; equal top totals tie.',
          'Play alone for your best score, against up to three computer rivals, or with two to four players on a shared screen. Turns go round in order.',
        ]
      : [
          'Play alone for your best score, against up to three computer rivals, or with two to four players on a shared screen. Turns go round in order. Roll the five dice, then tap dice to keep or release them. After the first or second roll, reroll any unheld dice or score now.',
          'Pick an unused row to bank its displayed value, even if it’s zero. The first six rows count only matching dice. Choice counts all five.',
          'Four of a kind counts four matching dice only. Full house requires three of one value and two of another and scores their sum.',
          'Little straight (1–5) and big straight (2–6) score 30. Yacht (all five equal) scores 50. No bonuses. The highest total after twelve turns each wins; equal top totals tie.',
        ],
    seats: { solo: [2, 1, 3, 4], together: [2, 3, 4] },
    chairs: (s) => s.sheets.length,
    initial(mode, chairs) {
      const n = fit(chairs, mode === 'solo' ? [1, 2, 3, 4] : [2, 3, 4], 2);
      return { ...reset(), turn: 0, sheets: range(n).map(blank), ...(n > 2 && { lasts: range(n).map(() => null) }) };
    },
    turn: (s) => s.turn,
    result: finish,
    valid(x, mode) {
      const s = x as State;
      if (
        !s ||
        !Number.isInteger(s.turn) ||
        s.turn < 0 ||
        !Number.isInteger(s.rolls) ||
        s.rolls < 0 ||
        s.rolls > 3 ||
        !Array.isArray(s.kept) ||
        s.kept.length !== 5 ||
        !s.kept.every((v) => typeof v === 'boolean') ||
        !Array.isArray(s.dice) ||
        s.dice.length !== (s.rolls ? 5 : 0) ||
        !s.dice.every((d) => Number.isInteger(d) && d > 0 && d <= 6) ||
        !Array.isArray(s.sheets) ||
        !(mode === 'solo' ? [1, 2, 3, 4] : [2, 3, 4]).includes(s.sheets.length) ||
        s.turn >= s.sheets.length ||
        !s.sheets.every(
          (a) =>
            Array.isArray(a) &&
            a.length === rows.length &&
            a.every((v, i) => v === null || (Number.isInteger(v) && v >= 0 && v <= bounds[i])),
        )
      )
        return false;
      const n = s.sheets.length;
      const i = s.lastPine;
      if (i !== undefined && (n !== 2 || s.turn !== 0 || !Number.isInteger(i) || i < 0 || i >= rows.length || s.sheets[1][i] === null))
        return false;
      if (n > 2
        ? !Array.isArray(s.lasts) || s.lasts.length !== n ||
          !s.lasts.every((row, j) => row === null || (Number.isInteger(row) && row >= 0 && row < rows.length && s.sheets[j][row] !== null))
        : s.lasts !== undefined)
        return false;
      // Chairs before the one playing have filled one row more.
      const filled = s.sheets.map((a) => a.filter((x) => x !== null).length);
      const round = filled[s.turn];
      return filled.every((count, j) => count === round + Number(j < s.turn)) &&
        (!s.rolls ? !s.kept.some(Boolean) : round < rows.length);
    },
    move(s, a) {
      if (finish(s, 'solo')) return s;
      if (a === 'roll') {
        if (s.rolls >= 3 || s.kept.every(Boolean)) return s;
        return {
          ...s,
          dice: range(5).map((i) => (s.kept[i] ? s.dice[i] : Math.floor(Math.random() * 6) + 1)),
          rolls: s.rolls + 1,
        };
      }
      if (!s.rolls || !a || typeof a !== 'object') return s;
      if ('keep' in a) {
        const i = a.keep;
        if (!Number.isInteger(i) || i < 0 || i >= 5 || s.rolls === 3) return s;
        const kept = s.kept.slice();
        kept[i] = !kept[i];
        return { ...s, kept };
      }
      const i = a.score;
      if (!Number.isInteger(i) || s.sheets[s.turn][i] !== null) return s;
      const sheets = s.sheets.map((sh) => sh.slice());
      sheets[s.turn][i] = scoreDice(s.dice, i);
      const turn = (s.turn + 1) % sheets.length;
      if (s.lasts) {
        const lasts = s.lasts.slice();
        lasts[s.turn] = i;
        return { ...reset(), turn, sheets, lasts };
      }
      // move has no mode. Only solo presentation calls seat 1 Pine.
      return s.turn ? { ...reset(), turn, sheets, lastPine: i } : { ...reset(), turn, sheets };
    },
    cpu(s) {
      if (!s.rolls) return 'roll';
      const mine = s.sheets[s.turn || 1]; // its own sheet and the dice on the table, nothing else
      const choices = range(rows.length).filter((i) => mine[i] === null);
      const value = (i: number) =>
        scoreDice(s.dice, i) - [2, 4, 6, 8, 10, 12, peak ? 12 : 20, 9, 9, 7, 7, 6, 20][i];
      const score = choices.sort((a, b) => value(b) - value(a))[0];
      if (s.rolls === 3 || value(score) >= 8 || s.kept.every(Boolean)) return { score };
      const count = (i: number) => s.dice.filter((d) => d === i).length;
      const best = [6, 5, 4, 3, 2, 1].sort((a, b) => count(b) - count(a))[0];
      const next = s.dice.findIndex((v, i) => v === best && !s.kept[i]);
      return next >= 0 ? { keep: next } : 'roll';
    },
    cpuBeats(root, s, action) {
      const table = root.querySelector<HTMLElement>('.py-yacht')!;
      const status = table.querySelector<HTMLElement>('.py-note');
      if (!status) return []; // Together has no computer turn.
      const chair = action === undefined ? before(s) : s.turn;
      const name = chairName(chair, 'solo');
      const beat = (phase: 'read' | 'choice' | 'result', text: string, mark?: () => void): Beat => ({
        // A typical full turn has three reads, seven choices and one recap (4.85 s).
        ms: phase === 'result' ? 900 : phase === 'read' ? 500 : 350,
        show() {
          table.dataset.beat = phase;
          if (phase === 'choice' && s.rolls) readRolls.add(s.dice);
          status.textContent = text;
          mark?.();
        },
      });
      function markRow(i: number) {
        const row = table.querySelectorAll<HTMLElement>('button.py-row')[i];
        row.dataset.pick = 'score';
        const cell = row.children[row.children.length - s.sheets.length + chair] as HTMLElement | undefined;
        if (cell) cell.dataset.pick = 'cell';
      }
      if (action === undefined) {
        const i = lastRow(s, chair);
        return [beat('result', recap(s, chair) || `${name} finished scoring`, () => {
          table.querySelector<HTMLElement>('.pdi-title')!.textContent = `${name} · Turn complete`;
          if (i !== undefined) markRow(i);
        })];
      }
      if (!s.rolls) return [beat('choice', `${name} rolls all five dice`)];

      const beats: Beat[] = [];
      if (!readRolls.has(s.dice)) {
        beats.push(beat('read', `${name} rolled ${s.dice.join(' ')}`));
      }
      const dice = table.querySelector<HTMLElement>('.pdi-roll')!.querySelectorAll('button');
      if (action === 'roll') {
        const loose = range(5).filter(i => !s.kept[i]);
        beats.push(beat('choice', `${name} rerolls ${loose.length} ${loose.length === 1 ? 'die' : 'dice'}`, () => {
          for (const i of loose) dice[i].dataset.pick = 'roll';
        }));
      } else if ('keep' in action) {
        const i = action.keep;
        beats.push(beat('choice', `${name} keeps ${s.dice[i]} · Die ${i + 1}`, () => {
          dice[i].dataset.pick = 'keep';
        }));
      } else {
        const i = action.score;
        const score = entry(s.sheets[chair], i, scoreDice(s.dice, i));
        beats.push(beat('choice', `${name} picks ${score}`, () => markRow(i)));
      }
      return beats;
    },
    render(root, s, c) {
      const wrap = document.createElement('section');
      wrap.className = 'pdi-table py-yacht';
      root.replaceChildren(wrap);
      const done = finish(s, c.mode);
      const solo = c.mode === 'solo';
      const n = s.sheets.length;
      const who = chairName(s.turn, c.mode);
      wrap.dataset.chairs = String(n);
      if (n > 2)
        wrap.append(seatStrip(s.sheets.map((sheet, j) => {
          const row = lastRow(s, j);
          const active = !done && j === s.turn;
          return {
            name: chairName(j, c.mode),
            info: `${total(sheet)} pts`,
            note: active ? (chairName(j, c.mode) === 'You' ? 'Your turn' : 'To play')
              : row === undefined ? '' : `${rows[row]} ${sheet[row]}`,
            active,
          };
        })));
      const hand = document.createElement('div');
      hand.className = 'py-hand';
      wrap.append(hand);
      const title = document.createElement('div');
      title.className = 'pdi-title';
      title.textContent = done ? 'Final scores' : `${who} · Roll ${s.rolls} of 3`;
      if (solo && c.busy && s.turn && !s.rolls) title.textContent = `${who} · First roll`;
      hand.append(title);
      if (solo && n > 1 && (c.busy || s.lastPine !== undefined)) {
        const note = document.createElement('div');
        note.className = c.busy ? 'py-note' : 'py-recap';
        note.setAttribute('role', 'status');
        note.textContent = recap(s, n === 2 ? 1 : before(s));
        hand.append(note);
      }
      const tray = document.createElement('div');
      tray.hidden = !s.rolls && c.busy;
      tray.className = 'pdi-roll';
      hand.append(tray);
      for (const i of range(5)) {
        const b = document.createElement('button');
        b.innerHTML = die(s.dice[i] || 0);
        b.disabled = c.busy || !s.rolls || s.rolls === 3;
        b.setAttribute('aria-pressed', String(s.kept[i]));
        b.setAttribute('aria-label', `Die ${i + 1}${s.rolls ? `: ${s.dice[i]}` : ''}`);
        b.onclick = () => c.dispatch({ keep: i });
        tray.append(b);
      }
      if (!c.busy) {
        const action = document.createElement('button');
        action.className = 'py-roll';
        action.disabled = s.rolls === 3 || s.kept.every(Boolean);
        action.textContent = !s.rolls ? 'Roll dice' : action.disabled ? 'Pick a score below' : 'Roll again';
        action.onclick = () => c.dispatch('roll');
        hand.append(action);

        const hint = document.createElement('div');
        hint.className = 'py-hint';
        hint.textContent = peak
          ? `Upper: ${s.sheets.map((sh) => sum(sh.slice(0, 6)) + (bonus(sh) ? ' +35' : '/63')).join(' · ')} · Tap dice to keep`
          : 'Tap dice to keep · Choose a row to score';
        hand.append(hint);
      }
      const header = document.createElement('div');
      header.className = 'py-row';
      // Fixed names and numbers only. Narrow columns stack the total under the name.
      header.innerHTML = '<b>Total</b>' + s.sheets
        .map((sheet, j) => `<b>${solo ? chairName(j, c.mode) : `P${j + 1}`}${n > 2 ? '<br>' : ' · '}${total(sheet)}</b>`)
        .join('');
      wrap.append(header);
      rows.forEach((name, i) => {
        const b = document.createElement('button');
        b.className = 'py-row';
        b.disabled = c.busy || !s.rolls || s.sheets[s.turn][i] !== null;
        b.onclick = () => c.dispatch({ score: i });
        b.innerHTML = `<span>${name}</span>`;
        s.sheets.forEach((sheet, j) => {
          const cell = document.createElement('span');
          const potential = s.turn === j && s.rolls > 0 && sheet[i] === null;
          if (potential) cell.className = 'py-potential';
          cell.textContent = potential ? String(scoreDice(s.dice, i)) : String(sheet[i] ?? '–');
          b.append(cell);
        });
        wrap.append(b);
      });
    },
  };
}
export const yacht = scorecard(false);
export const peaks = scorecard(true);
