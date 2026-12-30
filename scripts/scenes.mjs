import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {safeProjectFile} from './narration-core.mjs';
import {digestObject} from './narration-core.mjs';
import {settingsFor} from './workflow-core.mjs';
import {makeScenePlan,readScenePlan,sceneSheet,validateCatalog,generationDecision,sceneCandidates,assertSceneLibrary} from './scene-library.mjs';
import {CinematicDirector} from './CinematicDirector.mjs';
import {videoFallbackErrors} from './media-selection.mjs';
import {inspectQuality} from './media-quality.mjs';
import {imageGenerationPolicy} from './image-generation.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),arg=(n,d)=>{const i=process.argv.indexOf(n);return i<0?d:process.argv[i+1]};
try{
 const id=arg('--project'),mode=arg('--mode','status');
 if(mode==='quality'){console.log(JSON.stringify(inspectQuality(arg('--file'),arg('--output-dir'),arg('--type','video')),null,2));}
 else if(mode==='plan'){const p=makeScenePlan(root,id);console.log(`Prepared ${p.slots.length} numbered scenes. Read projects/${id}/scene-plan.md before timestamps.`);}
 else if(mode==='catalog'){
  const settings=settingsFor(root,id),catalog=JSON.parse(readFileSync(arg('--catalog-file'),'utf8'));validateCatalog(catalog,settings);writeFileSync(safeProjectFile(root,id,'drive-scenes.json'),JSON.stringify(catalog,null,2)+'\n');console.log('Observed Drive catalog recorded; user files are candidates until reviewed.');
 }else if(mode==='request'){
  const p=readScenePlan(root,id),settings=settingsFor(root,id),slot=p.slots.find(s=>s.slotId===arg('--slot'));if(!slot)throw new Error('Unknown scene slot');
  const file=safeProjectFile(root,id,'drive-scenes.json');if(!existsSync(file)){console.log(JSON.stringify({action:'lookup-drive-first',folders:settings.sceneLibrary,slot},null,2));}
  else {
   const d=generationDecision(slot,JSON.parse(readFileSync(file,'utf8')),settings);
   const policy=imageGenerationPolicy(root,id,settings);
   const ready=d.action==='create-missing';
   const image=ready&&slot.brief.sourceKind==='image';
   const prompt=ready&&slot.brief.sourceKind!=='video'?new CinematicDirector().scenePrompt(slot):undefined;
   console.log(JSON.stringify({...d,sourceKind:slot.brief.sourceKind,visualPriority:slot.brief.visualPriority,
    slotId:slot.slotId,fileName:slot.fileName,
    nextStep:ready&&slot.brief.sourceKind==='video'?'search-contextual-footage':undefined,
    imageGenerator:image&&policy.enabled?policy.provider:undefined,
    imagePrompt:image&&policy.enabled?prompt:undefined,
    animationPrompt:ready&&slot.brief.sourceKind==='animation'?prompt:undefined},null,2));
  }
 }else if(mode==='fallback'){
  const plan=readScenePlan(root,id), slot=plan.slots.find(s=>s.slotId===arg('--slot'));
  if(!slot?.brief.visualPriority)throw new Error('Choose a slot with the video-first policy');
  const index=slot.brief.visualPriority.indexOf(slot.brief.sourceKind);
  const next=slot.brief.visualPriority[index+1], reason=arg('--reason')?.trim();
  if(!next||!reason)throw new Error('Record why the current option is unsuitable before advancing to the next source');
  if(next==='image'&&slot.brief.continuousShot)throw new Error('The approved continuous shot needs a full-length video; revise the beat before replacing it with a still');
  const catalog=JSON.parse(readFileSync(safeProjectFile(root,id,'drive-scenes.json'),'utf8'));
  if(slot.status==='ready'||generationDecision(slot,catalog,settingsFor(root,id)).action!=='create-missing')throw new Error('Resolve existing Drive candidates or user reservation first');
  const searchFiles=process.argv.flatMap((arg,i,args)=>arg==='--search-file'?[args[i+1]]:[]);
  if(slot.brief.sourceKind==='video' && searchFiles.length){
   const search={reason,searchFiles};
   const errors=videoFallbackErrors(root,id,search,{minimumSearches:settingsFor(root,id).mediaSelection.minimumVideoSearches});
   if(errors.length)throw new Error(errors.join('; '));
   slot.renderPlan={...slot.renderPlan,videoSearch:search};
  }
  slot.brief.unavailable[slot.brief.sourceKind]=reason;
  slot.brief.sourceKind=next;
  if(next==='image'){
   const serial=Math.max(0,...plan.slots.filter(s=>s.mediaType==='image').map(s=>Number(s.slotId.slice(1))))+1;
   slot.slotId='I'+String(serial).padStart(3,'0');
   slot.mediaType=slot.brief.mediaType='image';
   slot.fileName=id+'__'+slot.slotId+'__v001.png';
  }
  slot.requirementsHash=digestObject(slot.brief);
  writeFileSync(safeProjectFile(root,id,'scene-plan.json'),JSON.stringify(plan,null,2)+'\n');
  writeFileSync(safeProjectFile(root,id,'scene-plan.md'),sceneSheet(plan));
  console.log(slot.id+' → '+next+' ('+slot.fileName+'). Check Drive for this source before preparing it.');
 }else if(mode==='reserve'){
  const p=readScenePlan(root,id),s=p.slots.find(s=>s.slotId===arg('--slot')),owner=arg('--owner');if(!s||!['user','agent','shared'].includes(owner))throw new Error('Choose a numbered slot and owner user, agent or shared');s.productionOwner=owner;writeFileSync(safeProjectFile(root,id,'scene-plan.json'),JSON.stringify(p,null,2)+'\n');writeFileSync(safeProjectFile(root,id,'scene-plan.md'),sceneSheet(p));console.log('Scene ownership reserved: '+s.slotId+' '+owner);
 }else if(mode==='revise'){
  const p=readScenePlan(root,id),s=p.slots.find(s=>s.slotId===arg('--slot'));if(!s)throw new Error('Unknown slot');const reason=arg('--reason');if(!reason||reason.length<30)throw new Error('Explain the scene revision');const match=s.fileName.match(/__v(\d+)\./);if(!match)throw new Error('Versioned filename required');s.fileName=s.fileName.replace('__v'+match[1]+'.','__v'+String(Number(match[1])+1).padStart(3,'0')+'.');s.status='unresolved';delete s.selected;s.revisionReason=reason;writeFileSync(safeProjectFile(root,id,'scene-plan.json'),JSON.stringify(p,null,2)+'\n');writeFileSync(safeProjectFile(root,id,'scene-plan.md'),sceneSheet(p));console.log('Reserved new revision without overwriting earlier user files: '+s.fileName);
 }else if(mode==='bind'){
  const p=readScenePlan(root,id),slot=p.slots.find(s=>s.slotId===arg('--slot')),catalog=JSON.parse(readFileSync(safeProjectFile(root,id,'drive-scenes.json'),'utf8')),assets=JSON.parse(readFileSync(safeProjectFile(root,id,'media.json'),'utf8')).assets;
  const f=catalog.files.find(f=>f.id===arg('--drive-id')),a=assets.find(a=>a.id===arg('--asset-id'));if(!slot||!f||!a||!sceneCandidates(slot,catalog).some(x=>x.id===f.id))throw new Error('Bind an observed numbered Drive file and reviewed local asset');
  generationDecision(slot,catalog,settingsFor(root,id));slot.fileName=f.name;
  slot.selected={driveId:f.id,driveUrl:f.url,assetId:a.id,sha256:a.sha256,requirementsHash:slot.requirementsHash};slot.status='ready';
  writeFileSync(safeProjectFile(root,id,'scene-plan.json'),JSON.stringify(p,null,2)+'\n');writeFileSync(safeProjectFile(root,id,'scene-plan.md'),sceneSheet(p));console.log('Numbered Drive/local scene binding recorded; run status --ready for complete checks.');
 }else if(mode==='status'){const p=assertSceneLibrary(root,id,{ready:process.argv.includes('--ready')});console.log(`${p.slots.length} numbered scenes checked`);}
 else throw new Error('Use plan, catalog, request, quality or status');
}catch(e){console.error(e.message);process.exitCode=1}
