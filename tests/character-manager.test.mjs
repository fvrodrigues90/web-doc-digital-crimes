import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CharacterPerformanceManager as Manager,infer} from '../src/digital/CharacterPerformanceManager.mjs'
import {planPerformance} from '../scripts/character-plan.mjs'
import {checkChange} from '../scripts/check-improvement.mjs'
import {faces,moves} from '../src/digital/acting.mjs'
const example=JSON.parse(readFileSync('design/acting/example.json'))
const beat={startSec:0,durationSec:2,narration:'He opened the file.'}
test('Portuguese, English, repeated gestures and editorial review',()=>{
 assert.equal(infer('Uma NOTIFICAÇÃO').motion,'phone')
 assert.equal(infer('She recovered access').emotion,'relief')
 assert.ok(infer('unknown').review.length)
 const m=new Manager([beat,{...beat,startSec:2}])
 assert.notEqual(m.cues[0].motion,m.cues[1].motion)
 assert.deepEqual(m.sample(59).state.face,m.sample(60).state.face)
 assert.ok(m.sample(91).blink<.1)
})
test('dialogue only, local visemes and absolute timing across cuts',()=>{
 const p=planPerformance(example)
 const m=new Manager(p.beats)
 assert.deepEqual(m.cues,p.cues)
 assert.equal(m.sample(395).mouth,'rest')
 assert.equal(m.sample(396).mouth,'wide')
 assert.equal(m.sample(406).mouth,'round')
 assert.equal(m.sample(540),null)
 for(let i=0;i<540;i++)assert.doesNotMatch(m.svg(i),/NaN|undefined|Infinity/)
 const talk=new Manager([{...beat,dialogue:true,words:[{text:'book',start:0,end:1}]}])
 assert.equal(talk.sample(0).mouth,'closed')
 assert.equal(talk.sample(3).mouth,'round')
 assert.equal(new Manager([{...beat,dialogue:false,words:[{text:'book',start:0,end:1}]}]).sample(3).mouth,'rest')
})
test('hand direction, hidden actor and timing guards',()=>{
 const p=planPerformance({beats:[{...beat,actionDirection:{acting:{motion:'listen',emotion:'empathy'}}}]})
 assert.equal(new Manager(p.beats).sample(10).motion,'listen')
 assert.equal(new Manager([{...beat,showHost:false}]).svg(10),'')
 assert.throws(()=>new Manager([beat,beat]))
 assert.throws(()=>new Manager([{...beat,acting:{motion:'fake'}}]))
 assert.throws(()=>new Manager([{...beat,dialogue:true,visemes:[{from:0,to:61,shape:'rest'}]}]))
})
test('24 references, transparent stills and reusable articulated GLB',()=>{
 const get=p=>readFileSync('character-bible/'+p)
 const c=JSON.parse(get('character.json'))
 for(const [registry,library] of [[c.expressions,faces],[c.movements,moves]]){
  assert.equal(Object.keys(registry).length,12)
  for(const id of Object.keys(library)){
   const r=registry[id]
   assert.equal(JSON.parse(get(r.json)).id,id)
   assert.match(String(get(r.svg)),/<svg/)
   assert.equal(get(r.png)[25],6)
   assert.equal(get(r.clip).readUInt32BE(),0x1a45dfa3)
  }
 }
 const glb=get(c.identity)
 const rig=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
 assert.ok(rig.nodes.some(n=>n.name==='Hat'))
 assert.ok(rig.animations.length)
 const base=['src/digital/context.mjs','tests/character-manager.test.mjs']
 checkChange([...base,'character-bible/'+c.identity])
 assert.throws(()=>checkChange([...base,'other.glb']))
})
