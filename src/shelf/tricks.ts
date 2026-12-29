// Box covers for the big-table games: a partners' lake, an orchard with a visitor, and a long run of tiles.

import { at, cut, gold, line, mirror, paper } from './ink';
import { bird, coal, cream, dot, grove, orange, rays, repeat, sprig, title, tree } from './print';

const SPADE = 'M0-100C6-78 42-46 42-18 42 6 14 10 5-8Q5 8 14 24H-14Q-5 8-5-8C-14 10-42 6-42-18-42-46-6-78 0-100Z';
const HEART = 'M0 34C-7 16-44-2-44-32-44-60-12-66 0-42 12-66 44-60 44-32 44-2 7 16 0 34Z';

const paddler = (x: number, shirt: string, facing: number) => at(x, 0, 0, 1, `<g transform="scale(${facing} 1)">
  ${cut(shirt, 'M-7 2Q-8-15 1-17 9-14 8 2Z')}${dot(1, -22, 5, '#f6c795')}${cut('#0c1f33', 'M-5-23Q-5-29 2-29 8-28 7-23L10-22H-6Z')}
  ${line('#f0b75e', 2, 'M5-13 19 11')}${cut('#f0b75e', 'm17 8 5-2 4 11-6 2Z')}</g>`);
export function spades() {
  const ink = '#0c1f33';
  return paper('#17304c')
    + repeat(26, i => dot(14 + (i * 83) % 274, 92 + (i * 47) % 118, i % 5 ? 1 : 1.9, i % 4 ? '#bcd4dc' : '#ffd98a'))
    + dot(150, 178, 104, '#21466a') + dot(150, 178, 87, '#31587c') + dot(150, 178, 70, '#ffe9b3')
    + cut('#f2cd84', 'M96 150q15-10 28 1-2 14-17 13-12-3-11-14Zm96 52q12-4 17 5-3 9-14 7-7-6-3-12Zm-14-66q9-6 16 1-3 9-12 8-6-3-4-9Z')
    + cut('#33587a', 'M0 236 38 182l22 26 32-48 40 74h36l34-66 26 34 22-26 50 62v40H0Z')
    + cut('#c2d6dc', 'M38 182 22 205l9-3 6 6 6-9 7 3Zm54-22-15 23 8-3 6 9 7-8 6 5Zm110 8-11 21 7-3 5 8 8-8 5 2Zm48 8-14 16 9-1 5 6 6-7 7 1Z')
    + cut('#1f4260', 'M0 246q70-22 150-6t150-10v60H0Z')
    + grove(8, 262, [44, 58, 38, 64, 48, 36, 30], '#14304a', 13) + grove(216, 262, [32, 40, 52, 44, 66, 50, 60], '#14304a', 13)
    + cut('#2d6480', 'M0 256q150-10 300-2v126H0Z')
    + cut('#ffe2a0', 'M96 263h108l-14 4H110Zm-14 11h136l-22 4H106Zm24 10h90l-16 4h-64Zm-32 12h150l-26 4H98Z')
    + cut('#5f97ab', 'm18 288 46-2-32 4Zm210 6 50-3-34 5ZM22 322l60-2-40 5Zm196 10 62-3-44 6Z')
    + `<g transform="translate(150 266) scale(1.5)">${cut(ink, SPADE)}${cut('#1f4c63', 'M0-88 9-66l-4-1 13 18-8-1 15 19-11-2 9 13-19-3V2H-4v-25l-19 3 9-13-11 2 15-19-8 1 13-18-4 1Z')}${cut('#5b93a0', 'M0-88 9-66l-4-1 13 18-8-1 15 19-11-2 9 13-12-2Q8-40 0-88Z')}</g>`
    + cut(ink, 'M104 303l14-7 17-3 14-5 18 5 15 2 15 8q-46 7-93 0Z') + cut('#5b93a0', 'M118 296l17-3 6-2-10 8Z')
    + at(150, 345, 0, 1.06, cut('#8f2f1f', 'M-74-6Q-58 1-34 1H34Q58 1 74-6 70 16 48 19H-48Q-70 16-74-6Z') + cut(orange, 'M-73-3Q-58 5-34 5H34Q58 5 73-3L71 4Q56 11 34 11H-34Q-56 11-71 4Z')
      + paddler(-30, '#ffcf6b', 1) + paddler(30, '#8fc4e8', -1))
    + cut('#a9d0d6', 'M62 364q42-7 88-2t92-2l-14 6H78Z')
    + mirror(tree(4, 384, 150, ink) + tree(34, 392, 104, '#102a40') + sprig(18, 380, 24, .7, '#2f7a7c'))
    + title('SPADES', cream);
}


