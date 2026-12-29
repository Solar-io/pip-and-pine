import { bird, coal, cream, dot, grove, orange, pine, repeat, sprig, title, tree } from './print';

// Block figures for the two printed number puzzles. The same cut as the title type.
const numerals = [
  'M0 4 4 0H16L20 4V26L16 30H4L0 26ZM7 5V25H13V5Z',
  'M1 30V26L7 25V7H1V3L9 0H14V25L20 26V30Z',
  'M0 10Q0 0 10 0T20 9Q20 15 7 24H15L16 20H20V30H0V23Q13 12 13 9T10 5 7 10Z',
  'M1 9Q1 0 10 0C21 0 23 10 16 14C23 18 22 30 10 30Q0 30 0 21H7Q7 25 10 25T13 21Q13 17 6 17V12Q13 12 13 8T10 5 7 9Z',
  'M11 0H18V18H21V23H18V30H11V23H0V17ZM11 9 5 18H11Z',
  'M1 0H19V6H7V11C24 6 25 30 10 30Q0 30 0 21H7Q7 25 10 25C15 25 15 13 7 17H1Z',
  'M19 8H13C12 3 7 4 7 13C24 5 25 30 10 30Q0 30 0 16T10 0Q19 0 19 8ZM10 16C5 16 6 25 10 25S14 16 10 16Z',
  'M0 0H20V6Q11 19 11 30H3Q5 16 13 6H6L5 11H0Z',
  'M10 0C21 0 22 10 16 14C23 19 21 30 10 30S-3 19 4 14C-2 10-1 0 10 0ZM10 5C6 5 6 12 10 12S14 5 10 5ZM10 17C5 17 5 25 10 25S15 17 10 17Z',
  'M1 22H7C8 27 13 26 13 17C-4 25-5 0 10 0Q20 0 20 14T10 30Q1 30 1 22ZM10 14C15 14 14 5 10 5S6 14 10 14Z',
];
function number(n: number, ink: string) {
  const digits = String(n);
  return `<g fill="${ink}" fill-rule="evenodd" transform="scale(${n > 9 ? .76 : 1} 1)">${[...digits].map((v,i)=>`<path transform="translate(${i*23-(digits.length===2?22:10)} -15)" d="${numerals[+v]}"/>`).join('')}</g>`;
}

export function sudoku() {
  const wing = `<path fill="#9a4827" d="M-79-4Q-118 56-93 116l10-14 9 9 7-30Q-69 24-79-4Z"/>
    <path fill="#f1993a" d="M-81 13Q-100 72-85 87l5-28 5 8Z"/>`;
  const eye = `<path fill="${cream}" d="M0-5Q-18-34-77-40-67 28-35 28-6 29 0-5Z"/>
    ${dot(-34,-2,26,coal)}${dot(-34,-2,20,'#ffbd3b')}${dot(-32,-2,13,coal)}${dot(-36,-7,4,cream)}`;
  return `<rect width="300" height="380" fill="#185c50"/>
    ${dot(150,197,100,'#4e9274')}${dot(219,143,37,'#ffd65f')}
    ${grove(0,326,[196,140,90,123],pine,22)}${grove(233,330,[106,134,168,204],pine,21)}
    <path fill="${coal}" d="M0 215q129 78 300 20v145H0Z"/>
    <g transform="translate(149 163) rotate(-7)">
      <path fill="#db6930" d="M-82-62-40-41q43-20 83 0l39-21-9 69q-2 43-73 67-69-9-75-68Z"/>
      ${eye}<g transform="scale(-1 1)">${eye}</g>
      <path fill="${coal}" d="M-14 15 0 6l14 9L0 36Z"/><path fill="#ffbd39" d="M-9 15 0 10l8 5-8 14Z"/>
      <path fill="#9c4727" d="M-18-36 0-26l18-10L0-13Z"/>
    </g>
    <g transform="translate(151 278) rotate(5)">
      <rect x="-81" y="-81" width="162" height="168" rx="6" fill="#944127"/><rect x="-80" y="-80" width="160" height="160" rx="6" fill="${cream}" stroke="${coal}" stroke-width="5"/>
      <path fill="#f99944" d="M-26-26h52v52h-52Z"/>
      <path stroke="${pine}" stroke-width="3" d="M-26-80V80M26-80V80M-80-26H80M-80 26H80"/>
      ${[5,3,0,6,7,2,1,0,8].map((n,i)=>n?`<g transform="translate(${i%3*52-52} ${Math.floor(i/3)*52-52})">${number(n,coal)}</g>`:'').join('')}
      <g transform="translate(0 -73)">${wing}<g transform="scale(-1 1)">${wing}</g></g>
    </g>
    ${sprig(13,394,13,1.12,'#499777')}${sprig(278,395,-8,1.22,'#499777')}
    ${sprig(10,380,49,.73,'#da8532')}${sprig(293,380,-52,.74,'#da8532')}
    ${title('SUDOKU',cream,216)}`;
}

