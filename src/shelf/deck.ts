import { bird, card, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title } from './print';

export function freecell() {
  return `<rect width="300" height="380" fill="#ffad66"/>
    ${dot(174, 187, 88, '#ffe49a')}
    <path fill="#fff2cc" d="M0 162q28-4 36-17 13-27 42-6l43 6-121 21Zm196 50 28-9q23-23 43-13 10-15 33-15v23Z"/>
    ${bird(48, 108, .46)}${bird(70, 117, .3)}
    <path fill="#dd6236" d="M0 221q64-41 131 5t169-17v171H0Z"/>
    ${grove(0, 309, [142,105,82,94,75,43], '#963831', 19)}${grove(244, 293, [63,84,129,152], '#963831', 18)}
    <path fill="#403439" d="M0 261q162 44 300-9v128H0Z"/>
    <g transform="rotate(-8 95 265)" stroke="${coal}" stroke-width="5">
      <circle cx="95" cy="166" r="11"/><path d="M28 326v-83a67 67 0 0 1 134 0v83ZM95 176q-45 8-45 67v83m45-150q-21 8-21 67v83m21-150v150m0-150q24 12 24 61m-24-61q45 10 45 64M28 240h134"/>
      <path fill="#e8812b" d="M22 316h146v15l-12 13H33l-11-12Z"/><path stroke="#ffca52" d="M25 323h139"/>
      <path fill="#ffc146" d="M96 242 41 222v83l55 12ZM81 175h28v9H81Z"/><path stroke-width="4" fill="#b44b30" d="m52 237 32 12v54l-32-7Z"/>
      <path d="M68 242v57m-16-34 32 9"/>
    </g>
    ${card(168, 290, 16, .94, 'heart')}
    <path fill="${coal}" d="M182 190q-1-52 48-92l-7 22 22-17q-2 60-45 90ZM194 209l-10 11-9-1 11 7 12-16Z"/>
    <path fill="#117b79" d="M110 221q61-11 85-63 10-24 38-22 25 2 27 22l19 8-25 5q-24 60-92 49l-61 19 21-17-33-1Z"/>
    <path fill="${cream}" d="M162 218q50-6 61-39 14 7 32-10-28 60-93 49Z"/>
    <path fill="${coal}" d="M199 192Q178 101 90 103l31 18-26-1 31 20-19-3q32 49 92 55Z"/>
    <path fill="#28958c" d="M199 192q-28-43-72-46 24 38 72 46Z"/>
    <path fill="#f55b28" d="m254 155 25 11-25 4-9-6Z"/>
    ${dot(237, 153, 6, cream)}${dot(239, 152, 3.6, coal)}
    ${sprig(7, 382, 34, .94, '#429081')}${sprig(289, 391, -13, 1.12, '#35917f')}${sprig(274, 390, -45, .87, '#f79541')}
    ${title('FREECELL', coal)}`;
}

export function blackjack() {
  const eye = `<path fill="#ffbf42" d="M-62-6Q-21-10-14 16-56 24-62-6Z"/>${dot(-35,6,10,coal)}${dot(-32,1,3.5,cream)}`;
  return `<rect width="300" height="380" fill="#943039"/>
    ${rays(150, 213, 105, '#ee8751')}${dot(150, 213, 104, '#e96837')}
    <path fill="#632437" d="M0 195h22v-43l32 31v66l188-6v-65l34-33v40h24v195H0Z"/>
    <path fill="#20635c" d="M0 260q150-56 300 0v120H0Z"/>
    <g transform="translate(146 171) rotate(5)">
      <path fill="#102d34" d="M-95 146Q-94 81-51 62q-43-12-34-74l3-68 55 35q27-7 56 0l58-36-3 85q0 39-45 58 49 24 57 84Z"/>
      <path fill="#3e6965" d="m-72-61 8 36 18-14ZM73-60l-27 20 17 14ZM-25-44-7-22l-1-24 13-1 4 22 14-20Z"/>
      ${eye}<g transform="scale(-1 1)">${eye}</g>
      <path fill="${cream}" d="M-36 51Q-23 26 0 25q29 2 33 25l-13 11L0 96l-22-39Z"/>
      <path fill="#f87b5d" d="M-11 24q11-6 22 0L0 35Z"/>
      <path stroke="${coal}" stroke-width="3" d="M0 34q7 14 19 4M0 34q-6 12-17 5"/>
      <path stroke="${cream}" stroke-width="2.5" d="M-34 31l-77-11m76 21-83 7M36 30l73-15M36 40l75 5"/>
    </g>
    <path fill="#f34825" stroke="#7d2d24" stroke-width="3" d="m143 240-42-15 5 38 37-16 42 16-2-40Z"/>${dot(144, 244, 10, '#ffbd38')}
    ${card(81, 284, -19, .95, 'spade', 'J')}${card(217, 281, 16, .98, 'heart')}
    ${repeat(3,i => dot(41 + 3*i, 286+i*13, 10, coal)+dot(262-i*3,280+i*13,10,coal))}
    ${sprig(4, 387, 64, .9, '#ffaf44')}${sprig(302, 384, -67, .88, '#ffaf44')}
    ${title('BLACKJACK', cream, 255, 32, 46, 9)}`;
}