const crow = (ink: string) => `${cut(ink, 'M-36 30-58 52l12-1-3 8 20-12Q-2 48 15 28 30 8 24-14l20-3Q30-32 14-32-2-31-7-14-14 8-36 30Z')}
  ${cut('#7a3150', 'M-38 32Q-14 28 4-4 10 18-10 32-24 40-38 32Z')}${cut('#5b2242', 'M-24 34Q-8 26 4 8 2 24-10 32Z')}
  ${dot(16, -18, 3.4, cream)}${dot(17, -18, 1.7, ink)}${line(ink, 3, 'M0 44 3 58m9-22 4 20M-4 59H11m-1-3H25')}
  ${cut(gold, 'M-1-31-5-52 5-43 13-57 19-43 31-49 25-28Q12-37-1-31Z')}${dot(-5, -53, 2.6, '#ffe6a6')}${dot(13, -58, 2.8, '#ffe6a6')}${dot(31, -50, 2.6, '#ffe6a6')}`;
export function hearts() {
  const ink = '#471530', deep = '#6c2342';
  return paper('#f9b469') + cut('#f58c57', 'M0 158q80-18 160-3t140-8v233H0Z') + cut('#ec6a50', 'M0 214q90-18 170-3t130-6v175H0Z')
    + rays(66, 160, 48, '#ffd27a') + dot(66, 160, 46, '#ffe6a6')
    + cut('#fbd08a', 'M206 116q24-15 46-3 18-9 48 3v8H190Z')
    + cut('#b84a55', 'M0 262 52 206l34 30 40-48 48 56 40-34 36 30 50-42v90H0Z') + cut('#8f3150', 'M0 288q80-30 160-14t140-10v116H0Z')
    + at(150, 344, 0, 1.74, cut(ink, 'M-6 4Q-1-24-5-42L-26-68l4-4L-2-51 16-74l5 4L5-43Q4-22 9 4Z') + at(0, -72, 0, 1.12, cut('#a82834', HEART) + at(-1.4, -2, 0, .95, cut('#d8372f', HEART))
      + cut('#f4694a', 'M-36-36Q-37-54-24-56-12-55-7-44-20-52-27-47-34-43-36-36Zm45-9Q17-56 29-53 38-48 38-38 32-48 24-47 15-47 9-45Z')
      + cut('#a82834', 'M-26-24l12 14-5 1Zm40-10 6 17-7-1ZM-8-34l7 13-6 0Zm-6 34 9 11-6 1ZM28-22l3 11-9 5Z')))
    + cut(deep, 'M0 338q70-26 150-10t150-8v60H0Z')
    + line(ink, 6, 'M150 300Q156 250 194 232T246 208') + line(ink, 4, 'M200 230Q222 236 232 246')
    + cut('#7d1f2c', 'M246 208q3-12 15-11-3 12-15 11Zm-14 38q11-2 14 8-11 2-14-8Zm-54-6q-10-6-6-16 10 6 6 16Z')
    + at(196, 166, 0, .95, crow('#2a0d22'))
    + repeat(4, i => at([42, 88, 214, 252][i], [352, 360, 356, 346][i], [-16, 12, -8, 18][i], [.34, .25, .27, .36][i], cut('#ff7b52', HEART) + line('#2a0d22', 7, 'M0-42q2-14 10-18')))
    + cut(ink, 'M0 366q90-14 170-4t130-6v24H0Z') + mirror(sprig(10, 380, 22, .72, '#a83a52') + sprig(34, 386, 34, .5, '#ffb054'))
    + bird(238, 176, .5, deep) + bird(262, 160, .38, deep)
    + title('HEARTS', ink);
}

