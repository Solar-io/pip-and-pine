import { bird, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title } from './print';
import { at, cut, glint, gold, line, mirror, paper } from './ink';

export function rally() {
  const wheel = dot(0,0,35,coal) + dot(0,0,23,cream) + dot(0,0,17,orange) + dot(0,0,9,coal) + dot(-2,-2,4,gold);
  const squares = repeat(14,i=>cut(i%2?coal:cream,`M${i*24} 0h24v24h-24Zm24 24h24v24h-24Z`));
  return paper('#f8bc48') + dot(208,175,70,'#ffeda6') +
    cut('#d86a29','M0 165 69 126 118 162 177 135 257 174 300 136V380H0Z') +
    grove(0,224,[92,62,78,42,61,33,46,47,39,55,76,51,106,86,132],pine,22) +
    cut('#2c5c51','M0 192 300 229V380H0Z') + cut(coal,'M0 240 300 277V380H0Z') +
    at(-39,356,-9,.99,squares) + cut(cream,'M0 232 103 239 28 241ZM0 265 89 260 0 272ZM0 304 122 275 59 295Z') +
    at(155,245,-9,1,
      at(-64,21,0,.85,wheel) + at(96,27,0,.76,wheel) +
      cut('#b83220','M-107-50H-60L-59-33H-104ZM-96-29H12L27-41H65L113-2 110 29H-72Z') +
      cut(orange,'M-119-36H-9L34-27H80L115 3 103 15H-96Z') +
      cut(cream,'M-105-22H85L98-13H-84Z') + cut(gold,'M8-4 83 1 73 12H20Z') +
      line(coal,8,'M-11-29l43-32M23-73 43-50') +
      cut('#88442a','M-64-36Q-64-89-23-88L14-55 0-33Z') +
      cut(cream,'M-69-68Q-69-121-12-112 13-104 10-79L35-66 10-46H-51Z') +
      cut(coal,'M-43-88Q-10-91 13-83L19-63-24-66Z') + dot(-4,-76,5,cream) +
      cut(orange,'M-77-75Q-66-128-12-110L-50-86 5-100 11-90-41-86-53-57Z') +
      cut(coal,'M14-71 36-64 21-56Z') + cut(gold,'M-49-45H11L-41-32-143-88-87-78-120-104Z') +
      at(-70,32,0,1.14,wheel) + at(56,35,0,.95,wheel) + dot(93,-6,14,coal) + dot(94,-7,10,cream) + dot(-113,-19,6,gold)) +
    at(150,66,-6,1,`<g transform="skewX(-10) translate(-150 -66)">${title('PINE',coal,139,20,33,1)}${title('RALLY',coal,205,61,47,1)}</g>`);
}

export function star() {
  const scout = cut('#ec6434','M-27 6-18-7-6-3 0-19 6-3 18-7 27 6 7 4 0 11-7 4Z') + dot(0,-3,4,gold);
  return paper('#193452') + repeat(30,i=>dot(14+i*63%270,104+i*73%248,i%3===0?2:1,cream)) +
    dot(50,182,49,'#3da6aa') + cut('#297782','M1 182Q36 146 96 168L98 192Q73 169 1 201ZM14 215Q49 182 94 202L81 220 31 227Z') +
    `<ellipse cx="50" cy="182" rx="88" ry="14" transform="rotate(-24 50 182)" stroke="${gold}" stroke-width="7"/>` +
    dot(272,382,145,'#d55030') + dot(219,297,26,'#ac3c2a') + dot(278,322,14,'#ac3c2a') +
    cut('#702d31','M111 380Q200 298 300 335V380Z') +
    at(174,130,25,.6,scout) + at(216,132,25,.52,scout) + at(238,164,25,.6,scout) +
    glint(91,116,9) + glint(264,108,8,gold) + glint(271,222,13) + glint(45,281,8,gold) +
    at(148,246,38,1,
      cut(orange,'M-25 46 0 188 24 46Z') + cut(gold,'M-17 46 0 136 17 46Z') + cut(cream,'M-10 46 0 97 10 46Z') +
      cut('#10303c','M0-103 29-25 88 46V64L25 40 17 66H-17L-25 40-88 64V46L-29-25Z') +
      cut('#eb562d','M-25-26-83 44V58L-15 26H15L83 58V44L25-26Z') +
      cut(cream,'M-25-15-71 39-23 10ZM25-15 71 39 23 10Z') + cut(cream,'M0-102Q-48-22-20 48H20Q48-22 0-102') +
      cut('#72b8b6','M0-102Q48-22 20 48H0Z') + cut(orange,'M0-102Q-19-71-19-56H19Q15-78 0-102M-24 32H24L20 47H-20Z') +
      dot(0,-23,22,coal) + dot(0,-23,17,'#3992a0') + dot(-5,-30,6,cream) + line(coal,6,'M-84 50V9M84 50V9') +
      line(gold,4,'M-84 0v-36M84-4v-37')) + title('STAR',cream,165,22,43,6) + title('PATROL',cream,188,76,28,1);
}

