import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {MotionFrame} from '../motion/MotionFrame';
import type {Scene, VideoConfig,MotionSettings} from '../types';
import land from './land.json';
const ink='#eef4ed', teal='#78e0d1', gold='#ffba76', muted='#9eafb4';
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const Label:React.FC<{x:number;y:number;children:React.ReactNode;color?:string;size?:number}>=({x,y,children,color=ink,size=18})=><text x={x} y={y} fill={color} fontSize={size} fontFamily="Arial" fontWeight={600}>{children}</text>;
const Map:React.FC<{wide:boolean;frame:number}>=({wide,frame})=>{
 const bounds=wide?[42,116,-25,29]:[87,110,-9,17];
 const [left,right,bottom,top]=bounds;
 const project=(x:number,y:number):[number,number]=>[(x-left)/(right-left)*624, (top-y)/(top-bottom)*650];
 const [ex,ey]=project(95.982,3.295);
 const paths=land.map(r=>r.map(([x,y],i)=>`${i?'L':'M'}${project(x,y).map(v=>v.toFixed(2)).join(',')}`).join(' ')+'Z');
 const t=frame/300;
 const names=wide?[['ÍNDIA',78,22],['SRI LANKA',75,3],['SUMATRA',99,-6],['ÁFRICA',43,-6]]:[['SUMATRA',99.2,-2.2],['MALÁSIA',101.5,6.7],['ACEH',97.4,5.4]];
 return <svg width="624" height="650" viewBox="0 0 624 650" style={{overflow:'hidden',borderRadius:20,background:'#102b36'}}>
  <defs><clipPath id="mapclip"><rect width="624" height="650" rx="20"/></clipPath></defs>
  <g clipPath="url(#mapclip)">
   {Array.from({length:13},(_,i)=><g key={i} stroke="#24414a" strokeWidth="1"><path d={`M${i*52},0V650`}/><path d={`M0,${i*54}H624`}/></g>)}
   {wide&&Array.from({length:6},(_,i)=>{const p=Math.max(0,(t*1.25-i*.12));return <ellipse key={i} cx={ex} cy={ey} rx={p*650} ry={p*560} fill="none" stroke={teal} strokeWidth="2.5" opacity={Math.max(0,.7-p*.5)}/>})}
   {paths.map((d,i)=><path key={i} d={d} fill="#365d60" stroke="#80aaa0" strokeWidth="1.1"/>)}
   {names.map(([name,x,y])=>{const [px,py]=project(Number(x),Number(y));return <Label key={name} x={px} y={py} size={wide?16:18}>{name}</Label>})}
   {!wide&&[0,1,2].map(i=><circle key={i} cx={ex} cy={ey} r={18+((frame+i*30)%100)*.7} fill="none" stroke={gold} opacity={.6*(1-((frame+i*30)%100)/100)}/>)}
   <circle cx={ex} cy={ey} r="7" fill={gold}/><circle cx={ex} cy={ey} r="13" fill="none" stroke={gold}/>
   {!wide&&<><path d={`M${ex-14},${ey+12}l-48,48h-95`} fill="none" stroke={gold}/><Label x={ex-160} y={ey+84} color={gold} size={18}>EPICENTRO</Label></>}
   <Label x={24} y={wide?565:595} color="#72949f" size={wide?24:18}>OCEANO ÍNDICO</Label>

  </g>
 </svg>
};
const Section:React.FC<{frame:number}>=({frame})=>{
 const lift=ease((frame-70)/100)*28;
 const wave=ease((frame-100)/120);
 return <svg width="624" height="650" viewBox="0 0 624 650" style={{background:'#102b36',borderRadius:20}}>
  <defs><linearGradient id="ocean" x2="0" y2="1"><stop stopColor="#26738a"/><stop offset="1" stopColor="#143a4a"/></linearGradient></defs>

  <path d={`M0,170 Q140,170 250,${170-lift*1.2} T624,170 L624,340 L0,340Z`} fill="url(#ocean)"/>
  <path d={`M0,170 Q140,170 250,${170-lift*1.2} T624,170`} fill="none" stroke={teal} strokeWidth="3"/>
  <path d="M0 340 L245 340 L624 530 L624 620 L220 407 L0 407Z" fill="#79695d" stroke="#b99e80" strokeWidth="2"/>
  <g transform={`translate(0,${-lift})`}>
   <path d="M245 338 L400 300 L470 255 L525 290 L624 290 L624 520Z" fill="#52776e" stroke="#94b5a4" strokeWidth="2"/>
   <path d="M400 300 L470 255 L525 290" fill="none" stroke={ink} strokeWidth="3"/>
  </g>
  <path d="M245 342 L520 479" stroke={gold} strokeWidth="5" strokeDasharray="9 7"/>
  <path d="M90 371H143V362L163 375L143 388V379H90Z" fill={gold} stroke="#071b26" strokeWidth="2.7" strokeLinejoin="round"/>
  <path d={`M346 330V${313-lift}H337L350 ${295-lift}L363 ${313-lift}H354V330Z`} fill={gold} stroke="#071b26" strokeWidth="2.7" strokeLinejoin="round"/>
  {[0,1,2].map(i=><path key={i} d={`M${270+wave*(130+i*55)},125 l18,-8 -18,-8`} opacity={wave} stroke={teal} strokeWidth="3" fill="none"/>)}
  <Label x={28} y={475} size={19}>PLACA DA ÍNDIA</Label>
  <Label x={355} y={230-lift} size={18}>MICROPLACA</Label><Label x={355} y={254-lift} size={18}>DA BIRMÂNIA</Label>
  <Label x={28} y={575} color={gold} size={20}>Deslizamento na falha</Label>
  <Label x={28} y={610} color={muted} size={18}>O fundo do mar se desloca.</Label>
 </svg>
};
export const TectonicExplainer:React.FC<{scene:Scene;config:VideoConfig;motion:MotionSettings}>=({scene,config,motion})=>{
 const rawFrame=useCurrentFrame();
 const {fps,width,height}=useVideoConfig();
 const f=rawFrame/Math.max(1,scene.durationSec*fps-1)*299;
 const index=scene.id==='location'?0:scene.id==='subduction'?1:2;
 const appear=interpolate(f,[0,18],[0,1],clamp);
 const fade=interpolate(f,[285,300],[1,0],clamp);
 const title=['SUMATRA','A RUPTURA','O TSUNAMI'][index];
 const detail=[<>Um terremoto no mar,<br/>a oeste do norte de Sumatra.</>,<>A placa da Índia mergulha sob<br/>a microplaca da Birmânia.</>,<>O deslocamento do fundo marinho<br/>gerou ondas pelo oceano Índico.</>][index];
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at 85% 10%, #143b43, #07171f 65%)',color:ink,fontFamily:'Arial, sans-serif'}}>
  <div style={{position:'absolute',width:1920,height:1080,transform:`scale(${width/1920},${height/1080})`,transformOrigin:'top left'}}>
   <div style={{position:'absolute',inset:0,opacity:.12,backgroundImage:'linear-gradient(#49747c 1px, transparent 1px)',backgroundSize:'100% 80px'}}/>
   <div style={{position:'absolute',left:104,top:200,width:690,opacity:appear*fade,transform:`translateY(${(1-appear)*12}px)`}}>
    {config.textOverlay&&<>
     {index===0&&<div style={{fontSize:25,color:gold,letterSpacing:3,marginBottom:30}}>26 DEZEMBRO 2004 · INDONÉSIA</div>}
     <div style={{fontSize:86,fontWeight:800,letterSpacing:-2,lineHeight:1.1}}>{title}</div>
     <div style={{height:175,display:'flex',alignItems:'center',gap:28}}>{index===0?<><span style={{fontSize:138,fontWeight:700,color:gold,letterSpacing:-6}}>9,1</span><span style={{fontSize:25,lineHeight:1.5,color:muted}}>MAGNITUDE<br/>DE MOMENTO · Mw</span></>:<span style={{fontSize:32,lineHeight:1.4,color:muted}}>{index===1?'Quando a tensão acumulada é liberada.':'Do epicentro a outras costas.'}</span>}</div>
     <div style={{fontSize:34,lineHeight:1.5,borderLeft:`4px solid ${gold}`,paddingLeft:26,marginTop:30}}>{detail}</div>
    </>}
   </div>
   <div style={{position:'absolute',left:918,top:130,width:624,height:650,transform:'scale(1.25)',transformOrigin:'top left',opacity:appear*fade}}><MotionFrame motion={scene.motion||{...motion,preset:scene.cameraPreset||motion.preset}} durationSec={scene.durationSec}>{index===1?<Section frame={f}/>:<Map wide={index===2} frame={f}/>}</MotionFrame></div>
  </div>
 </AbsoluteFill>;
};
