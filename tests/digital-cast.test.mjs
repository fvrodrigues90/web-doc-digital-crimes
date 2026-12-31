import test from 'node:test'
import assert from 'node:assert/strict'
import {CharacterPerformanceManager as Manager} from '../src/digital/CharacterPerformanceManager.mjs'
const beat={startSec:0,durationSec:5,acting:{motion:'type',emotion:'focus'}}
test('the hood replaces the hat, preserving boots, hands and head motion',()=>{
 const host=new Manager([beat])
 const other=new Manager([{...beat,role:'hooded'}])
 for(const i of [0,29,91,140]){
  const a=host.svg(i),b=other.svg(i)
  assert.match(a,/M118 184/)
  assert.doesNotMatch(b,/M118 184/)
  assert.match(b,/M86 399/)
  assert.equal(a.split('M212 386')[0].split('M237 478')[0],b.split('M237 478')[0])
  assert.deepEqual(host.sample(i).state,other.sample(i).state)
  assert.doesNotMatch(b,/NaN|undefined/)
 }
})
test('cast offsets are deterministic and transitions isolate the actors',()=>{
 const m=new Manager([{...beat,role:'hooded'},{...beat,startSec:5}])
 assert.notEqual(m.svg(91,1),m.svg(91,0))
 assert.equal(m.svg(91,1),m.svg(91,1))
 assert.deepEqual(m.cues[1].previous,m.cues[0].previous)
 assert.equal(m.sample(155).role,'host')
 assert.throws(()=>m.svg(91,-1))
 assert.throws(()=>new Manager([{...beat,role:'unknown'}]))
})
