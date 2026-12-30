import React from 'react';
import {AbsoluteFill,Sequence,useCurrentFrame} from 'remotion';
import {MotionFrame} from '../motion/MotionFrame';
import type {Scene,MotionSettings,TimedGraphic} from '../types';
const Graphic:React.FC<{item:TimedGraphic;viewBox:[number,number]}>=({item,viewBox})=>{
 const f=useCurrentFrame(),p=Math.min(1,f/Math.max(1,item.revealFrames??(item.toFrame-item.fromFrame-1))),color=item.color||'#77daca';
 return <svg width={viewBox[0]} height={viewBox[1]} viewBox={`0 0 ${viewBox[0]} ${viewBox[1]}`} style={{position:'absolute',inset:0,width:'100%',height:'100%',opacity:Math.min(1,f/6)*(item.opacity??1),pointerEvents:'none'}}>
  {item.shape==='path'?<path d={item.path} fill={item.fill||'none'} stroke={color} strokeWidth={item.strokeWidth??5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1-p}/>:item.shape==='line'?<line x1={item.x??100} y1={item.y??600} x2={(item.x??100)+((item.width??1400)*p)} y2={(item.y??600)+(item.height??0)*p} stroke={color} strokeWidth={item.strokeWidth??4}/>:item.shape==='circle'?<circle cx={item.x??960} cy={item.y??600} r={(item.radius??80)*(.8+.2*p)} fill={color}/>:<rect x={item.x??110} y={item.y??720} width={(item.width??1600)*(item.shape==='progress-bar'?p:1)} height={item.height??18} rx={8} fill={color}/>}
 </svg>;
};
export const TimelineGraphicLayer:React.FC<{scene:Scene}>=({scene})=><>{(scene.timedGraphics||[]).map(item=><Sequence key={item.id} from={item.fromFrame} durationInFrames={item.toFrame-item.fromFrame}><Graphic item={item} viewBox={scene.graphicViewBox??[1920,1080]}/></Sequence>)}</>;
export const TimelineGraphicScene:React.FC<{scene:Scene;motion:MotionSettings}>=({scene,motion})=><AbsoluteFill style={{background:scene.atmosphericBackground?'transparent':'radial-gradient(ellipse at 65% 45%,#173e4c,#071c28 75%)'}}>
 <MotionFrame motion={{...motion,preset:scene.cameraPreset||motion.preset,enabled:motion.enabled&&scene.cameraEnabled!==false}} durationSec={scene.durationSec} window={scene.cameraWindow}>
  <TimelineGraphicLayer scene={scene}/>
 </MotionFrame>
</AbsoluteFill>;
