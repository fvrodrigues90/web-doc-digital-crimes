import {directPresentation} from '../src/directors/presentation-core.mjs';
import {chooseVisualSource,visualPriority} from './visual-priority.mjs';
import {createHash} from 'node:crypto';
export const sceneDigest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
export const isHumanAddress=text=>/(?<![\p{L}\p{N}])(you|your|yourself|you're|you’re|you've|you’ve|você|voce|vocês)(?![\p{L}\p{N}])/iu.test(text);
const scientific=text=>/\b(tectonic|plates|magnitude|seafloor|rupture|kilometers|warning system|terremoto|placas|magnitude|velocidade)\b/iu.test(text);
// Choose measured word boundaries jointly so the tail cannot become a sequence
// of one-word flashes. No new times or silence are synthesized here.
function measuredRanges({alignment,from,to,maxShotSec,minShotSec=0}) {
 const boundary=i=>i===0?0:i===alignment.words.length?alignment.durationSec:alignment.words[i].start;
 const duration=boundary(to)-boundary(from);
 if(duration<=maxShotSec)return [[from,to]];
 for(let count=Math.ceil(duration/maxShotSec);count<=to-from;count++) {
  const ideal=duration/count;let states=new Map([[from,{cost:0,ranges:[]}]]);
  for(let part=0;part<count;part++) {
   const next=new Map();
   for(const [start,state] of states)for(let end=start+1;end<=to;end++) {
    const length=boundary(end)-boundary(start);
    if(length>maxShotSec+1e-8)break;
    if(length<=0||length<minShotSec||to-end<count-part-1||(part===count-1&&end!==to))continue;
    const cost=state.cost+(length-ideal)**2;
    if(!next.has(end)||cost<next.get(end).cost)next.set(end,{cost,ranges:[...state.ranges,[start,end]]});
   }
   states=next;
  }
  if(states.has(to))return states.get(to).ranges;
 }
 throw new Error('A long measured pause requires an explicit silent shot, not an extended visual clip');
}
export class CinematicDirector {
 directPresentation(options){return directPresentation(options);}
 plan({config,script,alignment,settings}) {
  const slots=[];let cursor=0,video=0,image=0;
  for(const [beatIndex,beat] of script.beats.entries()) {
   const count=beat.narration.trim()?beat.narration.trim().split(/\s+/u).filter(w=>/[\p{L}\p{N}]/u.test(w)).length:0,startWord=cursor;cursor+=count;
   if(alignment&&!count)throw new Error('Plan an explicit measured-pause scene for a silent narration beat');
   const continuous=beat.continuousShot===true;
   const documentary=config.simulation==='documentary';
   if(continuous&&!slots.length&&settings.cinematicDirector.humanOpening)throw new Error('Place the continuous contextual shot after the human opening or approve humanOpening: false in the project settings');
   const ranges=alignment&&count&&!continuous?measuredRanges({alignment,from:startWord,to:cursor,
     maxShotSec:settings.cinematicDirector.maxShotSec,minShotSec:documentary?3:0}):[[startWord,cursor]];
   for(const [fromWord,toWord] of ranges){
    const narration=alignment?alignment.words.slice(fromWord,toWord).map(w=>w.text).join(' '):beat.narration;
    let perspective=isHumanAddress(narration)||(slots.length===0&&settings.cinematicDirector.humanOpening)?'human-pov':['human-pov','panoramic','scientific'].includes(beat.perspective)?beat.perspective:scientific(beat.narration)?'scientific':slots.at(-1)?.perspective==='panoramic'?'human-pov':'panoramic';
    if(settings.cinematicDirector.actionBasedPOV){
     perspective=beat.perspective || (scientific(narration)?'scientific':'panoramic');
     if(perspective==='human-pov'&&!(typeof beat.visibleAction==='string'&&beat.visibleAction.trim()))
      throw new Error('Describe the visible action in visibleAction for human POV at beat '+(beatIndex+1));
    }
    const maxRun=settings.cinematicDirector.maxSamePerspectiveRun||2;
    if(!isHumanAddress(narration)&&!beat.perspective&&!scientific(beat.narration)&&slots.length>=maxRun&&slots.slice(-maxRun).every(s=>s.perspective===perspective))perspective=perspective==='scientific'?'panoramic':'scientific';
    const choice = settings.cinematicDirector.visualPriority
      ? chooseVisualSource(beat.visualAvailability)
      : {kind: beat.sceneMediaType === 'image' ? 'image' : 'video'};
    const mediaType = choice.kind === 'image' ? 'image' : 'video';
    const slotId=mediaType==='video'?`V${String(++video).padStart(3,'0')}`:`I${String(++image).padStart(3,'0')}`;
    const fromFrame=alignment?(slots.length?Math.round(alignment.words[fromWord]?.start*config.fps):0):Math.round(beat.startSec*config.fps);
    const toFrame=alignment?(toWord===alignment.words.length?Math.ceil(alignment.durationSec*config.fps):Math.round(alignment.words[toWord].start*config.fps)):Math.round((beat.startSec+beat.durationSec)*config.fps);
    const brief={...(settings.cinematicDirector.visualPriority ? {sourceKind:choice.kind, visualPriority:[...visualPriority], unavailable:choice.reasons} : {}),narration,perspective,description:beat.visual,mediaType,...(settings.cinematicDirector.humanStyle?{visualStyle:perspective==='human-pov'?settings.cinematicDirector.humanStyle:'contextual',anonymousPeople:settings.cinematicDirector.anonymousPeople===true}:{}),context:script.summary,minimumHeight:settings.mediaQuality.minimumFullFrameHeight,requiredFrames:toFrame-fromFrame,...(continuous?{continuousShot:true}:{})};
    if(perspective==='human-pov'&&settings.cinematicDirector.actionBasedPOV)brief.visibleAction=beat.visibleAction;
    if(continuous&&(perspective!==beat.perspective||!['panoramic','scientific'].includes(perspective)||mediaType!=='video'))throw new Error('A continuous shot needs an explicit panoramic or scientific perspective and a full-length prepared video');
    if(documentary&&toFrame-fromFrame<3*config.fps)throw new Error('A documentary shot needs at least three measured seconds; revise the beat boundaries');
    if(alignment&&!continuous&&toFrame-fromFrame>10*config.fps)throw new Error('A long measured pause requires an explicit silent shot, not an extended visual clip');
    slots.push({id:`SC${String(slots.length+1).padStart(3,'0')}`,number:slots.length+1,slotId,projectId:config.id,mediaType,fileName:`${config.id}__${slotId}__v001.${mediaType==='video'?'mp4':'png'}`,beatIndex,fromWord,toWord,fromFrame,toFrame,perspective,brief,requirementsHash:sceneDigest(brief),status:'unresolved',productionOwner:'shared',eyeHeightMeters:perspective==='human-pov'?1.65:null,fallback:settings.cinematicDirector.visualPriority?'video-then-animation-then-image':perspective==='human-pov'?'licensed-footage-then-directed-reconstruction':'licensed-footage-then-asset-based-3d'});
   }
  }
  if(alignment&&cursor!==alignment.words.length)throw new Error('Scene plan must cover the complete aligned narration');
  return {schemaVersion:7,projectId:config.id,fps:config.fps,slots};
 }
 scenePrompt(slot){return `${slot.brief.sourceKind === "animation" ? "Create a moving reconstruction with visible action in the scene. " : slot.brief.sourceKind === "image" ? "Create a still illustration. " : ""}${slot.perspective==='human-pov'?'PHOTOREALISTIC live-action FIRST-PERSON POV from an ordinary person, eye height 1.65 meters, natural human field of view, grounded handheld movement, foreground environmental occlusion when appropriate. No identifiable people or faces. Convey grounded danger through environmental action, dust, current, lighting and sound, without graphic injury. No third-person orbit or miniature tabletop view. No stylized 3D, low-poly or videogame look.':'Cinematic contextual shot with clear spatial staging.'} ${slot.brief.description} Narrated context: ${slot.brief.narration}. Historical reconstruction, geographically and temporally consistent; no visible text, logos, graphic injuries or dramatic spectacle. Horizontal 16:9, at least Full HD. Do not present this generated scene as archival footage.`;}
}
function hamming(a,b){let n=BigInt('0x'+a)^BigInt('0x'+b),count=0;while(n){count+=Number(n&1n);n>>=1n;}return count;}
export function cinematicErrors({plan,assets=[],settings}) {
 if(!settings?.cinematicDirector?.enabled)return [];
 const errors=[],seen=[];
 if(settings.cinematicDirector.humanOpening&&plan.scenes[0]?.perspective!=='human-pov')errors.push('CinematicDirector: open with a human perspective');
 for(const s of plan.scenes){
  if(!['human-pov','panoramic','scientific'].includes(s.perspective))errors.push(`${s.id}: cinematic perspective required`);
  if(!settings.cinematicDirector.actionBasedPOV&&isHumanAddress(s.narration?.text||'')&&s.perspective!=='human-pov')errors.push(`${s.id}: second-person narration requires preference for human POV`);
  const realism=settings.cinematicDirector.humanStyle==='photorealistic';
  const humanAsset=assets.find(a=>a.id===s.visual.assetId);
  if(realism&&s.perspective==='human-pov'){
   if(s.visual.kind==='low-poly')errors.push(`${s.id}: realistic human POV cannot use low-poly; acquire footage or generate a photorealistic video/image`);
   if(s.visual.kind==='archive'&&(humanAsset?.qualityReview?.visualStyle!=='photorealistic'||humanAsset?.qualityReview?.identifiablePeople!==false))errors.push(`${s.id}: inspect photorealism and absence of identifiable people in the actual human scene`);
  }
  if(s.perspective==='human-pov'&&s.visual.kind==='low-poly'){
   if(!s.visual.modelAssetId&&!s.visual.modelInstances?.length)errors.push(`${s.id}: human POV needs staged repository assets or realistic footage, not a model presentation`);
   if(s.visual.cameraStart?.[1]<1.2||s.visual.cameraStart?.[1]>2.2||s.visual.cameraEnd?.[1]<1.2||s.visual.cameraEnd?.[1]>2.2)errors.push(`${s.id}: POV eye height must remain at human scale`);
  }
  const asset=assets.find(a=>a.id===s.visual.assetId),fingerprint=asset?.contentFingerprint;
  const identity=asset?.baseSceneKey||asset?.sha256||sceneDigest({kind:s.visual.kind,model:s.visual.modelAssetId,instances:s.visual.modelInstances,documentary:s.visual.documentary,simulation:s.visual.simulation,map:s.visual.map,graphics:plan.events.filter(e=>e.sceneId===s.id&&e.kind==='graphic-element').map(e=>e.payload)});
  const earlier=seen.find(x=>{
   if(x.identity===identity||(asset?.sha256&&x.sha256===asset.sha256))return true; // A review never exempts identical source reuse.
   const near=fingerprint&&x.fingerprint&&fingerprint.filter((h,i)=>x.fingerprint[i]&&hamming(h,x.fingerprint[i])<=6).length>=Math.min(2,fingerprint.length);
   // Sparse diagrams on the same dark field can collide at 9x8 dHash resolution.
   // Only a hash-bound, documented visual comparison of distinct scientific
   // sources can resolve that collision; human footage is never exempted.
   const distinct=s.perspective==='scientific'&&x.scene.perspective==='scientific'&&asset?.sha256&&asset.qualityReview?.sourceSha256===asset.sha256&&asset.qualityReview.distinctFrom?.some(r=>r.sha256===x.sha256&&r.finding==='distinct-scientific-content'&&r.notes?.length>=80);
   return near&&!distinct;
  });
  if(earlier&&asset?.type==='image'){
   errors.push(`${s.id}: photograph already used in ${earlier.scene.id}; select a different source`);
  }else if(earlier){
   const changes=s.evolution?.addedElements||[];
   const visible=changes.filter(x=>{
    if(x.modelInstanceId&&s.visual.kind==='low-poly')return s.visual.modelInstances?.some(m=>m.id===x.modelInstanceId&&!earlier.scene.visual.modelInstances?.some(old=>old.id===m.id));
    const event=plan.events.find(e=>e.id===x.eventId&&e.sceneId===s.id&&e.kind==='graphic-element');
    return event&&(event.payload.x??0)>=0&&(event.payload.y??0)>=0&&(event.payload.x??0)+(event.payload.width||0)<=1920&&(event.payload.y??0)+(event.payload.height||0)<=1080&&(event.toFrame-event.fromFrame)/plan.fps>=.8&&(event.payload.width||0)*(event.payload.height||0)>=1920*1080*.03;
   });
   if(s.evolution?.previousSceneId!==earlier.scene.id||!visible.length)errors.push(`${s.id}: repeated scene requires a clearly visible rendered addition; crop, labels or renaming alone do not add value`);
  }
  seen.push({identity,fingerprint,scene:s,sha256:asset?.sha256});
 }
 return errors;
}
