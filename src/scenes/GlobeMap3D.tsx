import {TypographyDirector,safeArea,contrastRatio} from '../directors/TypographyDirector.mjs';
import React,{useEffect,useLayoutEffect,useMemo,useState,useRef} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,staticFile,useCurrentFrame,useVideoConfig,useDelayRender,cancelRender} from 'remotion';
import * as THREE from 'three';
import {lonLatToWorld,geographicLerp,routeSamples,clamp01,routePositionAt,partialRouteSamples} from '../maps/geo-core.mjs';
import {layoutMapLabels} from '../maps/label-layout.mjs';
import {windowProgress} from '../motion/scene-time';
import {curve} from '../motion/curves';
import type {Scene,MotionSettings,TypographyConfig} from '../types';
const R=5;
const IncomingTrajectory:React.FC<{target:[number,number];progress:number}>=({target,progress})=>{
 const [lon,lat]=target;
 const start=new THREE.Vector3(...lonLatToWorld([lon-18,lat+14],R,3800));
 const end=new THREE.Vector3(...lonLatToWorld(target,R,300));
 const tip=start.clone().lerp(end,progress);
 const direction=tip.clone().sub(start);
 const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
 if(progress<=.001)return null;
 return <group>
  <mesh position={start.clone().lerp(tip,.5)} quaternion={rotation}>
   <cylinderGeometry args={[.013,.013,direction.length(),10]}/><meshBasicMaterial color="#ffb875"/>
  </mesh>
  <mesh position={tip}><sphereGeometry args={[.043,12,8]}/><meshBasicMaterial color="#fff0c7"/></mesh>
 </group>;
};
const Trace:React.FC<{coordinates:[number,number][];progress:number}>=({coordinates,progress})=>{
 const geometry=useMemo(()=>{
  const partial=partialRouteSamples(coordinates,progress),count=partial.length;
  const points=partial.map(p=>new THREE.Vector3(...lonLatToWorld(p,R,35)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(8,count),.014,5,false);
 },[coordinates,progress]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return progress>.001?<mesh geometry={geometry}><meshBasicMaterial color="#ffba76"/></mesh>:null;
};
export const GlobeMap3D:React.FC<{scene:Scene;motion:MotionSettings;typography?:TypographyConfig}>=({scene,motion,typography})=>{
 const svgRef=useRef<SVGSVGElement>(null);
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),shot=scene.map!;
 const {delayRender,continueRender}=useDelayRender();
 const [loading]=useState(()=>delayRender('Loading georeferenced globe'));
 const [texture,setTexture]=useState<THREE.Texture|null>(null);
 useEffect(()=>{new THREE.TextureLoader().load(staticFile(shot.globeTexturePath||'data/blue-marble-v2.jpg'),t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.minFilter=THREE.LinearMipmapLinearFilter;setTexture(t)},undefined,e=>cancelRender(new Error(String(e))))},[]);
 useLayoutEffect(()=>{if(texture)continueRender(loading)},[texture]);
 const progress=clamp01(frame/Math.max(1,scene.durationSec*fps-1));
 const p=motion.enabled&&scene.cameraEnabled!==false?curve(scene.cameraPreset||motion.preset)(windowProgress(frame,fps,scene.durationSec,scene.cameraWindow)):0;
 const a=shot.camera3d!.start,b=shot.camera3d!.end;
 const eye=geographicLerp(a.position.slice(0,2),b.position.slice(0,2),p),target=geographicLerp(a.target,b.target,p);
 const altitude=a.position[2]+(b.position[2]-a.position[2])*p,roll=(a.roll||0)+((b.roll||0)-(a.roll||0))*p;
 const camera=useMemo(()=>new THREE.PerspectiveCamera(43,width/height,.01,200),[width,height]);
 // Both the globe and the SVG labels use this exact camera matrix on this frame.
 camera.position.set(...lonLatToWorld(eye,R,altitude));camera.up.set(0,1,0);camera.lookAt(new THREE.Vector3(...lonLatToWorld(target,R)));camera.rotateZ(roll*Math.PI/180);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const coordinates=useMemo(()=>routeSamples(shot.route),[shot.route]);
 const reveal=shot.routeReveal||[.12,.85],traceProgress=clamp01((progress-reveal[0])/(reveal[1]-reveal[0]));
 const pins=(shot.points||[]).map((point,i)=>{
  const position=new THREE.Vector3(...lonLatToWorld(point.coordinate,R,22));
  const visible=position.clone().normalize().dot(camera.position.clone().sub(position))>0;
  const q=position.clone().project(camera);
  const x=(q.x+1)*width/2,y=(1-q.y)*height/2;
  const age=frame/fps-(point.revealSec??i*.3),opacity=point.hideSec!==undefined&&frame/fps>=point.hideSec?0:clamp01(age/.3);
  return {point,position,x,y,opacity,visible:visible&&q.z<1&&x>20&&x<width-20&&y>20&&y<height-20};
 });
 const font=typography?.enabled?new TypographyDirector().select({role:'map-label',text:'MAP',config:{width,height,typography}}):null,safe=font?safeArea({width,height},typography):null;
 const labelSize=(font?font.size:27)*(font?Math.min(width,height)/1080:1);
 const labels=layoutMapLabels(pins.filter(p=>p.visible&&p.opacity>0).map(p=>({...p,label:p.point.label,preferredOffset:p.point.globeLabelOffset})),{width,height,...(font?{fontSize:font.size*Math.min(width,height)/1080,lineHeight:font.size*1.12*Math.min(width,height)/1080,widthFactor:font.size*.57*Math.min(width,height)/1080,minX:safe.x,maxX:width-safe.x,minY:Math.max(safe.y,height*.24),maxY:height-safe.y}: {})});
 useLayoutEffect(()=>{if(!texture||!font||!svgRef.current)return;const nodes=Array.from(svgRef.current.querySelectorAll<SVGTextElement>('text[data-font]')).map(el=>{const b=el.getBBox(),style=getComputedStyle(el),rect=el.previousElementSibling as SVGRectElement,box=rect.getBBox();if(b.width>box.width-10||b.x<safe.x-1||b.x+b.width>width-safe.x+1||b.y<safe.y-1||b.y+b.height>height-safe.y+1)cancelRender(new Error('Map typography exceeds its safe label box: '+el.textContent));return {text:el.textContent,role:'map-label',font:font.family,computedFamily:style.fontFamily,fontSize:style.fontSize,contrast:contrastRatio('#f0f7f1','#283a45'),x:b.x,y:b.y,width:b.width,height:b.height,safeX:safe.x,safeY:safe.y,overflow:false};});if((typography as any)?.audit)console.log('LP_PRESENTATION_AUDIT '+JSON.stringify({frame,width,height,fonts:Array.from(document.fonts as any).map((f:any)=>({family:f.family,weight:f.weight,status:f.status})),nodes}));},[texture,frame,labels.length,typography,width,height]);
 if(!texture)return <AbsoluteFill style={{background:'#071c28'}}/>;
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at center,#133c49,#071c28 80%)'}}>
  <ThreeCanvas width={width} height={height} dpr={2} camera={camera} gl={{antialias:true,alpha:true}}>
   <ambientLight intensity={1.65}/><directionalLight position={[14,12,20]} intensity={1.6}/>
   <mesh><sphereGeometry args={[R,256,160]}/>
    {shot.globeTexturePath && shot.globeTexturePath!=='data/blue-marble-v2.jpg'
     ? <meshStandardMaterial map={texture} roughness={1} metalness={0}/>
     : <shaderMaterial uniforms={{earth:{value:texture}}}
        vertexShader={`varying vec2 st; varying vec3 n; varying vec3 eye;
         void main(){st=uv;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.0);eye=-v.xyz;gl_Position=projectionMatrix*v;}`}
        fragmentShader={`uniform sampler2D earth; varying vec2 st; varying vec3 n; varying vec3 eye;
         void main(){
          vec3 unit=normalize(n),viewDir=normalize(eye);
          vec3 texel=pow(texture2D(earth,st).rgb,vec3(1./2.2));
          float ocean=smoothstep(.02,.20,texel.b-texel.r);
          vec3 land=texel*vec3(1.10,1.12,1.04)+vec3(.029,.065,.045);
          vec3 sea=vec3(.035,.112,.177)+texel*vec3(.63,.64,.57);
          float z=clamp(dot(unit,viewDir),0.,1.);
          float shade=dot(unit,normalize(vec3(-.44,.48,.86)));
          float gloss=pow(max(0.,dot(unit,normalize(vec3(-.48,.24,1.)))),26.);
          vec3 value=mix(land,sea,ocean)*(.52+.61*max(0.,shade))+ocean*gloss*vec3(.075,.115,.13);
          value+=pow(1.-z,3.15)*vec3(.13,.39,.59)+pow(1.-z,11.)*vec3(.27,.36,.37);
          gl_FragColor=vec4(value,1.);
         }`}/>}
   </mesh>
   {shot.showRoute&&<Trace coordinates={coordinates} progress={traceProgress}/>}
   {shot.incomingTrajectory&&<IncomingTrajectory target={shot.incomingTrajectory.target} progress={clamp01((progress-shot.incomingTrajectory.reveal[0])/(shot.incomingTrajectory.reveal[1]-shot.incomingTrajectory.reveal[0]))}/>}
   {pins.map(({point,position,opacity},i)=>{
    const normal=position.clone().normalize(),quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
    return <group key={i} position={position} scale={opacity}>
     <mesh><sphereGeometry args={[point.epicenter?.045:.032,12,8]}/><meshBasicMaterial color="#ffba76"/></mesh>
     <mesh quaternion={quaternion}><ringGeometry args={[.065,.078,32]}/><meshBasicMaterial color="#ffba76" transparent opacity={.5} side={THREE.DoubleSide}/></mesh>
    </group>;
   })}
   {shot.showRoute&&traceProgress>.001&&<mesh position={lonLatToWorld(routePositionAt(coordinates,traceProgress),R,42)}><sphereGeometry args={[.04,12,8]}/><meshBasicMaterial color="#fff2cf"/></mesh>}
  </ThreeCanvas>
  <svg ref={svgRef} width={width} height={height} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
   {labels.map(({point,x,y,box,lines,opacity},i)=><g key={i} opacity={opacity}>
    <path d={`M${x},${y} L${Math.max(box.x,Math.min(box.x+box.w,x))},${Math.max(box.y,Math.min(box.y+box.h,y))}`} fill="none" stroke="#b7d4cf" strokeWidth="1.5"/>
    <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#071c28" fillOpacity=".87" rx="5"/>
    <text x={box.x+12} y={box.y+(font?labelSize:30)} fill="#f0f7f1" style={{fontFamily:font?`"${font.family}"`:"Arial",fontSize:labelSize,fontWeight:font?font.weight:700}} data-font={font?.family}>{lines.map((line,j)=><tspan key={j} x={box.x+12} dy={j?(font?labelSize*1.12:31):0}>{line}</tspan>)}</text>
   </g>)}
  </svg>
 </AbsoluteFill>;
};
