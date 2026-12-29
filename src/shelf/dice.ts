import { bird, coal, cream, dot, grove, orange, rays, repeat, sprig, title } from './print';

function die(x: number, y: number, angle: number, size: number, value: number, red = false) {
  const pips = ['', '4', '08', '048', '0268', '02468', '023568'][value];
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
    <rect x="-38" y="-29" width="80" height="80" rx="13" fill="${coal}"/>
    <rect x="-40" y="-33" width="80" height="80" rx="13" fill="${red?'#a32b22':'#d28b43'}" stroke="${coal}" stroke-width="3"/>
    <rect x="-40" y="-40" width="80" height="80" rx="13" fill="${red?orange:cream}" stroke="${coal}" stroke-width="3"/>
    ${[...pips].map(p=>dot(+p%3*23-23,Math.floor(+p/3)*23-23,value===1?13:8,red?cream:coal)).join('')}
  </g>`;
}

export function pig() {
  const ear = `<path fill="#fc926e" stroke="#ac402e" stroke-width="4" d="M-26-56Q-48-90-89-79q-10 31 20 61Z"/><path fill="#bc4731" d="M-51-57q-11-13-29-13l13 35Z"/>`;
  return `<rect width="300" height="380" fill="#76c7b1"/>
    ${rays(151,203,104,'#f9e896')}${dot(151,203,101,'#ffda62')}
    <path fill="${cream}" d="M0 128q16-26 36-17 28-23 54 3l27 7Zm211 15q27-32 45-17 17-23 44-19v30Z"/>
    ${bird(231,100,.48)}${bird(257,89,.3)}
    <path fill="#3e8166" d="M0 179q60-18 191 36l109-54v149H0Z"/>
    <path fill="#96b641" d="M0 196q54 2 156 36l144-30v178H0Z"/>
    <path stroke="${cream}" stroke-width="8" d="M0 226h300M0 257h300M25 203v79m252-79v79M62 211v71m177-71v71"/>
    <path fill="#25634e" d="M0 280q152-42 300-12v112H0Z"/>
    <g transform="translate(142 198) rotate(-9)">
      ${ear}<g transform="scale(-1 1)">${ear}</g>
      <path fill="#bd4831" d="M-90 111Q-104 35-39 30l91 15q62 6 49 85Z"/>
      <ellipse cy="6" rx="91" ry="76" fill="#cd5034"/>
      <ellipse cy="-3" rx="90" ry="75" fill="#ff9f79"/>
      <path stroke="${coal}" stroke-width="4" stroke-linecap="round" d="M-52-29q8-8 17-1m60-3q10-12 20-4M-21 45q22 22 51-5"/>
      ${[-1,1].map(k=>dot(k*42,-11,8,coal)+dot(k*42-2,-14,2.8,cream)+dot(k*62,14,11,'#f77558')).join('')}
      <ellipse cy="17" rx="41" ry="27" fill="#b43c2c"/><ellipse cy="11" rx="41" ry="27" fill="#ff795d"/>
      <ellipse cx="-16" cy="10" rx="7" ry="12" fill="#802933"/><ellipse cx="16" cy="10" rx="7" ry="12" fill="#802933"/>
    </g>
    <path stroke="#ff8d65" stroke-width="8" stroke-linecap="round" d="M227 298q29 13 37-10c11-33-35-17-13 0 10 9 28-13 23-25"/>
    ${die(113,311,-18,1.06,1,true)}${die(200,302,14,1.02,5)}
    ${sprig(5,389,17,.97,'#a9c74b')}${sprig(284,385,-16,.83,'#9fbf4f')}
    ${title('PIG',coal,123,25,57,5)}`;
}

export function shut() {
  const digits = ['M-6-8 1-12V13M-6 13H7','M-8-6C-7-17 8-15 8-6Q8 0-8 12H9','M-8-12H8L-1-1C13-3 10 18-8 11','M5 13V-13L-9 4H10','M8-12H-7V-1C11-7 14 17-8 11','M7-11C-9-17-14 14 0 13S8-9-7 1','M-8-12H8L-4 13','M0 0C13-2 9-13 0-13S-13-2 0 0C13 2 10 13 0 13S-13 2 0 0','M-7 11C9 17 14-14 0-13S-8 9 7-1'];
  const hinge = (i: number) => [0,3,4,7].includes(i) ? -1 : 1;
  return `<rect width="300" height="380" fill="#7c3030"/>
    ${dot(163,202,90,'#e1632b')}
    ${grove(0,300,[180,107,158,117,91],'#452836',19)}${grove(217,304,[83,136,104,162,204],'#452836',22)}
    <path fill="${coal}" d="M0 213q149 38 300-2v169H0Z"/>
    <g transform="translate(151 242) rotate(-7)">
      <path fill="#9b4427" stroke="#3a2623" stroke-width="6" d="M-120-27v-51q0-31 32-31H88q32 0 32 31v51Z"/>
      <path fill="#572823" d="M-108-29v-49q0-19 20-19H88q20 0 20 19v49Z"/>
      <path stroke="#9c4a2b" stroke-width="4" d="M-105-79h210M-108-59h216"/>
      <path fill="#ffaf39" d="M-84-105h15v79h-15Zm153 0h15v79H69ZM-15-114h30v23H-15Z"/>${dot(0,-102,5,coal)}
      <path fill="#a5482b" stroke="#47232b" stroke-width="6" d="M-120-28h240l14 110v22H-134V82Z"/>
      <path fill="#126055" stroke="#f7973d" stroke-width="10" d="M-114-25h228l12 103h-252Z"/>
      <path stroke="#ffcc5f" stroke-width="4" d="M-117-28h234"/>
      ${digits.map((d,i)=>`<g transform="translate(${(i-4)*24} -28) scale(1 ${hinge(i)})">
        <rect x="-11.5" y="-47" width="23" height="48" rx="4" fill="${i===5?'#ff7338':'#ffcf77'}" stroke="#43252a" stroke-width="2"/>
        <path transform="translate(0 -26) scale(.8 ${hinge(i)})" stroke="#50252a" stroke-linejoin="round" stroke-width="4" d="${d}"/>
        ${dot(0,-6,2.6,'#934228')}
      </g>`).join('')}
      <path fill="#ffbd50" d="M-110 81h20v22h-20ZM90 81h20v22H90Z"/>
      ${die(-40,51,-8,.69,4)}${die(46,50,15,.74,2,true)}
    </g>
    ${sprig(1,391,28,.89,'#328776')}${sprig(292,386,-34,.86,'#4d9771')}
    ${title('SHUT THE',cream,173,25,28,3)}${title('BOX',cream,130,62,50,3)}`;
}

export function yacht() {
  return `<rect width="300" height="380" fill="#82d1d1"/>
    ${dot(90,147,47,'#ffd04c')}
    <path fill="${cream}" d="M0 165q23-27 44-15 32-35 55 3l39 6Zm206 16 24-16q27-29 49-9l21-6v23Z"/>
    ${bird(213,119,.56)}${bird(240,101,.4)}${bird(254,130,.39)}
    <path fill="#347b76" d="M0 183q53 2 107 39l84-4q68-39 109-30v68H0Z"/>
    <path fill="#1c8593" d="M0 223h300v157H0Z"/>
    <g transform="rotate(8 154 232)">
      <path stroke="${coal}" stroke-width="5" d="M152 88v155"/>
      <path fill="#de3922" d="M154 89h44l-44 17ZM144 115Q107 180 52 224l92-10Z"/>
      <path fill="${cream}" d="M158 104q54 44 85 101l-85 12ZM136 141l-7 24-34 21 14-17Z"/>
      <path fill="#ef562e" d="M169 130q28 28 46 63l-46 7Z"/>
      <path fill="${coal}" d="M38 232 258 218l-41 46-128 6Z"/>
      <path fill="${cream}" d="M51 239 248 226l-8 10-173 12Z"/>
      ${repeat(4,i=>dot(116+i*30,255-2*i,4.6,'#ffd35e'))}
    </g>
    <path fill="${cream}" d="M0 244q38 20 75 10t82 1q36 22 81 2t62-6v120H0Z"/>
    <path fill="#15566c" d="M0 254q38 20 75 10t82 1q36 22 81 2t62-6v119H0Z"/>
    <path fill="#328798" d="M0 278q31 23 66 22t69-4l81 10 84-27v101H0Z"/>
    <path fill="#10394d" d="M0 306q103 34 153 17t147-12v69H0Z"/>
    ${die(59,298,-18,.72,4)}${die(145,295,9,.74,5,true)}${die(237,300,17,.72,2)}
    ${die(100,328,8,.75,3)}${die(192,327,-12,.78,6)}
    ${title('YACHT',coal,187,25,51,6)}`;
}
