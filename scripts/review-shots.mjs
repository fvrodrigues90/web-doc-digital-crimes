// Reusable automated occlusion and visual consistency validators for 3D documentary shots.
const IGNORED_OCCLUDERS=new Set(['head','face','eye','brow','mouth','hat','headset','scarf','hood','torso','jacket','arm','hand','finger','thumb','phone-hand'])

export function checkOcclusion(rayHits,subjectName='host'){
 if(!Array.isArray(rayHits))throw Error('Expected rayHits array')
 const blockers=[]
 for(const hit of rayHits){
  const name=String(hit?.name||'unnamed')
  if(IGNORED_OCCLUDERS.has(name)||name.startsWith(subjectName))continue
  if(Number.isFinite(hit.distance)&&Number.isFinite(hit.targetDistance)&&hit.distance<hit.targetDistance-0.06){
   blockers.push({name,distance:hit.distance,targetDistance:hit.targetDistance})
  }
 }
 return {ok:blockers.length===0,blockers}
}

export function checkConsistency(snapshots){
 if(!Array.isArray(snapshots))throw Error('Expected snapshots array')
 const byKey=new Map()
 const issues=[]
 for(const snap of snapshots){
  const key=`${snap.location||'unknown'}::${snap.role||'default'}`
  const prev=byKey.get(key)
  if(prev){
   if(prev.shirtHex!==snap.shirtHex)issues.push({shot:snap.shot,kind:'shirt-color-change',prev:prev.shot,from:prev.shirtHex,to:snap.shirtHex})
   if(prev.hasHeadset!==snap.hasHeadset)issues.push({shot:snap.shot,kind:'headset-toggle',prev:prev.shot,from:prev.hasHeadset,to:snap.hasHeadset})
   if(prev.propSignature!==snap.propSignature&&!snap.allowPropChange)issues.push({shot:snap.shot,kind:'prop-discontinuity',prev:prev.shot,from:prev.propSignature,to:snap.propSignature})
  }
  byKey.set(key,snap)
 }
 return {ok:issues.length===0,issues}
}
