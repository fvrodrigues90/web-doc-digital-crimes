import {actingAt,expression,hands} from './performance.mjs'
// Local 600 x 800 coordinate system. Feet stay planted while the hat, scarf and gaze move.
export function host(t,pose='inspect',options){
 const p=options?.sample?.state??(options?actingAt(t,{motion:pose,...options}):null)
 if(p)pose=({link:'point',recoil:'present'})[p.motion]??p.motion
 const hood=options?.role==='hooded'
 const s=Math.sin, ink='#151b20',paper='#fff5dd',red='#eb372b'
 const bob=4*(options?.sample?.breath??s(t*3.5)),blink=options?.sample?.blink??Math.min(1,Math.abs(t%3.3-2.67)*12+.06)
 const gaze=pose==='inspect'?21:29
 const x=pose==='point'?562:pose==='present'?505:470+10*s(t*2.9)
 const y=pose==='point'?355+9*s(t*3):pose==='present'?431+bob:368+12*s(t*2.1)
 const prop=pose==='inspect'?`<g transform="rotate(16)"><path stroke-width="24" d="M0 39V-37"/><circle cy="-98" r="66" fill="#86d3cb" fill-opacity=".48" stroke-width="15"/><path d="M-39-101q3-30 32-37" fill="none" stroke="white" stroke-width="8"/></g><path d="M-18-20Q-43-19-32 9Q-28 37 6 26Q34 22 12-11L-8-14Q-9-35-18-20Z" fill="${paper}"/>`:pose==='point'?`<path d="M-31 5 Q-25-14-9-20 L38-40 Q59-38 44-22 L13-6 Q34 20 4 26 L-18 25Z" fill="${paper}"/>`:`<path d="M-29 9Q-33-31-16-29L-4-12L39-22Q59-19 45 2Q18 34-12 24Z" fill="${paper}"/>`
 const limbs=p?hands(p,prop):null
 return `<g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="10" fill="${ink}">
 <ellipse cx="277" cy="744" rx="197" ry="15" opacity=".17" stroke="none"/>
 <path d="M246 552 Q235 622 186 710 M293 550 Q318 652 353 712" fill="none" stroke-width="40"/>
 <path d="M171 682 Q182 691 211 699 L222 730 Q162 748 103 732 C99 698 142 712 171 682Z M334 697 L367 684 Q372 704 411 708 Q440 710 435 735 L330 735Z"/>
 <path d="M119 729l88 1M347 726h72" stroke="${paper}" stroke-width="5"/>
 ${limbs?.other||` <path d="M220 429 Q112 461 164 550" stroke-width="34" fill="none"/>
 <path d="M143 536 Q121 551 150 575 Q165 588 184 573 Q201 565 180 544 L174 527Z" fill="${paper}"/>
`}
 ${p?"":` <path d="M303 439 Q374 526 ${x} ${y}" fill="none" stroke-width="33"/>
`}
 <path d="M229 395 Q192 450 194 571 Q254 599 334 562 Q333 454 298 395Z"/>
 <path d="M237 478 L236 545 M255 547 L290 541" stroke="#445156" fill="none" stroke-width="6"/>
 ${hood?'<path d="M222 417 L247 497 M305 411 L288 502" stroke="#657987" stroke-width="6"/>':`<path d="M212 386 Q179 400 104 ${391+bob*3} L128 415 L83 ${440+bob*3} Q168 443 228 405" fill="${red}"/>`}
 <g transform="translate(${p?.lean??0} ${bob+(p?.nod??0)}) rotate(${s(t*1.87)*2+(p?.face.tilt??0)} 250 365)">
 ${hood?`<path d="M86 399 Q112 358 104 259 Q106 113 236 88 Q365 68 413 207 Q433 338 451 389 L340 445 L204 441Z" fill="#0c1019" stroke="#4a6472"/>
 <path d="M145 305 Q150 202 264 170 Q386 194 389 303 Q373 400 267 407 Q165 404 145 305" fill="#03080e" stroke="#243543"/>
 <path d="M134 262 Q153 135 260 121 M390 358 L342 398" stroke="#304655" fill="none" stroke-width="7"/>
 <g transform="translate(${p?.face.x??0} ${302+(p?.face.y??0)}) scale(1 ${blink})" fill="#8badae" stroke="none"><ellipse cx="224" rx="10" ry="22"/><ellipse cx="312" rx="10" ry="22"/></g>`:`<path d="M208 365 Q273 376 313 360 L324 405 L267 466 L201 408Z" fill="${red}"/>
 <path d="M222 407l48 22 27-25" fill="none" stroke="#992320" stroke-width="7"/>
 <path d="M132 225 C103 330 167 405 276 402 C372 402 421 327 381 215Z" fill="${paper}"/>
 <path d="M134 251 Q215 290 389 250 L389 229 L130 230Z" fill="#e5cda8" stroke="none"/>
 ${p?expression(p.face,options.blink===false?1:blink,options.speech):` <g transform="translate(${gaze+4*s(t*1.8)} 302) scale(1 ${blink})"><ellipse cx="224" rx="10" ry="22"/><ellipse cx="312" rx="10" ry="22"/></g>
 <path d="M214 264l38 6M309 269q16-11 34-5M269 354q16 8 32-1" fill="none" stroke-width="7"/>
`}
 <g transform="rotate(-6 256 217)">
 <path d="M118 184 L151 70 C164 15 201 42 238 60 C263 70 275 23 321 45 Q352 53 363 118 L379 193Z" fill="${red}"/>
 <path d="M156 121Q167 48 201 74Q171 75 156 121M242 74Q282 99 319 64Q303 107 242 74" stroke="none" fill="#a11c20"/>
 <path d="M132 143 Q248 177 365 141 L378 188 Q224 213 122 181Z"/>
 <path d="M293 158l30-3 3 25-31 3Z" fill="#f7b147" stroke-width="6"/>
 <path d="M45 127 C108 202 182 163 283 175 C382 184 415 210 484 128 C483 242 389 254 282 241 C166 226 62 266 45 127Z" fill="${red}"/>
 <path d="M79 188 C175 236 319 175 448 208 C363 260 148 244 79 188Z" fill="#981d20" stroke-width="7"/>
 <path d="M113 186Q193 169 280 186" stroke="#ff8061" stroke-width="6" fill="none"/>
 </g>`}</g>
 ${limbs?.front??`<g transform="translate(${x} ${y})">${prop}</g>`}</g>`
}