export function pyramid() {
  const palm = `<path fill="${coal}" d="M0 8Q30-80 7-158 47-96 24 10ZM9-147q-37-28-63 23 35-17 63-23-13-3-19 41 17-14 23-37 25 18 30 42 9-37-20-51 29-12 63 9-13-42-67-20 9-20 34-26-41-5-49 26-33-34-64 0 37-9 69 16Z"/>`;
  return `<rect width="300" height="380" fill="#ffd066"/>
    ${rays(112, 171, 57, cream)}${dot(112, 171, 56, '#fff3bf')}
    <path fill="#ee903c" d="M0 204 63 146l79 81 92-74 66 69v89H0Z"/>
    <path fill="#bb4b26" d="M63 146l7 76 72 5Zm171 7 7 63 59 6Z"/>
    <path fill="#f5a539" d="M30 239 170 110l100 124Z"/><path fill="#a33426" d="M170 110 151 235l119-1Z"/>
    <path fill="${cream}" d="M170 110l-36 34 32-7 24-1Z"/>
    <path stroke="#d7692e" stroke-width="4" d="m104 186 28-1m-26 10h16m-38 16 22-1m29-42h20m26 30 24 1m-16 7h11"/>
    ${bird(69,121,.51)}${bird(91,109,.36)}${bird(221,128,.38)}
    <path fill="#e7692e" d="M0 211q112 24 300-2v70H0Z"/>
    <path fill="#238680" d="M0 239q109-22 300-12v153H0Z"/>
    <path fill="#f7bf5d" d="M0 251l117-11-41 8zm196-14 104-3-47 8zm-46 26 150-8-59 10Z"/>
    <path fill="${pine}" d="M0 253q75 47 171 30t129-2v99H0Z"/>
    <g transform="translate(8 299) rotate(5)">${palm}</g><g transform="translate(291 282) scale(-.78 .78)">${palm}</g>
    ${card(150, 234, 0, .81, 'spade')}${card(105, 300, -8, .83, 'diamond')}${card(193, 300, 9, .83, 'heart')}
    ${sprig(7, 391, 13, .97, '#55af90')}${sprig(294, 389, -20, 1.03, '#55af90')}${sprig(272, 390, -41, .72, '#ed912e')}
    ${title('PYRAMID', coal, 230)}`;
}

export function tripeaks() {
  return `<rect width="300" height="380" fill="#235677"/>
    ${dot(206, 164, 58, '#ff9250')}
    <path fill="#64adbd" d="M0 184 66 131l30 26 53-54 56 68 34-34 61 72v120H0Z"/>
    <path fill="#fff1d4" d="M0 184 66 131l30 26 53-54 56 68 34-34 61 72-53-36 3 14-16-27-27 40-54-67-14 40-3-17-33 41-37-48-8 21-3-10Z"/>
    <path fill="#32738a" d="m0 208 65-40 48 57 89-28 44 7 54-9v185H0Z"/>
    ${grove(0, 312, [126,91,85,63,73,53,42,30,45,54,81,63,106,149], coal, 23)}
    <path fill="#afdfd9" d="M0 270q99 30 181 4l119-37v143H0Z"/>
    <path fill="${cream}" d="M0 321q114 12 300-54v113H0Z"/>
    <path stroke="${coal}" stroke-width="5" d="M-10 208 314 93m-171 61 25 31-16 29"/>
    ${dot(131,158,10,coal)}${dot(154,150,10,coal)}${dot(131,158,5,cream)}${dot(154,150,5,cream)}
    <g transform="translate(151 267) rotate(-6)">
      <rect x="-88" y="-62" width="176" height="145" rx="39" fill="#b62f22" stroke="${coal}" stroke-width="5"/>
      <rect x="-78" y="-49" width="156" height="81" rx="22" fill="${coal}"/>
      ${card(-49,-1,-10,.53,'spade')}${card(0,-4,0,.53,'heart')}${card(48,0,11,.53,'diamond')}
      <path fill="${orange}" d="M-88 24H88v19q0 28-24 28H-64q-24 0-24-28ZM-86-62h172v12H-86Z"/>
      <path fill="${cream}" d="M-86 36h172v8H-86Z"/>${dot(0,44,21,coal)}<path fill="${cream}" d="m-17 51 9-12 3 4 6-11 6 11 3-5 8 13Z"/>
    </g>
    ${grove(0,395,[160,128,80,41], '#114345',22)}${grove(242,395,[59,95,165,124], '#114345',19)}
    ${repeat(24,i=>dot(i*47%292,100+(i*29)%157,1+i%3*.6,cream))}
    ${title('TRI PEAKS', cream, 252, 30, 48, 8)}`;
}

