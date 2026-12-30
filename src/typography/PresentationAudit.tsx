import React,{useLayoutEffect} from 'react';
import {useCurrentFrame,useVideoConfig,cancelRender} from 'remotion';
export const PresentationAudit:React.FC=()=>{
 const frame=useCurrentFrame(),{width,height}=useVideoConfig();
 useLayoutEffect(()=>{
  const nodes=Array.from(document.querySelectorAll<HTMLElement>('[data-typography],svg text[data-font]')).map(el=>{
   const b=el.getBoundingClientRect(),s=getComputedStyle(el);return {text:el.textContent,role:el.dataset.role||'map-label',font:el.dataset.font,computedFamily:s.fontFamily,surface:el.dataset.surface,contrastBasis:el.dataset.contrastBasis,textShadow:s.textShadow,textStroke:s.webkitTextStroke,fontSize:s.fontSize,contrast:Number(el.dataset.contrast)||null,x:b.x,y:b.y,width:b.width,height:b.height,safeX:Number(el.dataset.safeX)||null,safeY:Number(el.dataset.safeY)||null,overflow:el instanceof HTMLDivElement&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)};
  });
  if(nodes.some(n=>n.overflow))cancelRender(new Error('DOM typography overflow'));
  const indicators=Array.from(document.querySelectorAll<SVGGElement>('[data-indicator]')).map(el=>({id:el.dataset.indicator,coreContrast:Number(el.dataset.coreContrast),edgeContrast:Number(el.dataset.edgeContrast),paths:Array.from(el.querySelectorAll('path')).map(p=>({d:p.getAttribute('d'),stroke:p.getAttribute('stroke'),width:p.getAttribute('stroke-width')}))}));
  if(indicators.some(i=>i.coreContrast<3||i.edgeContrast<3))cancelRender(new Error('Scientific indicator contrast failed'));
  console.log('LP_PRESENTATION_AUDIT '+JSON.stringify({frame,width,height,indicators,fonts:Array.from(document.fonts as any).map((f:any)=>({family:f.family,weight:f.weight,status:f.status})),nodes}));
 },[frame,width,height]);return null;
};
