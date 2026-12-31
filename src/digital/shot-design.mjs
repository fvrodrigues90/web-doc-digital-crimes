import {ease,handAt} from './desk-timing.mjs'
// Shots specify world-space camera position, aim and vertical field of view.
const camera={
 establish:[[2.65,1.95,2.9,0,1.2,0,40],[1.64,1.55,1.26,0,1.4,0,43]],
 pipes:[[1.84,2.1,2.62,0,1.39,-.12,48],[1.52,1.32,1.94,0,1.31,0,43]],
 side:[[-1.81,1.43,.28,0,1.27,.14,43],[-1.23,1.49,.56,0,1.42,-.09,42]],
 alert:[[.4,1.48,.54,.04,1.45,-.2,45],[.19,1.54,.54,.02,1.51,-.21,43]],
 rise:[[-.31,1.22,.49,0,1.34,-.22,54],[-.34,1.6,.54,0,1.53,-.22,47]],
 listen:[[-.23,1.54,.48,0,1.5,-.25,45],[-.23,1.54,.48,0,1.5,-.25,45]],
 overhead:[[0,2.42,.084,0,.84,.18,32],[-.15,1.57,.098,-.15,.84,.181,37]],
 key:[[-.62,1.013,.23,-.14,.9,.16,31],[-.56,1.022,.27,-.175,.9,.16,30]],
 split:[[1.22,1.37,-.75,0,1.31,.1,46],[1.35,1.64,-.48,0,1.23,.18,44]],
 panel:[[-.52,1.45,-.13,-.04,1.33,.67,43],[-.069,1.311,-.207,-.068,1.311,.67,36]],
 paper:[[.38,1.57,-.02,-.07,1.34,.67,46],[.02,1.35,-.17,-.068,1.311,.67,40]],
 screen:[[-.068,1.31,-.17,-.068,1.31,.67,42],[-.068,1.31,-.217,-.068,1.31,.67,35.7]],
 scan:[[-.24,1.29,-.11,-.08,1.32,.67,47],[.145,1.39,-.15,-.06,1.31,.67,43]],
 down:[[.17,1.61,-.16,-.04,1.31,.67,44],[-.05,1.32,-.16,-.068,1.31,.67,40]],
 records:[[-.068,1.31,-.215,-.068,1.31,.67,36],[-.35,1.44,-.12,-.06,1.32,.67,47]],
 reveal:[[1.46,1.57,-.72,0,1.24,.16,41],[.47,1.47,-.14,-.12,1.31,.61,44]],
 reverse:[[-.48,1.51,-.131,-.064,1.31,.61,48],[-1.47,1.69,-.57,-.021,1.26,.23,40]],
 high:[[2.08,2.45,-1.23,0,1.11,.12,44],[1.23,1.61,-.92,0,1.21,.28,43]],
 low:[[.84,1.07,.34,0,1.34,-.12,57],[.89,1.17,.29,0,1.39,-.12,51]],
 think:[[-.62,1.72,.47,0,1.52,-.25,39],[-.46,1.71,.46,0,1.51,-.25,44]],
 sideKey:[[.95,1.13,.1,0,1.1,.07,53],[.61,1.06,.135,0,.918,.158,40]],
 retreat:[[1.05,1.53,.8,0,1.36,-.23,41],[2.71,2.35,2.93,0,1.21,.15,44]],
 orbit:[[-.62,1.45,.45,0,1.47,-.21,46],[-.074,1.48,.48,0,1.51,-.21,47]]
}
export function shotView(key,u){
 const pair=camera[key]
 if(!Array.isArray(pair))throw Error('Unknown camera '+key)
 const v=pair[0].map((n,i)=>n+(pair[1][i]-n)*ease(u))
 return [v.slice(0,3),v.slice(3,6),v[6]]
}
export function roomFor(role,room){
 if(role==='hooded')return 'basement'
 return room==='lab'?'lab':'office'
}
export function checkShots(shots){
 const seen=new Map(),issues=[]
 for(const [index,s] of shots.entries()){
  if(s.camera)shotView(s.camera,0)
  for(const key of ['camera','composition','layout']){
   if(!s[key])continue
   const tag=key+'/'+s[key]
   if(seen.has(tag))issues.push({key,value:s[key],previous:seen.get(tag),index})
   seen.set(tag,index)
  }
 }
 return issues
}
export function gesture(action,u,t,side){
 if(action==='type')return handAt(t,side)
 let x=.153*side,z=.11,lift=.012,press=0
 if(action==='enter'&&side===-1){
  const reach=u>=1?0:ease((u-.39)/.25)-ease((u-.8)/.2)
  press=ease(1-Math.abs(u-.71)/.08)
  x+=(-.2385-x)*reach;z+=(.186-z)*reach
  lift=.012+.056*reach-.068*press
 }
 if(action==='chin'&&side===1){
  const a=ease((u-.1)*2.6)
  lift+=.346*a;z-=.117*a;x-=.095*a
 }
 if(action==='recoil'){z-=.097*ease((u-.37)*5);lift+=.065*Math.sin(Math.PI*ease((u-.37)*3))}
 if(action==='hesitate'&&side===-1){lift+=.078*ease(u*3);z+=.075*ease(u*3)}
 return {x,z,lift,press}
}
