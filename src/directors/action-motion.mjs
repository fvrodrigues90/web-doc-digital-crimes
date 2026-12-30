// Scene-local frames. Sample absolute poses so seeks and parallel renders agree.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function sampleInstances(instances,frame){
 return instances.map(m=>{
  const keys=m.motionKeys
  if(!keys)return m
  const next=keys.findIndex(k=>k.frame>frame)
  const b=keys[next<0?keys.length-1:next],a=next>0?keys[next-1]:b
  let t=b===a?0:(frame-a.frame)/(b.frame-a.frame)
  if(a.ease==='smooth')t=t*t*t*(10+t*(-15+6*t))
  return {...m,position:mix(a.position,b.position,t),rotation:mix(a.rotation??m.rotation??[0,0,0],b.rotation??m.rotation??[0,0,0],t)}
 })
}
export function motionErrors(scene,fps){
 const instances=scene.modelInstances??[],errors=[]
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
 const frames=Math.round(scene.durationSec*fps)
 const moving=(a,b)=>a.some((x,i)=>x!==b[i])
 const staged=scene.kind==='low-poly'&&!scene.documentary&&!scene.asteroidMode
 for(const m of instances){
  const keys=m.motionKeys
  if(keys===undefined)continue
  if(!staged||!Array.isArray(keys)||keys.length<2||keys[0]?.frame!==0||
    keys.some((k,i)=>!Number.isInteger(k?.frame)||k.frame>=frames||(i&&k.frame<=keys[i-1].frame)||
     !vector(k.position)||(k.rotation!==undefined&&!vector(k.rotation))||
     (k.ease!==undefined&&!['linear','smooth'].includes(k.ease))))
   errors.push('Invalid motionKeys for '+m.id)
 }
 if(scene.action3D){
  const {heroId,assetId}=scene.action3D
  const heroes=instances.filter(m=>m.id===heroId)
  const hero=heroes[0]
  if(!staged||!assetId||heroes.length!==1||hero?.assetId!==assetId)
   errors.push('Expected selected 3D subject on frame zero')
  else if(!errors.length){
   const [a,b]=[0,1].map(f=>sampleInstances([hero],f)[0])
   if(!hero.motionKeys||(!moving(a.position,b.position)&&!moving(a.rotation,b.rotation)))
    errors.push('Action must already be moving on frame zero')
  }
 }
 return errors
}
export function followPose(scene,instances,pose){
 if(!scene.action3D?.follow||scene.cameraEnabled===false)return pose
 const hero=instances.find(m=>m.id===scene.action3D.heroId)
 const start=hero.motionKeys[0].position
 const shift=v=>v.map((x,i)=>x+hero.position[i]-start[i])
 return {position:shift(pose.position),target:shift(pose.target)}
}
