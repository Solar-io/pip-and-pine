// The tile grid every side-scroller shares. Kinds are the art contract's; '' is open air.
import { TILE, type Edges, type TileKind } from './art';

export type Cell = TileKind | '';
export interface Grid {
  cols: number;
  rows: number;
  cells: Cell[];
  shared?: boolean; // cells are copied before the first write after a clone
}

export const solid = (kind: Cell) =>
  kind === 'ground' || kind === 'block' || kind === 'brick' || kind === 'prize' || kind === 'used' || kind === 'pipe' || kind === 'spike';

// The sides of the level are walls; above and below are open.
export function cellAt(grid: Grid, col: number, row: number): Cell {
  if (col < 0 || col >= grid.cols) return 'block';
  if (row < 0 || row >= grid.rows) return '';
  return grid.cells[row * grid.cols + col];
}

export function setCell(grid: Grid, col: number, row: number, kind: Cell) {
  if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) return;
  if (grid.shared) {
    grid.cells = grid.cells.slice();
    grid.shared = false;
  }
  grid.cells[row * grid.cols + col] = kind;
}

export function cloneGrid(grid: Grid): Grid {
  grid.shared = true;
  return { ...grid };
}

export const tileOf = (v: number) => Math.floor(v / TILE);

export function edgesAt(grid: Grid, col: number, row: number): Edges {
  const full = (c: number, r: number) => solid(cellAt(grid, c, Math.min(r, grid.rows - 1)));
  return { up: full(col, row - 1), down: full(col, row + 1), left: full(col - 1, row), right: full(col + 1, row) };
}
