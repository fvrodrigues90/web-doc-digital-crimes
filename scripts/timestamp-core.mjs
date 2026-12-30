import {authoredSpatialCamera,informationScene,insetStill} from '../src/directors/scene-focus.mjs';
import {directStill} from './still-direction.mjs';
import {AtmosphereDirector,atmosphereEnabled,atmosphereErrors} from '../src/directors/AtmosphereDirector.mjs';
import {typographyEnabled,inferTextRole,TEXT_ROLES} from '../src/directors/TypographyDirector.mjs';
import {cinematicCueErrors} from '../src/overlays/cinematic-core.mjs';
import {annotationErrors,photoAnnotationErrors} from '../src/overlays/drawing-core.mjs';
import {atlasClipErrors,atlasWordAnchor} from './atlas-scene.mjs';
import {settingsFor} from './workflow-core.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {cinematicErrors} from './CinematicDirector.mjs';
import {SoundDirector,soundErrors} from './SoundDirector.mjs';
import {cameraEffect,cameraEffectAllowed} from './prepare-sfx.mjs';
import {v7,assertSceneLibrary,preparedTimestampScenes,readySceneDigest} from './scene-library.mjs';
import {digestFile,digestObject,safeProjectFile,verifyAlignment,sourceScriptText,normalizeText,canonicalText,wordsOf} from './narration-core.mjs';
export function anchorFrame(anchor,plan,alignment){
 if(!anchor||!Number.isInteger(anchor.offsetFrames||0))throw new Error('Timestamp anchor/offset required');
 let f;
 if(anchor.type==='audio-start')f=0;
 else if(anchor.type==='audio-end')f=plan.durationFrames;
 else if(anchor.type==='word'){
  if(!Number.isInteger(anchor.index))throw new Error('Word anchor index must be an integer');const word=alignment.words[anchor.index];if(!word||!['start','end'].includes(anchor.edge)||!Number.isFinite(word[anchor.edge]))throw new Error('Timestamp requires a measured word boundary');
  f=Math.round(word[anchor.edge]*plan.fps);
 }else if(anchor.type==='scene-start'||anchor.type==='scene-end'){
  const scene=plan.scenes.find(s=>s.id===anchor.sceneId);if(!scene)throw new Error('Unknown scene anchor');f=anchor.type==='scene-start'?scene.fromFrame:scene.toFrame;
 }else throw new Error('Use an audio, measured-word or scene anchor');
 return f+(anchor.offsetFrames||0);
}
export function draftTimestampPlan({config,script,settings,source,alignment,alignmentSha256,library,assets=[]}){
 if(v7(settings)&&!library)throw new Error('Prepare, check Drive, acquire and upload numbered scenes before drafting timestamps');
 const fps=config.fps,durationFrames=Math.ceil(source.audio.durationSec*fps);
 if(alignment.quality.unmatchedWords)throw new Error('Unmatched narration words have no measured time. Resolve alignment before drafting timestamps.');
 const plan={schemaVersion:1,projectId:config.id,fps,durationFrames,durationSec:durationFrames/fps,source:{audioSha256:source.audio.sha256,textSha256:source.text.sha256,approvalDigest:source.approvalDigest,alignmentSha256},scenes:[],events:[]};
 let cursor=0;
 for(const [i,beat] of script.beats.entries()){
  const count=wordsOf(beat.narration).filter(w=>normalizeText(w)).length;
  if(!count){
   if(plan.scenes.at(-1)?.narration?.silence)throw new Error('Use one draft beat per measured pause; subdivide it explicitly in the master plan if necessary.');
   const before=alignment.words[cursor-1],after=alignment.words[cursor];
   const startAnchor=before?{type:'word',index:cursor-1,edge:'end'}:{type:'audio-start'},endAnchor=after?{type:'word',index:cursor,edge:'start'}:{type:'audio-end'};
   const fromFrame=before?Math.round(before.end*fps):0,toFrame=after?Math.round(after.start*fps):durationFrames;
   if(toFrame<=fromFrame)throw new Error('The narration audio has no measured pause for this silent beat. Do not invent or stretch a pause.');
   if(plan.scenes.length){plan.scenes.at(-1).toFrame=fromFrame;plan.scenes.at(-1).endAnchor=startAnchor;}
   plan.scenes.push({id:`shot-${String(i+1).padStart(3,'0')}`,fromFrame,toFrame,startAnchor,endAnchor,narration:{fromWord:cursor,toWord:cursor,text:'',silence:true},description:beat.visual,visual:beat.renderPlan||{kind:'unresolved',searchBrief:beat.visual}});continue;
  }
  const range=alignment.words.slice(cursor,cursor+count);
  if(range.length!==count||canonicalText(range.map(w=>w.text).join(' '))!==canonicalText(beat.narration))throw new Error(`Beat ${i+1} narration does not match the imported text`);
  const fromFrame=i===0?0:Math.round(range[0].start*fps);
  const scene={id:`shot-${String(i+1).padStart(3,'0')}`,fromFrame,toFrame:0,startAnchor:i===0?{type:'audio-start'}:{type:'word',index:cursor,edge:'start'},endAnchor:null,narration:{fromWord:cursor,toWord:cursor+count,text:range.map(w=>w.text).join(' ')},description:beat.visual,visual:beat.renderPlan||{kind:'unresolved',searchBrief:beat.visual}};
  if(plan.scenes.length){const prev=plan.scenes.at(-1);prev.toFrame=fromFrame;prev.endAnchor=scene.startAnchor;}
  plan.scenes.push(scene);cursor+=count;
 }
 if(cursor!==alignment.words.length)throw new Error('Approved beats do not cover all narration words');
 plan.scenes.at(-1).toFrame=durationFrames;plan.scenes.at(-1).endAnchor={type:'audio-end'};
 if(v7(settings)){if(!library)throw new Error('Prepare, check Drive, acquire and upload numbered scenes before drafting timestamps');plan.scenes=preparedTimestampScenes(library,alignment,config);plan.sceneLibraryDigest=readySceneDigest(library);plan.workflowVersion=7;}
 for(const [i,scene] of plan.scenes.entries()){
  const beat=script.beats[v7(settings)?library.slots[i].beatIndex:i],span={fromFrame:scene.fromFrame,toFrame:scene.toFrame,startAnchor:{type:'scene-start',sceneId:scene.id},endAnchor:{type:'scene-end',sceneId:scene.id}};
  const preparedAsset=assets.find(a=>a.id===scene.visual?.assetId);
  const information=Boolean(settings.cinematicDirector?.visualPriority)&&informationScene(scene,preparedAsset);
  if(preparedAsset?.presentationBaked)for(const event of preparedAsset.embeddedEvents||[]){
   const startAnchor=preparedAsset.historicalAtlas&&event.narrationCue
    ? atlasWordAnchor(scene,event,alignment) : {type:'scene-start',sceneId:scene.id,offsetFrames:event.fromFrame};
   plan.events.push({id:scene.id+'-embedded-'+event.id,sceneId:scene.id,kind:'embedded-visual',
    fromFrame:scene.fromFrame+event.fromFrame,toFrame:scene.fromFrame+event.toFrame,startAnchor,
    endAnchor:{type:'scene-start',sceneId:scene.id,offsetFrames:event.toFrame},description:event.description,
    payload:{assetEventId:event.id,sourceSha256:preparedAsset.sha256}});
  }
  if(config.textOverlay&&settings.lettering.enabled&&beat.screenText.trim()&&!preparedAsset?.bakedLettering?.some(c=>c.text===beat.screenText))plan.events.push({id:`${scene.id}-headline`,sceneId:scene.id,kind:'text',...span,description:`Exibir o destaque editorial “${beat.screenText}” durante a fala deste bloco, sem transcrever automaticamente toda a narração.`,payload:{text:beat.screenText,x:8,y:14,fontSize:64,...(typographyEnabled(config,settings)?{role:inferTextRole(beat.screenText,{index:i,scene:scene.visual,title:config.title})}:{})}});
  if(!information&&atmosphereEnabled(config,settings)&&!assets.find(a=>a.id===scene.visual?.assetId)?.presentationBaked){const cue=new AtmosphereDirector().select({scene:{...scene.visual,id:scene.id,perspective:scene.perspective,description:scene.description},config,narration:scene.narration.text,durationFrames:scene.toFrame-scene.fromFrame,options:settings.atmosphere});plan.events.push({id:scene.id+'-atmosphere',sceneId:scene.id,kind:'atmosphere',...span,description:cue.reason,payload:cue});}
  if(settings.cinematicDirector?.visualPriority && preparedAsset?.type==='image'){
   plan.events.push(...directStill({scene,settings,config,assets,fromFrame:scene.fromFrame,toFrame:scene.toFrame}));
  }else if((!information||authoredSpatialCamera(scene))&&settings.camera.enabled&&!(v7(settings)&&library.slots[i].renderPlan?.cameraEnabled===false))plan.events.push({id:`${scene.id}-camera`,sceneId:scene.id,kind:'camera',...span,description:`Movimentação ${settings.camera.preset} ao longo deste bloco de fala. ${beat.visual}`,payload:{preset:settings.camera.preset}});
 }
 if(v7(settings))plan.soundPlan=new SoundDirector().draft({plan,config:{...config,audio:{...config.audio,narrationPath:source.audio.path}},assets,settings});
 return plan;
}
const badDescription=s=>typeof s!=='string'||s.trim().length<30||/\[PREENCHER\]|\bTBD\b|placeholder|a definir|definir depois/i.test(s)||/\bTODO\b/.test(s);
export function graphicCadenceErrors(scene,events,fps) {
 const kind=scene.visual?.kind;
 if(kind!=='graphic'&&(kind!=='map'||scene.visual.map?.renderMode==='globe-3d'))return [];
 const reveals=events.filter(e=>e.kind==='graphic-element'&&e.startAnchor?.type==='word'&&
  Number.isInteger(e.fromFrame)&&e.fromFrame>scene.fromFrame&&e.fromFrame<scene.toFrame);
 const boundaries=[scene.fromFrame,...new Set(reveals.map(e=>e.fromFrame).sort((a,b)=>a-b)),scene.toFrame];
 return boundaries.slice(1).flatMap((end,i)=>end-boundaries[i]>3*fps?
  [`${scene.id}: add a narration-anchored visual element between frames ${boundaries[i]} and ${end} (2D maximum 3 seconds)`]:[]);
}
export function timestampErrors({plan,config,source,alignment,alignmentSha256,phase='plan',assets=[],settings}){
 const errors=[],ids=new Set(),fps=config.fps;
 if(plan.schemaVersion!==1||plan.projectId!==config.id||plan.fps!==fps||plan.durationFrames!==Math.ceil(source.audio.durationSec*fps))errors.push('Timestamp plan identity/duration does not match narration');
 for(const [key,value] of Object.entries({audioSha256:source.audio.sha256,textSha256:source.text.sha256,approvalDigest:source.approvalDigest,alignmentSha256}))if(plan.source?.[key]!==value)errors.push(`Stale timestamp source: ${key}`);
 if(!Array.isArray(plan.scenes)||!plan.scenes.length||!Array.isArray(plan.events))return [...errors,'Scenes and timed events required'];
 let end=0,wordEnd=0;
 for(const scene of plan.scenes){
  const label=`scene/${scene.id}`;
  if(!/^[a-z][a-z0-9-]*$/.test(scene.id)||ids.has(scene.id))errors.push(`${label}: invalid/duplicate ID`);ids.add(scene.id);
  if(!Number.isInteger(scene.fromFrame)||!Number.isInteger(scene.toFrame)||scene.fromFrame!==end||scene.toFrame<=scene.fromFrame||scene.toFrame>plan.durationFrames)errors.push(`${label}: scenes must cover audio continuously in whole frames`);
  end=scene.toFrame;
  try{if(anchorFrame(scene.startAnchor,plan,alignment)!==scene.fromFrame||anchorFrame(scene.endAnchor,plan,alignment)!==scene.toFrame)errors.push(`${label}: scene boundaries drifted from measured narration anchors`)}catch(e){errors.push(`${label}: ${e.message}`)}
  if(badDescription(scene.description))errors.push(`${label}: describe what is visible, how it moves and its connection to the spoken passage`);
  const n=scene.narration;
  if(!n||n.fromWord!==wordEnd||!Number.isInteger(n.toWord)||(n.silence?n.toWord!==n.fromWord:n.toWord<=n.fromWord)||n.toWord>alignment.words.length)errors.push(`${label}: narration word coverage gap/overlap`);
  else if(n.silence){const before=alignment.words[n.fromWord-1],after=alignment.words[n.toWord];if(n.text||scene.fromFrame<(before?Math.round(before.end*fps):0)||scene.toFrame>(after?Math.round(after.start*fps):plan.durationFrames))errors.push(`${label}: silent shot is outside a measured narration pause`);}
  else{
   const words=alignment.words.slice(n.fromWord,n.toWord);if(canonicalText(n.text)!==canonicalText(words.map(w=>w.text).join(' ')))errors.push(`${label}: narration excerpt differs from aligned text`);
   if(words.some(w=>!Number.isFinite(w.start)||!Number.isFinite(w.end)||Math.round(w.start*fps)<scene.fromFrame-1||Math.round(w.end*fps)>scene.toFrame+1))errors.push(`${label}: spoken words fall outside their scene`);
  }
  wordEnd=n?.toWord;
  const visual=scene.visual;
  if(visual&&['id','startSec','durationSec','lettering','cameraWindow','actionWindow','timedGraphics','annotations','timelineControlled'].some(k=>k in visual))errors.push(`${label}: visual render properties cannot override the master scene ID or timing`);
  if(!visual||!['unresolved','archive','map','low-poly','graphic'].includes(visual.kind))errors.push(`${label}: declare a visual type/search brief`);
  if(phase==='production'){
   if(visual?.kind==='unresolved')errors.push(`${label}: visual asset/scenario is unresolved`);
   if(visual?.kind==='archive'&&!assets.some(a=>a.id===visual.assetId))errors.push(`${label}: resolved archive asset required`);
   if(visual?.kind==='graphic'&&visual.graphicTemplate!=='timeline')errors.push(`${label}: use timeline graphic elements for fully timed diagrams`);
   if(visual?.kind==='low-poly'&&(scene.toFrame-scene.fromFrame)/fps>10)errors.push(`${label}: 3D fallback maximum 10 seconds; split this spoken passage`);
  }
 }
 if(v7(settings)){
  errors.push(...cinematicErrors({plan,assets,settings}));
  errors.push(...soundErrors({soundPlan:plan.soundPlan,plan,assets,settings,config:{...config,audio:{...config.audio,narrationPath:source.audio.path}}}));
  for(const s of plan.scenes)if(!s.sceneRef?.slotId||!s.sceneRef?.driveId||!s.sceneRef?.fileName||!s.sceneRef?.number)errors.push(`${s.id}: numbered Drive scene reference required`);
 }
 if(end!==plan.durationFrames||wordEnd!==alignment.words.length)errors.push('Timestamp scenes must cover the full audio and narration text');
 const eventIds=new Set();
 for(const e of plan.events){
  const label=`event/${e.id}`,scene=plan.scenes.find(s=>s.id===e.sceneId);
  if(!/^[a-z][a-z0-9-]*$/.test(e.id)||eventIds.has(e.id))errors.push(`${label}: invalid/duplicate ID`);eventIds.add(e.id);
  if(!['text','camera','sfx','overlay','transition','graphic-element','map-marker','map-route','visual-action','screen-effect','embedded-visual','atmosphere','annotation'].includes(e.kind))errors.push(`${label}: unsupported timed event`);
  if(!Number.isInteger(e.fromFrame)||!Number.isInteger(e.toFrame)||e.fromFrame<0||e.toFrame<=e.fromFrame||e.toFrame>plan.durationFrames)errors.push(`${label}: event outside audio/frame boundaries`);
  if(e.kind!=='transition'&&(!scene||e.fromFrame<scene.fromFrame||e.toFrame>scene.toFrame))errors.push(`${label}: event outside parent scene`);
  if(badDescription(e.description))errors.push(`${label}: concrete event description required`);
  try{if(anchorFrame(e.startAnchor,plan,alignment)!==e.fromFrame||anchorFrame(e.endAnchor,plan,alignment)!==e.toFrame)errors.push(`${label}: event is not synchronized to its narration anchor`)}catch(x){errors.push(`${label}: ${x.message}`)}
  if(e.kind==='text'&&e.payload?.role&&!TEXT_ROLES.includes(e.payload.role))errors.push(`${label}: unsupported typography role`);
  if(e.kind==='text'&&(config.textOverlay!==true||settings?.lettering?.enabled===false))errors.push(`${label}: text is disabled in the approved configuration`);
  if(e.kind==='sfx'&&settings?.soundEffects?.enabled===false)errors.push(`${label}: sound effects are disabled`);
  if(e.kind==='sfx'&&e.payload?.visualEventId){
   const stroke=plan.events.find(x=>x.id===e.payload.visualEventId&&x.kind==='annotation');
   if(stroke&&(stroke.sceneId!==e.sceneId||stroke.fromFrame!==e.fromFrame||stroke.fromFrame+stroke.payload?.drawFrames!==e.toFrame)){
    errors.push(`${label}: drawing foley must share the stroke interval`);
   }
  }
  if(e.kind==='overlay'&&settings?.overlays?.enabled===false)errors.push(`${label}: overlays are disabled`);
  if(e.kind==='atmosphere'){if(!atmosphereEnabled(config,settings))errors.push(`${label}: atmosphere disabled`);if(scene)errors.push(...atmosphereErrors({...e.payload,fromFrame:e.fromFrame-scene.fromFrame,toFrame:e.toFrame-scene.fromFrame},scene.toFrame-scene.fromFrame).map(x=>`${label}: ${x}`));}
  if(e.kind==='annotation'){
   const payload=e.payload??{};
   if(!scene||scene.perspective==='human-pov'||e.startAnchor?.type!=='word'||payload.sound)errors.push(`${label}: anchor the stroke to a measured word in an explanatory shot, and declare foley as an sfx event`);
   if(payload.drawFrames+payload.holdFrames+payload.fadeFrames!==e.toFrame-e.fromFrame)errors.push(`${label}: annotation duration differs from its event interval`);
   if(scene){
    const targetVisibleFrame=Number.isInteger(payload.targetVisibleFrame)?payload.targetVisibleFrame-scene.fromFrame:undefined;
    const relative={...payload,fromFrame:e.fromFrame-scene.fromFrame,targetVisibleFrame};
    const asset=assets.find(a=>a.id===scene.visual?.assetId);
    const issues=[...annotationErrors(relative,scene.toFrame-scene.fromFrame),...photoAnnotationErrors(payload,scene.visual?.kind,asset)];
    errors.push(...issues.map(message=>`${label}: ${message}`));
   }
  }
  if(e.kind==='screen-effect'){if(settings?.screenEffects?.enabled!==true)errors.push(`${label}: screen effects disabled`);errors.push(...cinematicCueErrors(e.payload).map(x=>`${label}: ${x}`));}
  if(e.kind==='embedded-visual'){
   const asset=assets.find(a=>a.id===scene?.visual?.assetId),embedded=asset?.embeddedEvents?.find(x=>x.id===e.payload?.assetEventId);
   if(scene?.visual?.kind!=='archive'||!embedded||e.payload?.sourceSha256!==asset?.sha256||e.fromFrame!==scene.fromFrame+embedded.fromFrame||e.toFrame!==scene.fromFrame+embedded.toFrame)errors.push(`${label}: embedded visual timing must match the exact prepared clip and its source event manifest`);
   if(asset?.historicalAtlas&&embedded?.narrationCue&&scene){
    try{
     const expected=atlasWordAnchor(scene,embedded,alignment);
     const received=e.startAnchor;
     if(received?.type!==expected.type||received?.index!==expected.index||received?.edge!==expected.edge||
        (received?.offsetFrames??0)!==expected.offsetFrames)
      errors.push(`${label}: preserve the exact atlas layer narration anchor`);
    }catch(error){errors.push(`${label}: ${error.message}`);}
   }
  }
  if(e.kind==='camera'&&settings?.camera?.enabled===false)errors.push(`${label}: camera motion is disabled`);
  if(e.kind==='camera'&&phase==='production'&&scene?.visual?.kind==='archive'&&settings?.broll?.enabled===false)errors.push(`${label}: B-roll movement is disabled for archive media`);
  if(e.kind==='camera'&&scene?.visual?.kind==='archive'&&insetStill(scene,assets.find(a=>a.id===scene.visual.assetId),config))errors.push(`${label}: keep the inset still fixed`);
  if(e.kind==='visual-action'&&(scene?.visual?.kind!=='low-poly'||scene.visual.modelAssetId))errors.push(`${label}: visual-action needs a supported procedural 3D scene`);
  if(e.kind==='text'&&(!e.payload?.text?.trim()||e.toFrame-e.fromFrame<Math.ceil(Math.max(config.fps*.6,e.payload.text.length/22*config.fps))))errors.push(`${label}: text missing or too brief to read`);
  if(['sfx','overlay'].includes(e.kind)&&phase==='production'&&!assets.some(a=>a.id===e.payload?.assetId&&a.type===(e.kind==='sfx'?'audio':'overlay')))errors.push(`${label}: approved effect asset missing`);
  if(['map-marker','map-route'].includes(e.kind)&&scene?.visual?.map?.renderMode!=='globe-3d')errors.push(`${label}: narrated marker/route timing requires the dynamic 3D globe, not a baked 2D plate`);
  if(e.kind==='map-marker'&&(!Number.isInteger(e.payload?.markerIndex)||!scene?.visual?.map?.points?.[e.payload.markerIndex]))errors.push(`${label}: map marker index missing`);
  if(e.kind==='graphic-element'&&(!['line','rect','circle','progress-bar','path'].includes(e.payload?.shape)))errors.push(`${label}: graphic element needs an explicit supported primitive`);
  if(e.kind==='graphic-element'&&e.payload?.shape==='path'&&(typeof e.payload.path!=='string'||!/^M[\d\s,.+\-MLCQZmlcqz]+$/.test(e.payload.path)||e.payload.path.length>15000))errors.push(`${label}: graphic path requires bounded SVG path coordinates`);
  if(e.kind==='transition'&&!['fade-through','fade-in','fade-out'].includes(e.payload?.style))errors.push(`${label}: transition style required`);
 }
 for(const scene of plan.scenes){
  if(scene.visual?.kind==='map'&&scene.visual.map?.showRoute&&!plan.events.some(e=>e.sceneId===scene.id&&e.kind==='map-route'))errors.push(`${scene.id}: declare an explicit map-route event`);
  if(scene.visual?.kind==='low-poly'&&!scene.visual.modelAssetId&&(scene.visual.intensityStart??0)!==(scene.visual.intensityEnd??1)&&!plan.events.some(e=>e.sceneId===scene.id&&e.kind==='visual-action'))errors.push(`${scene.id}: declare the procedural visual-action timing`);
 }
 for(const scene of plan.scenes){
  const events=plan.events.filter(e=>e.sceneId===scene.id);
  const atlasAsset=assets.find(a=>a.id===scene.visual?.assetId&&a.historicalAtlas);
  if(atlasAsset&&settings?.mapPolicy?.historicalAtlas){
   errors.push(...atlasClipErrors(atlasAsset).map(issue=>`${scene.id}: ${issue}`));
   if(atlasAsset.historicalAtlas.technicalFixture&&config.productionProfile!=='technical-test')
    errors.push(`${scene.id}: synthetic atlas clips are technical fixtures`);
   if(atlasAsset.historicalAtlas.fps!==fps||scene.visual.trimStartSec>0)
    errors.push(`${scene.id}: atlas plate must match the narration FPS and begin at its first prepared frame`);
   for(const item of atlasAsset.embeddedEvents??[]){
    if(events.filter(e=>e.kind==='embedded-visual'&&e.payload?.assetEventId===item.id).length!==1)
     errors.push(`${scene.id}: keep exactly one timestamp for atlas cue ${item.id}`);
   }
  }
  if(settings?.stationaryMapStrokes&&scene.visual?.kind==='map'){
   const camera=events.find(e=>e.kind==='camera');
   if(camera)for(const event of events){
    if((event.kind==='annotation'||event.kind==='map-route'||(settings.mapPolicy?.reviewMarkers&&event.kind==='map-marker'))&&event.fromFrame<camera.toFrame){
     errors.push(`event/${event.id}: start the geographic stroke at or after frame ${camera.toFrame} and keep the map fixed through the cut`);
    }
   }
  }
  if(phase==='production'&&settings?.progressiveGraphics)errors.push(...graphicCadenceErrors(scene,events,fps));
  for(const kind of ['camera','map-route','visual-action'])if(events.filter(e=>e.kind===kind).length>1)errors.push(`${scene.id}: use one ${kind} window per shot or split the shot`);
  const atmospheres=events.filter(e=>e.kind==='atmosphere').sort((a,b)=>a.fromFrame-b.fromFrame);for(let i=1;i<atmospheres.length;i++)if(atmospheres[i].fromFrame<atmospheres[i-1].toFrame)errors.push(`${scene.id}: atmosphere windows cannot overlap`);
  const markers=events.filter(e=>e.kind==='map-marker').map(e=>e.payload?.markerIndex);if(new Set(markers).size!==markers.length)errors.push(`${scene.id}: use one visibility window per map marker or split the shot`);
 }
 return errors;
}
export function compileTimestampPlan({plan,config,settings,source}){
 const scenes=plan.scenes.map(s=>{
  const events=plan.events.filter(e=>e.sceneId===s.id),seconds=f=>f/config.fps;
  const base={...s.visual,id:s.id,sceneRef:s.sceneRef,perspective:s.perspective,narrationText:s.narration.text,description:s.description,evolution:s.evolution,startSec:seconds(s.fromFrame),durationSec:seconds(s.toFrame-s.fromFrame),headline:'',detail:'',kind:s.visual.kind,lookAt:s.visual.lookAt||[0,0,0],cameraStart:s.visual.cameraStart||[20,16,23],cameraEnd:s.visual.cameraEnd||[18,15,21],intensityStart:s.visual.intensityStart??0,intensityEnd:s.visual.intensityEnd??1,timelineControlled:true};
  const camera=events.find(e=>e.kind==='camera');
  base.cameraEnabled=Boolean(camera&&settings.camera.enabled);if(camera){if(camera.payload.motion)base.motion=camera.payload.motion;base.cameraWindow=[seconds(camera.fromFrame-s.fromFrame),seconds(camera.toFrame-s.fromFrame)];base.cameraPreset=camera.payload.preset;}
  const action=events.find(e=>e.kind==='visual-action');if(action)base.actionWindow=[seconds(action.fromFrame-s.fromFrame),seconds(action.toFrame-s.fromFrame)];
  base.lettering=events.filter(e=>e.kind==='text').map(e=>({...e.payload,startSec:seconds(e.fromFrame-s.fromFrame),durationSec:seconds(e.toFrame-e.fromFrame)}));
  base.atmosphereCues=events.filter(e=>e.kind==='atmosphere').map(e=>({...e.payload,fromFrame:e.fromFrame-s.fromFrame,toFrame:e.toFrame-s.fromFrame}));
  base.screenEffects=events.filter(e=>e.kind==='screen-effect').map(e=>({...e.payload,fromFrame:e.fromFrame-s.fromFrame,toFrame:e.toFrame-s.fromFrame}));
  const annotations=events.filter(e=>e.kind==='annotation');
  if(annotations.length)base.annotations=annotations.map(e=>({...e.payload,id:e.id,fromFrame:e.fromFrame-s.fromFrame,
    targetVisibleFrame:e.payload.targetVisibleFrame-s.fromFrame}));
  base.timedGraphics=events.filter(e=>e.kind==='graphic-element').map(e=>({...e.payload,id:e.id,fromFrame:e.fromFrame-s.fromFrame,toFrame:e.toFrame-s.fromFrame}));
  if(base.map){base.map=structuredClone(base.map);for(const point of base.map.points||[]){point.revealSec=0;point.hideSec=base.durationSec;}for(const e of events.filter(x=>x.kind==='map-marker')){const p=base.map.points[e.payload.markerIndex];p.revealSec=seconds(e.fromFrame-s.fromFrame);p.hideSec=seconds(e.toFrame-s.fromFrame);}const route=events.find(e=>e.kind==='map-route');if(route)base.map.routeReveal=[(route.fromFrame-s.fromFrame)/Math.max(1,s.toFrame-s.fromFrame-1),(route.toFrame-s.fromFrame-1)/Math.max(1,s.toFrame-s.fromFrame-1)];}
  return base;
 });
 const effects=kind=>plan.events.filter(e=>e.kind===kind&&(kind!=='sfx'||
   cameraEffectAllowed(e.payload,plan.events,settings)||!cameraEffect({assets:[],events:plan.events,cue:e.payload})
 )).map(e=>({...e.payload,startSec:e.fromFrame/config.fps,durationSec:(e.toFrame-e.fromFrame)/config.fps}));
 const transitions=plan.events.filter(e=>e.kind==='transition').map(e=>({...e.payload,id:e.id,fromFrame:e.fromFrame,toFrame:e.toFrame}));
 const storyboard={scenes,visualEvents:v7(settings)?plan.events:undefined,soundEffects:v7(settings)?[]:effects('sfx'),soundPlan:plan.soundPlan,overlays:effects('overlay'),transitions};
 const runtimeConfig={...config,durationSec:plan.durationFrames/config.fps,durationFrames:plan.durationFrames,audio:{...config.audio,narrationPath:source.audio.path}};
 return {config:runtimeConfig,storyboard};
}
export function timingReport(plan,alignment,errors=[],review=null){
 const tc=f=>{const seconds=f/plan.fps;return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toFixed(3).padStart(6,'0')}`};
 const lines=[`# Timestamps — ${plan.projectId}`,'',`Áudio: ${(plan.durationFrames/plan.fps).toFixed(3)} s · ${plan.fps} fps · ${plan.durationFrames} quadros. Este JSON é a fonte de construção visual; o storyboard é derivado.`,'',`Alinhamento: ${alignment.method}; idioma detectado: ${alignment.language}. Nenhum tempo foi distribuído por tamanho de texto.`, '', '| Início | Fim | Tipo | ID | Narração / descrição |','|---|---|---|---|---|'];
 const effectDescriptions=new Map(plan.events.filter(e=>e.kind==='sfx').map(e=>[e.id,e.description]));
 const rows=[...plan.scenes.map(s=>({kind:`cena/${s.visual.kind}`,id:s.id,fromFrame:s.fromFrame,toFrame:s.toFrame,description:`${s.sceneRef?`CENA ${s.sceneRef.number} · ${s.sceneRef.slotId} · ${s.sceneRef.fileName} · ${s.perspective}. `:''}FALA: ${s.narration.text} VISUAL: ${s.renderedDescription||s.description}`})),...plan.events,...(plan.soundPlan?.cues||[]).map(c=>({...c,kind:'audio/'+c.layer,description:effectDescriptions.get(c.id)||c.reason}))].sort((a,b)=>a.fromFrame-b.fromFrame);
 for(const e of rows)lines.push(`| ${tc(e.fromFrame)} | ${tc(e.toFrame)} | ${e.kind} | ${e.id} | ${e.description.replaceAll('|','/').replaceAll('\n',' ')} |`);
 lines.push('','## Revisão',...(errors.length?errors.map(e=>`- PENDENTE: ${e}`):[review?.status==='reviewed'?`Revisão técnica registrada: fase ${review.phase}, por ${review.reviewedBy}, em ${review.reviewedAt}. Notas por cena e alertas estão em timestamps-review.json. Isto não é aprovação editorial de um novo episódio.`:'Verificações estruturais aprovadas; registrar revisão editorial de sincronia e descrições antes da produção.']));return lines.join('\n')+'\n';
}
export function editorialReviewErrors(plan,alignment,notes){
 const errors=[];
 if(!notes?.reviewedBy?.trim()||typeof notes.notes!=='string'||notes.notes.length<40||!['audioTimingCompared','descriptionsChecked','pacingChecked','sourceIntegrityChecked'].every(k=>notes.checks?.[k]===true))errors.push('Explicit editorial review of audio timing, descriptions, pacing and source integrity required');
 const warnings=alignment.quality.warnings||[];if(warnings.some(w=>!notes?.checkedWarnings?.some(n=>n.id===w.id&&typeof n.note==='string'&&n.note.length>=30)))errors.push('Review every flagged low-confidence or silent word interval explicitly');
 if(!Array.isArray(notes?.sceneNotes)||plan.scenes.some(s=>!notes.sceneNotes.some(n=>n.sceneId===s.id&&typeof n.note==='string'&&n.note.length>=20)))errors.push('Review must contain a concrete note for every scene');
 const lexical=(alignment.quality.normalizations||[]).filter(n=>n.type==='reviewed-lexical-alias');
 if(lexical.some(n=>!notes?.normalizationNotes?.some(r=>r.expected===n.expected&&r.recognized===n.recognized&&typeof r.note==='string'&&r.note.length>=30)))errors.push('Explicitly review each lexical alias; numeric equivalence never authorizes changing a spoken word');
 return errors;
}
export function reviewTimestampPlan({root,id,phase,notes}){
 const {source,alignment,alignmentSha256}=verifyAlignment(root,id),config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8')),planFile=safeProjectFile(root,id,'timestamps.json'),plan=JSON.parse(readFileSync(planFile,'utf8'));
 const mediaFile=safeProjectFile(root,id,'media.json'),assets=existsSync(mediaFile)?JSON.parse(readFileSync(mediaFile,'utf8')).assets:[];
 const errors=timestampErrors({plan,config,source,alignment,alignmentSha256,phase,assets,settings:settingsFor(root,id)});
 if(v7(settingsFor(root,id))){const lib=assertSceneLibrary(root,id,{ready:true});if(plan.sceneLibraryDigest!==readySceneDigest(lib))errors.push('Numbered scene bindings changed; rebuild and review timestamps');}
 if(alignment.quality.requiresReview)errors.push('Audio/text mismatch or uncertain alignment remains unresolved');
 errors.push(...editorialReviewErrors(plan,alignment,notes));
 const report={schemaVersion:1,status:errors.length?'needs-revision':'reviewed',phase,reviewedAt:new Date().toISOString(),reviewedBy:notes?.reviewedBy,notes,source:plan.source,planSha256:digestFile(planFile),errors};
 writeFileSync(safeProjectFile(root,id,'timestamps-review.json'),JSON.stringify(report,null,2)+'\n');writeFileSync(safeProjectFile(root,id,'timestamps.md'),timingReport(plan,alignment,errors,report));return report;
}
export function assertTimestampReview(root,id,phase='production'){
 const {source,alignment,alignmentSha256}=verifyAlignment(root,id),file=safeProjectFile(root,id,'timestamps.json'),plan=JSON.parse(readFileSync(file,'utf8')),review=JSON.parse(readFileSync(safeProjectFile(root,id,'timestamps-review.json'),'utf8'));
 if(review.status!=='reviewed'||phase==='production'&&review.phase!=='production'||review.planSha256!==digestFile(file)||digestObject(review.source)!==digestObject(plan.source))throw new Error('Timestamp synchronization review missing, stale or not ready for production');
 const config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8')),mediaFile=safeProjectFile(root,id,'media.json'),assets=existsSync(mediaFile)?JSON.parse(readFileSync(mediaFile,'utf8')).assets:[];
 if(v7(settingsFor(root,id))&&plan.sceneLibraryDigest!==readySceneDigest(assertSceneLibrary(root,id,{ready:true})))throw new Error('Scene library changed after timestamp review');
 const errors=[...timestampErrors({plan,config,source,alignment,alignmentSha256,phase,assets,settings:settingsFor(root,id)}),...editorialReviewErrors(plan,alignment,review.notes)];if(alignment.quality.requiresReview)errors.push('Unresolved audio/text alignment');if(errors.length)throw new Error(errors.join('; '));return {plan,source,alignment};
}
