import { bird, card, coal, cream, dot, orange, pine, rays, repeat, sprig, title } from './print';
import { at, cut, glint, gold, line, mirror, paper } from './ink';

export function draw() {
  return paper('#236658') + rays(150,217,97,'#91ad63') + dot(150,217,94,gold) +
    cut(pine,'M0 162 62 240l42-13 76 28 120-79v204H0Z') +
    mirror(sprig(6,339,12,1.19,'#55916a') + sprig(19,380,19,.82,gold)) +
    cut('#a43a21','M56 236 65 108 138 158H167L238 108 244 233 209 313H92Z') +
    mirror(cut(coal,'M72 124 90 206 118 162Z') + cut('#f39755','M83 145 93 186 105 163Z')) +
    cut(orange,'M46 230 98 169Q150 114 205 170L257 230 224 226 238 244 150 286 60 241 80 229Z') +
    mirror(cut(cream,'M46 230Q94 218 150 247V287L60 241 80 229Z') +
      cut(coal,'M92 198Q116 190 128 211 100 222 92 198') + dot(110,204,3,cream) + line('#962d1f',4,'M95 183l20 6')) +
    cut(cream,'M134 245 150 206 166 245Z') + cut(coal,'M133 238Q149 233 167 238Q151 269 133 238') +
    (['diamond','spade','heart','diamond','spade'] as const).map((suit,i)=>
      card(150+(i-2)*36,295+4*(i-2)**2,(i-2)*17,.68,suit,i<2?'J':'A')).join('') +
    mirror(at(46,308,-21,1,repeat(3,i=>dot(0,i*12,9,coal)))) +
    title('FIVE CARD',cream,194,25,27,4) + title('DRAW',cream,161,62,41,4);
}

export function holdem() {
  const cactus = cut(coal,'M-5 0v-39q-19 0-19-16v-17q4-8 8 0v15q0 9 11 9v-43q5-12 11 0v30q10 0 10-10v-10q5-9 9 0v13q0 15-19 17V0Z');
  return paper('#ffb461') + dot(149,199,81,'#ffe897') + bird(61,127,.44) + bird(85,119,.29) +
    cut('#e55b31','M0 178 39 172 49 155H75L91 197 192 214 218 180 225 139H257L265 161 300 156V296H0Z') +
    cut('#a03828','M0 226 52 212 60 164 66 205 121 227 219 210 243 143 244 198 300 181V380H0Z') +
    cut('#632e2a','M0 240Q128 212 300 254V380H0Z') + at(43,268,0,1,cactus) + at(271,266,5,.73,cactus) +
    `<g transform="translate(-8 -34) scale(1.05)">` +
    mirror(cut(coal,'M146 175C101 149 84 196 49 140Q60 196 132 194Z') + cut(cream,'M124 178Q78 178 57 154 75 184 120 185Z')) +
    cut('#a34626','M110 173 150 163 192 173 182 221 150 249 118 220Z') +
    cut(coal,'M109 177 78 182 114 200 131 202 116 190ZM191 177 222 182 186 200 169 202 184 190Z') +
    cut(cream,'M135 165 150 169 165 165 155 204 171 218H129L145 204Z') +
    cut('#e99758','M124 215Q150 199 176 215L170 232H130Z') + dot(136,220,4,coal) + dot(164,220,4,coal) +
    mirror(cut(coal,'M120 184 141 191Q128 203 120 184Z') + dot(131,191,2,cream)) + '</g>' +
    card(118,295,-18,.88,'heart') + card(182,295,13,.88,'spade') +
    mirror(sprig(7,388,22,.85,'#d96636') + sprig(20,389,52,.64,gold)) +
    title('TEXAS',coal,138,26,30,4) + title('HOLD’EM',coal,230,64,42,3);
}

export function stud() {
  return paper('#203c53') + dot(119,206,88,'#ff9e43') +
    cut('#bc5031','M0 156 50 192 74 192 120 216 189 214 274 146 300 146V380H0Z') +
    cut('#602f32','M0 242 71 229 131 261 193 246 300 198V380H0Z') +
    glint(54,111,8,gold) + glint(247,117,12) + glint(264,138,5,gold) +
    cut(coal,'M30 261Q58 235 65 194L37 213 63 169 43 174Q81 127 140 137L122 108 157 134 192 110 188 156 250 211 234 245 202 245 163 210 137 269 81 287Z') +
    cut('#d5552b','M78 258Q119 202 102 162L135 168 113 144 159 151 183 124 180 157 238 210 231 236 210 239 154 197 146 221 132 273Z') +
    cut(cream,'M180 157 238 210 219 209 169 158ZM200 226 210 201 242 210 235 235 211 239Z') +
    cut(coal,'M155 166 178 176Q162 184 155 166') + dot(165,173,2,cream) + dot(232,217,4,coal) +
    line(gold,6,'M202 188l-20 31-60-20M181 217l-21-71') + dot(182,217,9,gold) + dot(182,217,4,'#963326') +
    card(87,294,-19,.78,'diamond','8') + card(143,294,-3,.81,'heart','8') + card(202,294,14,.79,'spade','8') +
    mirror(sprig(7,390,20,.84,'#438075')) + title('SEVEN CARD',cream,219,25,27,3) + title('STUD',cream,159,61,42,3);
}

export function color() {
  const flash = (color: string) => `<rect x="-47" y="-68" width="94" height="136" rx="9" fill="${color}" stroke="${cream}" stroke-width="6"/>` +
    cut(cream,'M-29 8 14-51 6-10H30L-13 51-5 8ZM-37-56h13l-7 14ZM37 56H24l7-14Z');
  return paper('#ffd467') + cut('#ff9943','M0 115 300 340V380H0Z') +
    cut('#ec4b26','M0 174 300 347V380H0Z') + cut('#238d85','M0 233 300 351V380H0Z') +
    cut(pine,'M0 294 300 358V380H0Z') +
    cut(coal,'M25 145Q100 148 136 181 161 93 226 136L246 173 207 178Q180 244 130 223L26 271 99 201Z') +
    cut(orange,'M113 193Q167 91 224 137L201 182Q159 238 113 193M113 205 52 252 132 214Z') +
    cut(cream,'M180 156Q201 121 222 143L209 176 185 176Z') + dot(200,151,7,coal) + dot(202,149,2,cream) +
    cut(coal,'M222 132Q270 137 241 191 239 165 206 167Z') +
    cut('#168b8c','M152 208Q90 214 31 114L79 140 63 114Q115 126 152 208Z') +
    cut(gold,'M65 160Q112 170 145 203 108 204 65 160Z') +
    at(86,288,-24,.88,flash('#12646c')) + at(150,279,-5,.95,flash('#cd341e')) + at(211,288,19,.88,flash('#38415b')) +
    sprig(297,390,-12,1,pine) + sprig(9,383,26,.87,'#78ac59') +
    at(150,68,-6,1,`<g transform="translate(-150 -68) skewX(-6) translate(6 0)">${title('COLOR',coal,201,22,43,4)}${title('RUSH',coal,148,73,34,0)}</g>`);
}