export function mines() {
  return `<rect width="300" height="380" fill="#f88b54"/>
    ${dot(188,148,58,'#ffca6b')}${dot(188,148,42,cream)}${bird(58,135,.58)}${bird(84,114,.42)}${bird(255,116,.45)}
    <path fill="#b8462d" d="M0 137l63 32 52-8 43 24 142-44v112H0Z"/>
    <path fill="#347f86" d="M0 186q61-15 134 0t166-20v214H0Z"/>
    <g transform="translate(208 182) rotate(-6)">
      <path fill="${coal}" d="M-64-7H61L40 21h-81Zm35-22v-26h16v26Z"/>
      <path fill="${cream}" d="M-38-7v-24h55v24ZM-8-35v-9h30v9Z"/>
      <path fill="${coal}" d="M-6-10v-32h24v32ZM6-44v-28h3v28Z"/>
      <path fill="${orange}" d="M8-72l25 8-25 9ZM-56 3h110L40 19h-82Z"/>
      ${dot(-28,-19,4,coal)}${dot(-15,-19,4,coal)}${dot(5,-33,5,cream)}
      <path fill="#fff5d2" d="M-21-56q-1-17-27-11t-41-13q6 20 39 19Z"/>
    </g>
    <path fill="${cream}" d="M0 198q32 23 82 7t87-5q63 13 131-20v38H0Z"/>
    <path fill="#1f636f" d="M0 205q47 23 103 2t108 4l89-18v187H0Z"/>
    <path fill="#193f55" d="M0 272q67-35 165 1t135-34v141H0Z"/>
    <g transform="translate(121 265) rotate(13)">
      <path stroke="${coal}" stroke-width="6" d="M0 47q-25 46 24 68T52 151"/>
      ${repeat(8,i=>`<g transform="rotate(${i*45})"><path fill="${coal}" d="M-9-46v-32h-4v-9h26v9H9v32Z"/><path fill="#6fa5a1" d="M-7-74h5v12h-5Z"/></g>`)}
      ${dot(0,0,60,'#0a252f')}${dot(-6,-7,51,'#244855')}
      <path fill="#84c6be" d="M-47-14q8-32 43-35-26 11-43 35Z"/>
      <path stroke="#0a252f" stroke-width="6" d="M-58-8q59 35 115 9"/>
      ${[-40,-19,4,27,48].map(x=>dot(x,10-x*x/180+x/10,3.6,'#ebae59')).join('')}
    </g>
    <g stroke="#95d5c1" stroke-width="3"><circle cx="48" cy="235" r="7"/><circle cx="38" cy="253" r="4"/><circle cx="245" cy="262" r="5"/><circle cx="257" cy="237" r="9"/></g>
    <path stroke="${cream}" stroke-width="5" d="M220 356l24-98"/><path fill="#ff582a" d="m242 257-56 8 45 31Z"/>
    <path fill="${coal}" d="M0 350q111 11 170-2t130-22v54H0Z"/>
    ${sprig(18,387,5,.86,'#2f8881')}${sprig(283,388,-9,1,'#399185')}
    ${title('MINESWEEPER',coal,257,33,44,8)}`;
}

