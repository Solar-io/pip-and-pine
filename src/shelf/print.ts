export const cream = '#ffefc7', coal = '#132f33', pine = '#103e36', orange = '#ec542e';
export const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
export const dot = (x: number, y: number, r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
export const tree = (x: number, y: number, h: number, color: string) => `
  <path fill="${color}" transform="translate(${x} ${y}) scale(${h / 100})" d="M-2 0v-14l-22 4 5-7-10 3 17-22-10 3 4-7-6 2 14-18-7 1 11-19-5 2L0-100 9-74l-4-2 12 22-8-3 15 22-12-3 16 23-10-2 6 6-21-4V0Z"/>`;
export function grove(x: number, y: number, heights: number[], color: string, step = 14) {
  return heights.map((height, i) => tree(x + i * step, y, height, color)).join('');
}
export const bird = (x: number, y: number, s: number, color = pine) => `
  <path fill="${color}" transform="translate(${x} ${y}) scale(${s})" d="M-19-4Q-8-5 0 1 7-9 20-10 7-4 1 6L-3 8l1-4Q-9-1-19-4Z"/>`;
export const rays = (x: number, y: number, r: number, color: string) => `
  <g transform="translate(${x} ${y})" fill="${color}">${repeat(40, i => `<path transform="rotate(${9 * i})" d="M-1 ${r + 3}h2l-1 ${i % 2 ? 10 : 21}Z"/>`)}</g>`;
export const sprig = (x: number, y: number, angle: number, scale: number, ink: string) => `
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${ink}">
    <path d="M0 0q-3-45 0-73L2 0ZM0-65q-10-17 0-32 9 11 0 32"/>
    ${repeat(4, i => `<path transform="translate(0 ${-10 - i * 14}) scale(${1 - i * .12})" d="M0 0Q-22-3-24-25-7-22 0 0Q4-22 23-30 22-10 0 0"/>`)}
  </g>`;

// Hand-cut display alphabet. Each block is 30 × 44; set the letters on a shallow arc.
const letters: Record<string, string> = {
  A: 'M0 44V39L3 38 11 0H21L28 38 30 39V44H16V39L19 38 18 32H10L9 38 12 39V44ZM11 26H17L14 9Z',
  B: 'M0 0H16Q29 0 29 11Q29 18 23 21Q30 23 30 32Q30 44 17 44H0V39L3 38V6L0 5ZM12 6V18H15Q20 18 20 12T15 6ZM12 24V38H16Q21 38 21 31T16 24Z',
  C: 'M29 15H22Q22 6 16 6T10 22T16 38Q22 38 22 28H30Q30 45 15 45T1 22 15 0Q21 0 24 3L25 0H29Z',
  J: 'M10 0H30V5L27 6V30Q27 45 13 45T0 28H8Q8 38 13 38T18 31V6L10 5Z',
  P: 'M0 0H16Q30 0 30 14T16 28H12V38L17 39V44H0V39L3 38V6L0 5ZM12 6V22H15Q21 22 21 14T15 6Z',
  X: 'M0 0H14V5L11 6 16 15 20 6 17 5V0H30V5L27 6 20 21 28 38 31 39V44H16V39L19 38 14 28 10 38 13 39V44H0V39L3 38 10 22 2 6 0 5Z',
  '&': 'M29 41L25 45 21 41Q18 45 11 45C-2 45-4 29 6 22C-5 8 5 0 13 0C27 0 26 16 15 22L20 29 22 24 19 23V18H31V23L28 24 24 34ZM11 17C17 13 18 6 13 6Q6 6 11 17ZM10 27C3 34 11 43 17 36Z',
  '’': 'M9 0H21V8L14 17H8L12 9H9Z',
  D: 'M0 0H15Q30 0 30 22T15 44H0V39L3 38V6L0 5ZM12 6V38H15Q21 38 21 22T15 6Z',
  E: 'M1 0H29V14H23L21 6H13V18H18L19 14H23V29H19L18 24H13V38H21L23 30H29V44H1V39L4 38V6L1 5Z',
  F: 'M1 0H30V14H24L22 6H13V19H18L19 15H24V30H19L18 25H13V38L18 39V44H1V39L4 38V6L1 5Z',
  G: 'M29 15H22Q22 6 16 6T10 22T16 38Q21 38 21 31V26H16V20H31V25L29 26V44H24L23 41Q20 45 14 45 0 45 1 22T15 0Q21 0 24 3L25 0H29Z',
  H: 'M0 0H14V5L11 6V18H19V6L16 5V0H30V5L27 6V38L30 39V44H16V39L19 38V25H11V38L14 39V44H0V39L3 38V6L0 5Z',
  I: 'M5 0H25V5L20 6V38L25 39V44H5V39L10 38V6L5 5Z',
  K: 'M0 0H14V5L11 6V20L19 6 16 5V0H30V5L27 6 19 19 28 38 31 39V44H16V39L19 38 13 26 11 29V38L14 39V44H0V39L3 38V6L0 5Z',
  L: 'M1 0H18V5L13 6V38H21L23 28H29V44H1V39L4 38V6L1 5Z',
  M: 'M0 44V39L2 38V6L0 5V0H12L15 22 19 0H30V5L28 6V38L30 39V44H18V39L21 38V15L16 40H12L8 15V38L11 39V44Z',
  N: 'M0 0H12L21 27V6L18 5V0H30V5L28 6V44H19L9 15V38L12 39V44H0V39L2 38V6L0 5Z',
  O: 'M15 0Q30 0 30 22T15 44 0 22 15 0ZM15 6Q9 6 9 22T15 38 21 22 15 6Z',
  R: 'M0 0H16Q29 0 29 12 29 20 22 23L28 38 31 39V44H20L13 25H12V38L15 39V44H0V39L3 38V6L0 5ZM12 6V19H15Q20 19 20 12T15 6Z',
  S: 'M28 14H21Q20 6 15 6T10 11C10 18 29 18 29 32Q29 45 16 45 10 45 7 41L6 44H1V29H8Q9 38 15 38 20 38 20 33C20 26 1 25 1 12Q1 0 14 0 20 0 22 3L23 0H28Z',
  T: 'M0 0H30V15H24L22 6H20V38L24 39V44H6V39L10 38V6H8L6 15H0Z',
  U: 'M0 0H14V5L11 6V31Q11 38 16 38T21 31V6L18 5V0H30V5L28 6V31Q28 45 15 45T2 31V6L0 5Z',
  V: 'M0 0H14V5L11 6 16 32 20 6 17 5V0H30V5L28 6 20 44H10L2 6 0 5Z',
  W: 'M0 0H11V5L8 6 10 28 14 5H18L21 28 23 6 20 5V0H30V5L29 6 25 44H18L15 24 12 44H5L1 6 0 5Z',
  Y: 'M0 0H14V5L11 6 16 19 20 6 17 5V0H30V5L28 6 20 26V38L24 39V44H6V39L10 38V26L2 6 0 5Z',
  Z: 'M1 0H29V6L11 38H22L23 29H29V44H0V38L18 6H8L7 14H1Z',
};
export function title(word: string, ink: string, width = 247, y = 32, h = 50, arc = 10) {
  const step = width / word.length;
  const blocks = [...word].map((letter, i) => {
    if (letter === ' ') return '';
    const t = (i + .5) * 2 / word.length - 1;
    return `<path transform="translate(${150 + t * width / 2} ${y + h / 2 + t * t * arc}) rotate(${t * arc * .84}) scale(${step / 34} ${h / 44}) translate(-15 -22)" d="${letters[letter]}"/>`;
  }).join('');
  return `<g fill-rule="evenodd"><g transform="translate(1 3)" opacity=".24" fill="${ink === cream ? coal : cream}">${blocks}</g><g fill="${ink}">${blocks}</g></g>`;
}

const suits = {
  heart: 'M0 25C-5 16-34-3-21-18Q-10-28 0-14Q11-28 21-18C34-4 7 16 0 25',
  diamond: 'M0-26 18 0 0 26-18 0Z',
  spade: 'M0-27C-5-17-33 1-21 14Q-12 23-3 12L-9 26H9L3 12Q14 22 22 12C31 0 5-17 0-27',
};
export function card(x: number, y: number, angle: number, size: number, suit: keyof typeof suits, rank: 'A' | '8' | 'J' = 'A') {
  const ink = suit === 'spade' ? coal : '#d83624';
  const value = rank !== '8' ? letters[rank] : 'M15 0C29 0 33 15 23 21 34 25 32 44 15 44S-4 25 7 21C-3 15 1 0 15 0ZM15 6C7 6 8 18 15 18S23 6 15 6ZM15 25C7 25 7 38 15 38S23 25 15 25Z';
  const corner = `<path transform="translate(-43 -61) scale(.42)" fill-rule="evenodd" d="${value}"/><path transform="translate(-37 -35) scale(.25)" d="${suits[suit]}"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" fill="${ink}">
    <rect x="-47" y="-63" width="100" height="138" rx="8" fill="${coal}" opacity=".52"/>
    <rect x="-50" y="-69" width="100" height="138" rx="8" fill="#fff4d6" stroke="${coal}" stroke-width="2.5"/>
    ${corner}<g transform="rotate(180)">${corner}</g>
    <path d="${suits[suit]}" transform="scale(1.17)"/>
  </g>`;
}
