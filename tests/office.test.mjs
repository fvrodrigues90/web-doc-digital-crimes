import test from 'node:test'
import assert from 'node:assert/strict'
import {events,handAt,cuts,fps,phrases,typed,shot} from '../src/digital/desk-timing.mjs'
test('Gloves meet the depressed key at each audible stroke',()=>{
 for(const e of events){
  const h=handAt(e.time,e.side)
  assert.ok(Math.abs(h.x-e.x)<1e-8&&Math.abs(h.z-e.z)<1e-8)
  assert.ok(h.lift<1e-7&&h.press>.99)
  assert.ok(Number.isInteger(Math.round(e.time*fps))&&e.time<24)
 }
})
test('Recorded searches complete and every camera cut is frame-aligned',()=>{
 for(const [i,[start,line]] of phrases.entries()){
  assert.equal(typed(start-.1,i),'');assert.equal(typed(24,i),line)
 }
 for(let f=0;f<cuts.at(-1);f++){
  const [i,r]=shot(f)
  assert.ok(i>=0&&i<6&&r>=0&&r<=1)
 }
 assert.equal(cuts.at(-1),24*fps)
})
