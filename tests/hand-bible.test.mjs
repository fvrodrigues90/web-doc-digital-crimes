import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {HAND_VERSION,JOINT_LIMITS,handPoses,handMotions,handAimFor,sampleHandPose,sampleHandMotion} from '../src/digital/hands.mjs'
import {buildArticulatedHand,posePhoneHand,PHONE_MODES} from '../src/digital/hand-rig.mjs'
import * as T from 'three'

function checkLimits(s,label){
 assert.ok(s.wrist.pitch>=JOINT_LIMITS.wristPitch[0]-1e-6&&s.wrist.pitch<=JOINT_LIMITS.wristPitch[1]+1e-6,label+' wristPitch')
 assert.ok(s.wrist.roll>=JOINT_LIMITS.wristRoll[0]-1e-6&&s.wrist.roll<=JOINT_LIMITS.wristRoll[1]+1e-6,label+' wristRoll')
 for(let i=0;i<4;i++){
  const fg=s.fingers[i]
  assert.ok(fg.mcp>=JOINT_LIMITS.mcp[0]-1e-6&&fg.mcp<=JOINT_LIMITS.mcp[1]+1e-6,`${label} f${i} mcp`)
  assert.ok(fg.pip>=JOINT_LIMITS.pip[0]-1e-6&&fg.pip<=JOINT_LIMITS.pip[1]+1e-6,`${label} f${i} pip`)
  assert.ok(fg.dip>=JOINT_LIMITS.dip[0]-1e-6&&fg.dip<=JOINT_LIMITS.dip[1]+1e-6,`${label} f${i} dip`)
 }
 assert.ok(s.thumb.oppose>=JOINT_LIMITS.thumbOppose[0]-1e-6&&s.thumb.oppose<=JOINT_LIMITS.thumbOppose[1]+1e-6,label+' thumbOppose')
}

test('Hand Bible V2 defines 14 canonical poses (H01-H14) and 14 motions (HM01-HM14) with object/expression metadata',()=>{
 assert.equal(HAND_VERSION,2)
 const poses=Object.values(handPoses),motions=Object.values(handMotions)
 assert.equal(poses.length,14)
 assert.equal(motions.length,14)
 for(const p of poses){
  assert.match(p.code,/^H\d\d$/)
  assert.ok(p.category==='object'||p.category==='expression',p.id+' category')
  assert.ok(Array.isArray(p.aim?.forward)&&p.aim.forward.length===3,p.id+' aim.forward')
  assert.ok(Array.isArray(p.aim?.up)&&p.aim.up.length===3,p.id+' aim.up')
  assert.ok(typeof p.contact==='string'&&p.contact.length>10,p.id+' contact')
  assert.ok(typeof p.avoid==='string'&&p.avoid.length>10,p.id+' avoid')
  checkLimits(sampleHandPose(p.id),p.id)
 }
 for(const m of motions){
  assert.match(m.code,/^HM\d\d$/)
  assert.equal(m.frames.length,3)
 }
})

test('pinchMic aims forearm upward from below with dorsal outward (no broken 90deg claw)',()=>{
 const right=handAimFor('pinchMic',-1)
 const left=handAimFor('pinchMic',1)
 assert.ok(right.forward[1]>0.7,'pinchMic must rise vertically upward from below chin')
 assert.ok(right.up[0]<-0.5,'Right hand dorsal back must face outward (-X)')
 assert.equal(left.up[0],-right.up[0],'Left hand X axis must mirror right hand')
})

test('Natural resting finger cascade curls progressively from index to pinky',()=>{
 const r=sampleHandPose('rest')
 assert.ok(r.fingers[3].pip>r.fingers[2].pip)
 assert.ok(r.fingers[2].pip>r.fingers[1].pip)
 assert.ok(r.fingers[1].pip>r.fingers[0].pip)
 assert.ok(sampleHandPose('typeArch').fingers[1].pip>0.6,'Typing arch bends PIP deeply')
})

