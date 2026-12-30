import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleInstances,followPose,motionErrors} from '../src/directors/action-motion.mjs'
import {starterFiles} from '../scripts/create-project.mjs'
import {openingNotes} from '../scripts/action-opening.mjs'
import {validateSettings} from '../scripts/workflow-core.mjs'
const make=(assetId,position,rotation)=>({kind:'low-poly',durationSec:4,
 action3D:{heroId:'subject',assetId,follow:true},
 modelInstances:[{id:'subject',assetId,position:[0,0,0],motionKeys:[
 {frame:0,position:[0,0,0]},{frame:100,position,rotation}]}]})
test('Opening respects narration boundaries, disabled sound, legacy scripts and fixed score',()=>{
 const beats=Array.from({length:7},(_,i)=>({startSec:i*9,durationSec:9,narration:String(i)}))
 for(const simulation of ['documentary','flood','earthquake']){
  const settings=JSON.parse(starterFiles({id:'new-story',simulation,digital:false,duration:63,driveFolders:{}})['production-settings.json'])
  assert.deepEqual(validateSettings(settings),[])
  if(simulation==='documentary')assert.equal(settings.soundDirector.musicGain,10**(-22/20))
  const plan=openingNotes(beats,settings.opening3D,24,true)
  assert.equal(plan[0].actionDirection.role,'action')
  assert.equal(plan[0].actionDirection.sound,'silent')
  assert.equal(plan[6].actionDirection.toFrame,1440)
  assert.deepEqual(plan.map(({actionDirection,...b})=>b),beats)
 }
 assert.equal(openingNotes(beats,undefined,30),beats)
})
for(const [id,end,rot] of [['airplane',[10,6,2],[0,0,.2]],['train',[20,0,0],[0,0,0]],['orbiter',[0,0,0],[0,6,0]]]){
 test(id+' handles seeking, absolute rotations and a tracking camera',()=>{
  const s=make(id,end,rot),p={position:[0,1,5],target:[0,0,0]}
  assert.deepEqual(motionErrors(s,30),[])
  const at=f=>sampleInstances(s.modelInstances,f)
  assert.deepEqual(at(119)[0].position,end)
  assert.deepEqual(at(50)[0].rotation,rot.map(n=>n/2))
  assert.deepEqual(followPose(s,at(50),p).target,end.map(n=>n/2))
  assert.equal(followPose({...s,cameraEnabled:false},at(50),p),p)
  assert.deepEqual(at(0)[0].position,[0,0,0])
 })
}
test('Reject wrong asset, still opening, late key and static replacement',()=>{
 const s=make('train',[0,0,0],[0,0,0])
 assert.match(motionErrors(s,30)[0],/moving/)
 s.modelInstances[0].motionKeys[1].frame=120
 assert.match(motionErrors(s,30)[0],/motionKeys/)
 s.modelInstances[0].assetId='other'
 assert.ok(motionErrors(s,30).some(e=>e.includes('selected')))
 assert.ok(motionErrors({...s,kind:'archive',modelInstances:[]},30).length)
 assert.deepEqual(motionErrors({kind:'archive'},30),[])
})

import {checkOpeningSlot} from '../scripts/action-opening.mjs'
test('First shot guard respects native simulations, later shots and manual overrides',()=>{
 const policy={mode:'action-3d'},first={fromFrame:0},still={kind:'archive'}
 assert.throws(()=>checkOpeningSlot(first,still,policy))
 assert.throws(()=>checkOpeningSlot(first,{kind:'low-poly',modelAssetId:'static'},policy))
 checkOpeningSlot(first,{kind:'low-poly',simulation:'flood'},policy)
 checkOpeningSlot(first,make('plane',[1,2,3],[0,0,0]),policy)
 checkOpeningSlot({fromFrame:30},still,policy)
 checkOpeningSlot(first,still,{mode:'manual'})
})
