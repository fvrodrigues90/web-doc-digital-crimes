import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {cancelRender,useCurrentFrame,useVideoConfig} from 'remotion';
import {TypographyDirector} from '../directors/TypographyDirector.mjs';
import {createTypographyTimeline,seekTypography} from './motion.mjs';
import type {SemanticTextRole,TypographyConfig} from '../types';
export const TypographyText:React.FC<{text:string;role?:SemanticTextRole;startFrame?:number;durationFrames?:number;x?:number;y?:number;fontSize?:number;config?:TypographyConfig;title?:string;prompt?:string;index?:number}>=({text,role,startFrame=0,durationFrames,x,y,fontSize,config={},title='',prompt='',index=1})=>{
 const frame=useCurrentFrame(),video=useVideoConfig(),local=frame-startFrame,n=durationFrames??video.durationInFrames,ref=useRef<HTMLDivElement>(null);
 const layout=useMemo(()=>{const director=new TypographyDirector(),cfg={...video,title,typography:config},spec=director.select({text,role,config:cfg,prompt,index}),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
  return director.layout({text,config:cfg,spec,x,y,fontSize,measure:(t:string,size:number)=>{ctx.font=`${spec.style} ${spec.weight} ${size}px "${spec.family}"`;return ctx.measureText(t).width;}});
 },[text,role,video.width,video.height,x,y,fontSize,JSON.stringify(config),title,prompt,index]);
 const motion=useMemo(()=>{const target={opacity:0,y:18,reveal:0};return {target,timeline:createTypographyTimeline(target,{animation:layout.animation})};},[layout.animation]);useEffect(()=>()=>{motion.timeline.kill();},[motion]);
 const state=seekTypography(motion.timeline,motion.target,local,video.fps,n);
 useLayoutEffect(()=>{const el=ref.current;if(!el||local<0||local>=n)return;const r=el.getBoundingClientRect();if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)cancelRender(new Error('Typography overflow in rendered DOM: '+text));if(!Number.isFinite(r.width)||!Number.isFinite(r.height))cancelRender(new Error('Invalid typography bounds'));},[layout,local,n,text]);
 if(local<0||local>=n)return null;
 return <div ref={ref} data-typography="true" data-role={layout.role} data-font={layout.family} data-contrast={layout.contrast.toFixed(2)} data-contrast-basis={layout.contrastBasis} data-surface={layout.surface} data-safe-x={layout.safeArea.x} data-safe-y={layout.safeArea.y} style={{position:'absolute',left:layout.x,top:layout.y,width:layout.width,height:layout.height,boxSizing:'border-box',padding:'12px 20px',background:layout.backplate,borderLeft:layout.surface==='plate'?'2px solid #9cc9c5':'none',borderRadius:2,color:layout.color,fontFamily:`"${layout.family}"`,fontSize:layout.fontSize,fontWeight:layout.weight,fontStyle:layout.style,lineHeight:layout.lineHeight,whiteSpace:'pre-line',fontVariantNumeric:layout.role==='scientific-data'?'tabular-nums':'normal',opacity:state.opacity,transform:`translateY(${state.y}px)`,clipPath:layout.animation==='title-reveal'?`inset(0 ${(1-state.reveal)*100}% 0 0)`:undefined,textShadow:layout.textShadow,WebkitTextStroke:`${layout.strokeWidth*Math.min(video.width,video.height)/1080}px ${layout.strokeColor}`,paintOrder:'stroke fill'}}>{layout.lines.join('\n')}</div>;
};
