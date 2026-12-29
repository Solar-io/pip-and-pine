import { bird, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title, tree } from './print';
import { at, cut, die, glint, gold, line, mirror, paper } from './ink';
import { figure } from '../harbor/view/art';
import { RIBBON_SET } from '../ribbon/view/marks';
import { pawn } from '../ribbon/view/pieces';
import { figure as courier } from '../post/view/couriers';

const rust = '#a03326', mint = '#90d7b3', sea = '#197684', night = '#1a314c';
function heading(top: string, bottom: string, ink: string, width: number, sub = gold) {
  return title(top, ink, Math.min(246, top.length * 40), 26, 48, 8) + title(bottom, sub, width, 86, 34, 2);
}

export function years() {
  const apple = cut('#ec4627','M0-9C-23-18-13 15-2 12L1 11C16 16 23-17 0-9') +
    cut(cream,'M-1-10Q-2-20 11-20Q9-11-1-10M-9-2Q-9-8-4-7L-7-1Z');
  const treeTop = (x: number, y: number, r: number) => dot(x, y, r, pine) + dot(x-5, y-8, r*.91, '#207554');
  return paper('#ffd57a') + heading('ORCHARD', 'YEARS', rust, 153, pine) +
    rays(150,245,104,'#ffb049') + dot(150,245,104,cream) +
    cut('#da702b','M0 282Q139 218 300 287V380H0Z') + cut('#f99e38','M0 324Q150 233 300 278V380H0Z') +
    cut(pine, 'M0 310Q124 275 300 333V380H0Z') +
    cut('#a9cd6a','M0 312Q102 282 222 321Q130 303 0 322Z') +
    line(rust,3,'M165 210L170 298M212 210L217 298') + cut(rust,'M162 296L224 293L222 301L166 304Z') +
    cut('#623124','M63 330L94 311 102 245 60 208 67 204 108 228 112 162 130 150 127 214 195 171 210 184 170 207 225 204 216 215 154 218 128 242 123 311 146 326 114 321 85 337 95 320Z') +
    cut('#b6652e','M114 243L109 302 104 313 106 254ZM125 229L158 210 141 223Z') +
    treeTop(72,202,44) + treeTop(227,189,36) + treeTop(184,168,39) + treeTop(102,169,36) + treeTop(142,184,44) +
    [[49,201],[89,222],[102,167],[137,197],[172,154],[197,183],[230,194],[250,320]].map(([x,y],i)=>at(x,y,i*18%50-20,.76+i%2*.17,apple)).join('') +
    sprig(25,357,18,.69,'#8aae50') + sprig(272,360,-9,.58,'#8aae50') +
    repeat(8, i=>glint(57+i*26,350-i%3*5,i%2?4:6,gold));
}

