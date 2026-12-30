import {legacyMaterial} from '../directors/legacy-material.mjs';
import {sampleInstances,motionErrors,followPose} from '../directors/action-motion.mjs';
import {Atmosphere3D} from '../atmosphere/Atmosphere3D';
import React,{useEffect,useLayoutEffect,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {clone as cloneModel} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,cancelRender,staticFile,useCurrentFrame,useVideoConfig,useDelayRender} from 'remotion';
import {Cinematic3DCamera} from '../directors/Cinematic3DCamera';
import {interpolatePoint, keyframeCamera} from '../directors/model-camera-path';
import {windowProgress} from '../motion/scene-time';
import {curve} from '../motion/curves';
import {ModelDetailMarkers} from '../overlays/ModelDetailMarkers';
import type {Scene,MediaAsset,MotionSettings} from '../types';
const modelCache=new Map<string,Promise<THREE.Group>>();
const cachedModel=(path:string)=>{if(!modelCache.has(path))modelCache.set(path,new GLTFLoader().register(legacyMaterial).loadAsync(staticFile(path)).then(g=>g.scene));return modelCache.get(path)!;};
export const ModelScene3D:React.FC<{scene:Scene;assets?:MediaAsset[];model?:MediaAsset;texture?:MediaAsset;environment?:MediaAsset;motion:MotionSettings}>=({scene,assets=[],model,texture,environment,motion})=>{
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig();
 const {delayRender,continueRender}=useDelayRender();
 const [handle]=useState(()=>delayRender('Load licensed 3D assets'));
 const errors=motionErrors(scene,fps);
 if(errors.length)throw Error(errors.join(', '));
 const instances=sampleInstances(scene.modelInstances||[{id:'main',assetId:model!.id,position:scene.modelPosition||[0,0,0],scale:scene.modelScale||1}],frame);
 const [loaded,setLoaded]=useState<{objects:THREE.Object3D[];texture?:THREE.Texture;env?:THREE.Texture}|null>(null);
 useEffect(()=>{
  const load=<T,>(loader:{load:(url:string,ok:(x:T)=>void,progress:undefined,error:(e:unknown)=>void)=>unknown},path:string)=>new Promise<T>((ok,no)=>loader.load(staticFile(path),ok,undefined,no));
  Promise.all([Promise.all(instances.map(i=>{const a=assets.find(a=>a.id===i.assetId&&a.type==="model")||(model?.id===i.assetId?model:undefined);if(!a)throw new Error(`Missing repository model ${i.assetId}`);return cachedModel(a.path).then(g=>cloneModel(g));})),texture?load(new THREE.TextureLoader(),texture.path):undefined,environment?load(new RGBELoader(),environment.path):undefined]).then(([objects,tex,env])=>{
   if(tex)tex.colorSpace=THREE.SRGBColorSpace;
   if(env)env.mapping=THREE.EquirectangularReflectionMapping;
   setLoaded({objects,texture:tex,env});
  }).catch(e=>cancelRender(e instanceof Error?e:new Error(String(e))));
 },[model?.path,JSON.stringify(scene.modelInstances),texture?.path,environment?.path]);
 useLayoutEffect(()=>{if(loaded)continueRender(handle)},[loaded,handle,continueRender]);
 const moving=motion.enabled&&scene.cameraEnabled!==false;
 const t=moving?curve(scene.cameraPreset||motion.preset)(windowProgress(frame,fps,scene.durationSec,scene.cameraWindow)):0;
 const fov=scene.cameraFov||41;
 const path=scene.modelCameraPath;
 const basePose=path?.length ? keyframeCamera(path,moving?frame:0) : {
  position:interpolatePoint(scene.cameraStart,scene.cameraEnd,t),
  target:interpolatePoint(scene.lookAt,scene.cameraTargetEnd||scene.lookAt,t),
 };

 const pose=moving?followPose(scene,instances,basePose):basePose;
 return <AbsoluteFill><ThreeCanvas width={width} height={height} camera={{position:pose.position,fov,near:.05,far:500}} gl={{antialias:true}} style={{background:'#9ebec5'}}>
  <color attach="background" args={['#9ebec5']}/>
  <Cinematic3DCamera start={pose.position} end={pose.position} target={pose.target} frames={scene.durationSec*fps} progress={0}/>
  <ambientLight intensity={1.5}/><directionalLight intensity={2.4} position={[9,15,10]}/>
  <Atmosphere3D cue={scene.atmosphereCues?.find(c=>frame>=c.fromFrame&&frame<c.toFrame)}/>
  {loaded&&<>
   {loaded.env&&<primitive object={loaded.env} attach="environment"/>}
   {loaded.objects.map((object,i)=><primitive key={instances[i].id} object={object} scale={instances[i].scale??1} rotation={instances[i].rotation||[0,0,0]} position={instances[i].position}/>)}
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.03,0]}><planeGeometry args={[80,80]}/><meshStandardMaterial color="#425e59" map={loaded.texture}/></mesh>
  </>}
 </ThreeCanvas>
 {loaded&&scene.modelDetailMarkers?.length ? <ModelDetailMarkers markers={scene.modelDetailMarkers} instances={instances}
   position={pose.position} target={pose.target} fov={fov} frame={frame} width={width} height={height}/> : null}
 </AbsoluteFill>;
};
