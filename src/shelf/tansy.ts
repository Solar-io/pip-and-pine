import { at, cut, glint, gold, line, paper } from './ink';
import { bird, coal, cream, dot, grove, repeat, title } from './print';

const teal = '#1f8a8c', deep = '#0f4a55', fur = '#ed6526', rust = '#b83a1f', light = '#ffa24a', earth = '#7c3f2a', dark = '#4a2028';
const inked = (ink: string, d: string, w = 6) => `<path fill="${ink}" stroke="${coal}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;
const limb = (ink: string, w: number, d: string) => line(coal, w + 8, d) + line(ink, w, d);

// A mint morning, and the keep at the far end of the trail.
function country() {
  const keep = cut('#6fae9f', 'M-15 80V-2H-19V-14H-12V-8H-5V-14H5V-8H12V-14H19V-2H15V80Z') + cut('#4b9085', 'M5-14V-8H12V-14H19V-2H15V80H6Z') +
    cut('#6fae9f', 'M22 80V22L31 6 40 22V80Z') + line('#4b9085', 2.5, 'M0-12V-38') + cut('#e8552f', 'M1-38Q12-43 24-34 14-32 1-26Z') +
    cut('#ffe7a6', 'M-6 10Q0 2 6 10V22H-6Z');
  return paper('#a9dac4') + dot(150, 206, 124, '#c3e5c6') + dot(150, 206, 101, '#e2eec5') + dot(150, 206, 78, '#fff3cd') +
    cut('#fff6dc', 'M0 214L36 156 58 184 84 149 132 226V300H0ZM190 232L252 158 300 214V300H190Z') +
    cut('#8cc4b4', 'M36 156L58 184 52 200 40 188 24 212 0 214V240H60ZM84 149L132 226V250H70L92 206 82 190 70 198ZM252 158L300 214V250H250L262 214 248 196Z') +
    at(250, 182, 0, .92, keep) +
    cut('#86c48c', 'M0 238Q70 208 150 242T300 226V340H0Z') +
    grove(-6, 292, [58, 74, 62, 88, 66, 51, 43, 36, 30], '#3f9d78', 15) + grove(196, 292, [28, 36, 45, 40, 56, 50, 66, 58], '#3f9d78', 15) +
    cut('#2f8168', 'M0 274Q80 262 150 280T300 268V345H0Z');
}

// Two banks and the drop between them, where somebody large is waiting.
function banks() {
  const eye = cut(gold, 'M-13-5Q-1-9 12 5-4 11-13-5Z') + cut(coal, 'M-3-4Q4-2 3 6-3 6-3-4Z');
  return cut(coal, 'M96 300H214V380H96Z') +
    // Old Grumblemoss, mostly eyes, snout and tusks.
    cut('#35505a', 'M102 380Q100 338 122 329L113 311 136 324Q155 317 175 324L195 310 190 330Q210 340 208 380Z') +
    cut('#5b8f4c', 'M120 330Q155 308 191 330 181 336 174 330 167 341 157 332 148 343 140 331 131 339 120 330Z') +
    at(134, 346, 10, .95, eye) + at(177, 346, -10, .95, `<g transform="scale(-1 1)">${eye}</g>`) +
    cut('#54707a', 'M136 380Q132 358 155 356 179 358 175 380Z') + cut(coal, 'M143 368Q149 362 151 371 146 375 143 368ZM168 368Q162 362 160 371 165 375 168 368Z') +
    cut(cream, 'M134 380Q117 372 119 352 126 364 139 368ZM177 380Q194 372 192 352 185 364 172 368Z') +
    cut(earth, 'M0 310H100L107 330 101 352 106 380H0ZM300 304H206L199 326 206 348 200 380H300Z') +
    cut(dark, 'M100 310L107 330 101 352 106 380H92L89 352 95 332 88 314ZM206 304L199 326 206 348 200 380H212L217 348 210 328 218 308Z') +
    cut('#a45a35', 'M14 336Q30 328 48 336 32 344 14 336ZM232 342Q250 334 272 342 252 351 232 342ZM36 366Q52 359 70 366 54 373 36 366Z') +
    dot(72, 346, 5, '#e9b476') + dot(20, 356, 3.5, '#e9b476') + dot(286, 360, 5, '#e9b476') + dot(236, 364, 3.5, '#e9b476') +
    cut('#2e8b45', 'M0 300Q50 294 108 304L105 318 97 312 90 325 81 313 73 321 64 312 55 328 46 313 37 322 28 312 19 326 10 313 0 322ZM300 296Q250 290 198 300L202 314 210 308 217 322 226 309 234 318 243 308 252 323 261 308 270 317 279 307 288 321 300 309Z') +
    cut('#8fcb52', 'M0 300Q50 294 108 304L107 308Q50 300 0 306ZM300 296Q250 290 198 300L199 304Q250 296 300 302Z');
}

function courier() {
  const eye = (x: number, r: number) => `<ellipse cx="${x}" cy="-7" rx="${r}" ry="12" fill="#2a1420"/><ellipse cx="${x + .6}" cy="-1.5" rx="${r * .62}" ry="5" fill="#8d3d22"/>
    <ellipse cx="${x + 2.6}" cy="-12" rx="${r * .42}" ry="4.2" fill="#fffdf0"/>` + dot(x - 3, 0, 1.7, '#fffdf0');
  const ear = (x: number, y: number, a: number, far: boolean) => at(x, y, a, 1,
    inked(far ? rust : fur, 'M-14 9C-20-8-16-22-10-31L-13-44-6-40-2-56 4-41 11-46 9-31C16-20 17-6 13 9Z', 5) +
    cut(far ? '#7a2a22' : '#94331f', 'M-10-31L-13-44-6-40-2-56 4-41 11-46 9-31 5-24 1-31-3-22-6-30Z') +
    cut(far ? '#8a3024' : '#ffc08c', 'M-7 5Q-10-10-2-21 8-9 6 5Z') + (far ? '' : cut(fur, 'M-11 3Q0-3 10 3L12 15H-12Z')));
  const head = ear(24, -25, -4, true) +
    inked(fur, 'M-37 4C-41-24-20-37 5-37 30-37 44-21 43-3L48 4 42 7Q41 15 34 20L36 27 24 25Q12 32-4 28L-10 34-15 26-27 27-26 20-39 18-34 11-43 8Z', 5) +
    cut(rust, 'M-37 4Q-38-12-31-21-30 4-14 18L-15 25-26 26-25 20-38 18-33 11-42 8Z') +
    cut(cream, 'M44-1L47 4 42 7Q40 16 33 20L35 26 24 24Q14 28 5 24-2 14 10 7L20 0Q30-8 44-1Z') +
    cut('#ffdcae', 'M-6-7C-6-24 18-24 20-7 18 7-4 8-6-7ZM22-7C22-23 40-23 41-7 40 6 23 6 22-7Z') +
    eye(7, 8.6) + eye(31, 6.4) +
    inked('#8e1f2c', 'M13 11Q22 15 32 10 33 24 23 25 14 23 13 11Z', 3.5) + cut('#fffdf0', 'M18 12.5H28L27 18H19Z') + cut('#ff8061', 'M18 22Q23 18 28 21 24 25 18 22Z') +
    inked('#54202a', 'M18 2Q23-1 29 2 28 9 23 10 19 8 18 2Z', 2) +
    // Her post cap: soft crown, short peak, a brass button.
    inked(teal, 'M-31-22C-34-46-12-52 6-51 26-50 41-40 38-22Q14-34-31-22Z', 5) + cut(deep, 'M-30-23Q-32-37-22-43-23-32-14-28Z') +
    line('#74c8b8', 4, 'M-12-44Q2-48 18-45') + line(gold, 5.5, 'M-28-25Q-4-33 34-26') +
    inked(deep, 'M12-31Q38-33 53-19 38-17 26-20 18-22 12-31Z', 5) + dot(11, -39, 8.5, coal) + dot(11, -39, 6, gold) +
    ear(-22, -23, -36, false);
  const letter = at(0, 0, 14, 1, inked('#fff8e2', 'M-24-16H24V16H-24Z', 4) + line('#d9b98c', 3, 'M-22-14L0 4 22-14') + dot(0, 3, 8, coal) + dot(0, 3, 6.5, '#e8482c') + glint(0, 3, 4));
  return (
    // The tail: one sweep, lit along the top, ragged underneath.
    inked(fur, 'M128 262C96 268 84 236 60 232 38 228 26 244 14 262 4 224 14 180 52 170 98 158 124 198 142 228Z') +
    cut(rust, 'M126 259C96 264 86 234 62 229 40 225 28 240 16 255 24 226 40 214 60 214L62 204 74 218 78 208 88 226 94 216 102 236 109 228 116 246 128 240Z') +
    cut(light, 'M15 238C13 208 26 184 54 176 78 171 98 186 111 204 92 192 72 186 54 192 32 199 20 216 15 238Z') +
    // Far limbs, coat, near limbs.
    limb('#0f5a63', 13, 'M176 212L204 208 222 190') + limb(rust, 15, 'M154 256L186 262 204 250') +
    inked('#5b2c2b', 'M200 236L214 240Q216 246 224 246 232 250 226 258L206 264Q196 254 200 236Z', 5) +
    inked(teal, 'M142 196Q160 188 182 198 190 232 188 258 164 268 132 256 132 220 142 196Z') + cut(deep, 'M142 200Q136 226 136 252L150 257Q146 226 156 198Z') +
    line(gold, 6, 'M135 252Q160 264 187 255') + dot(176, 216, 4, gold) + dot(179, 234, 4, gold) +
    limb(fur, 16, 'M146 258L138 280 116 284') + inked('#7c3b30', 'M120 270L126 288Q116 300 104 296 98 304 90 298 88 284 100 274Z', 5) + line(gold, 5, 'M119 271L125 288') +
    line('#8a4a26', 6, 'M180 200L140 236') +
    at(134, 240, 14, .92, inked('#fff8e2', 'M-14-20L8-26 12-12H-12Z', 4) + inked('#9a5228', 'M-24-14H24V16Q24 22 18 22H-18Q-24 22-24 16Z', 5) + inked('#cf7f3a', 'M-24-14H24V-2Q0 14-24-2Z', 5) + dot(0, 4, 5.5, gold)) +
    inked(gold, 'M146 190C122 176 104 196 78 178L88 194 72 200C100 214 120 204 146 208Z', 5) +
    inked(gold, 'M138 192Q160 182 190 192 194 204 186 210 160 218 138 208Z', 5) + line('#fff0b0', 4, 'M146 194Q164 188 184 195') +
    at(170, 162, -7, 1.04, head) +
    limb(teal, 14, 'M154 216L178 230 206 218') + line('#74c8b8', 4, 'M158 214L178 226') + at(238, 184, 0, 1, letter) + dot(208, 216, 10, coal) + dot(208, 216, 7, '#6a2a26') +
    dot(224, 190, 9, coal) + dot(224, 190, 6, '#6a2a26'));
}

// The house alphabet on a shallow arc, but with the apostrophe tucked in.
function name() {
  const widths = [34, 34, 34, 34, 30, 16, 34];
  let x = 150 - widths.reduce((a, b) => a + b) / 2;
  return [...'TANSY’S'].map((letter, i) => {
    const mid = x + widths[i] / 2, t = (mid - 150) / 108;
    x += widths[i];
    return at(mid, 40 + t * t * 6, t * 5, 1, `<g transform="translate(-150 -20)">${title(letter, '#12434a', 34, 0, 40, 0)}</g>`);
  }).join('');
}

export function tansy() {
  return country() + bird(38, 132, .7, deep) + bird(62, 120, .45, deep) + banks() +
    `<g transform="translate(10 25) scale(.93)">${courier()}</g>` + name() + title('TRAIL', '#c43c1c', 152, 64, 30, 2);
}
