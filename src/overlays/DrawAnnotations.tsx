import React from 'react';
import {Easing,Sequence,staticFile,useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {useConditionedEffects} from '../audio/ConditionedEffects';
import surfaces from '../typography/editorial-surfaces.json';

type Point = readonly [number, number];
export type AnnotationShape =
  | {kind:'arrow'; from:Point; to:Point; via?:Point}
  | {kind:'ellipse'; center:Point; rx:number; ry:number}
  | {kind:'underline'; from:Point; to:Point};

export type PhotoAnnotationEvidence = {
  assetId:string;
  sourceSha256:string;
  sourceUrl:string;
  catalogId:string;
  subject:string;
  evidence:string;
  reviewedBy:string;
  region:readonly [number,number,number,number];
  width:number;
  height:number;
};

export type AnnotationCue = {
  id:string;
  fromFrame:number;
  targetVisibleFrame?:number;
  photo?:PhotoAnnotationEvidence;
  drawFrames:number;
  holdFrames:number;
  fadeFrames:number;
  surface:'navy'|'light';
  shape:AnnotationShape;
  sound?:{path:string; volume:number};
};

export const annotationFrames = (cue:AnnotationCue) => cue.drawFrames+cue.holdFrames+cue.fadeFrames;
const ease=Easing.bezier(.33,.17,.44,1);

function paths(shape:AnnotationShape){
  if(shape.kind==='ellipse'){
    const [x,y]=shape.center;
    const {rx,ry}=shape;
    return [`M ${x+rx} ${y} a ${rx} ${ry} 0 1 0 ${-2*rx} 0 a ${rx} ${ry} 0 1 0 ${2*rx} 0`];
  }
  const [a,b]=shape.from, [x,y]=shape.to;
  if(shape.kind==='underline'){
    return [`M ${a} ${b} Q ${(a+x)/2} ${(b+y)/2+12} ${x} ${y}`];
  }
  const [u,v]=shape.via??shape.from;
  const angle=Math.atan2(y-v,x-u);
  const tip=(turn:number)=>[x+30*Math.cos(angle+turn),y+30*Math.sin(angle+turn)].join(' ');
  return [shape.via?`M ${a} ${b} Q ${u} ${v} ${x} ${y}`:`M ${a} ${b} L ${x} ${y}`,
    `M ${tip(2.58)} L ${x} ${y} L ${tip(-2.58)}`];
}

export const EditorialFrame:React.FC<{surface:'navy'|'light'}>=({surface})=>(
  <svg viewBox="0 0 1920 1080" preserveAspectRatio="none" width="100%" height="100%" aria-hidden
    style={{position:'absolute',inset:0,pointerEvents:'none'}}>
    <rect x={surfaces.insetX} y={surfaces.insetY} width={1920-2*surfaces.insetX} height={1080-2*surfaces.insetY}
      rx={surfaces.radius} fill="none" stroke={surface==='navy'?surfaces.navyBorder:surfaces.lightBorder}
      strokeWidth={surfaces.strokeWidth}/>
  </svg>
);

type ResolveShape = (cue:AnnotationCue,frame:number)=>AnnotationShape;

const Stroke:React.FC<{cue:AnnotationCue;resolveShape?:ResolveShape}>=({cue,resolveShape})=>{
  const frame=useCurrentFrame();
  const segments=paths(resolveShape?.(cue,frame)??cue.shape);
  const color=cue.surface==='light'?'#873829':'#FFD389';
  const fadeStart=cue.drawFrames+cue.holdFrames;
  const opacity=cue.fadeFrames<2?1:1-Math.min(1,Math.max(0,(frame-fadeStart)/(cue.fadeFrames-1)));
  const progress=ease(Math.min(1,Math.max(0,frame/Math.max(1,cue.drawFrames-1))));
  return <svg viewBox="0 0 1920 1080" preserveAspectRatio="none" width="100%" height="100%" aria-hidden
    style={{position:'absolute',inset:0,pointerEvents:'none',opacity}}>
    <g fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
      {segments.map((d,i)=>{
        const fraction=segments.length===1?progress:Math.min(1,Math.max(0,i===0?progress/.78:(progress-.78)/.22));
        if(fraction<=0)return null;
        const stroke={d,pathLength:1,strokeDasharray:'1 1',strokeDashoffset:1-fraction};
        return <React.Fragment key={d}>
          {cue.photo&&<path {...stroke} stroke="#202830" strokeWidth={15}/>}
          <path {...stroke}/>
        </React.Fragment>;
      })}
    </g>
  </svg>;
};

export const DrawAnnotations:React.FC<{
  cues:readonly AnnotationCue[];
  includeAudio?:boolean;
  resolveShape?:ResolveShape;
  timing?:'scene'|'reel';
  audioOnly?:boolean;
}>=({cues,includeAudio=true,resolveShape,timing='scene',audioOnly=false})=>{
  const conditioned=useConditionedEffects();
  return (
  <>{cues.filter(cue=>timing==='reel'||(cue.targetVisibleFrame!==undefined&&cue.fromFrame>cue.targetVisibleFrame))
    .map(cue=><Sequence key={cue.id} name={cue.id} from={cue.fromFrame} durationInFrames={annotationFrames(cue)}>
    {!audioOnly&&<Stroke cue={cue} resolveShape={resolveShape}/>}
    {includeAudio&&cue.sound&&<Sequence durationInFrames={cue.drawFrames}>
      <Audio src={staticFile(conditioned[cue.sound.path]||cue.sound.path)} volume={cue.sound.volume}/>
    </Sequence>}
  </Sequence>)}</>
  );
};

