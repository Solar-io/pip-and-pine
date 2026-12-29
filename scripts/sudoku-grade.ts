// Offline only. Each cell is a set of possible digits; solved cells keep one bit.
const cells = Array.from({ length: 81 }, (_, i) => i);
const row = (i: number) => Math.floor(i / 9);
const col = (i: number) => i % 9;
const box = (i: number) => Math.floor(i / 27) * 3 + Math.floor(col(i) / 3);
const houses = [row, col, box].flatMap((unit) =>
  Array.from({ length: 9 }, (_, n) => cells.filter((i) => unit(i) === n)),
);
const peers = cells.map((i) =>
  cells.filter((j) => i !== j && (row(i) === row(j) || col(i) === col(j) || box(i) === box(j))),
);
const single = (mask: number) => mask !== 0 && !(mask & (mask - 1));
const pair = (mask: number) => single(mask & (mask - 1));
const digits = Array.from({ length: 9 }, (_, i) => 1 << i);

function hiddenSingle(notes: number[]) {
  for (const house of houses) {
    let seen = 0,
      repeated = 0;
    for (const i of house) {
      repeated |= seen & notes[i];
      seen |= notes[i];
    }
    for (const i of house) {
      const only = notes[i] & ~repeated;
      if (only && !single(notes[i])) {
        notes[i] = only;
        return true;
      }
    }
  }
  return false;
}

// Pointing and claiming: all possible places in one house lie in another.
function locked(notes: number[]) {
  for (const house of houses) {
    for (const digit of digits) {
      const spots = house.filter((i) => notes[i] & digit);
      if (spots.length !== 2 && spots.length !== 3) continue;
      for (const unit of [row, col, box]) {
        const n = unit(spots[0]);
        if (!spots.every((i) => unit(i) === n)) continue;
        for (const i of cells) {
          if (unit(i) === n && notes[i] & digit && !spots.includes(i)) {
            notes[i] &= ~digit;
            return true;
          }
        }
      }
    }
  }
  return false;
}

function hiddenPair(notes: number[]) {
  for (const house of houses) {
    // Transpose candidates: for each digit, mark which cells could hold it.
    const places = digits.map((bit) => {
      let mask = 0;
      for (let j = 0; j < 9; j++) if (notes[house[j]] & bit) mask |= 1 << j;
      return mask;
    });
    for (let a = 0; a < 9; a++) {
      if (!pair(places[a])) continue;
      const b = places.indexOf(places[a], a + 1);
      if (b < 0) continue;
      for (const i of house) {
        const keep = notes[i] & (digits[a] | digits[b]);
        if (keep && keep !== notes[i]) {
          notes[i] = keep;
          return true;
        }
      }
    }
  }
  return false;
}

// Two (or three) cells needing exactly that many distinct digits reserve them.
function nakedSubset(notes: number[], size: 2 | 3) {
  for (const house of houses) {
    const open = house.filter((i) => !single(notes[i]));
    function eliminate(mask: number, a: number, b: number, c?: number) {
      for (const i of open) {
        if (i !== a && i !== b && i !== c && notes[i] & mask) {
          notes[i] &= ~mask;
          return true;
        }
      }
      return false;
    }
    for (let a = 0; a < open.length; a++) {
      for (let b = a + 1; b < open.length; b++) {
        const both = notes[open[a]] | notes[open[b]];
        if (size === 2) {
          if (pair(both) && eliminate(both, open[a], open[b])) return true;
          continue;
        }
        for (let c = b + 1; c < open.length; c++) {
          const mask = both | notes[open[c]];
          if (pair(mask & (mask - 1)) && eliminate(mask, open[a], open[b], open[c])) return true;
        }
      }
    }
  }
  return false;
}

// Always exhaust the cheaper rules again after each deduction. Run with a
// ceiling to demonstrate a stall, not just the path taken by a harder solver.
export function grade(grid: number[], ceiling = 3): number | null {
  const notes = grid.map((d) => (d ? digits[d - 1] : 511));
  const sent = new Set<number>();
  let level = 0;
  while (true) {
    for (const i of cells) {
      if (!single(notes[i]) || sent.has(i)) continue;
      sent.add(i);
      for (const j of peers[i]) notes[j] &= ~notes[i];
    }
    if (notes.includes(0)) return null;
    if (sent.size === 81) return level;
    if (notes.some((mask, i) => single(mask) && !sent.has(i))) continue;
    if (ceiling >= 1 && hiddenSingle(notes)) level = Math.max(level, 1);
    else if (ceiling >= 2 && (locked(notes) || nakedSubset(notes, 2) || hiddenPair(notes)))
      level = Math.max(level, 2);
    else if (ceiling >= 3 && nakedSubset(notes, 3)) level = 3;
    else return null;
  }
}
