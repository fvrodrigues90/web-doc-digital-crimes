import React, {useId} from 'react';
import {AbsoluteFill, Easing, Img, staticFile, useCurrentFrame} from 'remotion';
import {cameraPresets} from '../../camera-presets.js';

export type AtlasLayer = {
  id?: string; kind: string; at: number; label: string; color: string;
  xy?: number[]; paths?: string[]; offset?: number[]; radius?: number;
  legend?: string; period?: string; dash?: string;
  atFrame?: number; untilFrame?: number; revealFrames?: number;
  strokeWidth?: number; pattern?: string; status?: string; iconPath?: string;
  modelPlate?: {path: string};
};

export type RegionalAtlas = {
  title: string; period: string; caption: string; plate: string; layers: AtlasLayer[];
  editorial?: boolean; technicalFixture?: boolean; legendTitle?: string; approxLabel?: string; schematicLabel?: string;
  visualProfile?: 'topographic-2d'|'terrain-3d';
  calibration?: {width:number;height:number};
  metersPerPixel?: number;
  surfaceCover?: {period: string; screenCredit?: string};
  camera?: {settleFrame: number; startScale: number; endScale: number};
};

const INK = '#101f2a';
const PAPER = '#f5ebd6';
const ACCENT = '#e9bd72';
const SANS = '"Source Sans 3", sans-serif';
const SERIF = '"Newsreader", Georgia, serif';
const CAMERA_EASE = Easing.bezier(...cameraPresets.cinematic);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const eased = (value: number) => {const t = clamp(value); return t*t*(3-2*t);};

const area = (layer: AtlasLayer) => layer.kind==='territory'||layer.kind==='region';
const progress = (frame: number, layer: AtlasLayer) => frame >= layer.untilFrame! ? 0
  : eased((frame-layer.atFrame!+1)/layer.revealFrames!);

function Mark({layer, frame, full}:{layer: AtlasLayer;frame: number;full:boolean}) {
  const id = useId();
  const amount=progress(frame,layer);
  if (!amount) return null;
  if (area(layer) && layer.paths) {
    const hatch = layer.pattern==='side-b' ? 'M-4 4L4-4M0 14L14 0M10 18L18 10'
      : layer.pattern==='contested' ? 'M0 7H14M7 0V14' : 'M-4 10L4 18M0 0L14 14M10-4L18 4';
    return <g opacity={amount} fillRule="evenodd">
      <defs><pattern id={id} width="28" height="28" patternUnits="userSpaceOnUse">
        <path d={hatch} transform="scale(2)" stroke={layer.color} strokeWidth=".65" opacity=".35"/>
      </pattern></defs>
      {layer.paths.map((d,i)=><g key={i}>
        <path d={d} fill={layer.color} fillOpacity={full ? .12 : .19} stroke={INK} strokeWidth={full?4:6}
          strokeDasharray={layer.dash || undefined} strokeLinejoin="round"/>
        <path d={d} fill={layer.pattern ? `url(#${id})` : 'none'} stroke={layer.color} strokeWidth="2.8"
          strokeDasharray={layer.dash || undefined} strokeLinejoin="round"/>
      </g>)}
    </g>;
  }
  if (layer.paths) {
    const width=layer.strokeWidth??4;
    return <g>
      <defs><mask id={id} maskUnits="userSpaceOnUse" x="-50" y="-50" width={full?2020:1540} height="1180">
        {layer.paths.map((d,i)=><path key={i} d={d} fill="none" stroke="white" strokeWidth={width+10}
          pathLength={1} strokeDasharray={`${amount} 1`} strokeLinejoin="round"/>)}
      </mask></defs>
      <g mask={`url(#${id})`} strokeDasharray={layer.dash || undefined} strokeLinejoin="round" strokeLinecap="round">
        {layer.paths.map((d,i)=><g key={i}>
          <path d={d} fill="none" stroke={INK} strokeWidth={width+4}/>
          <path d={d} fill="none" stroke={layer.color} strokeWidth={width}/>
        </g>)}
      </g>
    </g>;
  }
  if (!layer.xy) return null;
  const [x,y]=layer.xy, [dx,dy]=layer.offset??[50,-32];
  const side=Math.sign(dx);
  const textX=dx+side*8;
  return <g transform={`translate(${x} ${y})`} opacity={amount}>
    {layer.kind==='ring'&&<circle r={layer.radius??36} fill="none" stroke={layer.color} strokeWidth={4}/>}
    {(dx!==0||dy!==0)&&layer.kind!=='label'&&<g>
      <path d={`M0,0 L${dx*.73},${dy} H${dx}`} fill="none" stroke={INK} strokeWidth="6"/>
      <path d={`M0,0 L${dx*.73},${dy} H${dx}`} fill="none" stroke={layer.color} strokeWidth="2.3"/>
    </g>}
    {layer.kind!=='label'&&<circle r={8} fill={layer.color} stroke={INK} strokeWidth={3}/>}
    {layer.modelPlate
      ? <image href={staticFile(layer.modelPlate.path)} x={-58} y={-99} width={116} height={103}/>
      : layer.iconPath&&<g transform={`translate(0 ${-30+6*(1-amount)})`}>
        <defs><mask id={id} x="-26" y="-26" width="52" height="52" maskUnits="userSpaceOnUse"
          style={{maskType:'alpha'}}>
          <image href={staticFile(layer.iconPath)} x="-26" y="-26" width="52" height="52"/>
        </mask></defs>
        <rect x="-27" y="-27" width="54" height="54" rx="12" fill={INK} stroke={layer.color} strokeWidth={2}/>
        <rect x="-26" y="-26" width="52" height="52" fill={layer.color} mask={`url(#${id})`}/>
      </g>}
    <text x={textX} y={dy} textAnchor={side===0?'middle':side===1?'start':'end'} dominantBaseline="central"
      fontFamily={SANS} fontWeight="600" fontSize={30} fill={PAPER} stroke={INK} strokeWidth={7}
      paintOrder="stroke" strokeLinejoin="round">{layer.label}</text>
  </g>;
}

