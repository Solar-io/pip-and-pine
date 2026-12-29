import { letters, type Teams } from './common';
import { home, shelters, stream } from './pebble';

// Cut-paper plates. Only fixed artwork goes through the SVG parser. Live
// couriers, runners and highlights are placed as separate DOM elements.
const pine = `<path d="M-2 0v-12h4V0" fill="#73422d"/><path d="M0-36l-10 18h5l-10 13H15L5-18h5Z" fill="#235c55"/><path d="M0-36v29h-12l8-11h-5Z" fill="#488577"/>`;
const fir = (x: number, y: number, size = 1) =>
  `<g transform="translate(${x} ${y}) scale(${size})">${pine}</g>`;
const put = ([x, y]: number[], art: string) => `<g transform="translate(${x} ${y})">${art}</g>`;
// Give a stone room for two ranks of four markers without hiding its number.
const width = 420,
  height = 326;
function bends(count: number, cols: number) {
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols),
      col = row % 2 ? cols - 1 - (i % cols) : i % cols;
    return [((col + 0.5) * width) / cols, 273 - row * 64];
  });
}
const stones = bends(home + 1, 7);
const plate = (art: string) =>
  `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true" width="${width}" height="${height}">${art}</svg>`;
function trail(points: number[][], ink: string) {
  return `<g fill="none" stroke-linejoin="round">
    <path d="M${points.join(' L')}" stroke="${ink}" stroke-width="13"/>
    <path d="M${points.join(' L')}" stroke="#fff1c1" stroke-width="8"/>
    ${points
      .slice(1)
      .map(([x, y], i) => {
        const [u, v] = points[i];
        return put(
          [(x + u) / 2, (y + v) / 2],
          `<path d="M-4-4L1 0-4 4" transform="rotate(${(Math.atan2(y - v, x - u) * 180) / Math.PI})" stroke="${ink}" stroke-width="3"/>`,
        );
      })
      .join('')}</g>`;
}
const meadow = (classic: boolean) => plate(`
  <rect width="420" height="326" fill="#bed496"/>
  <path fill="#9bc282" d="M0 0h200Q95 13 59 107L0 163ZM420 326H0Q133 242 237 281T420 184Z"/>
  <path d="M-12 231C69 208 129 235 128 174S114 97 223 92S258 36 283-8" stroke="#fceac0" stroke-width="49" fill="none"/>
  <path d="M-12 231C69 208 129 235 128 174S114 97 223 92S258 36 283-8" stroke="#459ba8" stroke-width="39" fill="none"/>
  <path d="M8 230l45-4m22 8q55-2 49-52m10-8q-7-36 11-56m34-26 40-6m41-9 11-19" stroke="#bde6da" stroke-width="3" stroke-linecap="round" fill="none"/>
  ${[65, 171, 235, 299, 362].map((x) => fir(x, 321, 0.77)).join('')}
  ${fir(386, 64, 1.38)}${fir(362, 61, 0.85)}${fir(408, 62, 0.73)}
  <g transform="translate(353 38) scale(.78)">
    <path d="M23 7l-2 21 6 6M35 5l-1 28h7" fill="none" stroke="#943e23" stroke-width="3"/>
    <path d="M-20-12L-56-4l39 1" fill="#d66625"/>
    <path d="M55-7Q42 24 7 9Q-1 5 5-8Q9-16-6-11L-24-6Q-21-25 1-24Q20-24 14-4Q11 3 24-2Z" fill="#fff8db"/>
    <path d="M17 4Q24-17 59-13L43-3 56-3Q31 13 17 4" fill="#234d48"/>
    <circle cx="-11" cy="-15" r="3" fill="#153e35"/><path d="M-2-21l24-5-15 7" fill="#173c37"/>
  </g>
  ${trail(stones, '#896443')}
  ${classic ? put(stones[stream], `<path d="M16-12Q45-48 77-9l-2-11m2 11-12-1" fill="none" stroke="#174e5a" stroke-width="3" stroke-dasharray="5 3"/>`) : ''}
  ${stones
    .map((pt, i) =>
      put(
        pt,
        `<path d="M-23 1Q-21-15 0-14T23 1Q23 16 0 15T-23 1Z" fill="#6e5035"/>
    <path d="M-23-2Q-21-18 0-17T23-2Q23 13 0 12T-23-2Z" fill="${classic && shelters.includes(i) ? '#ffca55' : '#fff1cf'}" stroke="#715233" stroke-width="2"/>
    <text y="4" font-size="${!i || i === home ? 12 : 17}" font-weight="900" text-anchor="middle" fill="#47311f">${i === home ? 'HOME' : i || 'CAMP'}</text>`,
      ),
    )
    .join('')}`);

const original = { dash: meadow(true) };
const plain = { dash: meadow(false) };

export function map(kind: 'dash', teams: Teams, shields?: Teams) {
  const board = document.createElement('div');
  board.className = 'rl-map';
  board.setAttribute('aria-hidden', 'true');
  board.innerHTML = (shields ? original : plain)[kind];
  const coords = stones;
  const marks = new Map<number, HTMLElement>();
  teams.forEach((team, seat) =>
    team.forEach((spot, i) => {
      let group = marks.get(spot);
      if (!group) {
        group = document.createElement('div');
        group.className = 'rl-cluster';
        group.style.left = `${(100 * coords[spot][0]) / width}%`;
        group.style.top = `${(100 * (coords[spot][1] + 14)) / height}%`;
        marks.set(spot, group);
        board.append(group);
      }
      const piece = document.createElement('b');
      piece.className = `rl-token rl-team${seat}${shields?.[seat][i] ? ' rl-shield' : ''}`;
      piece.textContent = letters[i];
      if (!shields) {
        piece.dataset.pawn = `${seat}-${i}`;
        if (spot && spot < coords.length - 1) group.classList.add('rl-running');
      }
      group.append(piece);
    }),
  );
  return board;
}
