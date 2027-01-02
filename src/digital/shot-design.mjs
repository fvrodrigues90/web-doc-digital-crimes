import {ease,handAt} from './desk-timing.mjs'
// Shots specify world-space camera position, aim and vertical field of view.
// Keep `side` strictly clear of the desk lamp shade at (-1.19, 1.56, 0.55).
const camera={
 establish:[[2.65,1.95,2.9,0,1.2,0,40],[1.64,1.55,1.26,0,1.4,0,43]],
 pipes:[[1.84,2.1,2.62,0,1.39,-.12,48],[1.52,1.32,1.94,0,1.31,0,43]],
 side:[[-1.24,1.48,-.06,.02,1.38,.20,46],[-1.06,1.50,.04,.02,1.38,.20,46]],
 alert:[[.4,1.48,.54,.04,1.45,-.2,45],[.19,1.54,.54,.02,1.51,-.21,43]],
 rise:[[-.31,1.22,.49,0,1.34,-.22,54],[-.34,1.6,.54,0,1.53,-.22,47]],
 listen:[[-.23,1.54,.48,0,1.5,-.25,45],[-.23,1.54,.48,0,1.5,-.25,45]],
 overhead:[[0,1.54,.04,0,.84,.21,44],[0,1.44,.06,0,.84,.22,46]],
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
export function phoneOrientationFor(mode){
 const rules={
  call:{orientation:'vertical-portrait',screenFacing:'inward-to-ear',visibleToCamera:'back-shell-and-camera',grip:'side-and-back-edges'},
  show:{orientation:'vertical-portrait',screenFacing:'outward-to-target',visibleToCamera:'front-screen',grip:'lower-side-edges'},
  read:{orientation:'vertical-portrait',screenFacing:'toward-holder-eyes',visibleToCamera:'angled-back-or-ots',grip:'palm-and-side-edges'},
  desk:{orientation:'flat-horizontal',screenFacing:'upward',visibleToCamera:'front-screen',grip:'resting-on-surface'}
 }
 if(!Object.hasOwn(rules,mode))throw Error('Unknown phone mode '+mode)
 return rules[mode]
}
export function bodyPosture(action,u,t){
 if(action==='leanBack'){
  const a=ease(u/.45)
  return {chairLean:-.22*a,torsoLean:-.20*a,torsoZ:-.10*a,headPitch:-.18*a,headY:-.04*a,headZ:-.11*a}
 }
 if(action==='handsOff'){
  const a=ease(u/.35)
  return {chairLean:-.05*a,torsoLean:-.03*a,torsoZ:-.02*a,headPitch:.16*a,headY:-.015*a,headZ:-.02*a}
 }
 if(action==='shakeTension'){
  const a=ease(u/.22)*(1-ease((u-.82)/.18))
  return {chairLean:-.04*a,torsoLean:-.02*a,torsoZ:-.02*a,headPitch:.04*Math.sin(t*7)*a,headY:0,headZ:-.02*a}
 }
 if(action==='headset'){
  const a=ease(u/.25)
  return {chairLean:0,torsoLean:.05*a,torsoZ:.03*a,headPitch:.02*a,headY:0,headZ:.03*a}
 }
 if(action==='openPalms'){
  const a=ease(u/.3)
  return {chairLean:-.04*a,torsoLean:-.03*a,torsoZ:-.02*a,headPitch:-.02*a,headY:0,headZ:-.01*a}
 }
 return {chairLean:0,torsoLean:0,torsoZ:0,headPitch:0,headY:0,headZ:0}
}
export function gesture(action,u,t,side){
 if(action==='type')return handAt(t,side)
 let x=.153*side,z=.11,lift=.012,press=0
 if(action==='enter'&&side===-1){
  const reach=u>=1?0:ease((u-.39)/.25)-ease((u-.8)/.2)
  press=ease(1-Math.abs(u-.71)/.08)
  x+=(-.2385-x)*reach;z+=(.186-z)*reach
  lift=.012+.056*reach-.068*press
  return {x,z,lift,press}
 }
 if(action==='chin'&&side===1){
  const a=ease((u-.1)*2.6)
  lift+=.346*a;z-=.117*a;x-=.095*a
  return {x,z,lift,press}
 }
 if(action==='recoil'){
  z-=.097*ease((u-.37)*5);lift+=.065*Math.sin(Math.PI*ease((u-.37)*3))
  return {x,z,lift,press}
 }
 if(action==='hesitate'&&side===-1){
  lift+=.078*ease(u*3);z+=.075*ease(u*3)
  return {x,z,lift,press}
 }
 if(action==='headset'){
  if(side===-1){
   // Right hand rises visibly to the right-side earcup/boom mic (x=-.26, y~1.38)
   const a=ease(u/.26)
   const adj=.014*Math.sin(t*5)*a
   return {x:-.153-.11*a+adj,z:.11-.14*a,lift:.012+.49*a,press:0,wristRoll:.45*a,wristPitch:.38*a,fingerCurl:.58*a}
  }
  return {x:.25,z:.04,lift:.018,press:0,wristRoll:0,wristPitch:0,fingerCurl:.25}
 }
 if(action==='leanBack'){
  const a=ease(u/.45)
  return {x:side*(.23+.03*a),z:.02-.14*a,lift:.01-.03*a,press:0,wristRoll:side*.25*a,wristPitch:-.2*a,fingerCurl:.55*a}
 }
 if(action==='shakeTension'){
  const env=ease(u/.18)*(1-ease((u-.82)/.18))
  const shake=Math.sin(t*28+side*1.5)*env
  return {
   x:side*(.23+.05*env+.032*shake),
   z:.04-.02*env,
   lift:.18*env+.022*Math.abs(shake),
   press:0,
   wristRoll:side*.85*shake,
   wristPitch:.35*Math.cos(t*22+side)*env,
   fingerCurl:.22*env
  }
 }
 if(action==='pointScreen'){
  if(side===-1){
   const a=ease(u/.26)
   return {x:-.153+.03*a,z:.11+.26*a,lift:.012+.33*a,press:0,wristRoll:-.1*a,wristPitch:.25*a,fingerCurl:.78*a,pointFinger:true}
  }
  return {x:.24,z:.03,lift:.016,press:0,wristRoll:0,wristPitch:0,fingerCurl:.28}
 }
 if(action==='tapBeat'){
  if(side===-1){
   const tap1=Math.exp(-Math.pow((u-.28)/.06,2))
   const tap2=Math.exp(-Math.pow((u-.58)/.06,2))
   const liftTap=.065*(1-Math.min(1,tap1+tap2))
   return {x:-.28,z:.12,lift:.01+liftTap,press:Math.min(1,tap1+tap2),wristRoll:0,wristPitch:-.18*liftTap*10,fingerCurl:.35}
  }
  return {x:.22,z:.06,lift:.014,press:0,wristRoll:0,wristPitch:0,fingerCurl:.25}
 }
 if(action==='scrubMouse'){
  if(side===-1){
   const sweep=Math.sin(t*3.2)*.038
   return {x:-.459+.01*sweep,z:.143+sweep,lift:.014,press:0,wristRoll:0,wristPitch:0,fingerCurl:.42}
  }
  return {x:.25,z:.02,lift:.012,press:0,wristRoll:0,wristPitch:0,fingerCurl:.28}
 }
 if(action==='holdPhone'){
  if(side===-1){
   const a=ease(u/.28)
   // Hand lifts off keyboard gripping smartphone; actual phone orientation handled by phonePose
   return {x:-.24+.04*a,z:.10-.04*a,lift:.02+.34*a,press:0,wristRoll:-.2*a,wristPitch:.3*a,fingerCurl:.72*a,phonePose:'active'}
  }
  return {x:.24,z:.04,lift:.014,press:0,wristRoll:0,wristPitch:0,fingerCurl:.25}
 }
 if(action==='openPalms'){
  const a=ease(u/.3)
  const bob=.016*Math.sin(t*4)*a
  return {x:side*(.25+.06*a),z:.06+.04*a,lift:.02+.16*a+bob,press:0,wristRoll:side*1.2*a,wristPitch:.15*a,fingerCurl:.08}
 }
 if(action==='handsOff'){
  const a=ease(u/.32)
  return {x:side*(.24+.06*a),z:.08-.14*a,lift:.01+.04*a*(1-ease((u-.35)/.3)),press:0,wristRoll:side*.2*a,wristPitch:0,fingerCurl:.3}
 }
 return {x,z,lift,press}
}
