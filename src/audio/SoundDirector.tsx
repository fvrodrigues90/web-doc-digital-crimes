import React from 'react';
import {Audio} from '@remotion/media';
import {Sequence,staticFile,useVideoConfig} from 'remotion';
import {soundGain,loopSegments} from './sound-core.mjs';
import {useConditionedEffects} from './ConditionedEffects';
import type {SoundPlan,SoundSettings,MediaAsset} from '../types';
export const SoundDirector:React.FC<{plan:SoundPlan;settings:SoundSettings;assets:MediaAsset[];speechIntervals:[number,number][]}>=({plan,settings,assets,speechIntervals})=>{
 const {fps}=useVideoConfig();
 const conditioned=useConditionedEffects();
 const narration=plan.cues.find(c=>c.layer==='narration');
 const speech=speechIntervals.length?speechIntervals.map(([a,b])=>[Math.round(a*fps),Math.round(b*fps)] as [number,number]):narration?[[narration.fromFrame,narration.toFrame] as [number,number]]:[];
 return <>{plan.cues.map(cue=>{
  const asset=assets.find(a=>a.id===cue.assetId),path=cue.path||asset?.path;if(!path)throw new Error(`Missing local sound ${cue.id}`);
  const sourceFrames=Math.floor((asset?.probe?.durationSec||((cue.toFrame-cue.fromFrame)/fps))*fps);
  const source=cue.layer==='ambience'||cue.layer==='impact' ? (conditioned[path]||path) : path;
  return loopSegments(cue,sourceFrames,settings.continuityCrossfadeFrames).map((s,i)=><Sequence key={`${cue.id}-${i}`} from={s.fromFrame} durationInFrames={s.toFrame-s.fromFrame} layout="none"><Audio src={staticFile(source)} trimBefore={s.trimFrames} volume={frame=>{
   const fadeIn=s.fadeInFrames?Math.sin(Math.min(1,frame/s.fadeInFrames)*Math.PI/2):1,fadeOut=s.fadeOutFrames?Math.sin(Math.min(1,(s.toFrame-s.fromFrame-frame)/s.fadeOutFrames)*Math.PI/2):1;
   const cross=Math.min(1,fadeIn,fadeOut);
   return Math.max(0,cross)*soundGain(cue,s.fromFrame+frame,speech,settings);
  }}/></Sequence>);
 })}</>;
};