export function EditorialAtlas({atlas}:{atlas: RegionalAtlas}) {
  const frame=useCurrentFrame();
  const full=Boolean(atlas.visualProfile);
  const mapWidth=atlas.calibration?.width??1440;
  const mapHeight=atlas.calibration?.height??1080;
  const cam=atlas.camera!;
  const fraction=cam.settleFrame===0 ? 1 : CAMERA_EASE(clamp(frame/cam.settleFrame));
  const scale=cam.startScale+(cam.endScale-cam.startScale)*fraction;
  const meters=atlas.metersPerPixel! / scale;
  const targetKm=138*meters/1000;
  const step=10**Math.floor(Math.log10(targetKm));
  const km=step*([5,2,1].find(n=>n*step<=targetKm)??1);
  const scaleWidth=km*1000/meters;
  const legend=new Map<string,{sample:AtlasLayer; colors:Set<string>; opacity:number; status?:string}>();
  for(const layer of atlas.layers){
    const opacity=progress(frame,layer);
    if(!layer.legend||opacity===0)continue;
    const group=legend.get(layer.legend);
    if(!group)legend.set(layer.legend,{sample:layer,colors:new Set([layer.color]),opacity,status:layer.status});
    else{
      group.colors.add(layer.color);
      group.opacity=Math.max(opacity,group.opacity);
      if(layer.status==='schematic'||layer.status==='approximate'&&group.status!=='schematic')
        group.status=layer.status;
    }
  }
  // Color fields and corridors sit below symbols, regardless of their cue order.
  const drawOrder=[...atlas.layers.filter(area),...atlas.layers.filter(l=>!area(l)&&l.paths),
                  ...atlas.layers.filter(l=>!l.paths)];
  return <AbsoluteFill style={{background:INK,color:PAPER,fontFamily:SANS,display:'flex',flexDirection:'row'}}>
    <div style={full?{position:'absolute',left:52,top:50,zIndex:1,padding:'11px 22px',
      borderLeft:'4px solid #e9bd72',borderRadius:4,background:'rgba(10,23,32,.89)'}:
      {width:480,padding:'75px 38px 54px 52px',boxSizing:'border-box',background:'linear-gradient(151deg,#203642,#12222c)'}}>
      <div style={{color:ACCENT,fontSize:26,letterSpacing:1.25}}>{atlas.period}</div>
      <div style={{fontFamily:SERIF,fontSize:full?49:64,lineHeight:1.03,marginTop:full?5:23}}>{atlas.title}</div>
    </div>
    {(!full||legend.size>0)&&<div style={full?{position:'absolute',left:52,bottom:42,zIndex:1,
      padding:'10px 18px',borderRadius:5,maxWidth:560,background:'rgba(10,23,32,.91)'}:
      {position:'absolute',left:52,top:320,width:386}}>
      {!full&&<div style={{fontSize:29,lineHeight:1.18,marginTop:22,color:'#d4e0dc'}}>{atlas.caption}</div>}
      {legend.size>0&&<div style={full?{}:{marginTop:30,borderTop:'1px solid #516573',paddingTop:17}}>
        <div style={{fontSize:22,color:'#a3bec3',marginBottom:13}}>{atlas.legendTitle??'Legenda'}</div>
        <div style={full&&legend.size>6?{display:'grid',gridTemplateColumns:'1fr 1fr',columnGap:18}:undefined}>
        {Array.from(legend).map(([label,group])=>{
          const {sample:layer,colors,opacity,status}=group;
          return <div key={label} style={{display:'flex',alignItems:'center',
          gap:12,minHeight:34,fontSize:24,lineHeight:1.12,opacity}}>
          <svg width="36" height="24" style={{flexShrink:0}}>
            {colors.size===2? [...colors].map((color,i)=><circle key={color} cx={10+i*16} cy="12" r="5.5"
              fill={color} stroke={PAPER} strokeWidth="1.4"/>)
              :colors.size>2? <circle cx="18" cy="12" r="7" fill="#b3bfbd" stroke={PAPER} strokeWidth="1.6"/>
              :area(layer)? <rect x="3" y="3" width="30" height="18" rx="2" fill={layer.color}
              fillOpacity=".34" stroke={layer.color} strokeWidth="2.5" strokeDasharray={layer.dash || undefined}/>
              :layer.paths? <path d="M2 17L13 7 21 15 34 8" stroke={layer.color} strokeWidth="3.5"
                strokeDasharray={layer.dash || undefined} fill="none"/>
              :<circle cx="18" cy="12" r="7" fill={layer.color} stroke={PAPER} strokeWidth="1.6"/>}
          </svg>
          <span>{label}{status==='approximate'?` · ${atlas.approxLabel??'aprox.'}`:
            status==='schematic'?` · ${atlas.schematicLabel??atlas.approxLabel??'esquema'}`:''}</span>
        </div>;})}</div>
      </div>}
    </div>}
    <div style={{width:mapWidth,height:mapHeight,position:'relative',overflow:'hidden',isolation:'isolate'}}>
      <div style={{position:'absolute',inset:0,transform:`scale(${scale})`}}>
        <Img src={staticFile(atlas.plate)} style={{width:mapWidth,height:mapHeight,position:'absolute',inset:0}}/>
        <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} width={mapWidth} height={mapHeight} style={{position:'absolute',inset:0}}>
          {drawOrder.map(layer=><Mark key={layer.id} layer={layer} frame={frame} full={full}/>)}
        </svg>
      </div>
      {atlas.visualProfile!=='terrain-3d'&&<svg width="40" height="64" viewBox="0 0 40 64" style={{position:'absolute',right:33,top:32}}>
        <text x="20" y="18" textAnchor="middle" fontFamily={SANS} fontSize="23" fill={PAPER} stroke={INK}
          paintOrder="stroke" strokeWidth="4">N</text>
        <path d="M20 25L9 53L20 47L31 53Z" fill={PAPER} stroke={INK} strokeWidth="3"/>
      </svg>}
      {atlas.surfaceCover?.screenCredit&&<div style={{position:'absolute',left:34,bottom:26,fontSize:22,
        background:INK,padding:'4px 10px',color:PAPER}}>{atlas.surfaceCover.screenCredit}</div>}
      {!atlas.technicalFixture&&atlas.visualProfile!=='terrain-3d'&&Number.isFinite(scaleWidth)&&<div style={{position:'absolute',right:30,bottom:26,
        background:INK,padding:'7px 12px',fontSize:21,textAlign:'center',color:PAPER}}>
        <svg width={scaleWidth+6} height="12" style={{display:'block'}}>
          <path d={`M3 2V9H${scaleWidth+3}V2`} stroke={PAPER} strokeWidth="2" fill="none"/>
        </svg>
        {km} km
      </div>}
    </div>
  </AbsoluteFill>;
}
