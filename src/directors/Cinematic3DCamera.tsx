import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';
import {curve} from '../motion/curves';

type Point = [number,number,number];
type Move = {start:Point; end:Point; target:Point; targetEnd?:Point; frames:number; from?:number; progress?:number};
export const Cinematic3DCamera:React.FC<Move> = ({start,end,target,targetEnd=target,frames,from=0,progress}) => {
  const frame=useCurrentFrame();
  const camera=useThree(s=>s.camera);
  const p=progress ?? curve('cinematic')(Math.max(0,Math.min(1,(frame-from)/Math.max(1,frames-1))));
  useLayoutEffect(()=>{
    const at=(a:Point,b:Point,i:number)=>a[i]+(b[i]-a[i])*p;
    camera.position.set(at(start,end,0),at(start,end,1),at(start,end,2));
    camera.lookAt(at(target,targetEnd,0),at(target,targetEnd,1),at(target,targetEnd,2));
    camera.updateMatrixWorld();
  },[camera,p,start,end,target,targetEnd]);
  return null;
};
