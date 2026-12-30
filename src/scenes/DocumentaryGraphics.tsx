import React from 'react';
import {AbsoluteFill,interpolate,useCurrentFrame,useVideoConfig} from 'remotion';
import {curve} from '../motion/curves';
import type {Scene,MotionSettings} from '../types';
const C={ink:'#071c28',white:'#eff7f2',muted:'#a8c9ca',gold:'#ffba76',teal:'#77daca'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const Kicker:React.FC<{children:React.ReactNode}>=({children})=><div style={{fontSize:25,letterSpacing:5,color:C.teal,fontWeight:700,marginBottom:28}}>{children}</div>;
const Reveal:React.FC<{children:React.ReactNode;delay?:number;style?:React.CSSProperties}>=({children,delay=0,style})=>{
 const f=useCurrentFrame(),p=curve('cinematic')(interpolate(f,[delay,delay+27],[0,1],clamp));
 return <div style={{opacity:p,transform:`translateY(${(1-p)*25}px)`,...style}}>{children}</div>;
};
const Head:React.FC<{scene:Scene}>=({scene})=><Reveal><Kicker>{scene.documentary==='displacement'?'COMO O TSUNAMI SE FORMA':scene.documentary==='waves'?'NO OCEANO':scene.documentary==='impact'?'AS CONSEQUÊNCIAS HUMANAS':'DEPOIS DE 2004'}</Kicker><div style={{fontSize:69,fontWeight:800,lineHeight:1.07,maxWidth:1450}}>{scene.headline}</div></Reveal>;
export const DocumentaryCaption:React.FC<{scene:Scene}>=({scene})=>{
 const mode=scene.documentary;
 if(mode==='opening')return <AbsoluteFill style={{background:'linear-gradient(90deg,rgba(7,28,40,.95),rgba(7,28,40,.62) 44%,transparent 80%)',color:C.white,padding:'120px 110px'}}><Reveal><Kicker>26 DEZEMBRO 2004</Kicker><div style={{fontSize:116,fontWeight:800,lineHeight:1.04,maxWidth:900}}>Indonésia,<br/><span style={{color:C.gold}}>2004.</span></div></Reveal><Reveal delay={40} style={{fontSize:39,lineHeight:1.35,maxWidth:790,marginTop:50}}>Um terremoto no mar,<br/>a oeste do norte de Sumatra.</Reveal><Reveal delay={85} style={{fontSize:27,letterSpacing:5,color:C.teal,marginTop:44}}>DO TERREMOTO AO TSUNAMI</Reveal></AbsoluteFill>;
 if(mode==='magnitude')return <AbsoluteFill style={{color:C.white,background:'linear-gradient(90deg,rgba(7,28,40,.98),rgba(7,28,40,.84) 42%,transparent 74%)',padding:'125px 110px'}}><Reveal><Kicker>TERREMOTO SUMATRA–ANDAMÃO</Kicker><div style={{fontSize:45,marginTop:55}}>Magnitude de momento</div><div style={{fontSize:240,fontWeight:800,lineHeight:1.1,color:C.gold}}>9,1<span style={{fontSize:65,color:C.white}}> Mw</span></div><div style={{height:3,background:C.teal,width:600,margin:'25px 0 40px'}}/><div style={{fontSize:34,lineHeight:1.4,maxWidth:680}}>A ruptura começou sob o oceano,<br/>junto à costa de Sumatra.</div></Reveal></AbsoluteFill>;
 if(mode==='closing')return <AbsoluteFill style={{background:'linear-gradient(90deg,rgba(7,28,40,.98),rgba(7,28,40,.74) 60%,rgba(7,28,40,.3))',color:C.white,padding:'190px 110px'}}><Reveal><Kicker>MEMÓRIA E PREPARAÇÃO</Kicker><div style={{fontSize:100,fontWeight:800,lineHeight:1.05,maxWidth:1300}}>Lembrar<br/>para <span style={{color:C.gold}}>preparar.</span></div></Reveal><Reveal delay={45} style={{fontSize:36,lineHeight:1.4,maxWidth:1100,marginTop:45}}>Monitoramento, informação e preparação<br/>das comunidades fazem diferença.</Reveal></AbsoluteFill>;
 if(mode==='regional')return <AbsoluteFill style={{color:C.white,background:'linear-gradient(180deg,rgba(7,28,40,.9),transparent 42%,transparent 70%,rgba(7,28,40,.75))',padding:'70px 110px'}}><Reveal><Kicker>UM DESASTRE NO OCEANO ÍNDICO</Kicker><div style={{fontSize:72,fontWeight:800}}>{scene.headline}</div><div style={{fontSize:32,color:C.muted,marginTop:18}}>{scene.detail}</div></Reveal></AbsoluteFill>;
 if(mode==='archive')return <AbsoluteFill style={{color:C.white,background:'linear-gradient(0deg,rgba(4,17,26,.97),rgba(4,17,26,.68) 24%,transparent 55%)',justifyContent:'flex-end',padding:'0 110px 88px'}}><Reveal><Kicker>{scene.id==='satellite'?'LANDSAT 5 · 21 DEZ 2004 / 6 JAN 2005':scene.id.startsWith('aid')?'BANDA ACEH · JANEIRO 2005':'ACEH · 6 JANEIRO 2005'}</Kicker><div style={{fontSize:69,fontWeight:800,lineHeight:1.08,maxWidth:1510}}>{scene.headline}</div><div style={{fontSize:32,marginTop:22,maxWidth:1300,color:C.muted}}>{scene.detail}</div></Reveal></AbsoluteFill>;
 return <AbsoluteFill style={{color:C.white,background:'linear-gradient(180deg,rgba(7,28,40,.96),rgba(7,28,40,.55) 25%,transparent 51%)',padding:'70px 110px'}}><Reveal><Kicker>{mode==='subduction'?'CORTE TECTÔNICO · ILUSTRAÇÃO 3D':'COSTA GENÉRICA · ILUSTRAÇÃO 3D'}</Kicker><div style={{fontSize:68,fontWeight:800}}>{scene.headline}</div><div style={{fontSize:32,marginTop:18,maxWidth:1350,color:C.muted}}>{scene.detail}</div></Reveal></AbsoluteFill>;
};
export const DocumentaryTransition:React.FC<{scene:Scene}>=({scene})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),n=scene.durationSec*fps;
 const opacity=Math.max(interpolate(f,[0,9],[1,0],clamp),interpolate(f,[n-(scene.documentary==='closing'?40:10),n-1],[0,1],clamp));
 return <AbsoluteFill style={{background:C.ink,opacity,pointerEvents:'none'}}/>;
};
export const DocumentaryGraphics:React.FC<{scene:Scene;motion:MotionSettings}>=({scene,motion})=>{
 const f=useCurrentFrame(),{fps}=useVideoConfig(),p=curve('cinematic')(Math.min(1,f/(scene.durationSec*fps-1)));
 const mode=scene.documentary;
 const wave=(offset:number,amp:number)=>Array.from({length:151},(_,i)=>{const x=i*10;const y=320-Math.sin((x/1500)*Math.PI*5.2-p*4+offset)*amp*Math.exp(-(((x-800)/1400)**2));return `${i?'L':'M'}${x},${y}`}).join(' ');
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at 75% 65%,#133c49,#071c28 75%)',color:C.white,padding:'86px 110px',transform:motion.enabled?`scale(${1+.018*p}) translateX(${-6*p}px)`:'none'}}>
  <Head scene={scene}/>
  {mode==='displacement'&&<>
   <Reveal delay={38} style={{fontSize:35,maxWidth:680,lineHeight:1.4,marginTop:45}}>O movimento vertical do fundo<br/>desloca a coluna d’água.</Reveal>
   <svg width="1550" height="510" viewBox="0 0 1550 510" style={{position:'absolute',left:190,top:415}}>
    <defs><linearGradient id="water" x2="0" y2="1"><stop stopColor="#429da9" stopOpacity=".7"/><stop offset="1" stopColor="#163d4c"/></linearGradient></defs>
    <path d={`M0 110 Q400 110 600 ${110-60*p} Q800 ${110-110*p} 1000 110 T1550 110 L1550 380 L0 380Z`} fill="url(#water)" stroke={C.teal} strokeWidth="3"/>
    <path d={`M0 365 L620 365 L870 ${365-65*p} L1550 ${365-65*p} L1550 490 L0 490Z`} fill="#927c62" stroke="#d0b58c" strokeWidth="3"/>
    {[720,880,1040].map((x,i)=>{
      const tip=240-45*p;
      return <path key={x} d={`M${x-4} 320V${tip+22}H${x-14}L${x} ${tip}L${x+14} ${tip+22}H${x+4}V320Z`} fill={C.gold} stroke="#071b26" strokeWidth="3" strokeLinejoin="round" opacity={interpolate(f,[35+i*10,65+i*10],[0,1],clamp)}/>;
    })}
    <text x="80" y="210" fill={C.white} fontSize="29">ÁGUA</text><text x="90" y="450" fill={C.white} fontSize="29">FUNDO OCEÂNICO</text><text x="1120" y="240" fill={C.gold} fontSize="27">DESLOCAMENTO</text>
   </svg>
  </>}
  {mode==='waves'&&<>
   <Reveal delay={32} style={{fontSize:43,color:C.gold,marginTop:45}}>A primeira onda pode não ser a maior.</Reveal>
   <svg width="1660" height="510" viewBox="0 0 1500 510" style={{position:'absolute',left:110,top:420}}><path d={wave(1,35)} fill="none" stroke="#2b626f" strokeWidth="2"/><path d={wave(0,80)} fill="none" stroke={C.teal} strokeWidth="5"/>
    {[.1,.43,.76].map((v,i)=><g key={i} transform={`translate(${250+i*450},${70})`} opacity={interpolate(f,[30+i*25,60+i*25],[0,1],clamp)}><circle r="32" stroke={C.gold} fill="none" strokeWidth="2"/><text y="11" textAnchor="middle" fill={C.gold} fontSize="30">{i+1}</text></g>)}
   </svg><div style={{position:'absolute',bottom:100,fontSize:28,color:C.muted}}>Ondas sucessivas · desenho conceitual, sem escala de altura ou tempo</div>
  </>}
  {mode==='impact'&&<>
   <Reveal delay={30} style={{marginTop:55,display:'flex',alignItems:'baseline',gap:34}}><div style={{fontSize:185,fontWeight:800,color:C.gold}}>+220 mil</div><div style={{fontSize:46,lineHeight:1.2}}>mortos ou<br/>desaparecidos</div></Reveal>
   <Reveal delay={65} style={{display:'flex',alignItems:'center',gap:38,marginTop:35,borderTop:'1px solid #37616b',paddingTop:35}}><div style={{fontSize:112,fontWeight:700,color:C.teal}}>14</div><div style={{fontSize:34,lineHeight:1.45,maxWidth:950}}>países atingidos.<br/><span style={{color:C.muted}}>O número reúne os países afetados pelo desastre.</span></div></Reveal>
  </>}
  {mode==='warning'&&<>
   <Reveal delay={30} style={{display:'flex',gap:35,alignItems:'baseline',marginTop:50}}><span style={{fontSize:58,color:C.muted}}>2004</span><span style={{color:C.teal,fontSize:60}}>→</span><span style={{fontSize:102,color:C.gold,fontWeight:800}}>2005</span><span style={{fontSize:30,lineHeight:1.4,maxWidth:760}}>Criação da coordenação regional<br/>do sistema de alerta do Índico.</span></Reveal>
   <div style={{display:'flex',gap:42,alignItems:'center',marginTop:65}}>{['SENSORES','CENTROS DE ALERTA','COMUNIDADES'].map((s,i)=><React.Fragment key={s}>{i>0&&<Reveal delay={70+i*18} style={{color:C.gold,fontSize:50}}>→</Reveal>}<Reveal delay={60+i*18} style={{width:430,border:'1px solid #386774',borderRadius:16,padding:'42px 20px',textAlign:'center',background:'#10313e'}}><svg width="150" height="100" viewBox="0 0 150 100">{i===0?<><path d="M75 25V80M50 80H100M35 50Q75 10 115 50M20 35Q75-20 130 35" stroke={C.teal} strokeWidth="5" fill="none"/><circle cx="75" cy="24" r="8" fill={C.gold}/></>:i===1?<><rect x="20" y="12" width="110" height="65" rx="8" fill="none" stroke={C.teal} strokeWidth="4"/><path d="M40 55L55 42L70 52L90 25L112 38M60 90H90M75 77V90" stroke={C.gold} strokeWidth="4" fill="none"/></>:<>{[35,75,115].map(x=><g key={x}><circle cx={x} cy="28" r="13" fill={C.gold}/><path d={`M${x-18} 85V60Q${x} 38 ${x+18} 60V85`} fill="none" stroke={C.teal} strokeWidth="5"/></g>)}</>}</svg><div style={{fontSize:25,letterSpacing:1,marginTop:25}}>{s}</div></Reveal></React.Fragment>)}</div>
  </>}
 </AbsoluteFill>;
};
