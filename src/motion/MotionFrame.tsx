import React from 'react';
import {useCurrentFrame,useVideoConfig} from 'remotion';
import type {MotionSettings} from '../types';
import {windowProgress} from './scene-time';
import {curve} from './curves';
export const MotionFrame:React.FC<{motion:MotionSettings;durationSec:number;window?:[number,number];children:React.ReactNode}>=({motion,durationSec,window,children})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const t=motion.enabled?curve(motion.preset)(windowProgress(frame,fps,durationSec,window)):0;
 const mix=(a:number,b:number)=>a+(b-a)*t;
 const transform=motion.enabled?`translate3d(${mix(motion.panStart[0],motion.panEnd[0])}%,${mix(motion.panStart[1],motion.panEnd[1])}%,0) rotate(${mix(motion.rotateStart,motion.rotateEnd)}deg) scale(${mix(motion.scaleStart,motion.scaleEnd)})`:'none';
 return <div style={{position:'absolute',inset:0,overflow:'hidden'}}><div data-camera-preset={motion.preset} style={{position:'absolute',inset:0,transform,transformOrigin:'50% 50%'}}>{children}</div></div>;
};
