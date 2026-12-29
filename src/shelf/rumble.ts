import { at, cut, gold, line, paper } from './ink';
import { coal, cream, dot, repeat, title } from './print';

const night = '#1d5a63', bowl = '#174750', red = '#d8402a', deep = '#9c2a1e', clay = '#c9773c', dust = '#e5a762';

// A knobbly tyre taller than the bonnet, with the bright wheel set well inside it.
function wheel(x: number, y: number, r: number) {
  return at(x, y, 0, r / 50,
    repeat(16, (i) => `<rect x="-7" y="-55" width="14" height="13" rx="2.5" fill="${coal}" transform="rotate(${i * 22.5 + 6})"/>`) +
    dot(0, 0, 48, coal) + dot(0, 0, 35, '#24474b') + dot(0, 0, 28, coal) + dot(0, 0, 24, cream) + dot(0, 0, 17, red) +
    repeat(5, (i) => `<path fill="${cream}" transform="rotate(${i * 72 + 10})" d="M-3.5-18h7L2-5h-4Z"/>`) + dot(0, 0, 7, gold) +
    line('#4a6d6f', 2.6, 'M-40-17Q-31-37-10-42M-43 3q0-6 1-10'));
}

function stands() {
  const row = (y: number, sag: number, n: number, r: number, inks: string[]) => repeat(n, (i) => {
    const t = (i + .5) / n * 2 - 1;
    return dot(150 + t * 156, y - sag * t * t + (i * 7 % 3), r, inks[(i * 5 + (y % 4)) % inks.length]);
  });
  return cut(bowl, 'M0 168Q150 214 300 168V300H0Z') +
    row(186, 26, 27, 4.6, ['#3f7f84', '#e5a762', '#2b666c', '#cfd9b8', '#3f7f84']) +
    row(202, 26, 25, 5.2, ['#dd6a45', '#3f7f84', '#f1e0b4', '#2b666c', '#4b8d8f']) +
    row(219, 26, 23, 5.8, ['#3f7f84', '#f1e0b4', '#2b666c', '#ffbf43', '#4b8d8f', '#dd6a45']) +
    cut(cream, 'M0 208Q150 256 300 208V229Q150 277 0 229Z') +
    repeat(9, (i) => {
      const x = i * 36 - 4, y = (v: number) => 208 + 48 * (1 - ((v - 150) / 150) ** 2) * .5;
      return i % 2 ? cut(red, `M${x} ${y(x)}L${x + 36} ${y(x + 36)}V${y(x + 36) + 21}L${x} ${y(x) + 21}Z`) : '';
    });
}

const lamp = (x: number, y: number, lean: number) =>
  line(coal, 5, `M${x} ${y}V214`) +
  at(x, y, lean, 1, `<rect x="-27" y="-17" width="54" height="32" rx="4" fill="${coal}"/>` +
    repeat(6, (i) => dot(-17 + (i % 3) * 17, i < 3 ? -8 : 6, 6, '#fff6d8')));

function truck() {
  return (
    // Far side first: the other two wheels and the frame they hang from.
    wheel(-54, 56, 40) + wheel(48, 54, 40) +
    line(coal, 11, 'M-92 54 92 50') + line(gold, 5, 'M-34 50-18 10M-2 50-18 10M30 50 18 10') +
    line('#fff0c6', 2, 'M-34 42l10 3M-30 33l9 3M-10 42l10-3M-14 32l9-3') +
    cut(deep, 'M-120-8 116-14 108 14-112 18Z') +
    cut(red, 'M-126-40-38-42-30-46 40-48 112-40 124-20 120-4-122 2Z') +
    // Cab
    cut(red, 'M-42-40-24-86Q-22-92-14-92L28-92Q36-92 40-86L58-44Z') +
    cut('#17393e', 'M-26-46-14-80H4L4-46Z') + cut('#17393e', 'M12-46V-80H26L44-46Z') +
    cut('#8fc3bb', 'M-20-48-11-76H-3L-14-48Z') + cut('#8fc3bb', 'M20-48V-76H25L37-54Z') +
    // Flames licking back off the nose
    cut(gold, 'M122-22 84-34 48-33 66-26 14-28-22-20 22-17-18-8 40-8 24-1 92-5 120-6Z') +
    cut(cream, 'M121-18 92-27 70-26 80-21 44-20 66-15 48-10 120-10Z') +
    line(deep, 3, 'M-42-40V0M58-44 62-4') +
    cut(coal, 'M112-30H126V-20H113Z') + dot(117, -25, 5, '#fff6d8') + cut(coal, 'M104-6 130-8 126 8 106 10Z') +
    cut(coal, 'M-130-10H-114V6H-128Z') +
    // Roof lamps and pipes
    line(coal, 6, 'M-58-40-56-84') + line(cream, 3, 'M-59-44-57-80') + cut(coal, 'M-14-101H34V-92H-14Z') +
    repeat(4, (i) => dot(-8 + i * 12, -99, 4.6, gold)) +
    dot(-88, -24, 13, cream) + cut(coal, 'M-94-31h12v5l-5 13h-6l5-13h-6Z') +
    // Near wheels
    wheel(-90, 54, 51) + wheel(84, 50, 51)
  );
}

function flattened(x: number, y: number, ink: string, dark: string, lean: number) {
  return at(x, y, lean, 1,
    dot(-38, 13, 11, coal) + dot(38, 13, 11, coal) +
    cut(dark, 'M-66-2-58-10-34-12-22-20 4-15 18-21 34-11 60-9 68 2 64 12-66 12Z') +
    cut(ink, 'M-68 0-30-5-8-1 14-6 40-2 69 1 66 14H-67Z') +
    cut('#17393e', 'M-27-11-19-16-2-12 2-8-24-7ZM8-9 18-16 30-9Z') + line(cream, 1.6, 'M-20-15l7 7M-9-14l3 6M20-15l3 6') +
    dot(-60, 5, 3.4, cream) + dot(61, 5, 3.4, gold));
}

export function rumble() {
  return paper(night) +
    `<path fill="#fff0c6" opacity=".16" d="M34 112 0 150V300H190ZM266 112 300 150V300H110Z"/>` +
    lamp(34, 112, 9) + lamp(266, 112, -9) + stands() +
    cut(clay, 'M0 300Q60 262 122 288T300 268V380H0Z') + cut(dust, 'M0 318Q70 276 132 303 190 326 300 286V296Q200 336 128 314 66 293 0 332Z') +
    flattened(102, 328, '#7fb0a5', '#4f8079', -3) + flattened(214, 330, '#f0c25a', '#b98630', 4) +
    cut('#a65a2c', 'M0 350Q80 332 150 345T300 338V380H0Z') +
    repeat(17, (i) => at(18 + (i * 61) % 268, 304 + (i * 37) % 62, i * 40, .6 + (i % 4) * .22, cut(i % 3 ? '#8d4a24' : dust, 'M-6-3 2-7 7 0 1 6-6 4Z'))) +
    `<g fill="${dust}"><circle cx="30" cy="284" r="19"/><circle cx="52" cy="298" r="15"/><circle cx="12" cy="304" r="17"/><circle cx="8" cy="266" r="9"/><circle cx="52" cy="268" r="7"/></g>` +
    at(153, 218, -13, .98, truck()) +
    at(150, 56, -4, 1, `<g transform="translate(-150 -56)">${title('RUMBLE', gold, 236, 24, 46, 0).replace('translate(1 3)" opacity=".24" fill="' + cream, 'translate(1.5 4)" fill="' + coal)}${title('BOWL', cream, 138, 75, 34, 0)}</g>`);
}
