import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {
 STANDING_VERSION,
 STANDING_FPS,
 standingPoses,
 standingMotions,
 sampleStandingPose,
 blendStandingPose
} from '../src/digital/standing.mjs'

test('Standing Bible defines 12 canonical poses (ST01-ST12) and 12 motions (SM01-SM12)',()=>{
 assert.equal(STANDING_VERSION,1)
 assert.equal(STANDING_FPS,30)
 const poses=Object.values(standingPoses)
 const motions=Object.values(standingMotions)
 assert.equal(poses.length,12)
 assert.equal(motions.length,12)
 for(const p of poses){
  assert.match(p.code,/^ST\d\d$/)
  assert.ok(['idle','stance','gesture','phone','action'].includes(p.category),p.id+' category')
  assert.ok(typeof p.when==='string'&&p.when.length>10,p.id+' when')
  assert.ok(typeof p.how==='string'&&p.how.length>10,p.id+' how')
  assert.ok(typeof p.anatomy==='string'&&p.anatomy.length>10,p.id+' anatomy')
  assert.ok(typeof p.avoid==='string'&&p.avoid.length>10,p.id+' avoid')
  assert.equal(p.legs.length,2,p.id+' legs')
  assert.equal(p.arms.length,2,p.id+' arms')
 }
 for(const m of motions){
  assert.match(m.code,/^SM\d\d$/)
  assert.equal(m.frames.length,3)
  assert.ok(standingPoses[m.pose],m.id+' pose exists')
 }
})

test('relaxedIdle hangs both arms naturally beside thighs with inward palms',()=>{
 const st=sampleStandingPose('relaxedIdle',0)
 for(const arm of st.arms){
  assert.ok(arm.hand[1]<arm.elbow[1],'hand must hang below elbow')
  assert.ok(arm.elbow[1]<1.15,'elbow must stay below shoulder line')
  assert.ok(arm.hand[1]<0.76,'hand must hang below hip line')
  assert.ok(Math.abs(arm.hand[2])<0.12,'hand must not jut forward like a zombie arm')
  assert.ok(Math.abs(arm.aim.up[0])>0.7,'palm must turn inward toward thigh')
 }
})

test('sampleStandingPose animates breathing over time, crouches with planted feet, and mirrors cleanly',()=>{
 const a=sampleStandingPose('relaxedIdle',0.0)
 const b=sampleStandingPose('relaxedIdle',0.75)
 assert.notEqual(a.pelvis.y,b.pelvis.y,'breathing varies pelvis height over time')

 const crouched=sampleStandingPose('leanInspect',0.0,{crouch:0.6})
 assert.ok(crouched.pelvis.y<-0.1,'crouch lowers pelvis')
 assert.ok(crouched.legs[0].ankle[1]===0.09,'feet stay planted on ground')

 const normalPhone=sampleStandingPose('phoneShowStand',0.2)
 const mirroredPhone=sampleStandingPose('phoneShowStand',0.2,{mirror:true})
 assert.equal(normalPhone.phoneArmIndex,0)
 assert.equal(mirroredPhone.phoneArmIndex,1,'mirror swaps active phone arm')
 assert.ok(Math.abs(normalPhone.arms[0].hand[0]+mirroredPhone.arms[1].hand[0])<1e-6,'mirror negates X')
})

test('blendStandingPose interpolates cleanly between relaxedIdle and handsOnHips',()=>{
 const a=sampleStandingPose('relaxedIdle',0)
 const b=sampleStandingPose('handsOnHips',0)
 const mid=blendStandingPose(a,b,0.5)
 assert.ok(mid.arms[0].hand[1]>a.arms[0].hand[1]&&mid.arms[0].hand[1]<b.arms[0].hand[1])
 assert.ok(mid.arms[0].elbow[0]<a.arms[0].elbow[0]&&mid.arms[0].elbow[0]>b.arms[0].elbow[0])
})

test('Generated Standing Bible deliverables exist in design/standing/',()=>{
 for(const file of ['catalog.json','Galeria-Em-Pe.html','Biblia-Em-Pe.pdf']){
  assert.ok(existsSync(new URL('../design/standing/'+file,import.meta.url)),'Missing design/standing/'+file)
 }
})
