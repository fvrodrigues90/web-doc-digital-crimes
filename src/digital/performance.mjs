import {cue,facial} from './acting.mjs'
export function expression(p,blink=1,speech='rest'){
 const {lid,left,right,slopeL,slopeR,x,y,open,curve}=p
 const shapes={rest:[18,open,curve],closed:[15,0,0],wide:[20,7,3],round:[10,10,0]}
 if(!Object.hasOwn(shapes,speech))throw Error('Unknown mouth shape')
 const [w,h,b]=shapes[speech],cx=260+x*.37
 return `<g fill="#151b20" stroke="#151b20" stroke-linecap="round">
 <g stroke="none" transform="translate(${x} ${304+y}) scale(1 ${Math.max(.083,lid*blink)})"><ellipse cx="215" rx="13" ry="26"/><ellipse cx="303" rx="13" ry="26"/></g>
 <path d="M${193+x*.6} ${266+left-slopeL/2} l43 ${slopeL} M${282+x*.6} ${266+right-slopeR/2} l43 ${slopeR}" fill="none" stroke-width="8"/>
 <path d="M${cx-w} 358q${w} ${b-h} ${w*2} 0 q${-w} ${b+h*2} ${-w*2} 0Z" stroke-width="6"/></g>`
}
export function faceOnly(id,intensity=1){return expression(facial(id,intensity))}
export function actingAt(t,options){return cue(Math.round(t*30),options)}
const sheet=(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})" stroke-width="6"><rect x="-58" y="-109" width="116" height="140" fill="#fff5dd"/><path d="M-35-82h72m-72 23h58m-58 23h70" stroke-width="5"/><path d="M-36-12h54" stroke="#eb372b"/></g>`
export function hands(p,prop){
 const {motion:m,x,y,amount:a,phase:u}=p
 const arm=(x1,y1,x2,y2,k)=>`<path fill="none" stroke-width="33" d="M${x1} ${y1} Q${k} ${Math.max(y1,y2)+45} ${x2} ${y2}"/>`
 const glove=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-26-9 Q-18-27-4-17 Q12-32 23-10 Q38 11 10 23 Q-17 31-26-9Z" fill="#fff5dd" stroke-width="8"/></g>`
 let things='',other='',finger=prop
 if(m==='scan'||m==='compare')things=sheet(x,y,-7)
 if(m==='compare'){const l=160-43*a,k=544-91*a;other=arm(219,431,l,k,113)+sheet(l,k,8)+glove(l,k)}
 if(m==='phone')things=`<g transform="translate(${x} ${y}) rotate(8)" stroke-width="6"><rect x="-41" y="-107" width="82" height="135" rx="13" fill="#283e41"/><rect x="-29" y="-89" width="58" height="88" fill="#72d9ca"/><circle cy="-56" r="14" fill="#eb372b"/></g>`
 if(m==='link'||m==='confirm'){
 const path=m==='link'?'M462 401L588 336':'M409 368l25 25 60-63'
 things=`<path d="${path}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-u}" fill="none" stroke="#df3126" stroke-width="11" opacity="${a}"/>`
 }
 if(m==='type'){
 const k=548-(y-534)*.52,l=162+87*a
 other=arm(219,430,l,k,120)+glove(l,k)
 things=`<g transform="translate(0 ${48*(1-a)})"><rect x="154" y="546" width="346" height="48" rx="10" fill="#466561"/><path d="M183 559h282" stroke="#fff5dd" stroke-dasharray="17 7"/></g>`
 }
 if(!['point','link','inspect','present','recoil'].includes(m))finger=glove(0,0)
 return {other,front:arm(306,438,x,y,m==='pause'?423:384)+things+`<g transform="translate(${x} ${y})">${finger}</g>`}
}
