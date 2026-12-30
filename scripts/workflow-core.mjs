import {TypographyDirector} from '../src/directors/TypographyDirector.mjs';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export function settingsFor(root,id) {
 const local=join(root,'projects',id,'production-settings.json');
 const s=JSON.parse(readFileSync(existsSync(local)?local:join(root,'config/production-settings.json'),'utf8'));
 const errors=validateSettings(s);if(errors.length)throw new Error(errors.join('; '));return s;
}
export function approvalDigest(root,id) {
 const dir=join(root,'projects',id);const hash=createHash('sha256');
 for(const file of ['prompt.md','video.json','script.json']) {
  const path=join(dir,file);if(!existsSync(path))throw new Error(`Roteiro pendente: falta ${file}. Gere e apresente o roteiro antes da produção.`);
  hash.update(file+'\0'+readFileSync(path,'utf8')+'\0');
 }
 hash.update(JSON.stringify(settingsFor(root,id)));return hash.digest('hex');
}
export function scriptErrors(root,id) {
 const dir=join(root,'projects',id),s=JSON.parse(readFileSync(join(dir,'script.json'),'utf8')),config=JSON.parse(readFileSync(join(dir,'video.json'),'utf8'));
 const errors=[];let end=0;
 const sameTime=(left,right)=>Number.isFinite(left)&&Number.isFinite(right)&&Math.abs(left-right)<1e-9;
 if(!s.title||!s.summary||!Array.isArray(s.beats)||!s.beats.length)return ['Roteiro incompleto: title, summary e beats obrigatórios'];
 for(const beat of s.beats) {
  if(!sameTime(beat.startSec,end)||!Number.isFinite(beat.durationSec)||beat.durationSec<3||!beat.visual?.trim()||typeof beat.screenText!=='string'||typeof beat.narration!=='string')errors.push('Bloco de roteiro incompleto ou com lacuna');
  if(beat.continuousShot!==undefined&&(typeof beat.continuousShot!=='boolean'||beat.continuousShot&&
    (!['panoramic','scientific'].includes(beat.perspective)||beat.sceneMediaType==='image')))
    errors.push('Plano contínuo exige perspectiva panorâmica ou científica declarada e vídeo preparado');
  end=beat.startSec+beat.durationSec;
 }
 if(!sameTime(end,config.durationSec))errors.push(`Roteiro deve cobrir ${config.durationSec}s`);
 if(JSON.stringify(s).includes('[PREENCHER]'))errors.push('Roteiro ainda contém campos de rascunho');
 return errors;
}
export function assertApproved(root,id,config,action='produção') {
 // Existing technical fixtures are not real episodes. They never imply a user-approved script.
 if(config.productionProfile==='technical-test')return;
 const digest=approvalDigest(root,id),path=join(root,'projects',id,'approval.json');
 const errors=scriptErrors(root,id);if(errors.length)throw new Error(errors.join('; '));
 if(!existsSync(path))throw new Error(`Roteiro aguardando aprovação do usuário; ${action} bloqueada.`);
 const a=JSON.parse(readFileSync(path,'utf8'));
 if(a.digest!==digest||a.status!=='approved'||a.approvedBy!=='user'||!a.userMessage?.trim())throw new Error(`A aprovação não corresponde ao roteiro, prompt e configurações atuais; ${action} bloqueada.`);
}
export function recordApproval(root,id,userMessage,{includeNarration=false}={}) {
 const errors=scriptErrors(root,id);if(errors.length)throw new Error(errors.join('; '));
 if(!userMessage?.trim())throw new Error('A mensagem explícita do usuário é obrigatória');
 const a={approvals:{script:true,narration:includeNarration},...(includeNarration?{narrationApprovedAt:new Date().toISOString(),narrationUserMessage:userMessage}:{}),status:'approved',approvedBy:'user',userMessage,digest:approvalDigest(root,id),approvedAt:new Date().toISOString()};
 writeFileSync(join(root,'projects',id,'approval.json'),JSON.stringify(a,null,2)+'\n');return a;
}
function narrationFileName(value, extension) {
 return typeof value==='string'&&value===value.trim()&&!/[\\/:*?"<>|\p{Cc}]/u.test(value)
  &&value.length>extension.length&&value.toLowerCase().endsWith(extension);
}
export function validateSettings(s) {
 const errors=[],presets=['impact','cinematic','elastic','snappy'];
 if(s?.progressiveGraphics!==undefined&&typeof s.progressiveGraphics!=='boolean')errors.push('Invalid 2D progression configuration');
 if(s?.stationaryMapStrokes!==undefined&&typeof s.stationaryMapStrokes!=='boolean')errors.push('Invalid stationary map strokes configuration');
 for(const key of ['camera','broll']) {
  const m=s?.[key];
  if(!m||typeof m.enabled!=='boolean'||!presets.includes(m.preset)) {errors.push(`Invalid ${key} configuration`);continue;}
  for(const k of ['scaleStart','scaleEnd']) if(!Number.isFinite(m[k])||m[k]<1||m[k]>1.5)errors.push(`${key}.${k}: use 1..1.5`);
  for(const k of ['panStart','panEnd'])if(!Array.isArray(m[k])||m[k].length!==2||m[k].some(v=>!Number.isFinite(v)||Math.abs(v)>5))errors.push(`${key}.${k}: use two percentages in -5..5`);
  for(const k of ['rotateStart','rotateEnd'])if(!Number.isFinite(m[k])||Math.abs(m[k])>5)errors.push(`${key}.${k}: use -5..5 degrees`);
 }
 if(!s?.lettering||typeof s.lettering.enabled!=='boolean'||!presets.includes(s.lettering.preset)||!/^#[0-9a-f]{6}$/i.test(s.lettering.color)||!Number.isFinite(s.lettering.fontSize)||s.lettering.fontSize<24||s.lettering.fontSize>180)errors.push('Invalid lettering configuration');
 if(s.cinematicDirector?.visualPriority && JSON.stringify(s.cinematicDirector.visualPriority)!==JSON.stringify(['video','animation','image']))errors.push('Visual priority must be video, animation, image');
 if(s.typography){if(typeof s.typography.enabled!=='boolean')errors.push('Typography enabled must be boolean');for(const k of ['safeMarginX','safeMarginY'])if(s.typography[k]!==undefined&&(!Number.isFinite(s.typography[k])||s.typography[k]<.03||s.typography[k]>.18))errors.push('Typography safe margins must be .03.. .18');try{for(const role of Object.keys(s.typography.roles||{}))new TypographyDirector().select({role,text:'Example',config:{typography:s.typography}});for(const [role,size] of Object.entries(s.typography.sizes||{}))new TypographyDirector().select({role,text:'Example',config:{typography:{sizes:{[role]:size}}}});}catch(e){errors.push(e.message);}}
 if(s.atmosphere&&(typeof s.atmosphere.enabled!=='boolean'||!Number.isFinite(s.atmosphere.intensity)||s.atmosphere.intensity<0||s.atmosphere.intensity>.35||!['balanced','high'].includes(s.atmosphere.quality)))errors.push('Atmosphere needs intensity 0..0.35 and balanced/high quality');
 if(s.screenEffects&&(typeof s.screenEffects.enabled!=='boolean'||!Number.isFinite(s.screenEffects.maxIntensity)||s.screenEffects.maxIntensity<0||s.screenEffects.maxIntensity>.6))errors.push('Screen effects intensity must stay in 0..0.6');
 if(s?.soundtrack){
  const t=s.soundtrack,d=s.soundDirector;
  if(d?.continuousScore&&(d.gainMode!=='fixed'||d.duckMusicTo!==0||t.loopShortTrack))errors.push('Continuous score requires fixed gain, no ducking and no loop');
  if(!/^[-\w]+$/.test(t.folderId||'') || t.folderName!=='Soundtrack' || typeof t.loopShortTrack!=='boolean')errors.push('Invalid Soundtrack folder or loop setting');
  if(!d?.enabled || !Number.isFinite(d.musicGain) || d.musicGain<0 || d.musicGain>.15 || !(d.duckMusicTo>=0 && d.duckMusicTo<=.35))errors.push('Background music gain must be 0..0.15 and speech ducking 0..0.35');
 }
 if(s?.workflowVersion===7){
  if(!s.sceneLibrary?.enabled||!s.sceneLibrary.videosFolderId||!s.sceneLibrary.imagesFolderId||!Number.isFinite(s.sceneLibrary.lookupMaxAgeMinutes))errors.push('v7 needs Drive scene folders and lookup policy');
  if(!s.cinematicDirector?.enabled||s.cinematicDirector.eyeHeightMeters<1.2||s.cinematicDirector.eyeHeightMeters>2.2||s.cinematicDirector.maxShotSec>10)errors.push('v7 needs a human-scale CinematicDirector');
  if(!s.mediaQuality?.enabled||s.mediaQuality.minimumFullFrameHeight<1080||s.mediaQuality.maxUpscale>1.2||s.mediaQuality.requireVisualReview!==true)errors.push('v7 needs native quality and visual review');
  if(!s.soundDirector?.enabled||['duckAmbienceTo','duckImpactTo','duckMusicTo'].some(k=>!Number.isFinite(s.soundDirector[k])||s.soundDirector[k]<0||s.soundDirector[k]>1))errors.push('v7 needs layered SoundDirector ducking');
 }
 for(const [key,provider] of [['soundEffects','original'],['overlays','mixkit']]) {
  const e=s?.[key];if(!e||typeof e.enabled!=='boolean'||(key==='soundEffects'?!['pixabay','original','mixed'].includes(e.provider):e.provider!==provider))errors.push(`Invalid ${key} settings`);
  else for(const k of ['fadeInSec','fadeOutSec'])if(!Number.isFinite(e[k])||e[k]<0||e[k]>5)errors.push(`Invalid ${key}.${k}`);
 }
 if(!Number.isFinite(s?.soundEffects?.masterVolume)||s.soundEffects.masterVolume<0||s.soundEffects.masterVolume>1)errors.push('SFX masterVolume must be 0..1');
 if(s?.soundEffects?.mapCameraAssetId!==undefined&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.soundEffects.mapCameraAssetId))errors.push('Invalid explicit map camera SFX asset ID');
 if(!Number.isFinite(s?.overlays?.opacity)||s.overlays.opacity<0||s.overlays.opacity>1||!['normal','screen','multiply','overlay','lighten','soft-light'].includes(s.overlays.blendMode))errors.push('Invalid overlay opacity/blend');
 if(s?.mediaSelection&&(typeof s.mediaSelection.footageFirst!=='boolean'||!Number.isInteger(s.mediaSelection.minimumVideoSearches)||s.mediaSelection.minimumVideoSearches<1||s.mediaSelection.minimumVideoSearches>10))errors.push('Invalid footage-first media selection policy');
 if(s?.mapPolicy&&(s.mapPolicy.requireCalibration!==true||!['flat','globe-3d'].includes(s.mapPolicy.preferredMode)||
    s.mapPolicy.historicalAtlas!==undefined&&typeof s.mapPolicy.historicalAtlas!=='boolean'))errors.push('Invalid calibrated map policy');
 if(s?.mapPolicy?.atlasProfiles&&(s.mapPolicy.atlasProfiles.flat!=='topographic-2d'||
    s.mapPolicy.atlasProfiles.relief!=='terrain-3d'))errors.push('Invalid documentary atlas visual profiles');
 if(s?.narrationSync){const n=s.narrationSync;if(typeof n.enabled!=='boolean'||n.source!=='google-drive'||n.folderName!=='Narration'||!n.folderId||!narrationFileName(n.textFileName,'.txt')||!narrationFileName(n.audioFileName,'.mp3')||n.reviewRequired!==true||!Number.isFinite(n.duckSfxTo)||n.duckSfxTo<0||n.duckSfxTo>1)errors.push('Invalid narration synchronization settings');
  for(const name of ['textFileId','audioFileId'])if(n[name]!==undefined&&(typeof n[name]!=='string'||!/^[-\w]+$/.test(n[name])))errors.push(`Invalid narration source ${name}`);
 }
 return errors;
}
