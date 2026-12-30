import test from "node:test"
import assert from "node:assert/strict"
import {landingPose,shoreline,waterHeight,checkLanding} from "../scripts/shoreline-motion.mjs"
test("48 s on frame boundaries and smoke before opening and exit",()=>{
 const b={shots:[0,5.55,48],fire:[1,2],traces:[3],door:30,smoke:29,run:[31,32]}
 assert.deepEqual(checkLanding(b,30,48),[[0,167],[167,1440]])
 assert.throws(()=>checkLanding({...b,smoke:31},30,48))
 assert.throws(()=>checkLanding({...b,run:[30]},30,48))
})
test("Waves use world space, reach dry sand and never sink through the ground",()=>{
 for(let i=0;i<250;i++){
  const x=-35+i*.22,t=i/20,p=landingPose(t,x,0)
  assert.ok(p.keel>=shoreline(x))
  if(x < -21)assert.equal(p.keel,waterHeight(x,0,t)-1.06)
  if(x>8)assert.equal(p.wet,0)
 }
})

import {makeDisembarkationTrack,emissionAge} from "../scripts/shoreline-motion.mjs"
test("Disembarkation visibility, split paths, release and rest",()=>{
 const f=side=>makeDisembarkationTrack({release:31,exitX:7,side})
 assert.equal(f(1)(30).visible,false)
 assert.equal(f(1)(31).visible,true)
 assert.equal(f(1)(35).z,-f(-1)(35).z)
 assert.equal(f(1)(40).rate,0)
 assert.equal(emissionAge(1,1,2),0)
 assert.equal(emissionAge(2,1,2),null)
})

import {checkHeroVehicle} from '../scripts/shoreline-motion.mjs'
test("No archive fallback when the scene explicitly starts with the hero vehicle",()=>{
 const p={model:'8x8',source:'supplied mesh',firstFrame:'3D',wheels:8,meshNames:['Chassis','Turret',...[0,1,2,3].flatMap(i=>['Tyre'+i+'L','Tyre'+i+'R'])]}
 assert.equal(checkHeroVehicle(p),true)
 for(const override of [{firstFrame:'photo'},{source:''},{meshNames:p.meshNames.slice(1)},{meshNames:p.meshNames.slice(0,-1)}])assert.throws(()=>checkHeroVehicle({...p,...override}))
})

import {axleSupport} from '../scripts/shoreline-motion.mjs'
test("Wheelbase tracks both ends of the beach slope and stays level above the crest",()=>{
 for(let x of [3,5.5,6.48,7.5,10]){
 const p=axleSupport(x,shoreline)
 for(let dx of [-1.884,1.651])assert.ok(Math.abs(p.base+dx*Math.tan(p.pitch)-shoreline(x+dx))<1e-6)
 }
 assert.equal(axleSupport(10,shoreline).pitch,0)
 assert.throws(()=>axleSupport(4,shoreline,[1,2]))
})
