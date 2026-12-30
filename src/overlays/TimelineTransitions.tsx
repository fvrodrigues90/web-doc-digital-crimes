import React from 'react';
import {AbsoluteFill,Sequence,useCurrentFrame} from 'remotion';
import type {TimedTransition} from '../types';
const Fade:React.FC<{cue:TimedTransition}>=({cue})=>{
 const f=useCurrentFrame(),n=cue.toFrame-cue.fromFrame,p=f/Math.max(1,n-1);
 const middle=Math.floor(n/2),through=f<=middle?f/Math.max(1,middle):(n-1-f)/Math.max(1,n-1-middle);
 const opacity=cue.style==='fade-in'?1-p:cue.style==='fade-out'?p:through;
 return <AbsoluteFill style={{background:cue.color||'#071c28',opacity,pointerEvents:'none'}}/>;
};
export const TimelineTransitions:React.FC<{cues:TimedTransition[]}>=({cues})=><>{cues.map(cue=><Sequence key={cue.id} from={cue.fromFrame} durationInFrames={cue.toFrame-cue.fromFrame}><Fade cue={cue}/></Sequence>)}</>;
