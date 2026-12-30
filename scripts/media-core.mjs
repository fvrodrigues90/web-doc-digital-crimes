import {existsSync,readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,sep,join} from 'node:path';
import {createHash} from 'node:crypto';
import {mapPlateErrors} from './map-core.mjs';
import {effectProviderErrors,verifyEffectItemEvidence} from './effects-core.mjs';
import {spawnSync} from 'node:child_process';
export const permittedLicenses=['Public-Domain','CC0-1.0'];
export function mediaPath(root,path) {
 if(typeof path!=='string'||!path||path.includes('\\')) throw new Error('Invalid media path');
 const base=resolve(root,'public'), file=resolve(base,path);
 if(!file.startsWith(base+sep)) throw new Error('Media path traversal blocked');
 if(existsSync(file)&&!realpathSync(file).startsWith(realpathSync(base)+sep)) throw new Error('Media symlink outside public blocked');
 return file;
}
export const sha256=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
export function probe(file) {
 const r=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,avg_frame_rate,duration:format=duration','-of','json',file],{encoding:'utf8'});
 if(r.status!==0) throw new Error(`ffprobe: ${r.stderr||r.error?.message}`);
 const data=JSON.parse(r.stdout),s=data.streams?.find(s=>s.codec_type==='video');
 if(!s) throw new Error('No visual stream in media');
 const videoDurationSec=Number(s.duration);
 return {width:s.width,height:s.height,durationSec:Number(data.format?.duration)||null,
  ...(Number.isFinite(videoDurationSec)&&videoDurationSec>0?{videoDurationSec}:{})};
}
export function coversContinuousVideo(probe,offset,duration){
 return Number.isFinite(offset)&&offset>=0&&Number.isFinite(probe?.videoDurationSec)&&
  offset+duration<=probe.videoDurationSec+.001;
}
export function inspectAsset(a,file) {
 if(a.type==='audio') {
  const r=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=sample_rate,channels:format=duration','-of','json',file],{encoding:'utf8'});
  if(r.status!==0)throw new Error('Invalid audio file');const d=JSON.parse(r.stdout),stream=d.streams?.[0];
  if(!stream||!Number.isFinite(Number(d.format?.duration))||Number(d.format.duration)<=0)throw new Error('Audio stream/duration missing');
  return {format:'audio',sampleRate:Number(stream.sample_rate),channels:stream.channels,durationSec:Number(d.format.duration)};
 }
 if(a.type==='model') {
  const b=readFileSync(file);
  if(b.length<20||b.toString('utf8',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw new Error('Use a complete GLB v2');
  const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)).trim());
  if([...(doc.buffers||[]),...(doc.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw new Error('GLB must embed dependencies; external image/buffer URLs are not adopted');
  return {format:'glb',meshes:doc.meshes?.length||0};
 }
 if(a.type==='environment') {
  if(!file.toLowerCase().endsWith('.hdr')&&!a.downloadUrl?.toLowerCase().includes('.hdr'))throw new Error('HDR environment required by the RGBE loader');
  if(!readFileSync(file).subarray(0,30).toString().includes('RADIANCE'))throw new Error('Invalid Radiance HDR');return {format:'hdr'};
 }
 return probe(file);
}
import {motionErrors} from '../src/directors/action-motion.mjs';
export function rightsErrors(a) {
 const errors=[];
 const providerEffect=['pixabay','mixkit'].includes(a.provider);
 if(providerEffect)errors.push(...effectProviderErrors(a));
 const originalSfx=a.sourceType==='original'&&a.provider==='original'&&a.license==='Project-Original'&&a.type==='audio'&&['sound-effect','ambience','music'].includes(a.mediaKind)&&a.sourcePage?.startsWith('project://')&&a.downloadUrl?.startsWith('project://');
 const originalScene=a.sourceType==='original'&&a.provider==='original-scene'&&a.license==='Project-Original'&&['video','image'].includes(a.type)&&a.mediaKind==='simulation'&&a.contextType==='illustration'&&a.sourcePage?.startsWith('project://');
 const footage=a.type==='video'&&a.mediaKind==='footage';
 const sourceHost=(url,domain)=>{try{const host=new URL(url).hostname;return host===domain||host.endsWith('.'+domain);}catch{return false;}};
 const commonsLicense=/^CC-BY(-SA)?-(2.0|2.5|3.0|4.0)$/.exec(a.license||'');
 const ccVideo=footage && a.provider==='commons' && sourceHost(a.sourcePage,'commons.wikimedia.org') && commonsLicense &&
   a.licenseUrl===`https://creativecommons.org/licenses/by${commonsLicense[1]?'-sa':''}/${commonsLicense[2]}/` &&
   a.attribution?.trim() && (!commonsLicense[1] || a.shareAlikePlan?.trim()?.length>=30);
 const coverr=footage && a.provider==='coverr' && a.license==='Coverr-License' && sourceHost(a.sourcePage,'coverr.co') &&
   a.licenseUrl==='https://coverr.co/license' && a.assetRef && a.attribution?.trim() && a.productionAuthorization?.trim()?.length>=30;
 const pexels=footage && a.provider==='pexels' && a.license==='Pexels-License' && sourceHost(a.sourcePage,'pexels.com') &&
   new URL(a.sourcePage).pathname.startsWith('/video/') && a.licenseUrl==='https://www.pexels.com/license/' &&
   a.attribution?.trim() && a.redistribution==='incorporated-only';
 const sketchModel=a.provider==='sketchfab' && a.type==='model' && sourceHost(a.sourcePage,'sketchfab.com') &&
   (/^CC-BY-(2\.0|2\.5|3\.0|4\.0)$/.test(a.license)&&a.licenseUrl==='https://creativecommons.org/licenses/by/'+a.license.slice(6)+'/' || a.license==='CC0-1.0'&&a.licenseUrl==='https://creativecommons.org/publicdomain/zero/1.0/') && a.creator?.trim() && a.attribution?.trim();
 if(a.provider==='sketchfab'&&!sketchModel)errors.push('Sketchfab requires a verified CC0 or CC BY model with attribution');
 if(!sketchModel&&!ccVideo&&!coverr&&!pexels&&!providerEffect&&!originalSfx&&!originalScene&&!(a.sourceType==='user-provided'&&a.license==='User-Provided'&&a.rightsDeclaration?.commercialUse===true&&a.rightsDeclaration?.statement?.length>=40)&&!(a.sourceType==='generated'&&a.license==='Provider-Terms'&&a.mediaKind==='simulation'&&a.contextType==='illustration'&&['Google Flow','OpenAI image generation'].includes(a.generator))&&!permittedLicenses.includes(a.license)) errors.push('license must be supported and documented for this provider and asset');
 if(a.reviewed!==true||a.commercialUse!==true) errors.push('license/context must be reviewed for commercial use');
 for(const key of ['title','creator','sourcePage','downloadUrl','licenseEvidence','licenseEvidenceUrl','context','recordedDate','location','reviewedAt','reviewedBy']) if(typeof a[key]!=='string'||!a[key].trim()) errors.push(`${key} is required`);
 if(!['footage','photo','simulation','sound-effect','ambience','music','editing-overlay'].includes(a.mediaKind)) errors.push('mediaKind must be footage, photo or simulation');
 if(!['image','video','model','texture','environment','audio','overlay'].includes(a.type)) errors.push('Unsupported asset type');
 if(a.type==='image'&&a.mediaKind==='footage') errors.push('photo cannot be labelled footage');
 if(!['exact-event','aftermath','illustration'].includes(a.contextType)) errors.push('contextType must be exact-event, aftermath or illustration');
 return errors;
}
export function validateMedia(root,assets) {
 if(!Array.isArray(assets)) return ['media.json assets must be an array'];
 const errors=[],ids=new Set();
 for(const a of assets) {
  if(!a||typeof a!=='object') {errors.push('Invalid media entry');continue;}
  const label=`media ${a.id}`;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id)||ids.has(a.id)) errors.push(`${label}: invalid/duplicate id`);
  ids.add(a.id); errors.push(...rightsErrors(a).map(e=>`${label}: ${e}`));
  try {
   verifyEffectItemEvidence(root,a);
   const file=mediaPath(root,a.path);
   if(!existsSync(file)) throw new Error('media not downloaded');
   if(!a.sha256||sha256(file)!==a.sha256) throw new Error('media checksum mismatch');
   if(!a.evidencePath||!existsSync(mediaPath(root,a.evidencePath))) throw new Error('saved license evidence missing');
   if(a.certificatePath&&!existsSync(mediaPath(root,a.certificatePath)))throw new Error('License certificate missing');
   const actual=inspectAsset(a,file);
   if(!a.probe||(actual.format&&actual.format!==a.probe.format)||(!actual.format&&!a.probe.width)||actual.width!==a.probe.width||actual.height!==a.probe.height||(['video','audio','overlay'].includes(a.type)&&Math.abs((actual.durationSec||0)-(a.probe.durationSec||0))>.01)) throw new Error('media probe metadata mismatch');
  } catch(e) {errors.push(`${label}: ${e.message}`);}
 }
 return errors;
}
export function validateSceneMedia({root,sc,config,assets,label,allowStaleMapPlates=false,allowLegacyMapPlates=false,requireVerifiedPoints=false}) {
 const errors=[];
 if(!['archive','low-poly','graphic','map'].includes(sc.kind)) errors.push(`${label}: kind must be archive, low-poly, graphic or map`);
 if(sc.documentary!==undefined) {
  const modes={opening:'map',magnitude:'map',subduction:'low-poly',displacement:'graphic',waves:'graphic',archive:'archive',coast:'low-poly',regional:'map',impact:'graphic',warning:'graphic',closing:'map'};
  if(modes[sc.documentary]!==sc.kind) errors.push(`${label}: documentary mode is unknown or incompatible with scene kind`);
 }
 if(sc.kind==='low-poly') {
  if(config.productionProfile!=='technical-test') {
   const q=sc.archiveSearch;
   if(!q||!q.query?.trim()||!Number.isFinite(Date.parse(q.checkedAt))||!['not-found','unsuitable'].includes(q.outcome)||!q.notes?.trim()) errors.push(`${label}: archiveSearch with query, checkedAt, outcome and notes required before fallback`);
  }
  if(sc.durationSec>10) errors.push(`${label}: low-poly maximum is 10 seconds`);
  if(!sc.fallbackReason||sc.fallbackReason.length<20) errors.push(`${label}: document fallbackReason`);
  if(sc.simulation&&!['flood','earthquake'].includes(sc.simulation)) errors.push(`${label}: unsupported low-poly simulation`);
  if(!sc.modelAssetId&&!sc.modelInstances?.length&&!sc.simulation&&
    (config.simulation==='subduction'||config.simulation==='documentary'&&!sc.documentary)) errors.push(`${label}: select a supported 3D simulation or stage a model; no automatic earthquake substitution`);
 }
 if(sc.kind==='graphic'&&sc.graphicTemplate!=='timeline'&&config.simulation!=='subduction') errors.push(`${label}: graphic requires subduction module`);
 if(sc.cameraPreset&&!['impact','cinematic','elastic','snappy'].includes(sc.cameraPreset))errors.push(`${label}: unknown cameraPreset`);
 if(sc.cameraMode&&!['dolly','orbit'].includes(sc.cameraMode))errors.push(`${label}: unknown cameraMode`);
 if(sc.orbitDegrees!==undefined&&(!Number.isFinite(sc.orbitDegrees)||Math.abs(sc.orbitDegrees)>45))errors.push(`${label}: orbit must be -45..45 degrees`);
 if(sc.kind==='map') {
  const m=sc.map,coord=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&Math.abs(v[0])<=180&&Math.abs(v[1])<=80;
  if(m?.renderMode!==undefined&&!['flat','globe-3d'].includes(m.renderMode))errors.push(`${label}: unsupported map renderMode`);
  if(!m||!Array.isArray(m.route)||m.route.length<2||!m.route.every(coord)||JSON.stringify(m.route[0])===JSON.stringify(m.route[1]))errors.push(`${label}: map route requires at least two different valid lon/lat coordinates`);
  if(m?.renderMode!=='globe-3d'&&Array.isArray(m?.route)&&m.route.length>2)errors.push(`${label}: flat MapLibre routes support two endpoints; use globe-3d for multiple waypoints`);
  if(m?.showRoute!==undefined&&typeof m.showRoute!=='boolean')errors.push(`${label}: showRoute must be boolean`);
  if(m?.points!==undefined&&(!Array.isArray(m.points)||m.points.some(p=>!coord(p?.coordinate)||typeof p?.label!=='string'||!p.label.trim()||(p.epicenter!==undefined&&typeof p.epicenter!=='boolean'))))errors.push(`${label}: map points need valid coordinates, labels and optional boolean epicenter`);
  for(const k of ['start','end'])if(!coord(m?.[k]?.center)||!Number.isFinite(m?.[k]?.zoom)||m[k].zoom<0||m[k].zoom>8)errors.push(`${label}: invalid map camera ${k}`);
  if(m?.renderMode==='globe-3d') {
   for(const key of ['start','end']){
    const c=m.camera3d?.[key];
    if(!c||!Array.isArray(c.position)||c.position.length!==3||!coord(c.position.slice(0,2))||!Number.isFinite(c.position[2])||c.position[2]<100||c.position[2]>100000||!coord(c.target)||c.roll!==undefined&&(!Number.isFinite(c.roll)||Math.abs(c.roll)>45))errors.push(`${label}: globe camera needs lon/lat/altitudeKm, target and optional roll`);
   }
   if(m.platePath)errors.push(`${label}: a 3D globe cannot use a frozen 2D plate`);
  }
  if(m?.routeReveal&&(!Array.isArray(m.routeReveal)||m.routeReveal.length!==2||m.routeReveal[0]<0||m.routeReveal[1]>1||m.routeReveal[0]>=m.routeReveal[1]))errors.push(`${label}: routeReveal must be an increasing pair within 0..1`);
  if(root){
   if(!allowStaleMapPlates)errors.push(...mapPlateErrors(root,sc,config,{allowLegacy:allowLegacyMapPlates}).map(e=>`${label}: ${e}`));
   const catalog=JSON.parse(readFileSync(join(root,'config/map-locations.json'),'utf8')).places;
   for(const p of m?.points||[]){
    if(requireVerifiedPoints&&!p.locationId){let verifiedSource=false;try{verifiedSource=new URL(p.coordinateSource).protocol==='https:'}catch{}if(!verifiedSource)errors.push(`${label}: each new map point needs a verified locationId or coordinateSource`);}
    if(p.locationId){const known=catalog.find(k=>k.id===p.locationId);if(!known||!Array.isArray(p.coordinate)||p.coordinate.some((v,i)=>Math.abs(v-known.coordinate[i])>.001))errors.push(`${label}: named map point differs from verified location ${p.locationId}`);}
    if(p.revealSec!==undefined&&(!Number.isFinite(p.revealSec)||p.revealSec<0||p.revealSec>=sc.durationSec))errors.push(`${label}: marker reveal outside shot`);
   }
  }
  if(sc.cameraPreset==='elastic')errors.push(`${label}: use impact, cinematic or snappy for fixed map plates; elastic is for lettering/objects`);
 }
 if(sc.lettering!==undefined) {
  if(!Array.isArray(sc.lettering))errors.push(`${label}: lettering must be an array`);
  else for(const cue of sc.lettering)if(!cue||typeof cue.text!=='string'||!cue.text.trim()||!Number.isFinite(cue.startSec)||!Number.isFinite(cue.durationSec)||cue.startSec<0||cue.durationSec<=0||cue.startSec+cue.durationSec>sc.durationSec+1e-7||['x','y'].some(k=>cue[k]!==undefined&&(!Number.isFinite(cue[k])||cue[k]<0||cue[k]>90)))errors.push(`${label}: lettering cue outside the scene or invalid`);
 }
 for(const [key,type] of [['modelAssetId','model'],['textureAssetId','texture'],['environmentAssetId','environment']])if(sc[key]&&!assets.some(a=>a.id===sc[key]&&a.type===type))errors.push(`${label}: missing approved ${type} asset`);
 for(const m of sc.modelInstances||[])if(!m.id||!assets.some(a=>a.id===m.assetId&&a.type==='model')||!Array.isArray(m.position)||m.position.length!==3||!m.position.every(Number.isFinite))errors.push(`${label}: invalid staged model instance`);
 errors.push(...motionErrors(sc,config.fps).map(e=>label+': '+e));
 if(sc.modelCameraPath!==undefined||sc.modelDetailMarkers!==undefined){
  const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
  const frames=Math.round(sc.durationSec*config.fps);
  const models=sc.modelInstances?.map(m=>m.id)??(sc.modelAssetId?['main']:[]);
  if(sc.kind!=='low-poly'||sc.documentary||sc.asteroidMode||!models.length)errors.push(`${label}: model camera paths and markers require a staged model scene`);
  const path=sc.modelCameraPath;
  if(path!==undefined&&(!Array.isArray(path)||path.length<2||path[0]?.frame!==0||path.some((key,i)=>
   !Number.isInteger(key?.frame)||key.frame<0||key.frame>=frames||(i>0&&key.frame<=path[i-1]?.frame)||
   !vector(key.position,3)||!vector(key.target,3)||key.position.every((v,j)=>v===key.target[j]))))
   errors.push(`${label}: modelCameraPath needs ordered, unique scene frames starting at zero, with distinct position and target`);
  const markers=sc.modelDetailMarkers;
  if(markers!==undefined&&(!Array.isArray(markers)||new Set(markers.map(m=>m?.id)).size!==markers.length||markers.some(m=>
   typeof m?.id!=='string'||!m.id.trim()||typeof m.label!=='string'||!m.label.trim()||!vector(m.point,3)||!vector(m.offset,2)||
   (m.modelId!==undefined&&!models.includes(m.modelId))||!Number.isInteger(m.fromFrame)||!Number.isInteger(m.toFrame)||
   m.fromFrame<0||m.fromFrame>=m.toFrame||m.toFrame>frames)))
   errors.push(`${label}: modelDetailMarkers need unique IDs, labels, valid anchors and an exclusive scene frame range`);
 }
 if(sc.modelScale!==undefined&&(!Number.isFinite(sc.modelScale)||sc.modelScale<=0||sc.modelScale>100))errors.push(`${label}: invalid model scale`);
 if(sc.modelPosition!==undefined&&(!Array.isArray(sc.modelPosition)||sc.modelPosition.length!==3||!sc.modelPosition.every(Number.isFinite)))errors.push(`${label}: invalid model position`);
 if(sc.kind==='archive') {
  const a=Array.isArray(assets)&&assets.find(a=>a.id===sc.assetId);
  if(!a) errors.push(`${label}: unknown assetId`);
  else {
   if(!['image','video'].includes(a.type))errors.push(`${label}: archive scenes need an image or video`);
   const offset=sc.trimStartSec??0;
   if(!Number.isFinite(offset)||offset<0||!Number.isInteger(offset*config.fps)) errors.push(`${label}: trimStartSec must be nonnegative and frame aligned`);
   if(sc.sceneRef?.continuousShot){
    let actual=a.probe;
    if(root&&a.type==='video'){
     try{actual=probe(mediaPath(root,a.path));}
     catch{actual=null;}
    }
    if(a.type!=='video'||!coversContinuousVideo(actual,offset,sc.durationSec)) errors.push(`${label}: the video track after trim must cover the full continuous shot`);
   }else if(a.type==='video'&&(!a.probe?.durationSec||offset+sc.durationSec>a.probe.durationSec+1/config.fps)) errors.push(`${label}: archive trim exceeds source duration`);
   if(sc.fit&&!['contain','cover'].includes(sc.fit)) errors.push(`${label}: fit must be contain or cover`);
  }
 }
 return errors;
}
export function writeCredits({output,id,config,storyboard,assets}) {
 const effects=[...(storyboard.soundEffects||[]),...(storyboard.overlays||[]),...(storyboard.soundPlan?.cues||[])];
 const used=assets.filter(a=>storyboard.scenes.some(s=>[s.assetId,s.modelAssetId,s.textureAssetId,s.environmentAssetId,...(s.modelInstances||[]).map(m=>m.assetId)].includes(a.id))||effects.some(c=>c.assetId===a.id));
 const lines=[`# ${config.title}`,'','Créditos e contexto para a descrição do YouTube. Sem informação fixa queimada no vídeo.',''];
 for(const a of used) lines.push(`- ${a.title} — ${a.creator}`,`  Fonte: ${a.sourcePage}`,`  Licença: ${a.license} — ${a.licenseEvidenceUrl}`,`  Registro: ${a.recordedDate}; ${a.location}. ${a.context}`,`  Alterações: recortes e composição editorial conforme cues do storyboard; áudio de clipes/overlays silenciado, efeitos sonoros controlados separadamente. SHA-256: ${a.sha256}`,'');
 for(const a of used.filter(a=>a.attribution)) {
  lines.push(a.attribution,...[a.licenseUrl,a.shareAlikePlan].filter(Boolean),'');
 }
 for(const a of used.filter(a=>a.historicalAtlas)){
  const map=a.historicalAtlas;
  lines.push(`## Mapa de ${map.period}`,`Base: ${map.terrainSource} · ${map.physicalSource}`,
    ...[map.historicalSource].filter(Boolean),'');
  if(map.surfaceCover)lines.push(`Cobertura contemporânea (${map.surfaceCover.period}): ${map.surfaceCover.credit} · ${map.surfaceCover.source}`,'');
  for(const l of map.layers)if(l.source)lines.push(`- ${l.label} · ${l.period??map.period} · ${l.status??'contexto'} · ${l.source}`);
  for(const [file,item] of Object.entries(map.renderAssets??{}))
   lines.push(`- ${file.split('/').at(-1)} · ${item.credit} · ${item.license} · ${item.source} · ${item.licenseUrl??''} · cor e escala adaptadas ao mapa`);
  lines.push('');
 }
 if(config.typography?.enabled||storyboard.scenes.some(s=>s.typography?.enabled||assets.find(a=>a.id===s.assetId)?.presentationBaked))lines.push('Tipografia: Barlow Condensed, Newsreader, Source Sans 3 e IBM Plex Mono — Google Fonts via Fontsource, SIL Open Font License 1.1. Arquivos e licenças em public/fonts; https://fonts.google.com/ e https://fontsource.org/.','');
 if(effects.length)lines.push('Efeitos sonoros e overlays são adições editoriais, não registros históricos originais. Originais stock não são redistribuídos no pacote.');
 if(storyboard.scenes.some(s=>s.kind==='low-poly'||s.kind==='graphic')) lines.push('Cenas 3D e gráficos são ilustrações, sem escala física; não são filmagens do acontecimento nem previsões.');
 writeFileSync(join(output,`${id}-credits.md`),lines.join('\n')+'\n');
 writeFileSync(join(output,`${id}-provenance.json`),JSON.stringify({config,scenes:storyboard.scenes,assets:used},null,2)+'\n');
}
