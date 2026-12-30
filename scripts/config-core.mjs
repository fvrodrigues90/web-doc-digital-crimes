import {atmosphereErrors} from '../src/directors/AtmosphereDirector.mjs';
import {annotationErrors,photoAnnotationErrors} from '../src/overlays/drawing-core.mjs';
import {TypographyDirector,TEXT_ROLES} from '../src/directors/TypographyDirector.mjs';
import {v7,readScenePlan} from './scene-library.mjs';
import {CinematicDirector,cinematicErrors} from './CinematicDirector.mjs';
import {effectiveQuality} from './media-quality.mjs';
import {directFixedStills} from './still-direction.mjs';
import {SoundDirector,soundErrors} from './SoundDirector.mjs';
import {narrated,assertNarrationApproved} from './narration-core.mjs';
import {assertTimestampReview,compileTimestampPlan} from './timestamp-core.mjs';
import {readFileSync, existsSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {validateEffectCues} from './effects-core.mjs';
import {settingsFor,validateSettings} from './workflow-core.mjs';
import {videoFallbackErrors} from './media-selection.mjs';
import {validateMedia, validateSceneMedia} from './media-core.mjs';
import {markerErrors} from './map-core.mjs';

export const projectDir = (root, id) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Invalid --project id. Use lowercase letters, digits and hyphens.');
  return join(root, 'projects', id);
};
export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const field = (condition, label, errors) => { if (!condition) errors.push(label); };
export const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const vec = (v) => Array.isArray(v) && v.length === 3 && v.every(isNumber);
export const resolveAsset = (root, relative) => {
  if (typeof relative !== 'string' || !relative || relative.includes('\\')) throw new Error('Audio asset path must be a relative public/ path with forward slashes.');
  const publicDir=resolve(root,'public');
  const absolute=resolve(publicDir,relative);
  if (!absolute.startsWith(publicDir + sep)) throw new Error('Asset path traversal blocked: ' + relative);
  return absolute;
};

