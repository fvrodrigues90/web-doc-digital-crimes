import {Atmosphere3D} from '../atmosphere/Atmosphere3D';
import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {windowProgress} from '../motion/scene-time';
import {curve,type CurveName} from '../motion/curves';
import type {Scene, Simulation, Vector3, VideoConfig} from '../types';

const smoothstep = (t: number) => {const x = Math.max(0, Math.min(1, t)); return x*x*(3-2*x);};
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const blend = (a: Vector3, b: Vector3, t: number): Vector3 => [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

// Every frame is computed from frame number: no timer, no random state, no physics engine.
export const CameraRig: React.FC<{position: Vector3; target: Vector3}> = ({position,target}) => {
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
  }, [camera,position[0],position[1],position[2],target[0],target[1],target[2]]);
  return null;
};

const buildings = Array.from({length: 36}, (_, i) => ({
  x: (i%6 - 2.5)*2.65,
  z: (Math.floor(i/6)-2.5)*2.75,
  h: 1.8 + ((i*11)%9)*0.48,
  color: ['#557187','#8096a1','#415c76','#bbc0b6'][i%4],
}));

const City: React.FC<{simulation: Simulation; intensity: number; frame: number; styleType: VideoConfig['style']}> = ({simulation,intensity,frame,styleType}) => {
  const flood = simulation === 'flood';
  const materialRoughness = styleType === 'low-poly' ? 0.9 : 0.66;
  return <>
    <ambientLight intensity={1.55} />
    <directionalLight position={[9,19,11]} intensity={2.4} />
    <hemisphereLight args={['#c7eaff','#34534e',1.1]} />
    <mesh position={[0,-0.22,0]} rotation={[-Math.PI/2,0,0]}>
      <planeGeometry args={[75,75]} />
      <meshStandardMaterial color="#547163" roughness={1} />
    </mesh>
    {[-1,0,1].map((j)=><mesh key={'rdz'+j} position={[j*8.0,-0.17,0]}>
      <boxGeometry args={[0.85,0.08,24]} />
      <meshStandardMaterial color="#34454e" roughness={1}/>
    </mesh>)}
    {[-1,0,1].map((j)=><mesh key={'rdx'+j} position={[0,-0.165,j*8.05]}>
      <boxGeometry args={[24,0.07,0.85]} />
      <meshStandardMaterial color="#34454e" roughness={1}/>
    </mesh>)}
    {buildings.map((b,i) => {
      const quake = !flood ? Math.max(0,intensity)*Math.sin(frame*0.31 + i*1.31)*0.07 : 0;
      const wobble = !flood ? intensity*Math.sin(frame*0.23+i)*0.026 : 0;
      return <group key={i} position={[b.x+quake,0,b.z]} rotation={[wobble,0,wobble*0.6]}>
        <mesh position={[0,b.h/2,0]}>
          <boxGeometry args={[1.65,b.h,1.65]} />
          <meshStandardMaterial flatShading color={b.color} roughness={materialRoughness} />
        </mesh>
        <mesh position={[0,b.h+0.06,0]}>
          <boxGeometry args={[1.76,0.12,1.76]} />
          <meshStandardMaterial color="#b5cbd0" roughness={0.9}/>
        </mesh>
        {[0,1,2].map((floor)=><mesh key={floor} position={[0,Math.min(b.h-0.3,0.6+floor*0.9),0.831]}>
          <boxGeometry args={[1.15,0.16,0.026]} />
          <meshBasicMaterial color="#a4d8e2" transparent opacity={0.7}/>
        </mesh>)}
      </group>;
    })}
    {flood ? <>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,intensity,0]}>
        <planeGeometry args={[75,75]} />
        <meshStandardMaterial color="#0b90ad" transparent opacity={0.73} roughness={0.28} metalness={0.05} side={THREE.DoubleSide} depthWrite={false}/>
      </mesh>
      {Array.from({length:6},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[i*2.7-8.0,intensity+0.014,i*1.1-4]}>
        <torusGeometry args={[0.65+0.14*Math.sin(frame*0.1+i),0.022,4,48]}/>
        <meshBasicMaterial color="#a9edf8" transparent opacity={0.28}/>
      </mesh>)}
    </> : <>
      {intensity>0.05 ? <mesh position={[0,-0.13,0]} rotation={[0,Math.PI/6,0]}>
        <boxGeometry args={[Math.max(0.08,intensity*0.16),0.02,21]}/>
        <meshBasicMaterial color="#162525"/>
      </mesh> : null}
    </>}
  </>;
};

export const CityDisaster3D: React.FC<{scene: Scene; simulation: Simulation; styleType: VideoConfig['style'];preset?:CurveName;cameraEnabled?:boolean}> = ({scene,simulation,styleType,preset='cinematic',cameraEnabled=true}) => {
  const frame=useCurrentFrame();
  const {fps,width,height}=useVideoConfig();
  const progress=smoothstep(windowProgress(frame,fps,scene.durationSec,scene.actionWindow));
  const intensity=lerp(scene.intensityStart,scene.intensityEnd,progress);
  const cameraT=cameraEnabled?curve(preset)(windowProgress(frame,fps,scene.durationSec,scene.cameraWindow)):0;
  let cameraPosition=blend(scene.cameraStart,scene.cameraEnd,cameraT);
  if(cameraEnabled&&scene.cameraMode==='orbit') {
   const angle=Math.sin(cameraT*Math.PI)*(scene.orbitDegrees??14)*Math.PI/180;
   const dx=cameraPosition[0]-scene.lookAt[0],dz=cameraPosition[2]-scene.lookAt[2];
   cameraPosition=[scene.lookAt[0]+dx*Math.cos(angle)-dz*Math.sin(angle),cameraPosition[1],scene.lookAt[2]+dx*Math.sin(angle)+dz*Math.cos(angle)];
  }
  return <ThreeCanvas width={width} height={height} camera={{fov: height>width ? 47 : 41,position:scene.cameraStart,near:0.1,far:250}} gl={{antialias:true,alpha:false}} style={{backgroundColor:'#0d2937'}}>
    <CameraRig position={cameraPosition} target={scene.lookAt}/>
    <City simulation={simulation} intensity={intensity} frame={frame} styleType={styleType}/>
  <Atmosphere3D cue={scene.atmosphereCues?.find(c=>frame>=c.fromFrame&&frame<c.toFrame)}/></ThreeCanvas>;
};