export function pegs() {
  const peg = `<ellipse cy="3" rx="12" ry="9" fill="#742f21"/><path fill="${pine}" d="M-7 4v-19H7V4Z"/>${dot(0,-14,11,coal)}${dot(-1,-16,10,'#247567')}${dot(-5,-19,3,'#8bc7a5')}`;
  return `<rect width="300" height="380" fill="#a63c24"/>
    ${dot(147,211,95,'#e57530')}${grove(0,295,[166,115,132,79], '#662a26',20)}${grove(248,301,[85,120,186,114],'#662a26',17)}
    <path fill="${pine}" d="M0 213q169 27 300-5v172H0Z"/>
    <g transform="translate(147 275) rotate(-8) scale(1 .68)">
      ${dot(0,19,137,'#55282a')}${dot(0,14,136,'#a14a25')}${dot(0,0,136,'#ffd477')}${dot(0,0,128,'#ed963e')}
      <circle r="121" stroke="#bb5d2a" stroke-width="3"/>
      ${repeat(49, i => {
        const x = i % 7 - 3, y = Math.floor(i / 7) - 3;
        if (Math.abs(x) > 1 && Math.abs(y) > 1) return '';
        const empty = [10,16,17,18,23,24,30,31,32,38,39].includes(i);
        return `<g transform="translate(${x*33} ${y*33})">${dot(0,2,13,'#ffd578')}${dot(0,0,12,'#79351f')}${dot(0,-1,10,'#472427')}${empty ? '' : `<g transform="scale(1 1.47)">${peg}</g>`}</g>`;
      })}
    </g>
    <g transform="translate(149 177) rotate(21) scale(1.82)">${peg}<path stroke="${cream}" stroke-width="2" d="M-16-10l-9 2m10-10-8-4m38 4 8-4m-8 12 8 1"/></g>
    <path fill="${coal}" d="M24 181q18-8 25-23 5-38 27-35l-4-9 28 17 22 6-22 5q-20 34-39 33l-39 27 10-16Z"/>
    <path fill="${cream}" d="M45 170q29-37 39-24-8 21-39 24Z"/><path fill="#ffb53c" d="M96 148q-9 29-32 26Z"/>
    ${dot(88,135,3,cream)}${sprig(12,389,29,.93,'#499878')}${sprig(292,387,-32,.98,'#499878')}
    ${title('PEG',cream,122,23,49,3)}${title('SOLITAIRE',cream,184,82,23,0)}`;
}

