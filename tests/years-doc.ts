// The tables of src/years/TABLES.md, read so the data in the code can be held to them.
import { readFileSync } from 'node:fs';

const rows = readFileSync(new URL('../src/years/TABLES.md', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => line.startsWith('|'))
  .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
const dollars = (cell: string) => Number(cell.replace(/[^0-9]/g, ''));
const numbered = rows.filter((r) => /^\d+$/.test(r[0]));

export const SPACES_IN_DOC = numbered.filter((r) => r.length === 4).map((r) => [r[1], r[2]]);
export const CAREERS = numbered.filter((r) => r.length === 5 && /^(Yes|No)$/.test(r[2]))
  .map((r) => [r[1], r[2] === 'Yes', dollars(r[3]), dollars(r[4])]);
export const HOUSES_IN_DOC = numbered.filter((r) => r.length === 5 && r[2].startsWith('$'))
  .map((r) => [r[1], dollars(r[2]), dollars(r[3]), dollars(r[4])]);
export const CARDS_IN_DOC = numbered.filter((r) => r.length === 3).map((r) => [r[1], r[2].replaceAll('`', '')]);
export const ROADS_IN_DOC = rows.filter((r) => r.length === 6 && /^\d+$/.test(r[0]))
  .map((r) => [r[1], Number(r[2]), dollars(r[4]), r[5]]);
