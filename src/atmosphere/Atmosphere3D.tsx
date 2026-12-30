import React,{useContext,useEffect,useLayoutEffect,useRef} from 'react';
import {useCurrentFrame,useVideoConfig,useDelayRender,cancelRender} from 'remotion';
import {EffectComposer,EffectComposerContext,Bloom,ChromaticAberration} from '@react-three/postprocessing';
import {Vector2} from 'three';
import {atmosphereState} from '../directors/AtmosphereDirector.mjs';
import type {AtmosphereCue} from '../types';
// React postprocessing initializes passes after ThreeCanvas' first advance.
// Wait for those passes, then explicitly commit the same Remotion frame with
// delta=0. No temporal effects, ticker, accumulated time or independent useFrame.
const CommitPostFrame:React.FC=()=>{
 const {composer}=useContext(EffectComposerContext),frame=useCurrentFrame();
 const {delayRender,continueRender}=useDelayRender(),hold=useRef<number|null>(null);
 useLayoutEffect(()=>{hold.current=delayRender('Commit deterministic postprocessing frame '+frame);return()=>{if(hold.current!==null)continueRender(hold.current);};},[frame,composer,delayRender,continueRender]);
 useEffect(()=>{try{composer.render(0);if(hold.current!==null){continueRender(hold.current);hold.current=null;}}catch(e){cancelRender(e);}},[frame,composer,continueRender]);
 return null;
};
export const Atmosphere3D:React.FC<{cue?:AtmosphereCue}>=({cue})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig();if(!cue)return null;const s=atmosphereState(cue,frame,fps);
 return <>
  <directionalLight position={[11+Math.sin(frame/fps*.12)*2,17,12]} color="#d3ebe7" intensity={.16*s.light*s.opacity}/>
  <hemisphereLight args={['#9fc6d0','#152b35',.08*s.light*s.opacity]}/>
  {s.active&&(s.bloom>.01||s.chromatic>.02)&&<EffectComposer enabled={false} multisampling={0} enableNormalPass={false}>
   <Bloom intensity={s.bloom} luminanceThreshold={.87} luminanceSmoothing={.18} mipmapBlur={false} resolutionScale={.25}/>
   <ChromaticAberration offset={new Vector2(s.chromatic*.00025,s.chromatic*.00015)} radialModulation={false} modulationOffset={.5}/>
   <CommitPostFrame/>
  </EffectComposer>}
 </>;
};
