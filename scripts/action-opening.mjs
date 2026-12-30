// Plan by narrative function, never by equipment or country.
export const openingPolicy={mode:'action-3d',maxSeconds:60}
export function openingNotes(beats,policy,fps,silent=false){
 if(policy?.mode!=='action-3d')return beats
 const limit=Math.round(Math.min(60,policy.maxSeconds)*fps)
 const selected=beats.filter(b=>Math.round(b.startSec*fps)<limit)
 const shots=[
  ['action','Track the approved subject already in motion in its environment'],
  ['detail','Show a moving part or visible physical change up close'],
  ['context','Reveal the scale and direction in a wide shot'],
  ['reaction','Follow the visible consequence from a new viewpoint'],
  ['interaction','Show contact with the surroundings and its effect'],
  ['reveal','Pull back to connect the action to the documentary question']
 ]
 return beats.map((b,i)=>{
  if(i>=selected.length)return b
  const [role,camera]=shots[Math.round(i*5/Math.max(1,selected.length-1))]
  return {...b,actionDirection:{role,camera,fromFrame:Math.round(b.startSec*fps),
   toFrame:Math.min(limit,Math.round((b.startSec+b.durationSec)*fps)),
   sound:silent?'silent':'Match library cues to visible events and perspective',
   review:'Check narration, model identity, contact, shadows, frame edges and continuity'}}
 })
}

export function checkOpeningSlot(slot,scene,policy){
 if(policy?.mode!=='action-3d'||slot.fromFrame!==0)return
 if(scene.action3D||scene.asteroidMode||scene.kind==='low-poly'&&!scene.modelInstances?.length&&!scene.modelAssetId)return
 throw Error('Opening needs action3D and motionKeys for the approved subject. For an editorial exception set opening3D.mode to manual.')
}
