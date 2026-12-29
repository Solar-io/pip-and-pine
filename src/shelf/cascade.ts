import { bird, coal, cream, dot, grove, orange, pine, repeat, sprig, title, tree } from './print';
import { at, cut, glint, gold, line, mirror, paper } from './ink';

export function cove() {
  const bubble = (x: number,y: number,r: number,c: string) =>
    at(x,y,0,r/30,dot(0,2,31,'#174b52') + dot(0,0,30,c) +
      cut(cream,'M-23-5Q-16-29 9-23L-6-18Z') + dot(17,12,3,cream));
  return paper('#105466') + cut('#258e99','M0 110Q39 125 95 109T194 112 300 112V380H0Z') +
    cut('#53bdb7','M0 123Q41 139 98 122T194 125 300 124L232 139 141 298 194 142 105 137 51 257 76 142Z') +
    cut('#176572','M0 179 32 203 61 261 151 317 241 244 300 197V380H0Z') +
    mirror(sprig(4,367,16,1.36,pine) + sprig(39,366,7,.8,'#87b957')) +
    at(134,234,-15,1,cut('#9b472b','M-90 0Q-54-38 9-32L32-24C38-86 102-78 108-48C121-5 61 2 61 36Q-13 96-95 31L-60 24Z') +
      cut('#ed9e54','M-79 2Q-12-41 32-17L51-40 74-11 58 29Q0 78-62 37Z') +
      dot(39,-55,12,'#9b472b') + dot(92,-67,12,'#9b472b') + dot(70,-39,38,'#bf5c31') +
      cut(cream,'M34-41Q51-64 68-40 85-69 107-47 116-10 69-2 42-3 34-41') +
      dot(52,-40,5,coal) + dot(90,-46,5,coal) + dot(73,-34,8,coal) +
      line(coal,2,'M73-29q-1 11-13 5m13-5q6 9 13 1M51-28l-26 2m26 3-22 7m62-15 25-7m-25 12 27-1') +
      cut('#91442a','M-50 27Q-119 7-117-14L-97-15-87-30-38 5ZM20 0Q8-42-12-46L-20-24-5 7Z')) +
    bubble(83,178,36,'#ffbb37') + bubble(36,143,13,'#ff7851') + bubble(263,147,18,'#81dbcc') +
    bubble(64,301,27,orange) + bubble(117,313,30,orange) + bubble(177,308,31,gold) + bubble(244,288,38,'#86dcca') +
    bubble(40,354,35,gold) + bubble(94,368,23,'#87cfaf') + bubble(152,367,33,'#7cccaa') + bubble(207,353,26,gold) + bubble(271,359,39,orange) +
    title('BUBBLE',cream,208,23,38,5) + title('COVE',cream,135,70,29,0);
}

export function jewels() {
  const gem = (x: number,y: number,a: number,s: number,mid: string,shade: string,light: string) => at(x,y,a,s,
    cut(shade,'M-55-12-33-38H32L55-12 0 46Z') + cut(mid,'M-55-12H55L32-38H-33ZM-26-12 0 46 27-12Z') +
    cut(light,'M-55-12H-25L-33-38ZM-25-12 0-38 27-12ZM27-12H55L32-38ZM-25-12H-55L0 46Z') +
    cut(cream,'M-33-38H0L-25-12ZM-25-12H27L-19-7 0 46Z'));
  return paper('#173f4a') + dot(122,158,65,'#efa348') + bird(76,116,.38) + bird(52,127,.29,cream) +
    cut('#327869','M0 112 54 175 114 171 197 119 238 158 300 103V380H0Z') +
    grove(179,184,[55,39,59,89,47,74,94],'#103e36',19) +
    cut('#153637','M0 122 54 171H181L300 142V380H0Z') +
    cut('#58c1bb','M40 171H206Q180 198 206 237L237 324 52 330Q120 174 40 171Z') +
    cut(cream,'M38 171H206Q185 176 191 222L173 178Q151 174 166 266L147 213 137 294 135 176H104L101 246 92 178Z') +
    cut('#266970','M0 237 43 270 89 264 114 351 207 298 237 225 265 221 300 183V380H0Z') +
    cut(coal,'M0 274 72 324 157 316 205 337 300 254V380H0Z') +
    gem(212,153,18,.72,'#ea572c','#99332c','#ffad44') + gem(69,215,-17,.56,'#65b986','#0c625d','#c5d968') +
    gem(164,259,-9,1.42,'#f14c30','#a32029','#ff9050') + gem(69,315,13,.92,'#ffac2e','#cb5223','#ffdf65') +
    gem(231,321,-15,.81,'#40a69f','#14606c','#84d5ac') + glint(121,215,16) + glint(261,152,10,gold) + glint(192,319,9) +
    mirror(sprig(0,391,23,1,'#2d856e') + sprig(14,390,64,.88,'#92b659')) + title('GEM FALLS',cream,248,30,45,10);
}

