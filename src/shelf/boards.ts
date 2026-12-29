import { bird, coal, cream, dot, grove, orange, pine, rays, repeat, sprig, title, tree } from './print';

export function checkers() {
  const disc = (x: number,y: number,ink: string,rim: string) => `<g transform="translate(${x} ${y}) scale(1 .63)">
    ${dot(0,16,31,'#342530')}${dot(0,10,31,rim)}${dot(0,0,31,ink)}
    <circle r="24" stroke="${rim}" stroke-width="4"/>
  </g>`;
  return `<rect width="300" height="380" fill="#ac3229"/>
    ${rays(149,209,99,'#ff9c40')}${dot(149,209,96,'#f57133')}
    <path fill="#75302c" d="M0 147h12v16h13v-16h15v16h13v-16h14v37l-9 9v60l183-8v-52l-8-9v-37h14v16h13v-16h15v16h13v-16h12v169H0Z"/>
    <path fill="#482c31" d="M29 216v-15q6-14 12 0v15Zm229 0v-15q6-14 12 0v15Z"/>
    <g transform="translate(148 240) scale(1 .59) rotate(45)">
      <rect x="-72" y="-72" width="432" height="432" fill="#66322b"/>
      ${repeat(6,i=>repeat(6,j=>(i+j)%2?`<rect x="${(i-1)*72}" y="${(j-1)*72}" width="72" height="72" fill="#ffbc65"/>`:''))}
    </g>
    <path fill="#66322b" d="M0 238 46 211 97 240 0 299Zm300 0-50-27-51 29 101 59Z"/>
    ${disc(46,240,coal,'#46706c')}${disc(250,240,coal,'#46706c')}${disc(148,241,orange,'#962925')}
    ${disc(46,300,orange,'#942821')}${disc(148,300,coal,'#46706c')}${disc(250,300,orange,'#942821')}
    ${disc(148,360,orange,'#982720')}
    <g transform="translate(146 185) rotate(-14) scale(1.96)">
      ${disc(0,6,orange,'#962925')}${disc(0,-2,orange,'#962925')}
      <path fill="#ffca42" stroke="#792624" stroke-width="2" d="M-19-7l-5-23 14 9L0-36l9 16 15-11-5 24q-20 5-38 0Z"/>
      ${dot(-24,-31,3,cream)}${dot(0,-36,3.4,cream)}${dot(24,-32,3,cream)}
      <path fill="#a62d23" d="M-4-15 0-21 4-15 0-9Z"/>
    </g>
    ${sprig(1,389,32,.85,'#a22d24')}${sprig(297,389,-38,.89,'#a22d24')}
    ${title('CHECKERS',cream)}`;
}

export function dots() {
  return `<rect width="300" height="380" fill="#75cddb"/>
    ${dot(69,178,44,'#ffe999')}
    <path fill="#fff0c9" d="M0 164q25-17 42-9 27-43 56-3l31 8-129 14Zm203 44q21-17 42-10 19-27 36-17l19-7v33Z"/>
    ${bird(36,120,.52)}${bird(58,111,.36)}${bird(96,131,.4)}
    <path fill="#24848c" d="M0 236q45-32 100-17l89 28 111-32v165H0Z"/>
    ${grove(0,285,[102,78,59,43],pine,15)}${grove(246,288,[37,55,79,99],pine,18)}
    <path fill="#acc14c" d="M0 255q93-40 300 31v94H0Z"/>
    <path fill="#378157" d="M0 316q60-50 300-67v131H0Z"/>
    <path fill="#19584c" d="M0 316q180-6 300 29v35H0Z"/>
    <path stroke="${coal}" stroke-width="3" d="M159 258C127 234 50 145 33 233Q26 256 47 265"/>
    ${[[118,222,41],[78,199,14],[37,220,-59]].map(([x,y,a])=>`<path transform="translate(${x} ${y}) rotate(${a})" fill="${orange}" d="M-6-11 0-2 10-7 6 9 0 2-10 6Z"/>`).join('')}
    <g transform="translate(187 177) rotate(18) scale(.94)" stroke="${coal}" stroke-width="4">
      <path fill="${cream}" d="M-62 0 0-62 62 0 0 90Z"/>
      <path fill="${orange}" d="M-62 0 0-62V0h62L0 90V0Z"/>
      ${dot(0,0,6,coal)}${dot(-62,0,5,coal)}${dot(62,0,5,coal)}${dot(0,-62,5,coal)}${dot(0,90,5,coal)}
    </g>
    <g transform="translate(47 265) rotate(-6)">
      <path fill="#ffc349" d="M48 0h48v48H48Zm96 48h48v48h-48Z"/>
      <path fill="${orange}" d="M0 48h48v48H0Zm96-48h48v48H96Z"/>
      <path stroke="${cream}" stroke-width="6" d="M0 0h144M0 48h192M0 96h48m48 0h96M0 0v96m48 0V0m48 0v48m48-48v96m48 0V0"/>
      ${repeat(15,i=>dot(i%5*48,Math.floor(i/5)*48,8.5,coal))}
    </g>
    ${title('DOTS &',coal,153,24,32,4)}${title('BOXES',coal,187,65,38,3)}`;
}

