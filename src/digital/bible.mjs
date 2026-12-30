import {host} from './host.mjs'
import {faces,moves,duration,facial} from './acting.mjs'
import {expression} from './performance.mjs'
export function portrait(id,strength=1,speech='rest',blink=1){
 const base=host(0),a=base.indexOf('<path d="M208 365'),b=base.indexOf('<g transform="translate(',a),c=base.indexOf('<g transform="rotate(-6'),d=base.indexOf('</g></g>',c)
 const p=facial(id,strength)
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -7 541 506"><g stroke="#151b20" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="#151b20" transform="rotate(${p.tilt} 256 301)">${base.slice(a,b)}${expression(p,blink,speech)}${base.slice(c,d+4)}</g></svg>`
}
export const motionSVG=(id,f,strength=1,emotion=moves[id].emotion,speech='rest')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-35 -15 684 800">${host(f/30,id,{emotion,intensity:strength,speech})}</svg>`
export function gallery(){
 const $=s=>document.querySelector(s)
 let motion='inspect',emotion='curious',f=0,play=!matchMedia('(prefers-reduced-motion: reduce)').matches,origin=performance.now()
 const select=(id,entries)=>$(id).innerHTML=Object.values(entries).map(e=>'<option value="'+e.id+'">'+e.code+' · '+e.name+'</option>').join('')
 select('#motion',moves);select('#emotion',faces)
 const redraw=()=>{
  const a=moves[motion],e=faces[emotion],v=Number($('#power').value)/100
  $('#face').innerHTML=portrait(emotion,v,$('#speech').value)
  $('#movie').innerHTML=motionSVG(motion,f,v,emotion,$('#speech').value)
  $('#phase').textContent=(f<a.frames[0]?'Entrada':f<a.frames[0]+a.frames[1]?'Sustentação':'Saída')+'  ·  '+String(f).padStart(2,'0')+' / '+(duration(a)-1)+' q'
  $('#scrub').value=f;$('#pct').textContent=Math.round(v*100)+'%'
  $('#toggle').textContent=play?'Pausar':'Reproduzir'
  $('#code').textContent=JSON.stringify({motion,emotion,intensity:v,start:0,hold:a.frames[1],speech:$('#speech').value},null,2)
  $('#note').textContent=e.how+' '+a.how
  $('#shot').textContent=a.shot
 }
 function change(){
  motion=$('#motion').value;emotion=$('#emotion').value
  $('#scrub').max=duration(moves[motion])-1;f=0;origin=performance.now();redraw()
 }
 $('#motion').value=motion;$('#emotion').value=emotion
 $('#motion').onchange=()=>{$('#emotion').value=moves[$('#motion').value].emotion;change()}
 $('#emotion').onchange=change;$('#power').oninput=redraw;$('#speech').onchange=redraw
 $('#scrub').oninput=()=>{play=false;f=Number($('#scrub').value);redraw()}
 $('#toggle').onclick=()=>{play=!play;origin=performance.now()-f*1000/30;redraw()}
 $('#save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('#code').textContent],{type:'application/json'}));a.download=motion+'-'+emotion+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 function tick(now){
  const n=Math.floor((now-origin)*.03)%duration(moves[motion])
  if(play&&f!==n&&n>=0){f=n;redraw()}
  requestAnimationFrame(tick)
 }
 change();requestAnimationFrame(tick)
}
