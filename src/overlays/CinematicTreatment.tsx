import React from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {cinematicState} from './cinematic-core.mjs';
import type {ScreenEffect} from '../types';
export const CinematicTreatment:React.FC<{cues?:ScreenEffect[];children:React.ReactNode}>=({cues=[],children})=>{
 const frame=useCurrentFrame(),s=cinematicState(cues,frame),particles=Array.from({length:36},(_,i)=>({x:(i*173.123+frame*(.12+(i%5)*.03))%1920,y:(i*79.73+frame*(.22+(i%3)*.06))%1080,size:2+(i%5)*1.4}));
 return <AbsoluteFill style={{overflow:'hidden'}}>
  <AbsoluteFill style={{transform:s['camera-shake']?`translate(${s.x}px,${s.y}px) rotate(${s.rotate}deg) scale(1.008)`:undefined,
    filter:s['light-pulse']?`brightness(${1+s['light-pulse']*.34})`:undefined}}>{children}</AbsoluteFill>
  {s.vignette>0&&<AbsoluteFill style={{pointerEvents:'none',background:`radial-gradient(ellipse at 50% 45%,transparent 35%,rgba(0,12,18,${s.vignette*.7}) 100%)`}}/>}
  {s.dust>0&&<AbsoluteFill style={{pointerEvents:'none',opacity:s.dust}}><AbsoluteFill style={{background:'linear-gradient(110deg,transparent 25%,rgba(201,182,147,.13) 72%,transparent)'}}/>{particles.map((p,i)=><div key={i} style={{position:'absolute',left:p.x,top:p.y,width:p.size,height:p.size,borderRadius:'50%',background:'#e5d5b7',opacity:.18+(i%4)*.08,filter:'blur(.7px)'}}/>)}</AbsoluteFill>}
  {s['water-spray']>0&&<AbsoluteFill style={{pointerEvents:'none',opacity:s['water-spray']}}><AbsoluteFill style={{background:'linear-gradient(0deg,rgba(151,181,181,.14),transparent 38%)'}}/>{particles.slice(0,20).map((p,i)=><div key={i} style={{position:'absolute',left:p.x,top:(p.y+frame*.8)%1080,width:p.size*.8,height:p.size*1.7,borderRadius:'50%',background:'rgba(203,223,222,.4)',transform:'rotate(-18deg)',filter:'blur(.6px)'}}/>)}</AbsoluteFill>}
 </AbsoluteFill>;
};