test('All hand motions stay strictly within anatomical limits across [0, 1] and tensionShake oscillates',()=>{
 for(const action of Object.keys(handMotions)){
  for(const u of [0,0.2,0.5,0.8,1]){
   checkLimits(sampleHandMotion(action,u,u*2,-1,{finger:1,press:0.8}),`${action}@${u}`)
   checkLimits(sampleHandMotion(action,u,u*2,1,{finger:2,press:0.6}),`${action}@${u}L`)
  }
 }
 const s1=sampleHandMotion('tensionRelease',0.5,1.0,-1)
 const s2=sampleHandMotion('tensionRelease',0.5,1.15,-1)
 assert.notEqual(s1.wrist.roll,s2.wrist.roll,'Wrist oscillates during tensionRelease')
 assert.notEqual(s1.fingers[2].mcp,s2.fingers[2].mcp,'Fingers trail dynamically during tensionRelease')
})

test('Generated Hand Bible V2 deliverables exist in design/hands/',()=>{
 for(const file of ['catalog.json','Galeria-Maos.html','Biblia-Maos.pdf']){
  assert.ok(existsSync(new URL('../design/hands/'+file,import.meta.url)),'Missing design/hands/'+file)
 }
})

test('Hand rig uses smooth spherical palm and decoupled wristPivot + orientArticulatedHand',()=>{
 const src=readFileSync(new URL('../src/digital/hand-rig.mjs',import.meta.url),'utf8')
 assert.ok(src.includes('sph(0.044)'),'Expected smooth spherical palm geometry')
 assert.ok(!src.includes('palmGeo = cyl'),'Flat-capped cylinder palm creates knuckle outline seams')
 assert.match(src,/const ridge = addPart\(sph\([^)]+\)[^;\n]*,\s*0\.0\)/,'MCP ridge should have zero inner outline')
 assert.ok(src.includes('export function orientArticulatedHand'),'Expected orientArticulatedHand export')
 assert.ok(src.includes('const wristPivot = new T.Group()'),'Expected decoupled wristPivot')
})

test('posePhoneHand keeps smartphones strictly vertical (portrait) across show/read/call for both hands',()=>{
 assert.deepEqual(PHONE_MODES,['show','read','call'])
 const skinMat=new T.MeshBasicMaterial({color:0xfff3d7})
 const outlineMat=new T.MeshBasicMaterial({color:0x111a22})
 for(const side of [-1,1]){
  const fist=new T.Group()
  fist.quaternion.setFromEuler(new T.Euler(0.9,-0.7,0.4)) // dirty pre-rotation must be cleared
  const rig=buildArticulatedHand({T,parent:fist,skinMat,outlineMat,side,scale:1})
  const phone=new T.Group()
  rig.gripMount.add(phone)

  for(const mode of ['show','read','call']){
   posePhoneHand(rig,phone,mode,{armFist:fist})
   fist.updateMatrixWorld(true)
   const qWorld=new T.Quaternion()
   phone.getWorldQuaternion(qWorld)
   const up=new T.Vector3(0,1,0).applyQuaternion(qWorld)
   const screen=new T.Vector3(0,0,1).applyQuaternion(qWorld)
   assert.ok(up.y>0.90,`${mode} side=${side} phone must be vertical portrait (up.y=${up.y.toFixed(3)})`)
   if(mode==='show') assert.ok(screen.z>0.85,`show side=${side} screen must face +Z (z=${screen.z.toFixed(3)})`)
   if(mode==='read') assert.ok(screen.z<-0.85,`read side=${side} screen must face -Z (z=${screen.z.toFixed(3)})`)
   if(mode==='call') assert.ok(screen.x*(-side)>0.70,`call side=${side} screen must face inward (x* -sd=${(screen.x*-side).toFixed(3)})`)
  }
 }
})
