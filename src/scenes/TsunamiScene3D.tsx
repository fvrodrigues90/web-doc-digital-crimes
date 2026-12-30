import {AbsoluteFill} from 'remotion';
import {ProjectedIndicators} from '../overlays/ProjectedIndicators';
import {subductionIndicators} from '../maps/indicator-projection.mjs';
import {Atmosphere3D} from '../atmosphere/Atmosphere3D';
import React,{useEffect,useLayoutEffect,useMemo,useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame,useVideoConfig,staticFile,useDelayRender,cancelRender} from 'remotion';
import * as THREE from 'three';
import {CameraRig} from './CityDisaster3D';
import {windowProgress} from '../motion/scene-time';
import {curve} from '../motion/curves';
import type {Scene,MediaAsset,MotionSettings,Vector3} from '../types';
const Slab:React.FC<{points:number[][];color:string}>=({points,color})=>{
 const geometry=useMemo(()=>{const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:13,bevelEnabled:false});g.translate(0,0,-6.5);return g},[JSON.stringify(points)]);
 return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={1} flatShading/></mesh>;
};
const houses=Array.from({length:28},(_,i)=>({x:2+(i%4)*3.1,z:-9+Math.floor(i/4)*3,h:1+(i%3)*.45}));
export const TsunamiScene3D:React.FC<{scene:Scene;texture?:MediaAsset;motion:MotionSettings}>=({scene,texture,motion})=>{
 const f=useCurrentFrame(),{width,height,fps}=useVideoConfig(),t=windowProgress(f,fps,scene.durationSec,scene.actionWindow),p=curve('cinematic')(windowProgress(f,fps,scene.durationSec,scene.cameraWindow));
 const {delayRender,continueRender}=useDelayRender();
 const [handle]=useState(()=>texture?delayRender('Loading CC0 coastal surface'):null),[sand,setSand]=useState<THREE.Texture|null>(null);
 useEffect(()=>{if(!texture)return;new THREE.TextureLoader().load(staticFile(texture.path),tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,2);setSand(tex)},undefined,e=>cancelRender(new Error(String(e))))},[texture?.path]);
 useLayoutEffect(()=>{if(sand&&handle!==null)continueRender(handle)},[sand]);
 const a=motion.enabled&&scene.cameraEnabled!==false?p:0;
 let position=scene.cameraStart.map((v,i)=>v+(scene.cameraEnd[i]-v)*a) as Vector3;
 const angle=a*(scene.orbitDegrees??12)*Math.PI/180,dx=position[0]-scene.lookAt[0],dz=position[2]-scene.lookAt[2];
 position=[scene.lookAt[0]+dx*Math.cos(angle)-dz*Math.sin(angle),position[1],scene.lookAt[2]+dx*Math.sin(angle)+dz*Math.cos(angle)];
 const action=scene.timelineControlled?scene.intensityStart+(scene.intensityEnd-scene.intensityStart)*t:t;
 const front=-9+19*curve('cinematic')(scene.timelineControlled?action:Math.max(0,Math.min(1,(t-.12)/.82))),lift=.65*curve('cinematic')(scene.timelineControlled?action:Math.max(0,Math.min(1,(t-.15)/.65)));
 if(texture&&!sand)return null;
 return <AbsoluteFill><ThreeCanvas width={width} height={height} camera={{fov:43,position:scene.cameraStart,near:.1,far:150}} gl={{antialias:true,alpha:false}} style={{background:'#0c2937'}}>
  <color attach="background" args={['#0c2937']}/><CameraRig position={position} target={scene.lookAt}/><ambientLight intensity={1.5}/><directionalLight position={[-12,25,18]} intensity={2.6}/><hemisphereLight args={['#d4f6f1','#284353',1.2]}/>
  {scene.documentary==='subduction'?<group position={[0,-1.5,0]}>
   <Slab points={[[-15,-1],[-4,-1],[9,-7],[9,-9],[-4,-3],[-15,-3]]} color="#bb9872"/>
   <group position={[0,lift,0]}><Slab points={[[0,0],[15,0],[15,-5],[5,-5],[-1,-2]]} color="#607c73"/>
    <mesh position={[8,.12,0]}><boxGeometry args={[14,.22,13]}/><meshStandardMaterial map={sand} color="#8f9c79" roughness={1}/></mesh>
   </group>
   <mesh position={[-6,1.4,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[19,13]}/><meshStandardMaterial color="#4ebac6" transparent opacity={.55} roughness={.4} side={THREE.DoubleSide}/></mesh>
   {scene.indicatorStyle!=='contrast'&&<group position={[-6+1.2*p,-.5,7]} rotation={[0,0,-.3]}><mesh><boxGeometry args={[4,.14,.14]}/><meshBasicMaterial color="#ffba76"/></mesh><mesh position={[2.2,0,0]} rotation={[0,0,-Math.PI/2]}><coneGeometry args={[.4,.9,3]}/><meshBasicMaterial color="#ffba76"/></mesh></group>}
   {scene.indicatorStyle!=='contrast'&&<mesh position={[3,-1.4+lift,6.7]} rotation={[0,0,-.38]}><boxGeometry args={[7,.1,.15]}/><meshBasicMaterial color="#ffba76"/></mesh>}
  </group>:<>
   <mesh position={[5,-.45,0]}><boxGeometry args={[38,.8,29]}/><meshStandardMaterial color="#a4a78d" map={sand} roughness={1}/></mesh>
   <mesh position={[-11,-.01,0]}><boxGeometry args={[12,.15,29]}/><meshStandardMaterial color="#1a778e" roughness={.6}/></mesh>
   {[-5,1,7].map(z=><mesh key={z} position={[6,.01,z]}><boxGeometry args={[22,.05,.7]}/><meshStandardMaterial color="#485e5e"/></mesh>)}
   {houses.map((b,i)=><group key={i} position={[b.x,0,b.z]}><mesh position={[0,b.h/2,0]}><boxGeometry args={[1.7,b.h,1.65]}/><meshStandardMaterial color={['#e2dac4','#b7c9bf','#87a8ac'][i%3]} flatShading/></mesh><mesh position={[0,b.h+.35,0]} rotation={[0,Math.PI/4,0]}><coneGeometry args={[1.45,.75,4]}/><meshStandardMaterial color={['#99705a','#7c5d55','#506d77'][i%3]} flatShading/></mesh></group>)}
   {scene.timelineControlled&&Array.from({length:5},(_,i)=><group key={`car-${i}`} position={[Math.max(1+i*1.7,front-2-i*.5),front>1+i*1.7?.48:.26,-5+(i%3)*6]} rotation={[0,front>1+i*1.7?t*.65:0,0]}><mesh><boxGeometry args={[1.15,.4,.55]}/><meshStandardMaterial color={['#e4cc9b','#d8e8e2','#815f54'][i%3]}/></mesh><mesh position={[0,.27,0]}><boxGeometry args={[.55,.22,.45]}/><meshStandardMaterial color="#506e78"/></mesh></group>)}
   {Array.from({length:10},(_,i)=><group key={i} position={[.2+(i%2)*1.3,0,-12+i*2.7]}><mesh position={[0,1.1,0]}><cylinderGeometry args={[.1,.14,2.2,5]}/><meshStandardMaterial color="#816d55"/></mesh><mesh position={[0,2.2,0]}><coneGeometry args={[.85,1.2,5]}/><meshStandardMaterial color="#436d5a" flatShading/></mesh></group>)}
   <mesh position={[(front-17)/2,.22,0]}><boxGeometry args={[front+17,.35,29]}/><meshStandardMaterial color="#44aabd" transparent opacity={.78} roughness={.5}/></mesh>
   <mesh position={[front,.49,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.6,.6,29,6,1,false,0,Math.PI]}/><meshStandardMaterial color="#9be2da" flatShading/></mesh>
   {Array.from({length:6},(_,i)=><mesh key={i} position={[front-2-i*1.7,.43,0]}><boxGeometry args={[.045,.025,28]}/><meshBasicMaterial color="#b5e7dd" transparent opacity={.4-i*.05}/></mesh>)}
  </>}
 <Atmosphere3D cue={scene.atmosphereCues?.find(c=>f>=c.fromFrame&&f<c.toFrame)}/>
 </ThreeCanvas>{scene.documentary==='subduction'&&scene.indicatorStyle==='contrast'&&<ProjectedIndicators indicators={subductionIndicators(p,lift)} position={position} target={scene.lookAt}/>}</AbsoluteFill>;
};
