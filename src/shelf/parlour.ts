import { bird, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title, tree } from './print';
import { at, cut, die, glint, gold, line, mirror, paper } from './ink';

export function chess() {
  const rook = cut(coal,'M-42 0v-12l12-9 5-59-13-14v-35h16v15h13v-15H9v15h13v-15h16v35L25-80l5 59 12 9V0Z') +
    cut('#38726b','M-23-78H-5L-9-25H-26ZM-34-98H0v10h-26ZM-36-11H0v7h-36Z');
  return paper('#aa3526') + rays(150,217,100,'#fc8650') + dot(150,217,97,gold) +
    cut('#db5b2c','M0 144 71 212 139 168 228 219 300 142V300H0Z') +
    mirror(cut('#692d29','M0 132 34 196 34 178 55 205 92 221 127 271H0Z') + tree(10,249,130,coal)) +
    cut(coal,'M0 246H300V380H0Z') + cut('#d76635','M0 253H300V380H0Z') +
    repeat(4,row=>repeat(8,i=>{
      const y=[253,271,297,333,380], a=32+row*13, b=a+13, j=i-4;
      return (i+row)%2 ? cut('#512b2c',`M${150+j*a} ${y[row]}h${a}L${150+(j+1)*b} ${y[row+1]}h-${b}Z`) : '';
    })) + at(52,280,0,.85,rook) + at(255,280,0,.73,rook) +
    cut(coal,'M78 339V318L99 298Q133 234 98 171L131 125 168 142 196 115 194 148 231 226 211 254 146 224 211 304 231 321V339Z') +
    cut(cream,'M92 299Q108 271 117 233L98 248 111 203 89 221Q93 153 144 141L129 111 166 140 192 116 189 151 224 222 209 242 153 206Q151 268 204 299Z') +
    cut('#df9b4d','M119 297Q159 239 141 182L172 209 154 201Q152 267 204 297ZM106 226 139 156 100 197 124 190Z') +
    cut(coal,'M159 164 184 165Q175 184 159 164M155 180 188 212 207 190 212 201 197 217 214 227 211 234 169 204Z') +
    dot(172,168,2,cream) + dot(212,217,3.5,coal) +
    cut(cream,'M101 303H202L216 315H86ZM85 320H220V332H85Z') +
    mirror(sprig(8,387,36,.95,coal) + sprig(21,389,59,.7,gold)) + title('CHESS',cream,212,26,58,9);
}

export function backgammon() {
  const token = (x: number,y: number,c: string) => dot(x,y+4,17,coal) + dot(x,y,17,c) + `<circle cx="${x}" cy="${y}" r="12" stroke="#9b5032" stroke-width="2"/>`;
  const half = repeat(6,i=>cut(i%2?pine:'#ba3722',`M${-121+i*41} -101h37l-19 94Z`));
  return paper('#f7cc81') + dot(97,150,49,'#f56b33') + bird(170,111,.49) + bird(193,106,.31) +
    cut('#df8751','M0 109 62 148 117 132 158 160 250 111 300 149V260H0Z') +
    cut('#458579','M0 182Q150 139 300 164V380H0Z') +
    mirror(cut(pine,'M0 128H34L61 219H0ZM25 143Q5 93 61 91L19 118 70 114 38 127 66 144Z')) +
    `<g transform="translate(152 252) rotate(-10) skewX(7) scale(1 .85)">
      <rect x="-146" y="-123" width="292" height="254" rx="7" fill="#552d23"/>
      <rect x="-136" y="-113" width="272" height="226" fill="#f4ae57" stroke="#b45128" stroke-width="8"/>
      ${half}${at(0,0,180,1,half)}
      ${[2,0,1,0,0,3,3,1,0,0,2,1].map((n,i)=>repeat(n,k=>token(-102+41*(i%6),(i<6?-1:1)*(85-k*35),[0,2,10].includes(i)?cream:coal))).join('')}
    </g>` + die(102,241,-23,.86,5) + die(176,268,14,.92,3,orange,cream) +
    mirror(sprig(12,390,32,.95,pine)) + title('BACKGAMMON',coal,259,32,45,9);
}

export function mahjong() {
  const tile = (d: string) => `<rect x="-43" y="-58" width="86" height="127" rx="10" fill="#158575" stroke="${coal}" stroke-width="4"/>
    <rect x="-43" y="-61" width="86" height="114" rx="10" fill="${cream}" stroke="${coal}" stroke-width="3"/>${d}`;
  const bamboo = repeat(3,i=>at((i-1)*22,i===1?-17:8,0,1,cut(i===1?orange:pine,'M-6-24H6L4-3H-5ZM-5 1H5L6 23H-6Z')));
  const blossom = repeat(5,i=>at(0,0,72*i,1,dot(0,-9,7,'#ffd0a1'))) + dot(0,0,5,orange);
  return paper('#11665a') + dot(152,199,89,'#ffae51') +
    mirror(cut(pine,'M11 280 51 92 63 90 24 280ZM11 161Q71 106 91 110L57 130 97 136Q67 148 49 137ZM0 162Q68 166 94 217L43 186 69 226 11 180Z')) +
    cut('#e95834','M129 181Q161 143 217 156L200 169 237 172Q201 200 165 205L193 210 137 227Z') +
    cut(coal,'M175 220 251 177 225 207 259 204 200 238 133 245Z') +
    cut(cream,'M98 235Q145 213 108 174C73 135 134 103 154 145L146 152Q113 136 124 165C129 182 148 201 158 196L212 173Q205 236 157 242Z') +
    cut(coal,'M123 138Q135 146 146 138L194 150 151 151Q127 156 123 138Z') + dot(135,141,2.4,cream) +
    cut(orange,'M111 130Q124 111 143 129Z') + cut(pine,'M0 247Q136 232 300 211V380H0Z') +
    at(68,284,-14,.91,tile(bamboo)) + at(224,286,14,.9,tile(bamboo)) +
    at(147,276,1,1.09,tile(dot(0,-4,32,pine) + repeat(8,i=>at(0,-4,i*45,1,dot(0,-23,5,cream))) + dot(0,-4,16,orange) + dot(0,-4,7,cream))) +
    mirror(at(36,342,-13,1,blossom) + at(58,355,12,.6,blossom) + at(35,108,18,.81,blossom)) +
    title('MAHJONG',cream,229,25,43,7) + title('SOLITAIRE',cream,159,81,20,0);
}

