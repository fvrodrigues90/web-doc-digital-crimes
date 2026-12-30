import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import type {Scene} from '../types';
// Only scene-specific editorial copy. No persistent channel name or credits.
export const SceneHUD: React.FC<{scene: Scene}> = ({scene}) => {
 const frame=useCurrentFrame();
 const opacity=interpolate(frame,[0,16],[0,1],{extrapolateRight:'clamp'});
 return <div style={{position:'absolute',left:'5%',bottom:'9%',maxWidth:'65%',color:'#f4faf9',padding:'24px 32px',background:'linear-gradient(90deg,rgba(4,20,30,.88),rgba(4,20,30,.32))',borderLeft:'4px solid #76dfcd',opacity,fontFamily:'Arial'}}>
  <div style={{fontSize:48,fontWeight:800,lineHeight:1.15}}>{scene.headline}</div>
  {scene.detail&&<div style={{fontSize:25,lineHeight:1.4,marginTop:12}}>{scene.detail}</div>}
 </div>;
};
