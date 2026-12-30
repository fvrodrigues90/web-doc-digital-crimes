import {CharacterPerformanceManager} from './CharacterPerformanceManager.mjs'
import {host} from './host.mjs'
import rings from './coasts.mjs'
export const demo={title:['DIGITAL','CRIMES'],id:'001',question:'Where did the money go?',route:'A transfer across the Atlantic',cities:[['São Paulo',-46.63,-23.55],['Lisbon',-9.14,38.72]],metric:'Transfers by day',days:['MON','TUE','WED','THU','FRI'],values:[3,5,8,12,19],source:'FICTIONAL CASE   /   DEMO DATA'}
const ink='#151b20',red='#df3126',paper='#f7f1df',mint='#72d9ca'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x))}
const project=(lon,lat)=>[1184+(lon+28)*11.1,574+(8-lat)*11.1]
const land=rings.map(r=>'M'+r.map(p=>project(...p).map(n=>n.toFixed(1)).join(',')).join('L')+'Z').join('')
const text=(x,y,size,str,color=ink,font='Arial',weight=800,space=0)=>`<text x="${x}" y="${y}" font-family="${font},sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${space}" fill="${color}">${esc(str)}</text>`
const mono=(x,y,size,str,color=ink)=>text(x,y,size,str,color,'Consolas,monospace',700,2)
export function validate(d){
 if(![d.title,d.cities].every(v=>Array.isArray(v)&&v.length===2)||!Array.isArray(d.days)||!Array.isArray(d.values)||d.days.length!==d.values.length||d.values.length<2||d.values.length>7||d.values.some(v=>!Number.isFinite(v)||v<0)||!d.source?.trim())throw Error('Supply title, two places, 2–7 nonnegative values and a source')
 for(const [,lon,lat] of d.cities)if(!Number.isFinite(lon+lat)||Math.abs(lon)>180||Math.abs(lat)>90)throw Error('Invalid coordinates')
}
export function frameSVG(t,d=demo){
 validate(d)
 const avatar=pose=>d.beats?new CharacterPerformanceManager(d.beats).svg(Math.round(t*30)):host(t,pose)
 const scene=t<5?0:t<11?1:2,q=t-[0,5,11][scene]
 const ramp=(start,dur)=>ease((q-start)/dur)
 let body=''
 if(scene===0){
 const z=1.14-.14*ramp(0,1.45)+.035*ramp(1.5,3.5)
 body=`<g transform="translate(960 540) scale(${z}) translate(-960 -540)">
 <circle cx="1400" cy="537" r="402" fill="url(#dots)"/><circle cx="1400" cy="537" r="401" fill="none" stroke="${ink}" stroke-width="2"/>
 <path d="M118 175H920M118 889H1012" stroke="${ink}" stroke-width="4"/>
 ${mono(122,145,27,'CASE FILE   /   '+d.id)}
 <g transform="translate(${-110*(1-ramp(.04,.79))} 0)" opacity="${ramp(0,.45)}">${text(107,425,210,d.title[0],ink,'Arial Black,Arial',1000,-12)}</g>
 <g transform="translate(0 ${60*(1-ramp(.31,.67))})" opacity="${ramp(.28,.57)}">${text(107,632,210,d.title[1],red,'Arial Black,Arial',1000,-12)}</g>
 <path d="M129 676Q550 641 930 669" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-ramp(.83,.65)}" stroke="${red}" stroke-width="10"/>
 <g opacity="${ramp(1.4,.65)}">${text(123,785,57,d.question,ink,'Georgia',500)}${mono(124,946,21,d.source)}</g>
 <g transform="translate(1095 79) scale(1.18)">${avatar('inspect')}</g></g>`
 }else if(scene===1){
 const [a,b]=d.cities.map(([,lon,lat])=>project(lon,lat))
 const z=.86+.18*ramp(0,2.1)+.18*ramp(3.4,2.5)
 const X=(a[0]+b[0])/2,Y=(a[1]+b[1])/2
 const travel=ramp(1.2,2.64)
 const arc='M'+a.join(' ')+' Q'+(X+246)+' '+(Y+46)+' '+b.join(' ')
 const pins=[a,b].map(([x,y],i)=>{const r=ramp(i?3.55:.48,.55);return `<g transform="translate(${x} ${y})" opacity="${r}">
 <circle r="${16+23*((q*.75)%1)}" fill="none" stroke="${mint}" stroke-width="3" opacity="${1-(q*.75)%1}"/>
 <circle r="12" fill="#ff4933" stroke="${paper}" stroke-width="4"/><rect x="23" y="-29" width="200" height="54" rx="5" fill="${ink}"/>${text(38,9,27,d.cities[i][0],paper)}</g>`}).join('')
 body=`<rect width="1920" height="1080" fill="#112329"/><rect width="1920" height="1080" fill="url(#grid)"/>
 <g transform="translate(1190 ${536+20*ramp(0,2)-40*ramp(2,2.7)}) scale(${z}) translate(${-X} ${-Y})">
 <path d="${land}" fill="#35514d" stroke="#74938b" stroke-width="1.4"/>
 <path d="${arc}" fill="none" stroke="#ff583e" stroke-linecap="round" stroke-width="7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-travel}"/>${pins}</g>
 <rect width="970" height="1080" fill="url(#shade)"/>
 ${mono(104,149,26,'01   /   FOLLOW THE TRAIL',mint)}${text(100,246,54,d.route,paper,'Georgia',500)}
 <circle cx="331" cy="655" r="294" fill="#466561"/><circle cx="331" cy="655" r="281" stroke="#78a79d" stroke-width="2" fill="none"/>
 <g transform="translate(91 ${332+75*(1-ramp(.1,.71))}) scale(.82)">${avatar('point')}</g>
 ${mono(105,1004,21,d.source,paper)}`
 }else{
 const width=1010/d.values.length,max=Math.max(1,...d.values)
 const bars=d.values.map((v,i)=>{const h=403*v/max*ramp(.35+i*.46,.89),x=120+i*width
 return `<g transform="translate(${x} 817)"><rect width="${width*.69}" y="${-h}" height="${h}" fill="${i===d.values.length-1?red:ink}"/>${mono(0,51,24,d.days[i])}<g opacity="${ramp(.63+i*.46,.55)}">${text(0,-h-18,43,v)}</g></g>`}).join('')
 const total=d.values.reduce((a,b)=>a+b,0)
 body=`<g transform="translate(${-48*ramp(3.8,2.5)} 0) scale(${1+.037*ramp(3.8,2.5)})">
 ${mono(119,137,27,'02   /   COUNT THE RECORDS',red)}${text(112,252,82,d.metric,ink,'Georgia',600,-2)}
 ${[0,1,2,3,4].map(i=>`<path d="M115 ${817-i*101}h990" stroke="#b5b5a8" stroke-width="2" stroke-dasharray="5 7"/>`).join('')}${bars}
 <path d="M110 818H1110" stroke="${ink}" stroke-width="5"/>
 <g transform="translate(1780 0) scale(-1 1)"><g transform="translate(0 295) scale(.78)">${avatar('present')}</g></g>
 <g opacity="${ramp(2.94,.45)}">${mono(1310,149,27,'TOTAL')}${text(1298,311,170,Math.round(total*ramp(2.97,1.04)),red,'Arial Black,Arial',1000,-8)}</g>
 ${mono(120,978,21,d.source)}</g>`
 }
 const wipe=[5,11].map(c=>{let a=ease((t-c+.46)/.46),b=ease((t-c)/.46);return `<rect x="${1920*b}" width="${1920*(a-b)}" height="1080" fill="${red}"/>`}).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
 <defs><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3.7" fill="#d5b79d"/></pattern>
 <pattern id="grid" width="84" height="84" patternUnits="userSpaceOnUse"><path d="M84 0H0V84" fill="none" stroke="#94b0be" opacity=".21"/></pattern>
 <linearGradient id="shade"><stop stop-color="#102026"/><stop offset=".62" stop-color="#102026" stop-opacity=".9"/><stop offset="1" stop-color="#102026" stop-opacity="0"/></linearGradient></defs>
 <rect width="1920" height="1080" fill="${paper}"/>${body}${wipe}</svg>`
}