export function orchard() {
  const apple = (x: number,y: number,s: number,c: string) => at(x,y,0,s,
    cut(c,'M0-24C-49-50-42 32-11 35L0 33C40 56 56-52 0-24') +
    cut('#ffda85','M-27-3Q-25-27-8-20L-20-11Z') + line('#683923',5,'M0-18q0-17 10-23') +
    cut(pine,'M3-29Q-24-27-26-47-5-48 3-29'));
  const bough = (x: number,y: number,s: number) => at(x,y,0,s,
    cut('#642f23','M-13 63 0-40 6-8 49-42 7 4 12 68Z') + dot(0,-67,50,pine) + dot(-35,-28,42,'#39734a') + dot(30,-38,46,'#4c8c42') +
    apple(-24,-56,.35,gold) + apple(26,-24,.39,orange) + apple(47,-59,.32,gold) + apple(-43,-12,.36,orange));
  return paper('#ffcb65') + dot(152,164,54,cream) + bird(96,121,.38) + bird(115,114,.24) +
    cut('#cf8143','M0 183 105 150 160 180 226 142 300 179V380H0Z') +
    cut('#a6b935','M0 206Q174 139 300 202V380H0Z') +
    cut('#ffdc83','M150 176Q181 187 138 197C61 217 204 225 172 242L81 308H239C285 228 95 219 156 201Q197 190 150 176Z') +
    mirror(bough(91,212,.39) + bough(59,232,.63) + bough(-1,243,1.26)) +
    cut('#407640','M0 236Q159 302 300 222V380H0Z') + cut(pine,'M0 327Q194 282 300 313V380H0Z') +
    apple(91,268,1.15,orange) + apple(205,268,1.23,'#d63520') + apple(151,249,1.12,gold) +
    cut('#ae4d28','M54 273H250L228 346H72Z') +
    repeat(8,i=>line('#682e24',3,`M${70+i*23} 275l${12-3.5*i} 70`)) +
    cut('#ed983f','M50 269H254V284H50ZM66 324H237V340H66Z') + apple(67,324,.85,'#dd3822') + apple(230,318,.89,gold) +
    mirror(sprig(7,390,22,.94,'#92bb4f')) + title('ORCHARD',pine,227,24,42,6) + title('TRAIL',pine,147,76,28,0);
}

export function blocks() {
  const tile = (c: string) => cut(coal,'M0 0H43V45H0Z') + cut(c,'M2 2H41V41H2Z') +
    cut('#ffe3a0','M2 2H41L34 8H8L2 35Z') + cut('#132f3366','M41 2V41H2L9 34H34Z');
  return paper('#2b5373') + dot(206,184,65,'#ff9d42') +
    cut('#609ea3','M0 202 62 121 95 159 142 131 205 218 248 156 300 201V380H0Z') +
    cut(cream,'M0 202 62 121 95 159 142 131 205 218 149 162 158 192 130 157 91 195 68 142 66 176 53 150ZM211 213 248 156 300 201 251 171 261 190 241 177Z') +
    tree(14,308,166,pine) + tree(278,302,115,pine) +
    cut(coal,'M0 306 300 262V380H0Z') + line(cream,3,'M122 117v23M142 109v26M180 120v52M81 165v25') +
    at(108,144,0,1,tile(orange) + at(0,42,0,1,tile(orange)) + at(42,42,0,1,tile(orange)) + at(84,42,0,1,tile(orange))) +
    ['y....t','yy..tt','gyrrrt'].map((row,j)=>[...row].map((c,i)=>c==='.'?'':at(24+i*42,234+j*42,0,1,tile(c==='y'?gold:c==='t'?'#3aaaac':c==='r'?orange:'#a5bc54'))).join('')).join('') +
    cut(cream,'M0 355 78 359 180 357 300 349V380H0Z') +
    mirror(tree(0,390,112,pine)) + title('SUMMIT',cream,201,23,37,6) + title('STACK',cream,165,72,30,0);
}
