import React from 'react';
import {AbsoluteFill, Composition, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/source-sans-3/latin-600.css';
import '@fontsource/newsreader/latin-400.css';
import {GlobeMap3D} from '../scenes/GlobeMap3D';
import motion from '../../config/production-settings.json';
import sample from '../../public/data/atlas/el-alamein/atlas.json';
import type {MotionSettings, Scene} from '../types';
import {EditorialAtlas, type AtlasLayer, type RegionalAtlas} from './EditorialAtlas';

type Layer = AtlasLayer;
type Atlas = RegionalAtlas & {
  center:number[]; region:string; locator?:string; fps?:number;
  globeSeconds:number; mapSeconds:number; metersPerPixel:number;
};
type Props = {atlas:Atlas};
const ink = '#102a37', paper = '#f8f0de', accent = '#f3ba73';
const sans = '"Source Sans 3", sans-serif', serif = '"Newsreader", Georgia, serif';
const ramp = (n:number) => Math.max(0,Math.min(1,n));
const ease = (n:number) => {const p=ramp(n); return p*p*(3-2*p);};

function Drawing({layer,time}:{layer:Layer;time:number}) {
  const progress=ease((time-layer.at)/0.62);
  if (progress===0) return null;
  const {kind,color,label} = layer;
  if (layer.paths) {
    const area=kind==='region'||kind==='territory';
    return <g opacity={progress}>
      {layer.paths.map((d,i)=><path key={i} d={d} fill={area?color:'none'} fillRule="evenodd"
        fillOpacity={0.32} stroke={color} strokeWidth={area?2.4:4.5}
        strokeDasharray={layer.dash} strokeLinejoin="round" strokeLinecap="round"/>)}
    </g>;
  }
  const [x,y]=layer.xy!;
  const [dx,dy]=layer.offset??[0,0];
  const anchor=dx===0?'middle':dx<0?'end':'start';
  return <g transform={`translate(${x} ${y})`} opacity={progress}>
    {kind==='point'&&<><circle r={10} fill={color} stroke={ink} strokeWidth={4}/><circle r={18} fill="none" stroke={paper} strokeWidth={2}/></>}
    {kind==='ring'&&<ellipse rx={layer.radius??42} ry={(layer.radius??42)*0.72} fill="none"
      stroke={color} strokeWidth={4} pathLength={1} strokeDasharray={`${progress} 1`}/>}
    {(dx!==0||dy!==0)&&<path d={`M0,0 L${dx*.7},${dy} L${dx},${dy}`} stroke={ink} strokeWidth={3} fill="none"/>}
    <text x={dx+(dx===0?0:dx<0?-7:7)} y={dy} textAnchor={anchor} dominantBaseline="central"
      fontFamily={sans} fontWeight={600} fontSize={kind==='point'?38:32} fill={color}
      stroke={ink} strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">{label}</text>
  </g>;
}

function RegionalMap({atlas}:{atlas:Atlas}) {
  const {fps}=useVideoConfig(), time=useCurrentFrame()/fps;
  const targetKm=155*atlas.metersPerPixel/1000;
  const unit=10**Math.floor(Math.log10(targetKm));
  const scaleKm=unit*([5,2,1].find(n=>n*unit<=targetKm)??1);
  const scaleWidth=scaleKm*1000/atlas.metersPerPixel;
  const legend=atlas.layers.filter(l=>l.legend).sort((a,b)=>a.at-b.at);
  return <AbsoluteFill style={{background:ink,display:'flex',flexDirection:'row',fontFamily:sans,color:paper}}>
    <div style={{width:480,boxSizing:'border-box',padding:'85px 42px 65px 66px',background:'linear-gradient(150deg,#173948,#0b202b)',position:'relative'}}>
      <div style={{fontSize:26,color:accent,letterSpacing:1.5}}>{atlas.period}</div>
      <div style={{fontFamily:serif,fontSize:74,lineHeight:1.04,margin:'24px 0'}}>{atlas.title}</div>
      <div style={{fontSize:31,lineHeight:1.26,color:'#dfdfd4'}}>{atlas.caption}</div>
      <div style={{marginTop:58,borderTop:'1px solid #70828a',paddingTop:27,fontSize:24,color:'#cbdbdf'}}>Legenda</div>
      {legend.map((l,i)=><div key={i} style={{display:'flex',alignItems:'center',gap:17,marginTop:18,
        opacity:ease((time-l.at)/.55),fontSize:27,lineHeight:1.12}}>
        <svg width="39" height="28" style={{flexShrink:0}}>
          {l.kind==='point'?<circle cx="19" cy="14" r="8" fill={l.color} stroke={paper} strokeWidth="2"/>:
            l.kind==='line'||l.kind==='river'?<path d="M2 21 Q11 3 20 13 T37 7" fill="none" stroke={paper} strokeWidth="7"/>:
            <rect x="4" y="3" width="30" height="21" rx="2" fill={l.color} stroke={paper} strokeDasharray={l.dash} strokeWidth="1.5"/>}
          {(l.kind==='river'||l.kind==='line')&&<path d="M2 21 Q11 3 20 13 T37 7" fill="none" stroke={l.color} strokeWidth="4"/>}
        </svg><span>{l.legend}{l.kind==='territory'&&l.period?` · ${l.period}`:''}</span>
      </div>)}
      <div style={{position:'absolute',left:66,bottom:66,fontSize:25,color:'#c2d2d5'}}>
        <svg width={scaleWidth+5} height="14" style={{display:'block'}}><path d={`M2 2 V10 H${scaleWidth+2} V2`} fill="none" stroke="currentColor" strokeWidth="2.5"/></svg>
        {scaleKm} km
      </div>
    </div>
    <div style={{position:'relative',width:1440,height:1080,overflow:'hidden'}}>
      <Img src={staticFile(atlas.plate)} style={{position:'absolute',inset:0,width:1440,height:1080}}/>
      <svg width="1440" height="1080" style={{position:'absolute',inset:0}}>
        {atlas.layers.map((layer,i)=><Drawing key={i} layer={layer} time={time}/>)}
        <g transform="translate(1350 85)" fill={paper} stroke={ink} strokeWidth={3} paintOrder="stroke">
          <path d="M0 0 L-9 29 L0 24 L9 29 Z"/><text textAnchor="middle" y="-9" fontFamily={sans} fontSize={25}>N</text>
        </g>
      </svg>
    </div>
  </AbsoluteFill>;
}

export function HistoryAtlas({atlas}:Props) {
  const {fps}=useVideoConfig(), [lon,lat]=atlas.center;
  const globeFrames=Math.round(atlas.globeSeconds*fps);
  const shot={durationSec:atlas.globeSeconds,map:{renderMode:'globe-3d',showRoute:false,route:[[lon-1,lat],[lon,lat]],
    points:[{coordinate:[lon,lat],label:atlas.locator??atlas.region,revealSec:0.45,globeLabelOffset:[44,-32]}],
    camera3d:{start:{position:[lon-20,lat+11,19500],target:[lon-10,lat+4]},end:{position:[lon,lat,7900],target:[lon,lat]}}}} as Scene;
  return <AbsoluteFill style={{background:ink}}>
    {globeFrames>0&&<Sequence durationInFrames={globeFrames}>
      <GlobeMap3D scene={shot} motion={motion.camera as MotionSettings}/>
      <div style={{position:'absolute',left:82,bottom:85,color:paper,textShadow:'0 3px 12px #071923'}}>
        <div style={{fontFamily:sans,fontSize:29,color:accent}}>{atlas.period}</div>
        <div style={{fontFamily:serif,fontSize:80,marginTop:12}}>{atlas.region}</div>
      </div>
    </Sequence>}
    <Sequence from={globeFrames}>{atlas.editorial?<EditorialAtlas atlas={atlas}/>:<RegionalMap atlas={atlas}/>}</Sequence>
  </AbsoluteFill>;
}

export const AtlasComposition=()=><Composition id="HistoryAtlas" component={HistoryAtlas}
  width={1920} height={1080} fps={30} durationInFrames={420} defaultProps={sample as Props}
  calculateMetadata={({props})=>{
    const fps=props.atlas.fps??30;
    return {fps,durationInFrames:Math.round(props.atlas.globeSeconds*fps)+Math.round(props.atlas.mapSeconds*fps)};
  }}/>;
