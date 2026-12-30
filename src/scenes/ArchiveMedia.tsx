import {Video} from '@remotion/media';
import {mediaAtmosphereEffects} from '../atmosphere/effects';
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame,useVideoConfig} from 'remotion';
import {MotionFrame} from '../motion/MotionFrame';
import {DrawAnnotations} from '../overlays/DrawAnnotations';
import {insetStill} from '../directors/scene-focus.mjs';
import type {MediaAsset, Scene, MotionSettings} from '../types';
export const photoAnnotations = (scene:Scene,asset?:MediaAsset) =>
 asset?.type==='image'&&scene.perspective!=='human-pov'
   ?(scene.annotations||[]).filter(c=>c.photo?.assetId===asset.id&&c.photo.sourceSha256===asset.sha256
     &&c.photo.sourceUrl===asset.sourcePage):[];
export const ArchiveMedia: React.FC<{scene: Scene; asset: MediaAsset;motion:MotionSettings;annotationAudio?:boolean}> =
({scene,asset,motion,annotationAudio=false}) => {
 const {fps,width,height}=useVideoConfig(),frame=useCurrentFrame(),cue=scene.atmosphereCues?.find(c=>frame>=c.fromFrame&&frame<c.toFrame),effects=mediaAtmosphereEffects(cue,frame,fps);
 const style: React.CSSProperties={width:'100%',height:'100%',objectFit:scene.fit || 'contain'};
 const media=asset.type==='video'&&effects.length?<Video src={staticFile(asset.path)} trimBefore={Math.round((scene.trimStartSec || 0)*fps)} muted style={style} effects={effects}/>:asset.type==='video'?<OffthreadVideo src={staticFile(asset.path)} trimBefore={Math.round((scene.trimStartSec || 0)*fps)} muted style={style}/>:<Img src={staticFile(asset.path)} style={style} effects={effects.length?effects:undefined}/>;
 const camera={...(scene.motion||motion),preset:scene.cameraPreset||(scene.motion||motion).preset,enabled:(scene.motion||motion).enabled&&scene.cameraEnabled!==false&&!insetStill(scene,asset,{width,height})};
 const imageCues=photoAnnotations(scene,asset);
 const imageBox=scene.displayBox??{width,height};
 const native=imageCues[0]?.photo;
 const scale=native?(scene.fit==='cover'?Math.max:Math.min)(imageBox.width/native.width,imageBox.height/native.height):1;
 const content=<>{media}{native&&<div style={{position:'absolute',pointerEvents:'none',
   left:(imageBox.width-native.width*scale)/2,top:(imageBox.height-native.height*scale)/2,
   width:native.width*scale,height:native.height*scale}}>
   <DrawAnnotations cues={imageCues} includeAudio={annotationAudio}/>
 </div>}</>;
 return <AbsoluteFill style={{backgroundColor:scene.atmosphericBackground?'transparent':'#07171f',alignItems:'center',justifyContent:'center'}}> 
  <div style={scene.displayBox?{position:'absolute',left:scene.displayBox.x,top:scene.displayBox.y,width:scene.displayBox.width,height:scene.displayBox.height}: {position:'absolute',inset:0}}>
  {asset.type==='image'||scene.timelineControlled&&scene.cameraEnabled?<MotionFrame motion={camera} durationSec={scene.durationSec} window={scene.cameraWindow}>{content}</MotionFrame>:content}
  </div>
 </AbsoluteFill>;
};
