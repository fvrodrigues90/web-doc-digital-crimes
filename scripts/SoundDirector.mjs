import {mediaPath,rightsErrors} from './media-core.mjs';
import {existsSync} from 'node:fs';
import {soundLayers} from '../src/audio/sound-core.mjs';
import {cameraEffect,cameraEffectAllowed} from './prepare-sfx.mjs';
import {isDriveLibraryEffect} from './sound-effects-library.mjs';
export class SoundDirector {
 draft({plan,config,assets,settings}){
  const cues=[];
  if(config.audio.narrationPath)cues.push({id:'narration',layer:'narration',path:config.audio.narrationPath,fromFrame:0,toFrame:plan.durationFrames,gain:1,reason:'Approved original narration, preserved intact.'});
  if(config.audio.musicPath){
   const track=assets.find(a=>a.type==='audio' && a.path===config.audio.musicPath);
   const sourceFrames=Math.floor((track?.probe?.durationSec||0)*config.fps);
   const continuous=settings.soundDirector.continuousScore;
   const loop=Boolean(!continuous && settings.soundtrack?.loopShortTrack && sourceFrames<plan.durationFrames);
   if(continuous && sourceFrames<plan.durationFrames)throw new Error('Select a verified track covering the narration. Missing frames: '+(plan.durationFrames-sourceFrames));
   const toFrame=settings.soundtrack && sourceFrames && !loop?Math.min(sourceFrames,plan.durationFrames):plan.durationFrames;
   cues.push({id:'music',layer:'music',path:config.audio.musicPath,assetId:track?.id,fromFrame:0,toFrame,
    gain:settings.soundDirector.musicGain,reason:continuous?'One fixed music level for the complete narration.':settings.soundDirector.gainMode==='fixed'
     ?'Selected background music at fixed gain with boundary fades.'
     :'Selected background music with fades and speech ducking.',
    loop,fadeInFrames:continuous?0:Math.min(15,Math.floor(toFrame/2)),fadeOutFrames:continuous?0:Math.min(30,Math.floor(toFrame/2))});
  }
  if(settings.soundEffects.enabled)for(const event of plan.events.filter(e=>e.kind==='sfx')){
   const payload=event.payload;
   if(cameraEffect({assets,events:plan.events,cue:payload})&&!cameraEffectAllowed(payload,plan.events,settings))continue;
   const asset=assets.find(a=>a.id===event.payload.assetId),layer=event.payload.layer||'impact';
   cues.push({id:event.id,layer,assetId:asset?.id,fromFrame:event.fromFrame,toFrame:event.toFrame,gain:Math.min(payload.volume??settings.soundDirector.impactGain,.45),visualEventId:payload.visualEventId,reason:event.description,fadeInFrames:payload.fadeInFrames??2,fadeOutFrames:payload.fadeOutFrames??4,
     ...(payload.purpose?{purpose:payload.purpose}:{}),...(payload.trimFrames!==undefined?{trimFrames:payload.trimFrames}:{})});
  }
  if(settings.soundEffects.enabled){
   let bed=null;
   const choose=(tag,layer)=>{
    const matching=assets.filter(a=>a.type==='audio'&&a.mediaKind!=='music'&&!rightsErrors(a).length&&(!a.audioLayers||a.audioLayers.includes(layer))&&[...(a.soundTags||[]),...a.id.split('-')].includes(tag)&&!cameraEffect({assets,cue:{assetId:a.id}})&&!/heavy.?boom|dramatic.?boom|explosion|scream/i.test([a.id,a.title,...(a.soundTags||[])].join(' ')));
    return matching.find(isDriveLibraryEffect)??matching[0];
   };
   for(const scene of plan.scenes||[]){
    const intent=scene.audioIntent;if(!intent?.environment){bed=null;continue;}
    const asset=choose(intent.environment,'ambience');if(!asset)throw new Error(`No licensed local ambience matches the visible environment: ${intent.environment}`);
    const key=asset.id+'|'+(intent.continuityGroup||scene.id);
    if(bed&&bed.key===key&&bed.cue.toFrame===scene.fromFrame){bed.cue.toFrame=scene.toFrame;bed.cue.loop=(scene.toFrame-bed.cue.fromFrame)>asset.probe.durationSec*config.fps;}
    else {const cue={id:`ambience-${cues.length+1}`,layer:'ambience',assetId:asset.id,fromFrame:scene.fromFrame,toFrame:scene.toFrame,gain:settings.soundDirector.ambienceGain,loop:(scene.toFrame-scene.fromFrame)>asset.probe.durationSec*config.fps,fadeInFrames:6,fadeOutFrames:12,reason:`Continuous ${intent.environment} ambience matched to the visible environment and shared only across related cuts.`};cues.push(cue);bed={key,cue};}
   }
  }
  return {schemaVersion:7,cues};
 }
}
export function soundErrors({soundPlan,plan,config,assets,settings,root}){
 if(!settings.soundDirector?.enabled)return [];
 const errors=[],ids=new Set(),cues=soundPlan?.cues;
 if(!Array.isArray(cues))return ['SoundDirector: explicit layered sound plan required'];
 const narration=cues.filter(c=>c.layer==='narration');
 if(config.audio.narrationPath&&(narration.length!==1||narration[0].path!==config.audio.narrationPath||narration[0].fromFrame!==0||narration[0].toFrame!==plan.durationFrames||narration[0].gain!==1))errors.push('SoundDirector: preserve the one approved narration track unchanged');
 if(!config.audio.narrationPath&&narration.length)errors.push('SoundDirector: no unconfigured narration');
 if(config.audio.musicPath && cues.filter(c=>c.layer==='music').length!==1)errors.push('SoundDirector: selected background music must occur once');
 for(const c of cues){
  if(ids.has(c.id)||!c.id)errors.push('SoundDirector: duplicate/missing cue ID');ids.add(c.id);
  if(!soundLayers.includes(c.layer)||![c.fromFrame,c.toFrame].every(Number.isInteger)||c.fromFrame<0||c.toFrame<=c.fromFrame||c.toFrame>plan.durationFrames)errors.push(`${c.id}: invalid sound layer or interval`);
  if(!Number.isFinite(c.gain)||c.gain<0||c.gain>1||!c.reason||c.reason.length<25)errors.push(`${c.id}: intentional sound gain/reason required`);
  if(c.layer==='music'){
   const d=settings.soundDirector;
   if(d.continuousScore&&(d.gainMode!=='fixed'||d.duckMusicTo!==0||c.fromFrame!==0||c.toFrame!==plan.durationFrames||
     !Number.isFinite(d.musicGain)||c.gain<=0||Math.abs(c.gain-d.musicGain)>1e-9||c.loop||c.fadeInFrames||c.fadeOutFrames||c.automation?.length))
    errors.push('Use one continuous music cue at the configured fixed gain throughout narration.');
   if(!config.audio.musicPath||c.path!==config.audio.musicPath)errors.push(`${c.id}: music must be explicitly configured`);
   const asset=assets.find(a=>a.path===c.path&&a.type==='audio');if(!asset||rightsErrors(asset).length)errors.push(`${c.id}: licensed local music metadata required`);
   if(settings.soundtrack && (asset?.mediaKind!=='music'||c.gain>settings.soundDirector.musicGain))errors.push('Use a reviewed music asset at or below the background gain');
   if(c.loop && (!settings.soundtrack?.loopShortTrack || c.assetId!==asset?.id || Math.floor((asset?.probe?.durationSec||0)*config.fps)<3))errors.push('Looping needs a selected source, usable duration and an enabled loop setting');
   if(!c.loop && asset?.probe?.durationSec*config.fps<c.toFrame-c.fromFrame)errors.push(`${c.id}: configured music is shorter than its cue`);
  }
  if(c.layer==='ambience'||c.layer==='impact'){
   if(!settings.soundEffects.enabled)errors.push(`${c.id}: effects/ambience disabled`);
   const a=assets.find(a=>a.id===c.assetId);
   if(!a||a.type!=='audio'||rightsErrors(a).length||root&&!existsSync(mediaPath(root,a.path)))errors.push(`${c.id}: licensed local audio asset required`);
   if(c.layer==='impact'&&(!plan.events.some(e=>e.id===c.visualEventId&&e.kind!=='sfx'&&c.fromFrame>=e.fromFrame&&c.fromFrame<e.toFrame)))errors.push(`${c.id}: cue impact to a visible action, not a random cut`);
   if(c.purpose==='map-camera'&&(!cameraEffectAllowed(c,plan.events,settings)||!plan.events.some(e=>e.id===c.visualEventId&&c.fromFrame>=e.fromFrame&&c.toFrame<=e.toFrame)))errors.push(`${c.id}: map camera sound must fit inside its approved camera movement`);
   if(/heavy.?boom|dramatic.?boom|explosion|scream/i.test([a?.id,a?.title,...(a?.soundTags||[])].join(' ')))errors.push(`${c.id}: avoid heavy dramatic booms and distress effects during human tragedy`);
   if(!c.loop&&a?.probe?.durationSec&&c.toFrame-c.fromFrame+(c.trimFrames||0)>Math.floor(a.probe.durationSec*config.fps)+1)errors.push(`${c.id}: source audio too short; use a reviewed looping ambience bed`);
   if(c.loop&&c.layer!=='ambience')errors.push(`${c.id}: only an ambience continuity bed may loop`);
  }
  if(c.path&&root&&!existsSync(mediaPath(root,c.path)))errors.push(`${c.id}: configured audio file missing`);
  let previous=-1;for(const point of c.automation||[]){if(!Number.isInteger(point.frame)||point.frame<=previous||point.frame<c.fromFrame||point.frame>c.toFrame||!Number.isFinite(point.gain)||point.gain<0||point.gain>1)errors.push(`${c.id}: invalid gain automation`);previous=point.frame;}
 }
 for(const t of [...new Set(cues.flatMap(c=>[c.fromFrame,c.toFrame]))])if(cues.filter(c=>c.layer!=='narration'&&t>=c.fromFrame&&t<c.toFrame).reduce((x,c)=>x+c.gain,0)>.65)errors.push('SoundDirector: reduce simultaneous non-narration gain');
 return [...new Set(errors)];
}