export function fleet() {
  const ship = cut(coal,'M-111-29H-56V-47H-30V-68H3V-51H29V-40H53V-31L118-45 89 0H-88Z') +
    cut(orange,'M-94-10H96L89 0H-88Z') + cut(cream,'M-27-64H-2V-51H-27ZM-51-42H-34V-32H-51Z') +
    line(coal,4,'M-17-67v-41M-35-83H5M52-37l39-13M-85-29v-17h14v17') +
    cut(orange,'M-15-107 20-101-15-90Z') + repeat(8,i=>dot(-73+21*i,-20,3.6,cream));
  return paper('#83cbd4') + dot(202,184,62,'#fff0b0') + bird(54,112,.51) + bird(77,124,.33) +
    cut(cream,'M0 169Q29 160 54 164 68 138 93 157L123 165ZM183 149 231 142Q261 117 289 144H300V151Z') +
    cut('#387b7d','M0 163 33 166 77 202 211 208 300 166V380H0Z') +
    cut('#1b5364','M0 202H300V380H0Z') + at(57,215,0,.46,ship) + at(253,209,0,.4,ship) +
    cut('#4eaaa5','M0 228Q60 217 127 228T300 221V380H0Z') + at(148,266,-5,.98,ship) +
    cut(cream,'M14 259Q79 280 174 262L223 264 269 230 250 263 293 252Q220 285 96 279Z') +
    cut('#194958','M0 280Q63 294 108 282T300 272V380H0Z') +
    line('#639391',2,'M0 311H300M0 345H300M51 281V380M102 285V380M153 274V380M204 278V380M255 277V380') +
    line(orange,9,'M113 315l28 27m-28 0 28-27M164 315l28 27m-28 0 28-27') + dot(78,328,7,cream) + dot(228,295,6,cream) +
    title('FLEET',coal,184,23,39,4) + title('HUNT',coal,146,70,32,0);
}

export function farkle() {
  return paper('#84302b') + rays(154,211,102,'#f69b44') + dot(154,211,100,'#f26431') +
    cut('#602728','M0 149 91 276 186 281 300 170V380H0Z') +
    at(113,193,-32,1,cut('#773020','M-65-62H65L51 43Q0 73-51 43Z') +
      cut('#b54e28','M-39-56H44L33 50Q0 66-35 48Z') +
      cut(gold,'M-64-53Q0-24 64-53V-41Q0-12-64-41ZM-55 21Q0 47 55 21V32Q0 56-55 32Z') +
      `<ellipse cy="-61" rx="66" ry="19" fill="#552625" stroke="${gold}" stroke-width="6"/>` +
      repeat(5,i=>at(i*21-42,3-Math.abs(i-2)*4,0,1,cut(gold,'M0-12 8 0 0 12-8 0Z')))) +
    cut('#1d5243','M0 310Q150 251 300 267V380H0Z') + glint(45,226,13) + glint(251,214,11,gold) + glint(161,116,7) +
    die(218,150,23,.78,1) + die(114,252,-18,.83,4) + die(187,233,12,.93,6) + die(58,315,-9,.94,3) +
    die(233,305,20,1,2) + die(141,310,11,1.14,5,orange,cream) + title('FARKLE',cream,223,32,51,9);
}

export function peaks() {
  return paper('#9dd5ca') + dot(81,167,51,'#fffae2') +
    cut('#4c99a0','M0 221 62 146 107 176 157 100 191 142 211 150 234 132 300 209V380H0Z') +
    cut('#255777','M0 221 62 146 41 216 73 195 94 201 157 100 144 162 164 151 143 209 187 178 162 216 234 132 209 222 300 188V380H0Z') +
    cut('#fff7dc','M19 198 62 146 107 176 157 100 191 142 211 150 234 132 300 209 235 155 245 183 219 159 205 177 170 143 176 171 156 131 128 183 131 161 107 193 63 161 68 176 51 170Z') +
    line(coal,3,'M158 103V75') + cut('#cf3b21','M159 75 196 85 159 95Z') +
    grove(0,276,[104,65,80,47,54,38,45,58,47,51,72,69,86,121],pine,23) +
    cut('#fff5d7','M0 241Q117 276 300 213V380H0Z') + cut('#77b7b9','M0 311Q115 266 300 288V380H0Z') +
    cut('#194661','M0 320Q97 315 300 299V380H0Z') +
    die(75,300,-13,.99,4) + die(222,302,15,1.03,6) + die(149,221,5,.98,2,orange,cream) + die(148,303,0,1.14,5) +
    mirror(tree(1,392,165,coal) + tree(29,391,78,pine)) + title('PEAK DICE',coal,250,25,39,11);
}