/** One tile of the long run, standing on its end and leaning. */
function standing(x: number, y: number, k: number, lean: number, pips: string) {
  return at(x, y, 0, k, `<path fill="#0d3b36" opacity=".34" d="M-4 2 40-6 52 0 16 10Z"/><g transform="rotate(${lean})">
    ${cut('#c49a55', 'M15-62 25-66Q28-66 28-62V-6L16 0Z')}${cut('#fff6df', 'M-16-60Q-16-64-12-64H12Q16-64 16-60V-3Q16 1 12 1H-12Q-16 1-16-3Z')}${cut('#fffdf4', 'M-12-64-2-69H25L15-63Z')}
    ${line('#b99a63', 1.6, 'M-12-31.5H12')}${pips}</g>`);
}
const pipsFor = (a: number[][], b: number[][], ink: string, other: string) =>
  a.map(([x, y]) => dot(x * 8, -47 + y * 8, 3.4, ink)).join('') + b.map(([x, y]) => dot(x * 8, -16 + y * 8, 3.4, other)).join('');
const five = [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], three = [[1, -1], [0, 0], [-1, 1]], two = [[1, -1], [-1, 1]], one = [[0, 0]], four = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
export function dominoes() {
  const faces = [pipsFor(two, five, '#1f7d4f', '#b0640a'), pipsFor(five, three, '#b0640a', '#cf3a2c'), pipsFor(three, four, '#cf3a2c', '#6d3b7d'), pipsFor(four, one, '#6d3b7d', '#2372b5'), pipsFor(one, two, '#2372b5', '#1f7d4f')];
  // From the far shore round two bends to your feet.
  const n = 15;
  const run = repeat(n, i => {
    const t = (i / (n - 1)) ** 1.08, k = .19 + t * t * .92;
    return standing(146 + Math.sin(t * 7.1 + .7) * (34 + 54 * t) + 2 * t, 216 + t * t * 146, k, t > .74 ? (t - .74) * 66 : 0, faces[i % 5]);
  });
  return paper('#f2b341') + cut('#f7c661', 'M0 128q80-20 150-6t150-10v120H0Z') + rays(214, 146, 40, '#ffe39a') + dot(214, 146, 38, '#fff0bd')
    + cut('#fff0cf', 'M20 122q26-16 48-3 20-9 40 5l14 6H8Z')
    + cut('#3f7f8d', 'M0 214 46 142l26 30 40-62 52 80 32-30 34 40 32-34 38 48v30H0Z') + cut('#fdf1d6', 'M46 142 30 167l10-4 6 8 8-9 6 4Zm66-32-20 32 11-4 8 11 9-11 10 7Zm150 56-12 13 8-1 4 6 6-6 7 2Z')
    + cut('#2f7a5c', 'M0 214q80-26 160-8t140-8v182H0Z') + grove(4, 224, [34, 46, 30, 50, 38, 28], '#1c5a4a', 14) + grove(222, 216, [26, 34, 44, 36, 48, 40], '#1c5a4a', 14)
    + cut('#409271', 'M0 262q90-30 170-10t130-14v142H0Z') + cut('#57a981', 'M0 322q100-34 190-14t110-14v86H0Z')
    + cut('#1f6c55', 'm28 288 6-14 3 13 7-9-1 13H26Zm232 22 5-13 4 12 7-8-1 12h-17ZM52 346l5-13 4 12 7-8-1 12H50Z')
    + run
    + sprig(8, 384, 22, .84, '#174a3e') + sprig(38, 390, 36, .6, '#ec6a3a') + sprig(64, 392, 20, .42, '#174a3e')
    + title('DOMINOES', coal);
}

