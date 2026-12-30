import React from 'react';
import {AbsoluteFill,Sequence,useCurrentFrame,useVideoConfig} from 'remotion';
import {MainVideo} from './MainVideo';
import type {VideoProps} from './types';
export type PresentationDemoProps={samples:{name:string;baseline:VideoProps;enhanced:VideoProps}[];mode?:'comparison'|'portrait'};
export const PresentationDemo:React.FC<PresentationDemoProps>=({samples,mode='comparison'})=>{
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),span=3*fps;
 return <AbsoluteFill style={{background:'#071c28'}}>{samples.map((s,i)=>mode==='comparison'?<React.Fragment key={i}>
  <Sequence from={i*span*2} durationInFrames={span}><MainVideo {...s.baseline}/></Sequence>
  <Sequence from={i*span*2+span} durationInFrames={span}><MainVideo {...s.enhanced}/></Sequence>
 </React.Fragment>:<Sequence key={i} from={i*span} durationInFrames={span}><MainVideo {...s.enhanced}/></Sequence>)}
  <div style={{position:'absolute',right:width*.06,bottom:height*.04,fontFamily:'Arial',fontSize:Math.round(Math.min(width,height)/1080*23),letterSpacing:2,color:'#d1dedb',background:'#071c28',padding:'8px 14px'}}>{mode==='comparison'?(Math.floor(frame/span)%2?'DEPOIS':'ANTES'):'9:16'} · {samples[Math.min(samples.length-1,Math.floor(frame/(mode==='comparison'?span*2:span)))]?.name}</div>
 </AbsoluteFill>;
};
