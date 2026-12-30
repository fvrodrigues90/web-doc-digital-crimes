import {TypographyText} from '../typography/TypographyText';
import React from 'react';
import {useCurrentFrame,useVideoConfig} from 'remotion';
import {curve} from '../motion/curves';
import type {LetteringSettings,LetterCue,TypographyConfig} from '../types';
export const Lettering:React.FC<{settings:LetteringSettings;cues:LetterCue[];typography?:TypographyConfig;title?:string;prompt?:string;sceneIndex?:number}>=({settings,cues,typography,title,prompt,sceneIndex=1})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 if(!settings.enabled)return null;
 if(typography?.enabled)return <>{cues.map((cue,i)=><TypographyText key={i} text={cue.text} role={cue.role} startFrame={Math.round(cue.startSec*fps)} durationFrames={Math.round(cue.durationSec*fps)} x={cue.x} y={cue.y} fontSize={cue.typography?.fontSize??(typography.respectLegacySizes?cue.fontSize:undefined)} config={typography} title={title} prompt={prompt} index={sceneIndex}/>)}</>;
 return <>{cues.map((cue,i)=>{
  const local=frame-cue.startSec*fps,length=cue.durationSec*fps;
  if(local<0||local>=length)return null;
  const p=curve(settings.preset)(Math.min(1,local/Math.max(1,fps*.45)));
  const opacity=Math.min(1,local/Math.max(1,fps*.12),(length-local)/Math.max(1,fps*.25));
  return <div key={i} style={{position:'absolute',left:`${cue.x??8}%`,top:`${cue.y??14}%`,maxWidth:'84%',fontFamily:'Arial',fontSize:cue.fontSize??settings.fontSize,fontWeight:900,lineHeight:1.08,color:cue.color||settings.color,opacity,transform:`translateY(${(1-p)*35}px) scale(${.86+.14*p})`,transformOrigin:'left center',textShadow:'0 3px 20px #06121f',whiteSpace:'pre-line'}}>{cue.text}</div>;
 })}</>;
};
