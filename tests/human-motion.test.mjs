import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {reach,footAt} from '../src/directors/human-motion.mjs'
test('Feet plant through support and close at the final mark',()=>{
 for(const side of [-1,1]){
  for(let k=0;k<9;k++){
   const sample=t=>footAt(k+t,9,side,.58)
   if(!sample(.5).swing){
    assert.ok(Math.abs(sample(.2).forward+sample(.2).travel-sample(.8).forward-sample(.8).travel)<1e-8)
    assert.equal(sample(.8).height,0)
   }else assert.ok(sample(.5).height>.1)
   if(k<8)assert.ok(Math.abs(sample(.999999).forward-sample(1).forward)<1e-5)
  }
  assert.equal(footAt(9,9,side,.58).forward,0)
 }
})
test('Knee bends toward pole, reaches target, tolerates a distant goal',()=>{
 const [a,b,c]=[new Bone(),new Bone(),new Bone()]
 a.add(b);b.add(c);b.position.y=c.position.y=-.5
 const goal=new Vector3(.1,-.8,.1),pole=new Vector3(0,0,1)
 reach(a,b,c,goal,pole)
 assert.ok(c.getWorldPosition(new Vector3()).distanceTo(goal)<1e-6)
 assert.ok(b.getWorldPosition(new Vector3()).z>.15)
 assert.ok(reach(a,b,c,new Vector3(0,-2,0),pole)>.99)
})
