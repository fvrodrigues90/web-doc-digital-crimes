import React,{useLayoutEffect,useState} from 'react';
import {AbsoluteFill,Composition,cancelRender,continueRender,delayRender,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useLoader,useThree} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';

type Label={start:number;kicker:string;title:string;caption:string};
type Props={width:number;height:number;fps:number;seconds:number;labels:Label[];azimuth:[number,number];radius:number;elevation:number;horizontal:boolean;warm:boolean};
const defaults:Props={width:1920,height:1080,fps:30,seconds:30,labels:[],azimuth:[-.5,.85],radius:3,elevation:.72,horizontal:true,warm:true};
function Gallery({p,props,ready}:{p:number;props:Props;ready:()=>void}){
 const {gl,scene,camera}=useThree();
 const gltf=useLoader(GLTFLoader,staticFile('display.glb'));
 const group=React.useMemo(()=>{
  const object=gltf.scene.clone(true);
  const bounds=new THREE.Box3().setFromObject(object), size=bounds.getSize(new THREE.Vector3());
  if(props.horizontal && size.y>Math.max(size.x,size.z))object.rotateZ(Math.PI/2);
  const box=new THREE.Box3().setFromObject(object),c=box.getCenter(new THREE.Vector3());
  object.position.sub(new THREE.Vector3(c.x,box.min.y,c.z));object.position.y+=.08;
  return object;
 },[gltf,props.horizontal]);
 const centerY=React.useMemo(()=>new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()).y,[group]);
 useLayoutEffect(()=>{
  const room=new RoomEnvironment(),generator=new THREE.PMREMGenerator(gl);
  const environment=generator.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=.75;

  return ()=>{scene.environment=null;room.dispose();environment.dispose();generator.dispose();};
 },[gl,scene]);
 useLayoutEffect(()=>{
  const s=p*p*(3-2*p),angle=props.azimuth[0]+(props.azimuth[1]-props.azimuth[0])*s;
  const r=props.radius*(1-.12*Math.sin(Math.PI*p));
  camera.position.set(r*Math.sin(angle),props.elevation+.20*Math.cos(Math.PI*p),r*Math.cos(angle));
  camera.lookAt(0,centerY-.02,0);camera.updateMatrixWorld();
  gl.render(scene,camera);ready();
 },[camera,p,props,centerY,scene,gl,ready]);
 return <>
  <hemisphereLight args={['#e7edf2','#646d72',1.15]}/>
  <directionalLight position={[-2,4,3]} color={props.warm?'#ffdfac':'#dee9fa'} intensity={1.7+.45*Math.sin(p*Math.PI)}/>
  <directionalLight position={[3,2,-2]} color="#9bd9ec" intensity={3.5}/>
  <primitive object={group}/>
  <mesh position={[0,.008,0]}><cylinderGeometry args={[1.18,1.22,.13,96]}/><meshStandardMaterial color="#35434a" metalness={.36} roughness={.52}/></mesh>
  <mesh position={[0,-.067,0]}><cylinderGeometry args={[1.20,1.17,.025,96]}/><meshStandardMaterial color="#9c845f" metalness={.65} roughness={.4}/></mesh>
  <mesh position={[0,-.12,0]}><cylinderGeometry args={[1.16,1.16,.1,96]}/><meshStandardMaterial color="#1d2a30" roughness={.55}/></mesh>
 </>;
}
const GalleryPreview:React.FC<Props>=props=>{
 const frame=useCurrentFrame(),{fps,width,height,durationInFrames}=useVideoConfig();
 const [fonts]=useState(()=>delayRender('Load exhibition typography'));
 const [model]=useState(()=>delayRender('Load licensed model and gallery environment'));
 const ready=React.useCallback(()=>continueRender(model),[model]);
 React.useEffect(()=>{Promise.all([['Gallery Serif','newsreader-latin-400-normal'],['Gallery Sans','source-sans-3-latin-400-normal']].map(async([name,file])=>{
  const face=await new FontFace(name,'url('+staticFile(file+'.woff2')+')').load();(document.fonts as FontFaceSet & {add:(font:FontFace)=>FontFaceSet}).add(face);
 })).then(()=>continueRender(fonts)).catch(cancelRender);},[fonts]);
 const index=Math.max(0,props.labels.filter(l=>l.start<=frame/fps).length-1), label=props.labels[index];
 const local=label?frame-label.start*fps:0, until=((props.labels[index+1]?.start??props.seconds)*fps)-frame;
 const opacity=Math.min(1,(local+4)/20,until/13);
 const cw=Math.round(width*.65);
 return <AbsoluteFill style={{background:'radial-gradient(ellipse at 72% 42%,#39505a 0%,#23363e 32%,#13252d 60%,#0b1720 97%)',color:'#f2ecdf',fontFamily:'Gallery Sans'}}>
  <div style={{position:'absolute',right:0,top:0,width:cw,height}}>
   <ThreeCanvas width={cw} height={height} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true}} camera={{fov:35,near:.05,far:80}}>
    <React.Suspense fallback={null}><Gallery p={frame/Math.max(1,durationInFrames-1)} props={props} ready={ready}/></React.Suspense>
   </ThreeCanvas>
  </div>
  {label&&<div style={{position:'absolute',left:'5.2%',top:'34%',width:'33%',opacity,transform:'translateY('+((1-opacity)*8)+'px)'}}>
   <div style={{color:'#dbc497',fontSize:height*.027,letterSpacing:3.2,textTransform:'uppercase'}}>{label.kicker}</div>
   <div style={{fontFamily:'Gallery Serif',fontSize:height*.095,lineHeight:1.06,margin:'28px 0 18px',letterSpacing:-2}}>{label.title}</div>
   <div style={{width:64,height:3,background:'#bba77f',marginBottom:24}}/>
   <div style={{maxWidth:'91%',color:'#dee4df',fontSize:height*.034,lineHeight:1.28}}>{label.caption}</div>
  </div>}
 </AbsoluteFill>;
};
registerRoot(()=> <Composition id="ModelGallery" component={GalleryPreview} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={defaults}
 calculateMetadata={({props})=>({width:props.width,height:props.height,fps:props.fps,durationInFrames:Math.round(props.seconds*props.fps)})}/>);
