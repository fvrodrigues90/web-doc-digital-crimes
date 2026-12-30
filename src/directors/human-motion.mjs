import {Vector3,Quaternion} from 'three'
const world=o=>o.getWorldPosition(new Vector3())
const orientation=o=>o?o.getWorldQuaternion(new Quaternion()):new Quaternion()
const saturate=x=>Math.max(0,Math.min(1,x))
// Advance in units of single steps. During support the world-space sole stays fixed.
// The trailing foot takes a final half step as the body comes to a stop.
export function footAt(phase,steps,side,stride,lift=.12){
 if(!Number.isInteger(steps)||steps<3||![1,-1].includes(side)||!(stride>0)||!Number.isFinite(phase+stride+lift)||lift<0)throw Error('Invalid gait')
 const p=Math.max(0,Math.min(steps,phase)),beat=Math.min(steps-1,Math.floor(p))
 const swing=(beat%2===0?1:-1)===side
 const start=Math.max(.5,beat-.5)
 const end=Math.min(steps-.5,beat+1.5)
 const u=saturate((p-beat-.06)/.88)
 const arc=swing?Math.sin(Math.PI*u)**2:0
 const planted=swing?start+(end-start)*u*u*(3-2*u):beat+.5
 const travel=Math.max(.5,Math.min(steps-.5,p))-.5
 return {travel:travel*stride,forward:(Math.max(.5,Math.min(steps-.5,planted))-.5-travel)*stride,height:lift*arc,roll:arc*(.65-u)*.9,swing}
}
export function localPose(bone,offset){
 const basis=orientation(bone.parent)
 bone.quaternion.premultiply(basis.clone().invert().multiply(offset).multiply(basis))
}
function aim(bone,child,toward){
 const a=world(child).sub(world(bone)).normalize()
 localPose(bone,new Quaternion().setFromUnitVectors(a,toward.normalize()))
}
// Two-link IK with a pole vector. Measure segment lengths on the actual skeleton.
export function reach(a,b,c,target,pole){
 const origin=world(a),joint=world(b),end=world(c)
 const l=origin.distanceTo(joint),r=joint.distanceTo(end)
 const axis=target.clone().sub(origin),distance=axis.length()
 if(Math.min(l,r,distance)<1e-6)throw Error('Degenerate limb')
 axis.normalize()
 const perp=pole.clone().addScaledVector(axis,-axis.dot(pole))
 if(perp.lengthSq()<1e-10)throw Error('Ambiguous bend direction')
 const d=Math.max(Math.abs(l-r)+1e-7,Math.min(l+r-1e-7,distance))
 const along=(d*d+l*l-r*r)/(2*d)
 const offset=axis.clone().multiplyScalar(along).addScaledVector(perp.normalize(),Math.sqrt(Math.max(0,l*l-along*along)))
 aim(a,b,offset)
 aim(b,c,origin.addScaledVector(axis,d).sub(world(b)))
 return distance-d
}
export function orient(bone,quaternion){
 bone.quaternion.copy(orientation(bone.parent).invert().multiply(quaternion))
}