export function slide() {
  return `<rect width="300" height="380" fill="#fbbc48"/>
    <path fill="#e97f39" d="M0 128 83 180l76-38 62 34 79-42v246H0Z"/>
    ${grove(0,221,[100,62,78,51],pine)}${grove(222,211,[48,63,71,90,113],pine,21)}
    <path fill="${coal}" d="M0 198h300v182H0Z"/>
    <g transform="translate(78 186)">
      <path fill="${cream}" d="M17-44Q-7-80 52-83q22-26 67-7 17-4 48 12l-24 3q-21 12-58 1-22 11-47 6-23 0-21 24Z"/>
      <path fill="#af2a21" stroke="${coal}" stroke-width="4" d="M0 0v-27h74v-26h51V0Zm4-45h25l-6 18H10ZM66-55h68v8H66Z"/>
      <path fill="${coal}" d="M82-40h13v20H82Zm20 0h13v20h-13ZM0-4l-18 15H1Z"/>
      <path fill="#ffae32" d="M0-11h126v5H0ZM45-28v-11h12v11Z"/>
      ${[17,52,101].map(x=>dot(x,2,15,coal)+dot(x,2,10,orange)+dot(x,2,4,cream)).join('')}
      <path stroke="${cream}" stroke-width="4" d="M16-2 102 5"/>
    </g>
    <g transform="translate(150 282) rotate(-5) scale(1 .74)">
      <rect x="-118" y="-117" width="236" height="249" rx="15" fill="#822722"/>
      <rect x="-116" y="-116" width="232" height="232" rx="12" stroke="#ef6229" stroke-width="11" fill="#142e30"/>
      ${[1,2,3,4,5,6,8,12,9,10,7,0,13,14,11,15].map((n,i)=>n?`<g transform="translate(${i%4*54-81} ${Math.floor(i/4)*54-81})"><rect x="-25" y="-20" width="50" height="49" rx="6" fill="#a14b25"/><rect x="-25" y="-25" width="50" height="49" rx="6" fill="${n===12?orange:cream}"/>${number(n,n===12?cream:coal)}</g>`:'').join('')}
    </g>
    ${sprig(5,389,12,.93,'#258274')}${sprig(295,390,-12,.86,'#258274')}
    ${title('FIFTEEN',coal,227)}`;
}

export function lights() {
  const lit = [1,3,4,5,7];
  return `<rect width="300" height="380" fill="#153c53"/>
    ${repeat(26,i=>dot(i*73%296,100+i*29%97,1+i%3*.6,cream))}
    ${dot(64,140,31,'#ffd268')}${dot(77,129,27,'#153c53')}
    <path fill="#417c80" d="M0 224 85 203l46 20 87-21 82-28v206H0Z"/>
    <path fill="#286777" d="M0 235h300v145H0Z"/>
    <path fill="#83b8a3" d="M62 243h93l-42 6ZM0 263l96-7-34 7Zm84 10 100-4-47 7Zm144-7 72-5-23 6Z"/>
    <path fill="#fcbf4d" d="M189 153 0 228v-54Z"/><path fill="${cream}" d="M188 153 0 192v-18Z"/>
    <g transform="translate(195 147)">
      <path fill="${cream}" d="M-17 20h34l16 116h-66Z"/>
      <path fill="${orange}" d="m-20 41 38-13 4 25-47 17Zm-7 51 52-18 4 28-60 19Z"/>
      <path fill="${coal}" d="M-24-9 0-31 24-9Zm-6 24h60v10h-60Zm11-27h38v29h-38ZM-4 50v-9h8v9ZM-4 99V88h8v11Z"/>
      <path fill="#ffca49" d="M-13-7h26v22h-26Z"/>${dot(0,3,8,cream)}${dot(0,-32,4,orange)}
      <path stroke="${coal}" stroke-width="3" d="M-29 18V6h58v12"/>
    </g>
    <path fill="#102e39" d="M0 352 122 300l40-34 51 3 87-53v164H0Z"/>
    ${tree(286,281,110,coal)}${tree(254,293,83,coal)}
    <g transform="translate(96 282) rotate(-9)">
      <rect x="-74" y="-74" width="148" height="156" rx="13" fill="#0d2631"/>
      <rect x="-73" y="-73" width="146" height="146" rx="12" fill="${coal}" stroke="#69ada0" stroke-width="4"/>
      ${repeat(9,i=>`<g transform="translate(${i%3*44-44} ${Math.floor(i/3)*44-44})">
        <rect x="-19" y="-19" width="38" height="38" rx="6" fill="${lit.includes(i)?'#ff9d33':'#315666'}"/>
        <rect x="-15" y="-16" width="30" height="29" rx="4" fill="${lit.includes(i)?'#ffe591':'#427581'}"/>
      </g>`)}
    </g>
    ${sprig(293,390,-28,1.18,'#388474')}${sprig(260,390,-45,.86,'#df8230')}
    ${title('LIGHTS OUT',cream,255,33,45,8)}`;
}
