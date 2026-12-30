import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {approvalDigest,assertApproved,settingsFor} from './workflow-core.mjs';
import {safeProjectFile,digestFile,digestObject,verifyAlignment,assertNarrationApproved} from './narration-core.mjs';
import {CinematicDirector} from './CinematicDirector.mjs';
import {effectiveQuality} from './media-quality.mjs';
import {coversContinuousVideo,mediaPath,probe,rightsErrors} from './media-core.mjs';
export const v7=settings=>settings?.workflowVersion===7;
const json=p=>JSON.parse(readFileSync(p,'utf8'));
export function makeScenePlan(root,id){
 const config=json(safeProjectFile(root,id,'video.json')),settings=settingsFor(root,id);assertApproved(root,id,config,'pré-produção de cenas');
 if(config.durationMode==='narration')assertNarrationApproved(root,id,config);
 const script=json(safeProjectFile(root,id,'script.json')),alignment=config.durationMode==='narration'?verifyAlignment(root,id).alignment:null;
 const plan=new CinematicDirector().plan({config,script,alignment,settings});plan.approvalDigest=config.productionProfile==='technical-test'?'technical-test':approvalDigest(root,id);plan.alignmentSha256=alignment?digestFile(safeProjectFile(root,id,'narration-alignment.json')):null;
 const file=safeProjectFile(root,id,'scene-plan.json');if(existsSync(file))throw new Error('Scene plan exists; retain stable scene numbers and revise explicitly');
 writeFileSync(file,JSON.stringify(plan,null,2)+'\n');writeFileSync(safeProjectFile(root,id,'scene-plan.md'),sceneSheet(plan));return plan;
}
export function readScenePlan(root,id){
 const plan=json(safeProjectFile(root,id,'scene-plan.json')),config=json(safeProjectFile(root,id,'video.json'));assertApproved(root,id,config,'scene library');
 if(config.durationMode==='narration')assertNarrationApproved(root,id,config);
 if(plan.projectId!==id||plan.approvalDigest!==(config.productionProfile==='technical-test'?'technical-test':approvalDigest(root,id)))throw new Error('Scene plan is stale relative to approved script/settings');
 if(config.durationMode==='narration'&&plan.alignmentSha256!==digestFile(safeProjectFile(root,id,'narration-alignment.json')))throw new Error('Scene plan uses another speech alignment');
 for(const s of plan.slots)if(s.requirementsHash!==digestObject(s.brief))throw new Error(`${s.id}: brief changed; revise its requirements hash and resolve/review the scene again`);
 return plan;
}
export function sceneSheet(plan){
 const interval=s=>plan.fps?`${(s.fromFrame/plan.fps).toFixed(2)}–${(s.toFrame/plan.fps).toFixed(2)} s`:`quadros ${s.fromFrame}–${s.toFrame}`;
 return `# Cenas — ${plan.projectId}\n\nLista de colaboração antes dos timestamps. Envie os arquivos com estes nomes às pastas SceneVideos/SceneImages. Arquivos encontrados são candidatos, sujeitos à revisão de contexto, direitos e qualidade.\n\n| Cena | Slot | Tipo | Intervalo previsto | Perspectiva | Arquivo | Descrição |\n|---|---|---|---|---|---|---|\n`+plan.slots.map(s=>`| ${s.id} | ${s.slotId} | ${s.brief.sourceKind||s.mediaType} | ${interval(s)} | ${s.perspective} | ${s.fileName} | ${s.brief.description.replaceAll('|','/')} |`).join('\n')+'\n';
}
export function validateCatalog(catalog,settings){
 if(catalog.complete!==true||!Number.isFinite(Date.parse(catalog.checkedAt))||!Array.isArray(catalog.files))throw new Error('Complete dated connector listing required, including every page');
 for(const [kind,key] of [['video','videosFolderId'],['image','imagesFolderId']])if(catalog.folders?.[kind]?.id!==settings.sceneLibrary[key])throw new Error('Catalog folder differs from configured Drive scene folder');
 for(const f of catalog.files){const folder=Object.values(catalog.folders).find(d=>d.id===f.folderId);if(!f.id||!f.name||!folder||!f.mimeType||!(f.url||'').startsWith('https://drive.google.com/'))throw new Error('Each scene catalog item needs observed ID, name, MIME, folder and URL');}
}
export function sceneCandidates(slot,catalog){
 const prefix=`${slot.projectId}__${slot.slotId}__v`.toLowerCase();
 return catalog.files.filter(f=>f.name.toLowerCase().startsWith(prefix)&&f.folderId===catalog.folders[slot.mediaType].id);
}
export function generationDecision(slot,catalog,settings,now=Date.now()){
 validateCatalog(catalog,settings);
 if(now-Date.parse(catalog.checkedAt)>settings.sceneLibrary.lookupMaxAgeMinutes*60000||Date.parse(catalog.checkedAt)>now+60000)throw new Error('Refresh the Drive lookup immediately before generation or upload');
 const candidates=sceneCandidates(slot,catalog),decisions=slot.lookup?.decisions||[];
 if(candidates.length){
  const allRejected=candidates.every(f=>decisions.some(d=>d.driveId===f.id&&d.decision==='reject'&&d.requirementsHash===slot.requirementsHash&&d.reason?.length>=30));
  if(!allRejected)return {action:candidates.length===1?'reuse-candidate':'resolve-duplicates',candidates};
 }
 if(slot.productionOwner==='user')return {action:'await-user-upload',candidates};
 return {action:'create-missing',candidates};
}
export function requireCreationLookup(root,id,slotId){
 const plan=readScenePlan(root,id),slot=plan.slots.find(s=>s.slotId===slotId),settings=settingsFor(root,id);if(!slot)throw new Error('Numbered scene slot required');
 const catalog=json(safeProjectFile(root,id,'drive-scenes.json')),decision=generationDecision(slot,catalog,settings);
 if(decision.action!=='create-missing')throw new Error(`Scene cannot be generated before its existing-file/user reservation is resolved: ${decision.action}`);
 return {slot,decision};
}
export function readySceneDigest(plan){return digestObject(plan.slots.map(s=>({id:s.id,slotId:s.slotId,requirementsHash:s.requirementsHash,selected:s.selected,renderPlan:s.renderPlan,evolution:s.evolution})));}
export function assertSceneLibrary(root,id,{ready=false,fresh=false}={}){
 const settings=settingsFor(root,id),plan=readScenePlan(root,id),catalog=json(safeProjectFile(root,id,'drive-scenes.json'));validateCatalog(catalog,settings);
 if(!Array.isArray(plan.slots)||!plan.slots.length)throw new Error('Numbered scene plan is empty');
 if(fresh)generationDecision(plan.slots[0],catalog,settings);
 if(!ready)return plan;
 const config=json(safeProjectFile(root,id,'video.json')),assets=json(safeProjectFile(root,id,'media.json')).assets||[];
 for(const s of plan.slots){
  const selected=s.selected,asset=assets.find(a=>a.id===selected?.assetId),f=catalog.files.find(f=>f.id===selected?.driveId);
  if(s.status!=='ready'||!asset||!f||selected.requirementsHash!==s.requirementsHash||selected.sha256!==asset.sha256||selected.driveUrl!==f.url)throw new Error(`${s.id}/${s.slotId}: reviewed local asset and uploaded/existing Drive scene required before timestamps`);
  if(f.folderId!==catalog.folders[s.mediaType].id||f.name!==s.fileName)throw new Error(`${s.id}: wrong scene folder or filename`);
  if(s.mediaType==='video'&&asset.type!=='video'||s.mediaType==='image'&&asset.type!=='image')throw new Error(`${s.id}: media type differs from numbered slot`);
  if(rightsErrors(asset).length||!existsSync(mediaPath(root,asset.path))||digestFile(mediaPath(root,asset.path))!==asset.sha256)throw new Error(`${s.id}: valid licensed local scene bytes required`);
  const quality=effectiveQuality({asset,config,scene:s.renderPlan,settings});if(quality.errors.length)throw new Error(`${s.id}: ${quality.errors.join('; ')}`);
  if(!Array.isArray(asset.contentFingerprint)||!asset.contentFingerprint.length)throw new Error(`${s.id}: run scene quality sampling and retain visual fingerprints`);
  if(settings.cinematicDirector.humanStyle==='photorealistic'&&s.perspective==='human-pov'&&(asset.qualityReview.visualStyle!=='photorealistic'||asset.qualityReview.identifiablePeople!==false))throw new Error(`${s.id}: actual human imagery must be photorealistic and anonymous, never low-poly`);
  if(asset.qualityReview.perspective!==s.perspective)throw new Error(`${s.id}: review the actual visual perspective, not just its caption`);
  const clipDuration=(s.toFrame-s.fromFrame)/config.fps;
  if(s.brief.continuousShot){
   if(asset.type!=='video'||!coversContinuousVideo(probe(mediaPath(root,asset.path)),s.renderPlan?.trimStartSec??0,clipDuration))
    throw new Error(`${s.id}: the video track after trim must cover the full continuous shot`);
  }else if(s.mediaType==='video'&&asset.probe.durationSec+1/config.fps<clipDuration)throw new Error(`${s.id}: scene clip is shorter than the measured speech interval`);
 }
 return plan;
}
export function preparedTimestampScenes(library,alignment,config){
 return library.slots.map(s=>({id:s.id.toLowerCase(),fromFrame:s.fromFrame,toFrame:s.toFrame,startAnchor:s.fromFrame===0?{type:'audio-start'}:{type:'word',index:s.fromWord,edge:'start'},endAnchor:s.toWord===alignment.words.length?{type:'audio-end'}:{type:'word',index:s.toWord,edge:'start'},narration:{fromWord:s.fromWord,toWord:s.toWord,text:alignment.words.slice(s.fromWord,s.toWord).map(w=>w.text).join(' ')},description:s.brief.description,perspective:s.perspective,evolution:s.evolution,audioIntent:s.audioIntent,sceneRef:{...(s.brief.sourceKind?{sourceKind:s.brief.sourceKind}:{}),...(s.brief.continuousShot?{continuousShot:true}:{}),number:s.number,slotId:s.slotId,mediaType:s.mediaType,fileName:s.fileName,driveId:s.selected.driveId,driveUrl:s.selected.driveUrl,requirementsHash:s.requirementsHash},visual:{...s.renderPlan,kind:'archive',assetId:s.selected.assetId,fit:s.renderPlan?.fit||'contain'}}));
}
