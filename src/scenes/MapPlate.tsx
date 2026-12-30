import React from 'react';
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import * as turf from '@turf/turf';
import {geographicLerp,plateTransform} from '../maps/geo-core.mjs';
import {windowProgress} from '../motion/scene-time';
import {curve} from '../motion/curves';
import type {Scene,MotionSettings} from '../types';
// Exact flat-Mercator projection of the fixed, local MapLibre PNG plate.
// Geographic centre and approved easing stay seekable; no live WebGL is needed in final export.
export const MapPlate:React.FC<{scene:Scene;motion:MotionSettings;allowLegacy?:boolean}>=({scene,motion,allowLegacy=false})=>{
 const f=useCurrentFrame(),{width,height,fps}=useVideoConfig(),shot=scene.map!;
 const p=motion.enabled&&scene.cameraEnabled!==false?curve(scene.cameraPreset||motion.preset)(windowProgress(f,fps,scene.durationSec,scene.cameraWindow)):0;
 if(!shot.plate&&!allowLegacy)throw new Error('Regenere a base do mapa: calibração geográfica ausente.');
 const camera=geographicLerp(shot.start.center,shot.end.center,p);
 const baseZoom=Math.max(shot.start.zoom,shot.end.zoom);
 const plate=shot.plate||{projection:'mercator' as const,center:turf.midpoint(shot.start.center,shot.end.center).geometry.coordinates as [number,number],zoom:baseZoom,width:Math.min(4096,width*2),height:Math.min(4096,height*2),worldSize:512*2**baseZoom,signature:'legacy-v4',sha256:'',references:[]};
 const {scale,x,y}=plateTransform(camera,shot.start.zoom+(shot.end.zoom-shot.start.zoom)*p,plate,width,height);
 const plateW=plate.width,plateH=plate.height;
 return <AbsoluteFill style={{background:'#0b2433',overflow:'hidden'}}><Img src={staticFile(shot.platePath!)} style={{position:'absolute',width:plateW,height:plateH,transformOrigin:'0 0',transform:`translate(${x}px,${y}px) scale(${scale})`}}/></AbsoluteFill>;
};
