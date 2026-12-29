import { at, cut, glint, gold, line, paper } from './ink';
import { coal, cream, dot, grove, rays, repeat, sprig, title } from './print';

const mustard = '#eeb032', amber = '#c2751f', butter = '#ffd96b', rust = '#c9552b', brick = '#8a2f24', iron = '#5f7580', slate = '#3a4a56', steel = '#b9cdc9';
const teal = '#1f8a72', deep = '#0f5a50', felt = '#dba24a', tan = '#98602f', coral = '#ff3a55', maw = '#3b1220';
const inked = (ink: string, d: string, w = 6) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;
const limb = (ink: string, w: number, d: string) => line(coal, w + 8, d) + line(ink, w, d);
const rivets = (...at: number[]) => repeat(at.length / 2, (i) => dot(at[i * 2], at[i * 2 + 1], 2.6, coal) + dot(at[i * 2] - 0.6, at[i * 2 + 1] - 0.8, 1.4, butter));

// A red evening behind the firs.
function dusk() {
  return paper('#c23f28') + rays(196, 214, 132, '#e8662f') + dot(196, 214, 128, '#f08a35') + dot(196, 214, 104, '#ffb344') + dot(196, 214, 80, '#ffd67a') +
    grove(-10, 330, [150, 188, 128, 104, 86, 70, 62], '#7d2b2d', 19) + grove(232, 330, [96, 128, 176, 150, 190], '#7d2b2d', 19) +
    grove(-16, 352, [118, 92, 128, 84, 66, 52, 44, 38, 34], '#1b5a4c', 17);
}

// A round saw, `n` teeth, all leaning the way it turns.
function saw(r: number, n: number) {
  const points = repeat(n, (i) => {
    const a = (i / n) * Math.PI * 2, b = a + (Math.PI * 2 / n) * 0.72, p = (q: number, k: number) => `${(Math.cos(q) * k).toFixed(1)} ${(Math.sin(q) * k).toFixed(1)}`;
    return `${i ? 'L' : 'M'}${p(a, r)}L${p(b, r * 0.78)}`;
  });
  return inked(steel, points + 'Z', 5) + dot(0, 0, r * 0.58, '#8da5a6') + `<path stroke="#e9f3e8" stroke-width="4" d="M${-r * 0.5} ${-r * 0.24}A${r * 0.55} ${r * 0.55} 0 0 1 ${r * 0.1} ${-r * 0.54}"/>` + dot(0, 0, r * 0.26, coal) + dot(0, 0, r * 0.15, gold);
}

