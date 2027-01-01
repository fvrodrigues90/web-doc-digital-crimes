import test from 'node:test'
import assert from 'node:assert/strict'
import {CharacterPerformanceManager} from '../src/digital/CharacterPerformanceManager.mjs'
import {planPerformance} from '../scripts/character-plan.mjs'
const communication={device:'headset',important:true,listener:'Alex',remoteScene:'dock'}
const direction={room:'office',action:'headset',communication}
const beat={startSec:0,durationSec:2,storySpeaker:'Red',dialogue:true,narration:'Stop!',direction,voiceInSec:.2,voiceOutSec:1.5}
test('only during directed speech to a remote character',()=>{
 const m=new CharacterPerformanceManager([beat])
 for(const f of [0,5,6,44,45,59])assert.equal(m.sample(f).direction.action,f>=6&&f<45?'headset':'read')
})
test('never grip the mic for thought, narration, another speaker or local conversation',()=>{
 for(const change of [{dialogue:false},{storySpeaker:'Narrator'},{storySpeaker:'Alex'},{narration:''},{direction:{action:'headset'}},...[{device:'speakerphone'},{remoteScene:' Office '},{listener:'red'},{important:false},{listener:''},{remoteScene:''}].map(x=>({direction:{...direction,communication:{...communication,...x}}}))]){
  const p=planPerformance({beats:[{...beat,...change}]})
  assert.equal(p.beats[0].direction.action,'read')
 }
 assert.equal(beat.direction.action,'headset')
})
test('aliases obey the gate and unrelated hand work is preserved',()=>{
 for(const action of ['micAdjust','pinchMic','openPalms']){
  const m=new CharacterPerformanceManager([{...beat,dialogue:false,direction:{...direction,action}}])
  assert.equal(m.sample(10).direction.action,action==='openPalms'?action:'read')
 }
})