export const validate = ({root, projectId, config, storyboard, prompt, assets=[],settings,allowStaleMapPlates=false}) => {
  const errors=[];
  if(settings)errors.push(...validateSettings(settings));
  field(config && typeof config==='object', 'video.json must be an object',errors);
  if (!config || typeof config!=='object') return errors;
  if(settings&&(config.typography||config.atmosphere))errors.push(...validateSettings({...settings,...(config.typography?{typography:{...settings.typography,...config.typography}}:{}),...(config.atmosphere?{atmosphere:{...settings.atmosphere,...config.atmosphere}}:{})}));
  if(config.typography){try{for(const role of TEXT_ROLES)new TypographyDirector().select({role,text:'QA',config});}catch(e){errors.push(e.message);}}
  if(config.atmosphere?.intensity!==undefined&&(!isNumber(config.atmosphere.intensity)||config.atmosphere.intensity<0||config.atmosphere.intensity>.35))errors.push('Invalid configured atmosphere intensity');
  field(config.id===projectId, `video.json id must equal ${projectId}`, errors);
  if(config.durationMode!==undefined&&!['fixed','narration'].includes(config.durationMode))errors.push('durationMode must be fixed or narration');
  field(typeof config.title==='string' && config.title.trim().length>=4, 'title must be at least 4 characters',errors);
  field((config.durationMode==='narration'?isNumber(config.durationSec)&&Math.abs(config.durationSec*config.fps-Math.round(config.durationSec*config.fps))<1e-6:Number.isInteger(config.durationSec)) && config.durationSec>=3 && config.durationSec<=1800, 'durationSec must be integer in 3..1800',errors);
  field([24,30,60].includes(config.fps), 'fps must be 24, 30, or 60',errors);
  field(Number.isInteger(config.width) && config.width>=320 && config.width<=3840 && config.width%2===0, 'width must be an even integer, 320..3840',errors);
  field(Number.isInteger(config.height) && config.height>=320 && config.height<=3840 && config.height%2===0, 'height must be an even integer, 320..3840',errors);
  field(config.aspectRatio==='9:16' ? config.width*16===config.height*9&&config.width>=1080&&config.height>=1920 : config.width*9===config.height*16&&config.width>=1920&&config.height>=1080,'Output must be horizontal 16:9, minimum 1920x1080, or explicit 9:16 minimum 1080x1920',errors);
  field(typeof config.language==='string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(config.language), 'language must be an ISO-like code (en, pt-BR)',errors);
  field(['flood','earthquake','subduction','documentary'].includes(config.simulation), 'simulation must be flood, earthquake, subduction or documentary',errors);
  field(['low-poly','documentary'].includes(config.style), 'style must be low-poly or documentary',errors);
  field(typeof config.textOverlay==='boolean', 'textOverlay must be boolean',errors);
  field(typeof config.disclaimer==='string' && config.disclaimer.length>=10, 'disclaimer must be at least 10 characters',errors);
  field(config.audio && typeof config.audio==='object', 'audio must be an object',errors);
  if (config.audio && typeof config.audio==='object') {
    for (const key of ['narrationPath','musicPath']) {
      const path=config.audio[key];
      if (path!==null && path!==undefined) {
        try {const filename=resolveAsset(root,path); field(existsSync(filename),`audio.${key} not found under public/: ${path}`,errors);} catch (e) {errors.push(String(e.message));}
      }
    }
  }
  field(typeof prompt==='string' && prompt.trim().length>=50,'prompt.md must have at least 50 characters',errors);
  field(storyboard && Array.isArray(storyboard.scenes) && storyboard.scenes.length>0,'storyboard.json must contain scenes',errors);
  if (!storyboard || !Array.isArray(storyboard.scenes)) return errors;
  errors.push(...validateEffectCues({config,storyboard,assets,settings}));
  if(v7(settings))errors.push(...soundErrors({soundPlan:storyboard.soundPlan,plan:{durationFrames:Math.round(config.durationSec*config.fps),events:storyboard.visualEvents||[]},config,assets,settings,root}));
  
  if(v7(settings)){
   const library=readScenePlan(root,projectId);
   for(const s of storyboard.scenes){
    const slot=library.slots.find(x=>x.slotId===s.sceneRef?.slotId);
    if(!slot||s.assetId!==slot.selected?.assetId||s.sceneRef?.driveId!==slot.selected?.driveId||s.sceneRef?.number!==slot.number||
      Math.round(s.startSec*config.fps)!==slot.fromFrame||Math.round(s.durationSec*config.fps)!==slot.toFrame-slot.fromFrame)
     errors.push(`${s.id}: final scene differs from the reviewed numbered source binding`);
    const continuous=slot?.brief.continuousShot===true;
    if(continuous!==(s.sceneRef?.continuousShot===true)||
      continuous&&(s.trimStartSec??0)!==(slot.renderPlan?.trimStartSec??0))
     errors.push(`${s.id}: continuous shot flag and trim must match the reviewed scene slot`);
   }
   errors.push(...cinematicErrors({plan:{fps:config.fps,events:storyboard.visualEvents||[],scenes:storyboard.scenes.map(s=>({...s,visual:s,narration:{text:library.slots.find(x=>x.slotId===s.sceneRef?.slotId)?.brief.narration||''}}))},assets,settings}));
  }
  let end=0;
  const ids=new Set();
  for (const [idx,sc] of storyboard.scenes.entries()) {
    const label=`scene[${idx}](${sc?.id||'unnamed'})`;
    if (!sc || typeof sc!=='object') {errors.push(`${label} must be object`);continue;}
    field(typeof sc.id==='string' && /^[a-z][a-z0-9-]*$/.test(sc.id) && !ids.has(sc.id),`${label}: id invalid/duplicate`,errors);
    ids.add(sc.id);
    if(sc.editorialSurface!==undefined)field(['navy','light'].includes(sc.editorialSurface),`${label}: invalid editorial surface`,errors);
    if(sc.annotations!==undefined){
      field(Array.isArray(sc.annotations),`${label}: annotations must be an array`,errors);
      if(Array.isArray(sc.annotations)){
        field(!sc.annotations.length||sc.perspective!=='human-pov',`${label}: annotations need a separate explanatory shot`,errors);
        const cueIds=new Set();
        for(const cue of sc.annotations){
          const media=assets.find(asset=>asset.id===sc.assetId);
          const drawingErrors=[...annotationErrors(cue,Math.round(sc.durationSec*config.fps)),...photoAnnotationErrors(cue,sc.kind,media)];
          errors.push(...drawingErrors.map(message=>`${label}: ${message}`));
          field(typeof cue?.id==='string' && cue.id.length>0 && !cueIds.has(cue.id),`${label}: invalid/duplicate annotation id`,errors);
          cueIds.add(cue?.id);
          if(cue?.sound){
            try{field(existsSync(resolveAsset(root,cue.sound.path)),`${label}: annotation sound must exist in public/`,errors);}
            catch(e){errors.push(`${label}: ${e.message}`);}
          }
        }
      }
    }
    const atmospheres=[...(sc.atmosphereCues||[])].sort((a,b)=>a.fromFrame-b.fromFrame);for(let i=1;i<atmospheres.length;i++)if(atmospheres[i].fromFrame<atmospheres[i-1].toFrame)errors.push(`${label}: atmosphere windows cannot overlap`);
    for(const cue of sc.atmosphereCues||[])errors.push(...atmosphereErrors(cue,Math.round(sc.durationSec*config.fps)).map(e=>`${label}: ${e}`));
    errors.push(...validateSceneMedia({root,sc,config,assets,label,allowStaleMapPlates,allowLegacyMapPlates:settings?.mapPolicy?.requireCalibration!==true,requireVerifiedPoints:settings?.mapPolicy?.requireCalibration===true}));
    if(sc.kind==='map'&&settings?.mapPolicy?.reviewMarkers)errors.push(...markerErrors(root,sc,config,settings).map(e=>label+' '+e));
    if(settings?.mediaSelection?.footageFirst&&config.productionProfile!=='technical-test'&&sc.kind==='archive'&&assets.find(a=>a.id===sc.assetId)?.type==='image')errors.push(...videoFallbackErrors(root,projectId,sc.videoSearch,{minimumSearches:settings.mediaSelection.minimumVideoSearches}).map(e=>`${label}: ${e}`));
    if(v7(settings)&&sc.kind==='archive'){const asset=assets.find(a=>a.id===sc.assetId);if(asset)errors.push(...effectiveQuality({asset,config,scene:sc,settings}).errors.map(e=>`${label}: ${e}`));}
    if(sc.kind==='map'&&(sc.cameraPreset||settings?.camera?.preset)==='elastic')errors.push(`${label}: elastic map camera is not supported`);
    if(sc.motion&&settings)errors.push(...validateSettings({...settings,camera:sc.motion}).map(e=>`${label}: ${e}`));
    field(isNumber(sc.startSec) && Math.abs(sc.startSec-end)<1e-6,`${label}: gap/overlap, expected startSec=${end}`,errors);
    field(isNumber(sc.durationSec) && sc.durationSec>=(config.durationMode==='narration'?1/config.fps:3),`${label}: durationSec below minimum/frame`,errors);
    field(typeof sc.headline==='string' && (sc.timelineControlled===true||sc.headline.trim().length>0),`${label}: headline required`,errors);
    field(typeof sc.detail==='string',`${label}: detail required (may be empty)`,errors);
    field(isNumber(sc.intensityStart) && isNumber(sc.intensityEnd),`${label}: intensityStart/end must be numbers`,errors);
    const simulation=sc.kind==='low-poly' ? (sc.simulation||config.simulation) : config.simulation;
    if (simulation==='flood') field(isNumber(sc.intensityStart) && isNumber(sc.intensityEnd) && sc.intensityStart>=-2 && sc.intensityStart<=8 && sc.intensityEnd>=-2 && sc.intensityEnd<=8,`${label}: flood water levels must be -2..8 units`,errors);
    if (['earthquake','subduction'].includes(simulation)) field(isNumber(sc.intensityStart) && isNumber(sc.intensityEnd) && sc.intensityStart>=0 && sc.intensityStart<=1.5 && sc.intensityEnd>=0 && sc.intensityEnd<=1.5,`${label}: earthquake visual intensity must be 0..1.5`,errors);
    field(vec(sc.cameraStart) && vec(sc.cameraEnd) && vec(sc.lookAt),`${label}: cameraStart/cameraEnd/lookAt must each be [x,y,z]`,errors);
    if (isNumber(sc.startSec) && isNumber(sc.durationSec)) {
      field(Math.abs(sc.startSec*config.fps-Math.round(sc.startSec*config.fps))<1e-6 && Math.abs(sc.durationSec*config.fps-Math.round(sc.durationSec*config.fps))<1e-6,`${label}: timestamps must align exactly to frames`,errors);
      end=sc.startSec+sc.durationSec;
    }
  }
  field(isNumber(config.durationSec) && Math.abs(end-config.durationSec)<1e-6,`Storyboard must finish at ${config.durationSec}s; currently ${end}s`,errors);
  return errors;
};

export const loadProject = (root, id, {allowStaleMapPlates=false}={}) => {
  const dir=projectDir(root,id);
  for (const file of ['video.json','prompt.md']) {
    if (!existsSync(join(dir,file))) throw new Error(`Project ${id} missing: ${file}`);
  }
  let config=readJson(join(dir,'video.json'));
  const settings=settingsFor(root,id);
  let storyboard,speechIntervals;
  if(narrated(config)){
   if(!settings.narrationSync?.enabled)throw new Error('Narration synchronization is disabled for a narrated project');
   assertNarrationApproved(root,id,config);
   const {plan,source,alignment}=assertTimestampReview(root,id,'production');
   const compiled=compileTimestampPlan({plan,config,source,settings});config=compiled.config;storyboard=compiled.storyboard;
   speechIntervals=alignment.utterances.filter(u=>Number.isFinite(u.start)&&Number.isFinite(u.end)).map(u=>[u.start,u.end]);
  }else storyboard=readJson(join(dir,'storyboard.json')); 
  const prompt=readFileSync(join(dir,'prompt.md'),'utf8');
  const manifestFile=join(dir,'media.json');
  const assets=existsSync(manifestFile)?readJson(manifestFile).assets:[];
  if(!narrated(config))storyboard=directFixedStills({storyboard,settings,config,assets,soundDirector:new SoundDirector()});
  if(!narrated(config) && settings.soundtrack && config.audio.musicPath && !storyboard.soundPlan){
   const plan={durationFrames:Math.round(config.durationSec*config.fps),events:[],scenes:[]};
   storyboard={...storyboard,preserveAuthoredSfx:true,soundPlan:new SoundDirector().draft({plan,config,assets,settings})};
  }
  storyboard=new CinematicDirector().directPresentation({config,prompt,storyboard,settings,assets,requireMaster:narrated(config)});
  const mediaErrors=validateMedia(root,assets);
  const errors=[...mediaErrors,...validate({root,projectId:id,config,storyboard,prompt,assets,settings,allowStaleMapPlates})];
  if (errors.length) throw new Error(`Project validation failed (${id}):\n- ${errors.join('\n- ')}`);
  return {config,storyboard,prompt,assets,settings,speechIntervals};
};