// The Sawjaw: a log hauler that has started on the forest, and on anyone in the way.
function hauler() {
  const lamp = (x: number, y: number, r: number) => dot(x, y, r + 7, coal) + dot(x, y, r + 2, '#8e1530') + dot(x, y, r, coral) + dot(x - 1, y - 1, r * 0.62, '#ff93a0') + dot(x - 1, y - 2, r * 0.36, '#fffdf2');
  const teeth = (n: number, x: number, step: number, y: number, slope: number, h: number) => repeat(n, (i) => inked('#fff3da', `M${x + i * step} ${y + i * slope}l${step / 2} ${h} ${step / 2} ${-h + slope}Z`, 4));
  const hinge = (turn: number, art: string) => `<g transform="rotate(${turn} 98 22)">${art}</g>`;
  return (
    // Smoke, stacks, its last meal.
    `<g fill="#6b2a30">${repeat(5, (i) => `<circle cx="${104 + i * 9}" cy="${-128 - i * 15}" r="${10 + i * 3}"/>`)}</g>` +
    inked(slate, 'M92-60V-116H112V-60Z') + inked(rust, 'M87-118H117V-105H87Z', 5) +
    inked(rust, 'M66-70L150-84V60H60Z') + cut(brick, 'M70 14H150V60H64Z') + cut('#e88043', 'M70-64L150-77V-66L69-53Z') +
    // The gullet, and what it chews with.
    cut(maw, 'M92 18L-116-34-108 112 30 104Z') + dot(20, 36, 70, '#6e1a2c') + at(-46, 30, 10, 1, saw(38, 11)) + at(30, 30, 0, 1, saw(50, 13)) +
    // Lower jaw: a dozer blade filed to points.
    hinge(-7, teeth(7, -118, 25, 74, -4, -27) +
    inked(iron, 'M100 22L74 44 30 58-34 68-122 74-138 92-122 122-74 134 0 126 70 108 122 74 128 34Z') +
    cut(slate, 'M126 60L122 74 70 108 0 126-74 134-122 122-128 111-74 118 0 110 66 92 112 60Z') + cut('#8fa5aa', 'M-120 79L-34 73 32 63 74 49 72 55 34 69-34 79-122 86Z') +
    `<path fill="${gold}" d="M-104 88l22-2-16 42-20-5ZM-58 84l22-2-15 48-22 2ZM-12 80l22-4-14 46-23 4Z"/>`) +
    // Upper jaw: bonnet, brow, two lamps, a row of rip teeth.
    hinge(8, teeth(8, -128, 25, -14, 3.4, 30) +
    inked(mustard, 'M96 26L122-26 104-74 62-104-16-112-88-94-130-56-140-18-126-8 26 16Z') +
    cut(amber, 'M96 26L122-26 112-52 92-10 28 0-122-22-139-22-126-8 26 16Z') + cut(butter, 'M54-100L-16-106-82-90-116-62-84-80-14-94 60-86Z') +
    cut(rust, 'M118-40Q100-38 98-26 86-26 84-14L106 4 120-24ZM-40-109Q-36-96-22-98-12-88-2-98L-8-111-16-112Z') +
    repeat(4, (i) => line(coal, 5, `M${-130 + i * 10} ${-42 - i * 9}L${-126 + i * 10} ${-24 - i * 2}`)) +
    lamp(-66, -50, 15) + lamp(12, -46, 22) +
    inked(iron, 'M62-88L-8-74-88-84-90-68-12-48 64-62Z', 5) + cut('#8fa5aa', 'M58-83L-8-69-86-79-86-75-10-62 60-76Z') +
    rivets(84, -70, 104, -40, 72, -10, 44, 2, 12, -4, -24, -10, -76, -72, -14, -60, 48, -72)) +
    dot(98, 22, 17, coal) + dot(98, 22, 11.5, gold) + dot(98, 22, 5, coal)
  );
}