export function tictactoe() {
  const crab = `<g stroke="#8c3623" stroke-width="5" stroke-linecap="round">
    <path d="M-23-3Q-50-10-53-26M23-3Q50-10 53-26M-13-8v-17M13-8v-17M-26 2l-16 2-7 14m29-9-12 9-1 10M26 2l16 2 7 14M20 9l12 9 1 10"/>
    <path fill="#ef4726" stroke="none" d="M-57-54q-26 26 2 35 25 3 13-32l-10 19ZM57-54q26 26-2 35-25 3-13-32l10 19Z"/>
    <ellipse rx="32" ry="20" fill="${orange}" stroke="none"/>
    ${dot(-13,-25,9,cream)}${dot(13,-25,9,cream)}${dot(-11,-24,2,coal)}${dot(15,-24,2,coal)}
    <path stroke-width="3" d="M-7 0q7 10 14-1"/>
  </g>`;
  return `<rect width="300" height="380" fill="#0f6761"/>
    ${dot(220,130,29,'#ffbe43')}${bird(86,115,.48,cream)}${bird(106,105,.33,cream)}
    <path fill="#143f41" d="M0 101q50 8 62 45l35 6v20H0Zm300 21-39 21-34 12h73Z"/>
    <path fill="#3aa7a3" d="M0 151h300v229H0Z"/>
    <path fill="${cream}" d="M0 186q26-13 52 0t46 5q46-17 74-11t61-7q26-13 67-13v220H0ZM164 161l96-5-29 7Z"/>
    <path fill="#ffc56e" d="M0 198q47-9 78 6t98-8 124-19v203H0Z"/>
    ${repeat(36,i=>dot((i*37)%300,217+(i*43)%152,i%3+1,'#e39646'))}
    <g transform="translate(150 274) rotate(8)" stroke-linecap="round">
      <path stroke="#ffe9ab" stroke-width="10" d="M-27-75v159m54-159V84M-80-22H80M-80 32H80"/>
      <path stroke="#b3612d" stroke-width="7" d="M-27-78V81m54-159V81M-80-26H80M-80 28H80"/>
      ${[[-53,-52],[0,1],[54,54],[-54,54]].map(([x,y])=>`<path transform="translate(${x} ${y})" stroke="${pine}" stroke-width="10" d="M-14-14 14 14M-14 14 14-14"/>`).join('')}
      <g stroke="#cc381e" stroke-width="9"><circle cy="-52" r="16"/><circle cx="54" cy="1" r="16"/><circle cx="-54" cy="1" r="16"/></g>
    </g>
    <g transform="translate(66 181) scale(.83) rotate(-13)">${crab}</g>
    <g transform="translate(251 319) scale(.72) rotate(14)">${crab}</g>
    <path fill="#eb5632" d="m24 300 18 12 16-8-7 18 9 16-17-5-14 13 1-19-14-11 15-1Z"/>
    ${title('TIC TAC TOE', cream, 257, 33, 43, 8)}`;
}

