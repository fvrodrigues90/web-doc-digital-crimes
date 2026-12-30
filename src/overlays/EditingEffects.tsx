import React from 'react';
import {AbsoluteFill,OffthreadVideo,Sequence,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {useConditionedEffects} from '../audio/ConditionedEffects';
import type {EffectCue,MediaAsset,ProductionSettings,Storyboard} from '../types';
function envelope(frame:number,fps:number,duration:number,fadeIn:number,fadeOut:number) {
 const seconds=frame/fps;
 return Math.max(0,Math.min(1,fadeIn>0?seconds/fadeIn:1,fadeOut>0?(duration-seconds)/fadeOut:1));
}
const Overlay:React.FC<{cue:EffectCue;asset:MediaAsset;settings:ProductionSettings['overlays']}>=({cue,asset,settings})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const opacity=(cue.opacity??settings.opacity)*envelope(frame,fps,cue.durationSec,cue.fadeInSec??settings.fadeInSec,cue.fadeOutSec??settings.fadeOutSec);
 return <AbsoluteFill style={{opacity,mixBlendMode:cue.blendMode??settings.blendMode,pointerEvents:'none'}}>
  <OffthreadVideo src={staticFile(asset.path)} trimBefore={Math.round((cue.trimStartSec??0)*fps)} muted style={{width:'100%',height:'100%',objectFit:'cover'}}/>
 </AbsoluteFill>;
};
export const EditingEffects:React.FC<{storyboard:Storyboard;assets:MediaAsset[];settings:ProductionSettings;speechIntervals?:[number,number][]}>=({storyboard,assets,settings,speechIntervals=[]})=>{
 const {fps}=useVideoConfig();
 const conditioned=useConditionedEffects();
 const duck=(seconds:number)=>{if(settings.soundDirector?.gainMode==='fixed')return 1;const amount=settings.narrationSync?.duckSfxTo??1;let active=0;for(const [start,end] of speechIntervals)active=Math.max(active,Math.max(0,Math.min(1,(seconds-start+.08)/.08,(end+.08-seconds)/.08)));return 1-active*(1-amount);};
 return <>
  {settings.overlays?.enabled&&(storyboard.overlays||[]).map((cue,i)=>{
   const asset=assets.find(a=>a.id===cue.assetId);if(!asset)throw new Error(`Missing overlay ${cue.assetId}`);
   return <Sequence key={`overlay-${i}`} from={Math.round(cue.startSec*fps)} durationInFrames={Math.round(cue.durationSec*fps)} layout="none"><Overlay cue={cue} asset={asset} settings={settings.overlays}/></Sequence>;
  })}
  {settings.soundEffects?.enabled&&(storyboard.soundEffects||[]).map((cue,i)=>{
   const asset=assets.find(a=>a.id===cue.assetId);if(!asset)throw new Error(`Missing SFX ${cue.assetId}`);
   return <Sequence key={`sfx-${i}`} from={Math.round(cue.startSec*fps)} durationInFrames={Math.round(cue.durationSec*fps)} layout="none"><Audio src={staticFile(conditioned[asset.path]||asset.path)} trimBefore={Math.round((cue.trimStartSec??0)*fps)} volume={f=>settings.soundEffects.masterVolume*(cue.volume??1)*duck(cue.startSec+f/fps)*envelope(f,fps,cue.durationSec,cue.fadeInSec??settings.soundEffects.fadeInSec,cue.fadeOutSec??settings.soundEffects.fadeOutSec)}/></Sequence>;
  })}
 </>;
};