// Ranger Juniper, off the ground and not sorry.
function ranger() {
  const burst = 'M0-30L8-13 25-22 20-5 44 0 20 6 26 23 8 14 0 31-6 13-22 20-14 3-27-2-12-8-20-23-5-13Z';
  return (
    // Scarf, tail, far leg.
    inked('#ef5a2c', 'M-4-46C-28-66-46-40-72-54-88-62-98-52-110-60-104-40-90-34-74-38L-86-22C-64-18-52-30-38-28-24-26-14-32-2-34Z', 5) +
    cut('#b5381f', 'M-74-38C-52-34-42-46-26-42-16-40-8-40-2-38V-34C-14-32-24-26-38-28-52-30-64-18-86-22Z') +
    inked('#465a66', 'M-20-4Q-40-8-44 6-32 14-18 8Z', 5) +
    limb('#465a66', 15, 'M-8 6L-30 26-54 24') + inked('#6b2f24', 'M-48 14L-52 36-74 42Q-84 34-76 26L-62 22-60 10Z', 5) +
    // Near leg, knee up.
    limb('#647f8c', 17, 'M8 8L36 12 32 38') + inked('#8f4028', 'M22 34H42L46 46Q60 48 58 58H22Z', 5) + line('#c96a40', 4, 'M26 40H40') +
    // Coat, belt, badge of office.
    inked(teal, 'M-18-42Q4-54 24-40 32-14 26 14 2 24-22 12-28-16-18-42Z') + cut(deep, 'M-19-38Q-24-14-20 11L-8 15Q-14-14-4-44Z') + line(coal, 9, 'M-22 2Q4 12 27 2') + line(gold, 4, 'M-21 2Q4 11 26 2') +
    // The launcher: a stove valve, a drainpipe, a grudge.
    at(22, -20, -31, 1.06, inked('#8a5a1c', 'M-22-7H16V9H-22Z', 5) + inked(gold, 'M2-12H62V12H2Z') + cut('#b9741f', 'M5 3H59V9H5Z') + cut('#fff0b0', 'M6-8H58V-4H6Z') + inked(rust, 'M18-15H30V15H18Z', 5) +
      inked('#ffcf5c', 'M60-12L80-20V20L60 12Z') + at(100, 0, 0, 0.98, inked('#ff7a2b', burst, 5) + at(-2, 0, 0, 0.72, cut(gold, burst)) + at(-3, 0, 0, 0.42, cut('#fffdf2', burst)))) +
    limb(teal, 14, 'M-8-34L4-6 34-20') + dot(36, -21, 12, coal) + dot(36, -21, 8.5, '#2b3a44') +
    // Badger, and the hat.
    at(6, -64, -9, 1,
      inked('#4a5a64', 'M-26-6Q-34-22-22-26-12-26-12-12Z', 5) +
      inked('#fff7e4', 'M-28 6C-30-18-10-28 10-26 30-24 38-10 46 0 54 8 48 18 36 18 22 26-22 30-28 6Z') +
      cut('#d8c9b4', 'M-27 8Q-12 22 14 19 30 18 46 14 40 20 34 19 20 27-22 28L-27 8Z') +
      cut('#22303a', 'M-26-6Q-8-14 10-12 28-8 42 2 26 10 8 8-12 8-28 12-30 2-26-6Z') +
      dot(14, -2, 7.5, '#fffdf2') + dot(16, -1.5, 4.6, coal) + dot(14.5, -3.5, 1.7, '#fffdf2') + line(coal, 5, 'M4-11L25-7') +
      inked(coal, 'M42-2Q54-2 53 5 50 11 43 8Z', 2) + line(coal, 3.5, 'M24 17Q32 19 38 14') +
      inked(felt, 'M-22-20C-26-46-16-56-4-50 6-58 22-52 24-18Z') + cut(tan, 'M-20-22C-23-42-18-50-10-50-14-40-12-28-8-19Z') + line('#ffdf8c', 4, 'M8-48Q17-44 18-32') +
      line(coal, 11, 'M-22-23Q0-30 25-21') + line(teal, 6, 'M-22-23Q0-30 25-21') +
      inked(felt, 'M-46-10C-42-24-18-27 4-26 28-24 50-14 54-4 34-10 16-14-2-14-18-14-34-12-46-10Z', 5) + line('#ffdf8c', 3, 'M-32-18Q0-24 34-13')) +
    inked('#ef5a2c', 'M-16-44Q2-36 24-42 26-34 20-31 0-26-18-33Z', 5)
  );
}

export function rustwood() {
  return dusk() +
    at(202, 208, -3, 0.92, hauler()) +
    cut('#17473d', 'M0 330Q70 308 150 326T300 318V380H0Z') + cut(coal, 'M0 356Q80 338 160 352T300 346V380H0Z') +
    // Stumps it left, and splinters.
    at(246, 342, 0, 1, inked('#7a4326', 'M-34 26L-28-8H28L36 26Z') + `<ellipse cx="0" cy="-9" rx="29" ry="10" fill="#f0c88a" stroke="${coal}" stroke-width="5"/><ellipse cx="0" cy="-9" rx="16" ry="5" stroke="#b87a3e" stroke-width="3"/>`) +
    sprig(8, 382, 18, 1, '#2f8168') + sprig(196, 392, -8, 0.8, '#2f8168') + sprig(292, 392, -20, 1, '#2f8168') +
    at(80, 288, 0, 1, ranger()) +
    glint(40, 150, 8) + glint(262, 300, 7, butter) +
    title('RUSTWOOD', cream);
}