export function gomoku() {
  const tier = `<path fill="#9f2e25" d="M-33 0h66v24h-66Z"/><path fill="${cream}" d="M-24 0H24V16H-24Z"/><path stroke="#8e3225" stroke-width="6" d="M-13 0v17M0 0v17M13 0v17"/><path fill="${coal}" d="M-60-8q34 3 60-23Q24-5 60-8L42 4h-84Z"/>`;
  return `<rect width="300" height="380" fill="#ffdd9e"/>
    ${dot(108,165,65,'#f4552d')}
    <path fill="#da8747" d="M0 138 72 196l50-27 26 5 90-57 62 46v103H0Z"/>
    <path fill="#fff0c7" d="M166 163l72-46 62 46-51-19 6 12-20-19-18 17-1-9Z"/>
    <path fill="#61816a" d="M0 168q159 62 300 3v130H0Z"/>
    ${bird(51,115,.47)}${bird(72,126,.33)}${bird(34,133,.32)}
    <g transform="translate(168 206)">
      <path stroke="${coal}" stroke-width="4" d="M0-52v-52"/>${dot(0,-96,4,coal)}
      <g transform="translate(0 -60) scale(.71)">${tier}</g><g transform="translate(0 -32) scale(.86)">${tier}</g>${tier}
    </g>
    <path fill="${pine}" d="M0 108q23 52 68 58l42 2-48 8-22-5 26 45 76 21 158-48v191H0ZM-23 139Q-11 87 24 109q25-6 34 19l-11 9 36-3q27-15 38 13l-79 4Z"/>
    ${tree(280,254,119,pine)}${tree(251,263,91,pine)}
    <g transform="translate(146 296) rotate(-9) skewX(12) scale(1 .78)">
      <rect x="-161" y="-98" width="322" height="220" rx="9" fill="#843626"/>
      <rect x="-161" y="-104" width="322" height="207" rx="9" fill="#f6b44e"/>
      ${repeat(7,i=>`<path stroke="#803027" stroke-width="2.5" d="M${i*44-132}-104v207${i<5?`M-161 ${i*44-88}h322`:''}"/>`)}
      ${[[-1,-1],[0,-1],[1,-1],[2,1],[-1,1],[-2,0],[-1,0],[0,0],[1,0],[2,0]].map(([x,y],i)=>`<g transform="translate(${x*44} ${y*44})">${dot(1,5,20,'#913923')}${dot(0,0,20,i<5?cream:coal)}<path fill="white" opacity=".48" d="M-14-3Q-11-17 6-15Z"/></g>`).join('')}
    </g>
    ${sprig(8,390,24,1,pine)}${sprig(292,393,-28,.97,pine)}
    ${title('GOMOKU',coal,224)}`;
}

export function morris() {
  return `<rect width="300" height="380" fill="#244765"/>
    ${dot(212,167,51,'#ffcf69')}${bird(76,138,.54,cream)}${bird(104,130,.39,cream)}
    <path fill="#be6150" d="M0 187q64 26 145 16t155-38v215H0Z"/>
    <path fill="#ec9a4e" d="M0 231q145-62 300-25v103H0Z"/>
    <path fill="#427567" d="M0 218q195-16 300 63v99H0Z"/>
    ${grove(228,264,[41,57,52,72,93],pine,17)}${grove(0,253,[84,52,69,46],pine,16)}
    <g transform="translate(153 166)">
      <path fill="${cream}" d="M-19 8h39l12 68h-67Z"/><path fill="#e56639" d="M8 8h12l12 68H9Z"/>
      <path fill="${coal}" d="M-28 10 0-17 28 10ZM-7 17h10v12H-7Zm-7 55V49a11 11 0 0 1 22 0v23Z"/>
      ${repeat(4,i=>`<g transform="rotate(${i*90+42})"><path stroke="${coal}" stroke-width="5" d="M0 0v-68"/><path stroke="${coal}" stroke-width="3" fill="${cream}" d="M0-67h-16v43H0Zm-16 14H0m-16 15H0"/></g>`)}
      ${dot(0,0,9,coal)}${dot(0,0,5,orange)}
    </g>
    <path fill="${coal}" d="M0 272q160-72 300-20v128H0Z"/>
    <g transform="translate(149 293) scale(1 .54) rotate(45)" stroke="#efbe68" stroke-width="5">
      ${[91,62,33].map(r=>`<path d="M${-r} ${-r}h${2*r}v${2*r}h-${2*r}Z"/>`).join('')}
      <path d="M-91 0h58M33 0h58M0-91v58M0 33v58"/>
      ${[[-91,-91],[-91,0],[-91,91],[0,-62],[62,62],[91,0],[0,33],[0,91]].map(([x,y],i)=>`<g stroke="none" transform="translate(${x} ${y}) rotate(-45)">${dot(0,9,18,'#051f26')}${dot(0,0,18,i<3||i===6?'#fd5027':cream)}</g>`).join('')}
    </g>
    ${sprig(8,391,18,.88,'#518977')}${sprig(296,391,-24,.97,'#518977')}
    ${title('NINE MEN’S',cream,188,24,26,3)}${title('MORRIS',cream,220,60,42,4)}`;
}
