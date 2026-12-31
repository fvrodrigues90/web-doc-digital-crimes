import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planPerformance} from '../scripts/character-plan.mjs'
import {CharacterPerformanceManager} from '../src/digital/CharacterPerformanceManager.mjs'
import {gesture,roomFor,shotView,checkShots} from '../src/digital/shot-design.mjs'
import {display} from '../src/digital/displays.mjs'
test('The hooded actor keeps brow and mouth paths in the cellar',()=>{
 const s=new CharacterPerformanceManager([{role:'hooded',durationSec:2,startSec:0}]).svg(26)
 assert.match(s,/#b3d7cf/)
 assert.match(s,/358q/)
 assert.match(s,/l43 /)
 assert.equal(roomFor('hooded','office'),'basement')
 assert.equal(roomFor('host','lab'),'lab')
})
test('Enter follows a hold and moves only the matching finger and key',()=>{
 const pose=(u,side=-1)=>gesture('enter',u,3,side)
 assert.deepEqual(pose(.3),pose(0))
 assert.equal(pose(.71).press,1)
 assert.equal(pose(.71,1).press,0)
 assert.equal(pose(.71).x,-.2385)
 assert.deepEqual(pose(1),pose(0))
 assert.equal(gesture('read',.71,3,-1).press,0)
})
test('Plan flags the same trajectory, screen or composition even across cuts',()=>{
 const a={camera:'listen',layout:'ledger',composition:'left'}
 const b={camera:'key',layout:'graph'}
 assert.equal(checkShots([a,b]).length,0)
 const plan=planPerformance({beats:[a,b,a].map((direction,startSec)=>({direction,startSec,durationSec:1}))})
 assert.equal(plan.shotReview.length,3)
 assert.equal(plan.shotReview[2].previous,0)
 assert.deepEqual(shotView('listen',0),shotView('listen',1))
 assert.notDeepEqual(shotView('key',0),shotView('key',1))
 assert.throws(()=>shotView('unknown',0))
})
test('Every animated layout can render independently',()=>{
 const mock=new Proxy({},{get:()=>()=>{}})
 for(const layout of ['focus','queue','shield','timeline','envelope','chart','graph','hub','document','ledger'])
  for(const u of [0,.5,1])display(mock,{layout,title:'Review',items:['One','Two','Three']},u)
})
