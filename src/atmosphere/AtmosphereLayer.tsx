import React from 'react';
import {AbsoluteFill,Solid,useCurrentFrame,useVideoConfig} from 'remotion';
import {fractalNoise} from '@remotion/effects/fractal-noise';
import {noise} from '@remotion/effects/noise';
import {atmosphereState} from '../directors/AtmosphereDirector.mjs';
import type {AtmosphereCue} from '../types';
export const AtmosphereLayer:React.FC<{cue?:AtmosphereCue;layer:'background'|'overlay'}>=({cue,layer})=>{
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig();if(!cue)return null;const s=atmosphereState(cue,frame,fps);if(!s.active)return null;
 const nw=width>height?s.noiseResolution:Math.round(s.noiseResolution*width/height),nh=height>width?s.noiseResolution:Math.round(s.noiseResolution*height/width);
 if(layer==='background'&&!s.background)return null;
 if(layer==='background')return <AbsoluteFill data-atmosphere={cue.preset} style={{opacity:Math.min(1,s.opacity),background:`radial-gradient(ellipse at ${s.gradientX}% ${s.gradientY}%,#19434b 0%,#0b2935 44%,#061721 90%)`,overflow:'hidden',pointerEvents:'none'}}>
  {s.fog>0&&<AbsoluteFill style={{opacity:s.fog,mixBlendMode:'soft-light'}}><Solid width={nw} height={nh} color="#708f92" effects={[fractalNoise({seed:s.seed,scale:130,complexity:2,evolution:s.evolution,offsetX:s.offsetX,offsetY:s.offsetY,contrast:1.4,amount:1})]} effectsOutputSize={{width:nw,height:nh}} style={{width:'100%',height:'100%'}}/></AbsoluteFill>}
  {(s.grid||s.topography)&&<svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{position:'absolute',inset:0,opacity:s.opacity*.11}}>
   {s.grid&&<g transform={`translate(${s.offsetX%80},${s.offsetY%80})`} stroke="#82aaa9" strokeWidth="1">{Array.from({length:Math.ceil(width/80)+2},(_,i)=><path key={'x'+i} d={`M${i*80-80} -80 V${height+80}`}/>)}{Array.from({length:Math.ceil(height/80)+2},(_,i)=><path key={'y'+i} d={`M-80 ${i*80-80} H${width+80}`}/>)}</g>}
   {s.topography&&Array.from({length:13},(_,i)=><path key={i} d={Array.from({length:30},(_,j)=>`${j?'L':'M'}${j*width/29},${height*.45+i*25+Math.sin(j*.4+i*.18+frame/fps*.035)*80+Math.sin(j*.2)*40}`).join(' ')} fill="none" stroke="#acd4cb" strokeWidth="1.3"/>)}
   {Array.from({length:s.particles},(_,i)=><circle key={'p'+i} cx={(i*157+(s.seed%97)+s.offsetX*(i%2?1:-1)+width)%width} cy={(i*103+s.offsetY*.5)%height} r={1.3} fill="#b3cfca" opacity=".7"/>)}
  </svg>}
 </AbsoluteFill>;
 return <AbsoluteFill style={{pointerEvents:'none',overflow:'hidden'}}>
  {s.grain>0&&<AbsoluteFill style={{opacity:s.grain,mixBlendMode:'soft-light'}}><Solid width={Math.round(width/2)} height={Math.round(height/2)} color="#808080" effects={[noise({amount:.65,seed:s.grainSeed})]} style={{width:'100%',height:'100%'}}/></AbsoluteFill>}
  {s.vignette>0&&<AbsoluteFill style={{opacity:Math.min(1,s.opacity),background:`radial-gradient(ellipse at 50% 45%,transparent 42%,rgba(0,9,16,${s.vignette}) 100%)`}}/>}
 </AbsoluteFill>;
};
