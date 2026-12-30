import React from 'react';
import {useVideoConfig} from 'remotion';
import {indicatorTreatment} from '../directors/contrast-core.mjs';
import {projectIndicators} from '../maps/indicator-projection.mjs';
import type {Vector3} from '../types';
export const ProjectedIndicators:React.FC<{indicators:any[];position:Vector3;target:Vector3}>=({indicators,position,target})=>{
 const {width,height}=useVideoConfig(),unit=Math.min(width,height)/1080,style=indicatorTreatment();
 const projected=projectIndicators(indicators,{position,target,width,height});
 return <svg data-indicator-policy="dual-outline" viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
  {projected.filter(i=>i.visible).map(item=>{const [a,b]=item.points,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<1)return null;const ux=dx/length,uy=dy/length,head=Math.min(27*unit,length*.23),end=item.kind==='arrow'?{x:b.x-ux*head*.75,y:b.y-uy*head*.75}:b,path=`M${a.x},${a.y} L${end.x},${end.y}`,triangle=`${b.x},${b.y} ${b.x-ux*head-uy*head*.48},${b.y-uy*head+ux*head*.48} ${b.x-ux*head+uy*head*.48},${b.y-uy*head-ux*head*.48}`;return <g key={item.id} data-indicator={item.id} data-core-contrast={style.coreContrast.toFixed(2)} data-edge-contrast={style.edgeContrast.toFixed(2)}>
   {[[style.halo,style.haloWidth],[style.casing,style.casingWidth],[style.color,style.width]].map(([color,w])=><path key={color} d={path} fill="none" stroke={String(color)} strokeWidth={Number(w)*unit} strokeLinecap="round" strokeLinejoin="round"/>)}
   {item.kind==='arrow'&&<><polygon points={triangle} fill={style.halo} stroke={style.halo} strokeWidth={10*unit} strokeLinejoin="round"/><polygon points={triangle} fill={style.casing} stroke={style.casing} strokeWidth={6*unit} strokeLinejoin="round"/><polygon points={triangle} fill={style.color}/></>}
  </g>;})}
 </svg>;
};