export function ribbon() {
  // The board's own ribbon, wound from the front of the picture to the foot of the Lantern Tree.
  const bends = [[-30,352,29],[60,366,29],[190,362,27],[287,331,22],[232,297,16],[120,291,13.5],[60,277,11.5],[102,264,9.5],[150,264,8]];
  const way = (t: number) => {
    const i = Math.min(bends.length - 2, Math.floor(t)), u = t - i;
    const p = [i-1,i,i+1,i+2].map(k => bends[Math.max(0, Math.min(bends.length - 1, k))]);
    return [0,1,2].map(k => ((2*p[1][k]) + (p[2][k]-p[0][k])*u + (2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*u*u + (3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*u*u*u) / 2);
  };
  const side = (t: number, s: number, dy = 0) => {
    const [x, y, w] = way(t), [a, b] = way(t - .02), [c, d] = way(t + .02), n = Math.hypot(c-a, d-b);
    return `${(x - (d-b)/n*w*s).toFixed(1)} ${(y + (c-a)/n*w*s*.62 + dy).toFixed(1)}`;
  };
  const strip = (from: number, to: number, s: number, dy = 0) => {
    const ts = Array.from({ length: 9 }, (_, i) => from + (to-from)*i/8);
    return `M${ts.map(t => side(t, s, dy)).join('L')}L${ts.reverse().map(t => side(t, -s, dy)).join('L')}Z`;
  };
  // Spaces shorten with distance, so each keeps its shape.
  const cuts = [0]; while (cuts[cuts.length - 1] < 7.9) {
    const t = cuts[cuts.length - 1], [x, y, w] = way(t), [c, d] = way(t + .01);
    cuts.push(Math.min(8, t + w*1.5 / (Math.hypot(c-x, (d-y)*1.5)/.01)));
  }
  const road = [0,1,2,3,4,5,6,7].map(i => cut('#7b4a3a', strip(i, i+1, 1.2, 7)) + cut(cream, strip(i, i+1, 1.2))).join('') +
    cuts.slice(1).map((t, i) => {
      const from = cuts[i], { ink, deep, mark } = RIBBON_SET[((i+5) % 6) as 0], [x, y, w] = way((from+t)/2);
      return cut(ink, strip(from + .008, t - .008, 1)) + (w > 9 ? at(x,y,0,w/21,at(0,2,0,1,cut(deep,mark)) + cut('#fffbe9',mark)) : '');
    }).join('');
  const lamp = (x: number, y: number, ink: string, s = 1) => dot(x,y+3,15*s,'#ffe28a33') +
    at(x,y,0,s,line(night,1.6,'M0-14V-6') + cut(ink,'M-6-4H6Q9 3 6 10H-6Q-9 3-6-4Z') + cut('#fff3b8','M-3-2H3Q4 3 3 8H-3Q-4 3-3-2Z') + cut(night,'M-5-7H5V-3H-5ZM-5 9H5V12H-5Z'));
  const lamps = [[92,196],[116,216],[141,196],[166,219],[190,198],[213,213],[118,172],[157,166],[187,172],[139,146],[166,142]];
  const player = (x: number, y: number, s: number, id: 'fox' | 'frog' | 'bunny') => at(x,y,0,1,`<ellipse cx="3" cy="3" rx="${34*s}" ry="${13*s}" fill="#1a1838" opacity=".45"/>`) + at(x,y,0,s,pawn(id,'glad'));
  return paper('#30346b') + dot(152,212,112,'#464a8c') + dot(152,212,84,'#5d60a4') +
    heading('RIBBON','WOODS',cream,186,'#ffcf5c') +
    [[30,112],[47,151],[21,186],[72,136],[58,195],[270,118],[241,143],[282,160],[253,190],[214,150]].map(([x,y],i)=>glint(x,y,i%3?4:8,i%2?gold:cream)).join('') +
    cut('#22305e','M0 226L34 196 66 232 92 214 128 244H300V292H0Z') + cut('#22305e','M190 244L232 204 258 230 282 206 300 222V292H190Z') +
    cut('#1f6a5c','M0 262Q90 226 160 240T300 246V380H0Z') + cut('#2b8264','M0 300Q120 262 300 300V380H0Z') +
    mirror(tree(22,304,92,'#174a54') + tree(48,284,62,'#174a54')) +
    at(15,38,0,.9,cut('#6e4237','M121 250C140 240 141 224 137 200L128 186 141 190 147 178 153 192 168 180 162 200C160 226 164 240 184 250Z') +
    cut('#e5473c','M139 226Q150 231 162 225L163 234Q150 239 139 235Z') + cut(gold,'M138 215Q150 219 162 214V220Q150 225 138 221Z') +
    [[108,196,30],[196,194,31],[128,170,32],[178,168,33],[152,152,31],[152,188,30]].map(([x,y,r]) => dot(x,y,r,'#1c6b58')).join('') +
    [[102,189,22],[190,186,23],[124,162,24],[174,160,24],[149,145,22],[150,182,20]].map(([x,y,r]) => dot(x,y,r,'#2f9170')).join('') +
    lamps.map(([x,y],i) => lamp(x,y,RIBBON_SET[(i%6) as 0].ink,.8)).join('') +
    at(152,113,0,1.2,cut(gold,RIBBON_SET[2].mark))) +
    road + `<ellipse cx="155" cy="268" rx="19" ry="8" fill="#7b4a3a"/><ellipse cx="155" cy="264" rx="19" ry="8" fill="${cream}"/>` + repeat(9,i=>dot(30+i*97%250,262+i*53%60,1.8,'#ffee9a')) + player(236,300,.44,'bunny') + player(188,360,.66,'frog') + player(92,366,.86,'fox');
}

export function harbor() {
  function cottage(x: number, y: number, ink: string, s: number) {
    return at(x,y,0,s,cut(ink,'M-22 0V-47L0-71 22-47V0Z') + cut(night,'M-28-46L0-78 29-46 21-46 0-68-21-46Z') +
      cut(night,'M-14-35h9v13h-9Zm19 0h9v13H5ZM-5-15H5V0H-5Z') + dot(0,-49,4,night));
  }
  // The quay is a stretch of the board itself, with two of the players' pieces standing on it.
  const space = (x: number, band: string, houses: number) =>
    at(x,0,0,1,cut(cream,'M2 3H66V96H2Z') + cut(band,'M2 3H66V27H2Z') + cut(night,'M2 27H66V31H2Z') +
      repeat(houses,i=>cut(cream,`M${9+14*i} 24V14l-2-1 7-7 7 7-2 1v10Z`)) +
      line(night,5,'M14 47H54M22 58H46') + line(rust,5,'M20 80H48'));
  return paper('#ffab66') + heading('HARBOR','HOUSES',night,189,'#852c28') +
    dot(214,192,58,cream) + bird(268,150,.62) + bird(172,146,.5) +
    cut('#977773','M0 196L38 199 77 181 145 217 205 209 276 177 300 175V273H0Z') +
    cottage(17,252,cream,.9) + cottage(180,250,cream,.86) + cottage(226,248,orange,1.12) + cottage(274,246,'#fac048',.94) +
    cut(sea,'M0 258H300V380H0Z') +
    repeat(16,i=>line(i%3?mint:night,3,`M${i*83%284} ${342+11*i%36}h${11+i%4*7}`)) +
    at(-16,248,-3,1,cut(night,'M-4-1H346V106H-4Z') +
      space(0,'#83c8e6',0) + space(68,'#f29d94',0) + space(136,'#8fbb4c',0) + space(204,'#f5893d',4) + space(272,'#1b7482',0)) +
    at(22,161,-3,1.72,figure('gull','#175a49')) + at(131,214,-1,1.06,figure('crab','#843d58')) +
    die(206,342,-13,.62,5) + die(256,335,14,.62,3);
}

export function pebble() {
  const frog = cut('#a5c751','M-36 22Q-102 1-82-26L-43-4Q-61-38-9-41L40-54Q75-42 55-12L72 12 42 4Q21 31-36 22Z') +
    cut('#f6de83','M-35 14Q11 12 58-18Q41 17-5 25Z') +
    cut('#609347','M-17 0Q-7-28-37-21T-67 10L-104 17-115 12-112 20-125 27-110 27-111 34-99 25-38 17Z') +
    cut('#a5c751','M11-8L25 22 60 31 68 28 64 36 76 43 59 42 55 49 53 40 13 30-6 5Z') +
    dot(31,-48,19,'#a5c751')+dot(31,-48,13,cream)+dot(36,-49,8,coal)+dot(37,-52,2,cream) +
    line(coal,3,'M27-23Q51-21 59-30') + repeat(3,i=>dot(-24+i*15,-27-i%2*5,5,'#65934b'));
  return paper('#145963') + heading('PEBBLE','DASH',cream,143) +
    dot(155,227,98,'#3d9192') + dot(155,227,80,'#64b6a4') +
    cut(sea,'M0 256Q96 230 172 268T300 239V380H0Z') +
    repeat(5,i=>line(i%2?mint:'#1d555f',5,`M-10 ${278+i*20}q56-18 120 0t105 0t105 0`)) +
    cut(coal,'M0 273L58 270 87 283 100 303 60 316 0 310ZM192 341L215 314 274 310 300 328 300 347Z') +
    cut('#afbda2','M0 273L56 266 87 283 48 291 0 287ZM201 329L229 308 274 310 290 326 242 331Z') +
    at(166,216,-13,1.12,frog) + die(138,302,18,1,5) + die(228,271,-15,.76,3,'#ffb857') +
    line(cream,5,'M47 260L18 232M63 251L49 219M48 343L26 330M81 348L62 326') + glint(252,165,10);
}

export function post() {
  // A corner of the board: the trail doubles back up the mountain to the post office.
  const ink = '#2a2233', ice = '#a5e0ea', deep = '#1d6379';
  const terrace = (x: number, y: number, n: number, soil: string, light: string, dark: string) =>
    cut(soil, `M${x-8} ${y+9}L${x-3} ${y-5}H${x+n*42}L${x+n*42+5} ${y+9}V${y+48}H${x-8}Z`) +
    repeat(n, i=>`<rect x="${x+i*42}" y="${y}" width="39" height="36" rx="6" fill="${i%2 ? dark : light}"/>`);
  const slide = 'M264 222C300 262 186 262 199 300S246 330 226 352';
  const rung = (t: number) => `M${124+27*t} ${348-118*t}l28 6`;
  const letter = (x: number, y: number, angle: number, size: number) =>
    at(x,y,angle,size,cut(cream,'M-15-10H15V10H-15Z') + line(rust,3,'M-14-9L0 2 14-9'));
  return paper('#da4c31') + heading('SWITCHBACK','POST',cream,158) +
    dot(150,236,108,'#ee7a3a') + dot(150,236,86,gold) +
    cut('#b5543f','M0 268L52 206 96 240 128 380H0ZM300 380V206L268 186 222 236V380Z') +
    cut('#8a4630','M44 380L199 136 300 268V380Z') + cut('#74382a','M199 136L300 268V380H214L196 262 212 206Z') +
    cut(cream,'M148 216L199 136 251 204 236 200 222 190 211 208 194 194 180 214 164 204Z') +
    cut('#b9d3de','M199 136L251 204 236 200 222 190 211 208 204 196Z') +
    grove(-6,318,[74,58,84,50],pine,18) + grove(252,300,[52,74,60],pine,19) +
    terrace(102,196,3,'#8fb2c4','#fffaf0','#dcebf0') +
    terrace(60,238,5,'#6d3425','#f0bd86','#dc9c62') +
    terrace(18,282,7,'#1c4a37','#5fae72','#458f5c') +
    terrace(-13,328,8,'#5d311f','#b7d264','#9abc4c') +
    cut('#5d311f','M0 370H300V380H0Z') +
    at(106,197,0,.92,line(ink,3,'M21-52V-74') + cut(rust,'M22-74L42-68 22-60Z') + cut(ink,'M-3-29H45V30H-3Z') + cut('#ffe2a4','M1-26L21-46 41-26V27H1Z') +
      cut(rust,'M-9-22L21-54 51-22 45-17 21-41-3-17Z') + cut('#7d3a2a','M14 27V5Q21-4 28 5V27Z') + cut(deep,'M5-9h8v11h-8ZM30-9h8v11h-8Z')) +
    at(154,176,2,.62,courier('goat','#8a3f86')) +
    line(deep,37,slide) + line(ice,27,slide) + line(cream,3,'M268 236C284 262 206 262 190 288M212 302C220 318 240 326 233 344') +
    `<ellipse cx="264" cy="222" rx="20" ry="11" fill="${deep}" stroke="${ice}" stroke-width="5"/>` +
    repeat(5,i=>dot(202+i*12,355+i%2*5,8+i%2*2,cream)) +
    line(ink,11,'M124 353L151 229M152 359L179 235') + repeat(6,i=>line(ink,9,rung(.07+i*.17))) +
    line('#e79a4a',6,'M124 353L151 229M152 359L179 235') + repeat(6,i=>line('#e79a4a',4.5,rung(.07+i*.17))) +
    at(199,238,16,1.12,courier('hare','#1f62ad')) + letter(284,264,24,.62) + letter(278,196,-14,.5) +
    at(3,229,-3,1.64,courier('fox','#c8352b'));
}

function tile(x:number,y:number,angle:number,letter:string,ink:string,face = cream) {
  return at(x,y,angle,1,`<rect x="-29" y="-25" width="58" height="61" rx="7" fill="${coal}"/>
    <rect x="-29" y="-29" width="58" height="58" rx="7" fill="${face}"/>` +
    at(-150,-18,0,1,title(letter,ink,34,0,36,0)));
}
export function dewdrop() {
  const leaf = cut('#4b9670','M0 0Q-48-53 0-121Q48-54 0 0') + cut('#87bf80','M0 0V-121Q48-54 0 0') +
    line(pine,2,'M0 0V-101M0-36L-17-56M0-56L16-76');
  return paper('#134743') + heading('DEWDROP','WORDS',cream,169,mint) +
    mirror(at(48,322,-19,1.39,leaf)+at(58,339,23,1,leaf)+at(35,359,71,.66,leaf)) +
    cut('#68d1cc','M150 130C147 157 89 198 89 236A61 61 0 0 0 211 236C211 198 160 164 150 130') +
    cut('#278595','M150 147Q264 271 150 287Q118 287 109 259Q205 283 150 147') +
    cut(cream,'M111 232Q106 211 147 167L124 226Z') + dot(122,246,6,cream) +
    glint(85,164,14) + glint(216,191,9) + glint(178,238,16) +
    tile(80,315,-13,'D',pine) + tile(150,303,3,'E',pine,gold) + tile(219,317,12,'W',pine);
}
export function loom() {
  const threads = ['#e16b5e','#ffbd52','#e6968d','#73bdb7'];
  const warp = repeat(12,i=>line(threads[i%4],11,`M${53+i*18} 145v176l${i%2?8:-8} 27`));
  const weft = repeat(9,j=>repeat(7,i=>cut(threads[(j+2)%4],`M${16+36*i+j%2*18} ${155+18*j}h28v13h-28Z`)));
  return paper('#602848') + heading('LETTER','LOOM',cream,153,'#ffae74') +
    at(0,0,0,1,warp+weft) + line('#421f37',12,'M31 136V352M269 136V352') +
    line('#ed9752',9,'M31 136V352M269 136V352M24 141H276') +
    tile(84,237,0,'S','#622541') + tile(150,237,0,'E',cream,night) + tile(216,237,0,'W','#622541') +
    tile(150,170,0,'H','#622541') + tile(150,304,0,'M','#622541') +
    at(70,335,16,.85,cut(cream,'M-52 0Q0-32 52 0Q0 32-52 0') + repeat(6,i=>line(rust,4,`M${-17+i*6}-13l3 26`)));
}
