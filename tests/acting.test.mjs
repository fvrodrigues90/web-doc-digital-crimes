import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {faces,moves,duration,facial,cue,officeExpression} from '../src/digital/acting.mjs'
import {portrait,motionSVG} from '../src/digital/bible.mjs'
import {host} from '../src/digital/host.mjs'
import {openingNotes} from '../scripts/action-opening.mjs'
test('Published character sheets and direction IDs agree',()=>{
 const db=JSON.parse(readFileSync(new URL('../design/acting/catalog.json',import.meta.url)))
 assert.deepEqual(db,{fps:30,version:1,faces,moves})
 for(const list of [faces,moves])assert.equal(new Set(Object.values(list).map(p=>p.code)).size,12)
 for(const f of Object.keys(faces)){
  assert.deepEqual(facial(f,0),facial('neutral'))
  for(const shape of ['closed','wide','round','rest'])assert.doesNotMatch(portrait(f,.74,shape),/undefined|NaN/)
 }
 assert.throws(()=>facial('unknown'))
 assert.throws(()=>facial('alarm',1.1))
})
test('All gestures return to rest at their last boundary and keep the hat',()=>{
 for(const p of Object.values(moves)){
  const settings={motion:p.id,start:6}
  assert.equal(cue(5,settings).active,false)
  assert.equal(cue(6,settings).amount,0)
  assert.equal(cue(6+p.frames[0],settings).amount,1)
  const last=cue(6+duration(p),settings)
  assert.equal(last.active,false)
  assert.equal(last.amount,0)
  for(let f=0;f<=duration(p);f++){
   const svg=motionSVG(p.id,f)
   assert.match(svg,/M118 184/)
   assert.doesNotMatch(svg,/undefined|NaN|Infinity/)
  }
 }
})
test('Office and script directions use the same preset controls',()=>{
 assert.deepEqual(officeExpression(5),facial('focus',.9))
 assert.deepEqual(officeExpression(560),officeExpression(561))
 const a=openingNotes([0,10,20].map(startSec=>({startSec,durationSec:10})),{profile:'digital-crimes'},30)
 for(const b of a){const p=b.actionDirection.acting;assert.match(host(1,p.motion,p),/#eb372b/)}
})