export function reef() {
  const coral = line('#ef6432',11,'M0 0V-72M0-17Q-24-23-24-48V-60M0-31Q23-31 23-54V-86M23-62Q42-63 42-77');
  const ball = dot(0,2,18,coal) + dot(0,0,17,cream) + cut('#4fd0b4','M14.6-7.6Q17 10 1 17-7 17-9.6 13.6 5 12.6 9.6 3 12-2 14.6-7.6Z') + dot(-6,-6,4.4,'#ffffff');
  // The same shells as on the reef: a coal edge, a thick side and a face on the lid.
  const block = (lid: string, side: string, face = '') => `<rect x="-24" y="-13" width="48" height="26" rx="8" fill="${coal}"/><rect x="-22" y="-11" width="44" height="22" rx="6" fill="${side}"/>` +
    `<rect x="-22" y="-11" width="44" height="17" rx="6" fill="${lid}"/>` + face;
  const pair = (y: number, ink: string) => dot(-4,y,1.9,ink) + dot(4,y,1.9,ink);
  const pink = block('#ff9d92','#b8465f',line('#d95f73',3,'M0 5V-8M0 5-10-7M0 5 10-7M0 5-18-3M0 5 18-3'));
  const crab = block(gold,'#c97a26',dot(-16,-2,5,'#ff8f36') + dot(16,-2,5,'#ff8f36') + dot(-4.4,-4,4,cream) + dot(4.4,-4,4,cream) + pair(-3.4,coal));
  const sun = block('#fb6a3a','#a93526',line('#ffcb57',3,'M-20-3H20M-14-9 14 4M14-9-14 4') + dot(0,-2.6,8,'#ffe083') + pair(-3.6,'#7c2b1c') + line('#7c2b1c',1.4,'M-2.6 0Q0 2.4 2.6 0'));
  const clam = block('#62dcc0','#1c8f86',cut(coal,'M-21-6H21Q15 5 0 5T-21-6Z') + cut('#ff9d92','M-12 1Q0-6 12 1 0 6-12 1Z') + dot(0,-1,4.8,cream) +
    cut('#62dcc0','M-21-8V-5Q-17.5 0-14-5-10.5 0-7-5-3.5 0 0-5 3.5 0 7-5 10.5 0 14-5 17.5 0 21-5V-8Z'));
  const wall = [[pink,clam,crab,clam,pink],[crab,sun,sun,crab,pink],[clam,pink,'',crab,sun]];
  const wing = cut(coal,'M0-14C20-15.4 42-14.4 55.4-9.4Q50 4 42 11.4 36 5 30 15.4 24 8 14 17H0Z') + cut('#ff7a45','M0-11C20-12.6 41-11.6 52-7.4Q46 1 41 7 35 1.4 29 11.4 23 3.4 13 14H0Z') +
    cut(gold,'M0-11C20-12.4 40-11.2 50.4-7.4L41-4.6 20-5.4 0-4Z') + line('#cf4a2e',2,'M16-4 28 8M24-5 40 4');
  const ray = line(coal,7,'M0 14Q4 30 17 36') + line(gold,3.6,'M0 14Q4 30 17 36') + wing + `<g transform="scale(-1 1)">${wing}</g>` +
    dot(0,5,19,coal) + dot(0,5,16.6,'#ff7a45') + `<ellipse cx="0" cy="9" rx="13.6" ry="10" fill="${cream}"/>` +
    dot(-6.6,3.4,5.8,coal) + dot(6.6,3.4,5.8,coal) + dot(-6.6,3.4,4.6,'#ffffff') + dot(6.6,3.4,4.6,'#ffffff') + dot(-5.8,1.6,2.7,coal) + dot(7.4,1.6,2.7,coal) + line(coal,1.8,'M-3.4 11Q0 14.4 3.4 11');
  return paper('#75d2cb') + dot(55,150,32,'#fff49e') + bird(250,111,.4) + bird(271,120,.26) +
    cut('#05858b','M0 140Q36 130 75 143T166 140 247 136 300 138V380H0Z') +
    cut('#12566a','M0 214Q142 239 300 182V380H0Z') + cut('#0d4457','M0 322Q90 296 162 318T300 300V380H0Z') +
    wall.map((row,j) => row.map((art,i) => art && at(50+i*50,161+j*28,0,1,art)).join('')).join('') +
    cut('#ffcc59','M150 199 157 212 172 204 169 219 184 226 168 231 171 246 157 238 147 250 144 235 129 235 139 224 130 211 145 214Z') +
    line(cream,3,'M160 240l14 16M150 246l12 24M174 236l8 10') + at(184,272,0,.92,ball) +
    mirror(sprig(12,390,16,1.16,pine)) + at(28,376,-9,.95,coral) + at(272,369,4,.8,coral) + at(150,320,-5,1.62,ray) +
    title('REEF',coal,170,23,44,6) + title('BREAK',coal,166,78,31,1);
}
