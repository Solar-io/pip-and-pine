import { bird, coal, cream, dot, grove, orange, pine, repeat, sprig, title } from './print';
import { at, cut, glint, gold, line, mirror, paper } from './ink';

export function lanes() {
  const lamp = `<circle r="59" fill="${gold}" opacity=".12"/>` +
    cut(coal,'M-38 39-31 29H-25L-31-24H-39L-10-40-5-53H5L10-40 39-24H31L25 29H31L38 39V46H-38Z') +
    cut(orange,'M-26-19H26L20 27H-20Z') + cut(gold,'M-15-19H15L11 27H-11Z') +
    cut(cream,'M-1 22Q-16 17-5 2L-4 8Q5 1 1-13 21 15-1 22Z') +
    line(coal,4,'M-16-20l4 49M16-20l-4 49') + cut('#eb6332','M-26-28-4-40 9-28ZM-31 36H27L0 32Z') + dot(0,-52,4,gold);
  return paper('#243956') + dot(182,155,49,'#fe9760') + glint(61,110,7) + glint(251,84,5) + glint(105,133,4,gold) +
    cut('#a35449','M0 132 81 159 114 139 175 164 273 111 300 133V380H0Z') +
    grove(0,204,[80,47,68,49,37,43,65,48,54,46,57,41,57,82,95],coal,22) +
    repeat(4,i=>at(-30,181+i*48,i%2===0?-3:3,1,
      cut(i%2===0?'#22625d':'#17444a','M0 0H360V90H0Z') +
      cut('#f39b4b','M0 0H360V15H0Z') + line(coal,6,'M0 18H360') +
      repeat(8,j=>cut(cream,`M${40*j} 5h12v5h-12Z`)) + at([238,80,264,133][i],-10,0,[.42,.58,.75,1.19][i],lamp))) +
    mirror(sprig(5,391,17,1.04,pine) + sprig(22,390,47,.73,'#5a9475')) +
    title('LANTERN',cream,226,24,39,5) + title('LINES',cream,146,73,29,0);
}

export function quarry() {
  const bastion = cut('#622e26','M-40 0-32-64-43-78V-106H-25V-94H-10V-106H10V-94H25V-106H43V-78L32-64 40 0Z') +
    cut('#f18a43','M-40-80V-103H-29V-91H-7V-103H7V-91H17V-80ZM-29-62H14L17 0H-36Z') +
    cut('#ffda7d','M-42-78H41L34-70H-36ZM-32-40H-13V-32H-33ZM-14-29H0V-21H-14ZM-32-13H-20V-5H-34Z') +
    cut(coal,'M-17-42V-53Q-10-66-4-53V-42ZM-10 0V-20Q1-36 12-20V0Z') +
    line(coal,4,'M0-106V-139') + cut('#18756a','M2-139 40-128 2-119Z');
  return paper('#f6bf6c') + dot(150,160,59,'#fff0ba') + bird(60,117,.42) + bird(79,108,.28) +
    cut('#db6334','M0 149 44 137 64 185 93 178 112 202 188 186 209 153 240 146 256 112 300 101V380H0Z') +
    cut('#973722','M0 130 18 138 25 186 51 198 62 219 251 201 272 121 300 122V380H0Z') +
    cut('#f9904c','M0 242 114 213 300 225V380H0Z') +
    at(142,260,-5,1,`<g transform="scale(1 .6) rotate(33)">
      ${['#712e27','#ffdb84'].map((c,i)=>at(0,12-i*21,0,1,line(c,24,'M-191 96H-46V-13H48V66H0M-12 194V113H97V-65H-96V46H-146V-116H52M146-93V111H209M-40-114V-177H152'))).join('')}
    </g>`) +
    at(72,259,0,.83,bastion) + at(198,216,0,.65,bastion) + at(228,339,0,.86,bastion) +
    cut('#672923','M0 300 83 334 119 380H0ZM300 302 209 361 174 380H300Z') +
    mirror(sprig(0,395,32,1.07,pine) + sprig(14,390,61,.86,gold)) +
    // Cut a Q from the original O without altering the shared alphabet.
    title('QUARRY'.replace('Q','O'),coal,201,24,41,6) + cut(coal,'M64 57 73 56 84 72 74 72Z') + title('KEEP',coal,141,77,30,0);
}
