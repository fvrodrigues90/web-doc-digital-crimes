import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {events,handAt,fingerForKey} from '../src/digital/desk-timing.mjs'
import {gesture,bodyPosture,shotView,phoneOrientationFor} from '../src/digital/shot-design.mjs'
import {checkOcclusion,checkTargetOcclusion,checkActorTiming,checkConsistency} from '../scripts/review-shots.mjs'

test('Multi-finger typing uses index, middle, ring, and pinky fingers with per-finger offsets',()=>{
 const fingers=new Set(events.map(e=>e.finger))
 for(const f of [0,1,2,3])assert.ok(fingers.has(f),`Expected finger ${f} to be used`)
 assert.equal(fingerForKey(' ',4,0,1),-1)
 const hit=events.find(e=>e.finger===2)||events[0]
 const h=handAt(hit.time,hit.side)
 assert.equal(h.fingerOffsets.length,4)
 assert.ok(h.fingerOffsets[hit.finger]<0,'Active finger must dip downward')
 assert.ok(h.fingerOffsets[(hit.finger+1)%4]>h.fingerOffsets[hit.finger],'Idle finger stays higher than striking finger')
})

test('Keyboard keycaps use high-res centered labels with z-fighting protection',()=>{
 const src=readFileSync(new URL('../src/digital/office.mjs',import.meta.url),'utf8')
 assert.match(src,/canvas\(128,128\)/)
 assert.match(src,/polygonOffset:true/)
 assert.match(src,/depthWrite:false/)
 assert.match(src,/\.0160/)
 assert.match(src,/textAlign='center'/)
})

test('Full mouth opening hides static lip bar and mounts scaled cavity outside head surface',()=>{
 const src=readFileSync(new URL('../src/digital/office.mjs',import.meta.url),'utf8')
 assert.match(src,/mouth\[i\]\.visible=!mouthOpen/)
 assert.match(src,/open:16,curve:2/)
 assert.match(src,/open:18,curve:0/)
 assert.match(src,/mouth\.open\.rotation\.y=gx/)
 assert.match(src,/\.044/)
})

test('Varied Red gestures, body posture lean-back, and phone orientation rules work cleanly',()=>{
 assert.ok(gesture('headset',.8,1,-1).lift>.4,'Right hand rises to headset mic')
 assert.ok(bodyPosture('leanBack',1,1).chairLean<-.15,'Chair reclines backward on leanBack')
 assert.ok(bodyPosture('leanBack',1,1).headPitch<-.12,'Head tilts back on leanBack')
 assert.notEqual(gesture('shakeTension',.5,1.1,1).wristRoll,gesture('shakeTension',.5,1.25,1).wristRoll,'Hands visibly shake')
 assert.equal(gesture('pointScreen',1,1,-1).pointFinger,true)
 assert.equal(gesture('holdPhone',1,1,-1).phonePose,'active')
 assert.equal(phoneOrientationFor('call').visibleToCamera,'back-shell-and-camera')
 assert.equal(phoneOrientationFor('show').visibleToCamera,'front-screen')
 assert.throws(()=>phoneOrientationFor('invalid'))
})

test('Side camera stays strictly clear of desk lamp shade (-1.19, 1.56, 0.55)',()=>{
 const lamp={x:-1.19,y:1.56,z:0.55}
 for(const u of [0,.25,.5,.75,1]){
  const [pos]=shotView('side',u)
  const dist=Math.hypot(pos[0]-lamp.x,pos[1]-lamp.y,pos[2]-lamp.z)
  assert.ok(dist>0.5,`Side camera too close to lamp at u=${u}: dist=${dist.toFixed(2)}`)
  assert.ok(pos[2]<0.35,`Side camera must stay forward of lamp z=0.55, got ${pos[2]}`)
 }
})

test('Independent occlusion and consistency validators flag blockers and jumps',()=>{
 assert.equal(checkOcclusion([{name:'desk-lamp',distance:.8,targetDistance:1.6}],'host').ok,false)
 assert.equal(checkOcclusion([{name:'host-head',distance:.9,targetDistance:.95},{name:'scarf',distance:.85,targetDistance:.95}],'host').ok,true)
 const bad=checkConsistency([
  {shot:'S10',location:'gate',role:'andre',shirtHex:'#a85840',hasHeadset:false,propSignature:'cake+phone'},
  {shot:'S17',location:'gate',role:'andre',shirtHex:'#00ff00',hasHeadset:false,propSignature:'cake+phone'}
 ])
 assert.equal(bad.ok,false)
 assert.equal(bad.issues[0].kind,'shirt-color-change')
})

test('checkTargetOcclusion flags prop/stand blocking a hero screen and passes clean hits',()=>{
 assert.equal(checkTargetOcclusion([{name:'desk-phone-stand',distance:0.42,targetDistance:0.45}],'phone-screen').ok,false)
 assert.equal(checkTargetOcclusion([{name:'phone-screen',distance:0.45,targetDistance:0.45}],'phone-screen').ok,true)
 assert.equal(checkTargetOcclusion([{name:'desk-phone-stand',distance:0.48,targetDistance:0.45}],'phone-screen').ok,true)
})

test('checkActorTiming flags premature actor visibility and passes staged arrival',()=>{
 const rules=[{actor:'driver',mustBeHiddenIn:['S07'],mustBeVisibleIn:['S08']}]
 const bad=checkActorTiming([
  {shot:'S07',visibleActors:{driver:true}},
  {shot:'S08',visibleActors:{driver:true}}
 ],rules)
 assert.equal(bad.ok,false)
 assert.equal(bad.issues[0].kind,'premature-visible')
 assert.equal(bad.issues[0].shot,'S07')

 const good=checkActorTiming([
  {shot:'S07',visibleActors:{driver:false}},
  {shot:'S08',visibleActors:{driver:true}}
 ],rules)
 assert.equal(good.ok,true)
 assert.equal(good.issues.length,0)
})
