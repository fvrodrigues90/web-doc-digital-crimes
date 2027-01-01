import {faces,moves,cue,facial,ease} from './acting.mjs'
import {rules,references} from './context.mjs'
import {host} from './host.mjs'
// Mic contact is a directed communication cue, never an automatic listening pose.
const key=value=>typeof value==='string'?value.trim().toLowerCase():''
export function resolveDirection(beat){
 const d=beat.direction
 if(!['headset','micAdjust','pinchMic'].includes(d?.action))return d
 const cue=d.communication
 const here=key(d.scene)||key(d.room)
 const listener=key(cue?.listener)
 const remote=key(cue?.remoteScene)
 const speaking=beat.dialogue===true && key(beat.storySpeaker)==='red' && key(beat.narration)
 const allowed=speaking && cue?.important===true && cue.device==='headset' &&
   listener && listener!=='red' && here && remote && here!==remote
 return {...d,action:allowed?'headset':'read'}
}
const normalize=text=>' '+String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
const speechShapes=['closed','wide','round','rest']
const alternatives={inspect:'scan',scan:'inspect',pause:'listen',compare:'scan',present:'point',point:'present',confirm:'present',recoil:'pause',link:'point'}
export function infer(text,recent=[]){
 const hay=normalize(text)
 const hits=rules.flatMap(r=>{
  const term=r.terms.find(w=>hay.includes(normalize(w)))
  return term?[{motion:r.motion,emotion:r.emotion,term}]:[]
 })
 const match=hits[0]??{motion:'present',emotion:'neutral',term:null}
 const previous=recent.at(-1)
 const repeat=previous?.motion===match.motion
 const replacement=repeat&&alternatives[match.motion]
 const motion=replacement||match.motion
 const review=[]
 if(!hits.length)review.push('Unclassified narration. Review neutral presentation.')
 if(hits.length>1)review.push('Several cues. Check timing or split the beat.')
 return {...match,motion,review,hits,variation:!!replacement}
}
function mouthTrack(beat,length){
 if(!beat.dialogue)return []
 const track=beat.visemes??(beat.words??[]).map(w=>{
  const text=normalize(w.text).trim(),from=Math.round(w.start*30),to=Math.round(w.end*30)
  const vowel=text.match(/[aeiou]/)?.[0]
  const shape=!vowel?'closed':'ou'.includes(vowel)?'round':'wide'
  const lead=/^[mbp]/.test(text)&&to-from>2?2:0
  return [...(lead?[{from,to:from+lead,shape:'closed'}]:[]),{from:from+lead,to,shape}]
 }).flat()
 let last=0
 for(const v of track){
  if(![v.from,v.to].every(Number.isInteger)||v.from<last||v.to<=v.from||v.to>length||!speechShapes.includes(v.shape))throw Error('Invalid local dialogue cue')
  last=v.to
 }
 return track
}
const vector=(a,b,u)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*u]))
function poseAt(p,t){
 const {motion,emotion,intensity}=p
 const m=moves[motion],f=t-p.from
 const start=p.start
 const [a,,b]=m.frames
 const length=Math.max(1,p.to-p.from-start)
 const hold=p.hold??Math.max(0,length-a-b)
 const phase=Math.max(0,Math.min(1,(f-start)/Math.max(1,length-1)))
 const local=length<a+b?Math.round(phase*(a+b)):Math.min(f-start,a+hold+b)
 const state=cue(local,{motion,emotion,intensity,hold})
 const wait=motion==='phone'?a+3:motion==='link'?Math.floor((a+hold)*.62):0
 const progress=ease((f-start-Math.min(wait,Math.floor(length*.62)))/Math.max(1,Math.min(faces[emotion].frames[0],Math.floor(length*.3))))
 const face=vector(p.previous,facial(emotion,intensity),progress)
 const gaze=ease((f-start)/4)*ease((p.to-t-1)/5)
 const faceOffset={x:state.face.x,y:state.face.y}
 const goal=p.look??faceOffset
 face.x+=gaze*(goal.x-face.x);face.y+=gaze*(goal.y-face.y)
 state.face=face
 const blinkCenter=91+Math.floor(t/109)*109
 const blink=Math.min(1,.07+Math.abs(t-blinkCenter)*.35)
 const mouth=p.speech.find(s=>s.from<=f&&s.to>f)?.shape??'rest'
 return {state,blink,mouth,breath:Math.sin(t*Math.PI/53),motion,emotion}
}
export class CharacterPerformanceManager {
 constructor(beats){
  if(!Array.isArray(beats))throw Error('Expected script beats')
  this.fps=30;this.cues=[]
  for(const [index,beat] of beats.entries()){
   const from=Math.round(beat.startSec*30),to=Math.round((beat.startSec+beat.durationSec)*30)
   const prior=this.cues.at(-1)
   const role=beat.role??'host'
   if(!['host','hooded'].includes(role))throw Error('Unknown character role at beat '+index)
   if(![beat.startSec,beat.durationSec].every(Number.isFinite)||from<0||from<(prior?.to??0)||from>=to)throw Error('Overlapping or invalid beat '+index)
   const text=beat.narration||beat.visual||''
   const choice=infer(text,this.cues)
   const manual=beat.acting??(beat.actionDirection?.automatic?null:beat.actionDirection?.acting)??{}
   if(manual.motion&&manual.emotion)choice.review=[]
   const motion=manual.motion??choice.motion
   const emotion=manual.emotion??(manual.motion?moves[motion]?.emotion:choice.emotion)
   const intensity=manual.intensity??.75,start=manual.start??0,hold=manual.hold
   if(!Object.hasOwn(moves,motion)||!Object.hasOwn(faces,emotion)||!Number.isInteger(start)||start<0||start>=to-from)throw Error('Invalid acting at beat '+index)
   facial(emotion,intensity)
   if(hold!==undefined&&(!Number.isInteger(hold)||hold<0))throw Error('Invalid hold')
   const look=manual.look
   if(look&&(!Number.isFinite(look.x+look.y)||Math.abs(look.x)>24||Math.abs(look.y)>12))throw Error('Invalid gaze')
   const visible=beat.showHost!==false
   const speech=mouthTrack(beat,to-from)
   if(beat.dialogue&&!speech.length)choice.review.push('Missing speech timings. Mouth at rest.')
   if(beat.dialogue&&!beat.visemes&&speech.length)choice.review.push('Approximate mouth shapes from word timings.')
   if(hold!==undefined&&hold+moves[motion].frames[0]+moves[motion].frames[2]>to-from-start)choice.review.push('Hold exceeds beat. Check gesture cut.')
   const previous=prior?.visible&&prior.role===role&&prior.to===from?poseAt(prior,from-1).state.face:facial('neutral')
   const direction=resolveDirection(beat)
   if(direction?.action==='read' && beat.direction.action!=='read')choice.review.push('Mic gesture suppressed: require important remote headset dialogue by Red.')
   const micStart=Number.isFinite(beat.voiceInSec)?Math.ceil(beat.voiceInSec*30):from
   const micEnd=Number.isFinite(beat.voiceOutSec)?Math.ceil(beat.voiceOutSec*30):to
   this.cues.push({index,direction,micStart,micEnd,role,from,to,visible,motion,emotion,intensity,start,hold,look,previous,speech,
    reason:manual.motion||manual.emotion?'manual':choice.term,variation:!manual.motion&&choice.variation,
    review:choice.review,refs:references(motion,emotion),camera:moves[motion].shot})
  }
 }
 sample(frame){
  if(!Number.isInteger(frame)||frame<0)throw Error('Expected an absolute non-negative frame')
  const p=this.cues.find(c=>frame>=c.from&&frame<c.to)
  if(!p?.visible)return null
  const direction=p.direction?{...p.direction,phase:(frame-p.from)/Math.max(1,p.to-p.from-1)}:undefined
  if(direction?.action==='headset' && (frame<p.micStart || frame>=p.micEnd))direction.action='read'
  return {...poseAt(p,frame),role:p.role,direction}
 }
 svg(frame,member=0){
  if(!Number.isSafeInteger(member)||member<0)throw Error('Invalid cast index')
  const actor=this.sample(frame)
  // Keep the anatomy, camera cue and acting interval. Offset only idle movement.
  if(actor&&member){
   const phase=frame+member*37
   actor.blink=Math.min(1,.07+Math.abs((phase%109)-91)*.35)
   actor.breath=Math.sin(phase*Math.PI/53)
  }
  return actor?host(frame/30,actor.motion,{sample:actor,role:actor.role,speech:actor.mouth}):''
 }
}