export function spider() {
  const legs = `<path stroke="${coal}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" d="M-36-17-62-49-85-58M-41-5-84-27-109-14M-44 8-91 5-114 31M-32 24-69 32-91 58"/>`;
  return `<rect width="300" height="380" fill="#223f52"/>
    ${dot(146,221,113,'#307976')}
    <g transform="translate(150 201)" stroke="#9dd6bb" stroke-width="2.5">
      ${repeat(12,i=>`<path transform="rotate(${i*30})" d="M0 0v-${i < 2 || i === 11 ? 92 : 183}${[60,90,123,156].filter(r=>r < 95 || (i >= 2 && i < 10)).map(r=>`M0-${r}q${r*.2} ${r*.19} ${r*.5} ${r*.134}`).join('')}"/>`)}
    </g>
    ${dot(150,187,71,'#ffab3a')}
    <g transform="translate(147 193) rotate(-8)">
      ${legs}<g transform="scale(-1 1)">${legs}</g>
      ${dot(0,-17,47,coal)}${dot(0,14,49,coal)}
      <path fill="#416968" d="M-35-33q25-48 67-5-34-18-67 5Z"/>
      ${[-1,1].map(k=>dot(k*21,1,19,cream)+dot(k*19,4,11,coal)+dot(k*19-3,0,4,cream)+dot(k*34,-21,4,cream)).join('')}
      <path stroke="${cream}" stroke-width="3" d="M-12 25Q0 39 14 22"/>
    </g>
    <path fill="${pine}" d="M0 296q140 56 300-19v103H0Z"/>
    ${card(91,293,-18,.91,'spade','8')}${card(152,303,-3,.85,'spade','J')}${card(206,292,18,.91,'spade')}
    ${sprig(10,393,17,1.13,'#4e9f83')}${sprig(289,395,-15,1,'#5ba27c')}
    ${title('SPIDER',cream,208,25,45,6)}${title('SOLITAIRE',cream,164,82,20,0)}`;
}

export function pairs() {
  const tile = (x:number,y:number,angle:number) => `<g transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="-61" y="-72" width="122" height="152" rx="11" fill="${coal}"/>
    <rect x="-61" y="-76" width="122" height="150" rx="10" fill="${cream}" stroke="${coal}" stroke-width="3"/>
    <rect x="-53" y="-67" width="106" height="132" rx="6" stroke="#ce823a" stroke-width="2"/>
    ${[-1,1].map(sign=>`<g transform="scale(${sign} 1)">
      <path fill="${coal}" d="M0-6Q32-54 46-41q8 20-15 43 19 26-8 38Q5 44 0 7Z"/>
      <path fill="${orange}" d="M5-4q19-30 34-28Q33-4 5-4ZM6 4q27-4 25 18Q18 44 6 4Z"/>
      <path stroke="${coal}" stroke-width="2.5" d="M0-19q1-13 11-18M8-6l23-16M6 6l20 21"/>
      ${dot(39,-37,3,cream)}${dot(34,-8,3.5,cream)}${dot(21,15,6,'#ffc245')}${dot(21,15,3,coal)}
    </g>`).join('')}
    <ellipse cy="3" rx="5" ry="26" fill="${coal}"/>
  </g>`;
  return `<rect width="300" height="380" fill="#116355"/>
    ${dot(148,201,97,'#67b498')}
    ${sprig(11,267,7,1.77,'#258d74')}${sprig(280,269,-12,1.66,'#45a080')}
    ${sprig(94,233,-26,1.5,'#a5c258')}${sprig(220,241,6,1.43,'#a5c258')}
    <path fill="${pine}" d="M0 214q150 77 300-5v171H0Z"/>
    ${tile(88,221,-13)}${tile(210,240,12)}
    ${sprig(6,388,27,1.17,'#87b85b')}${sprig(280,390,-27,.95,'#429f82')}
    ${[[31,148,9],[202,120,8],[72,326,14],[127,347,11],[258,331,15],[292,296,8],[154,147,11]].map(([x,y,r])=>`<g transform="translate(${x} ${y})">${repeat(6,i=>`<ellipse transform="rotate(${i*60})" cy="${-r}" rx="${r*.52}" ry="${r}" fill="${cream}"/>`)}${dot(0,0,r*.76,'#ffad35')}</g>`).join('')}
    ${title('MEMORY',cream,226)}`;
}
