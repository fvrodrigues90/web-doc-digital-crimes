import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {cancelRender, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Cinematic3DCamera} from '../directors/Cinematic3DCamera';
import type {MediaAsset, Scene, Vector3} from '../types';

const models = new Map<string, Promise<THREE.Group>>();
const loadModel = (path: string) => {
  if (!models.has(path)) models.set(path, new GLTFLoader().loadAsync(staticFile(path)).then(({scene}) => scene));
  return models.get(path)!;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

const EarthLimb: React.FC = () => {
  const {delayRender,continueRender}=useDelayRender();
  const [handle]=useState(()=>delayRender('Load Natural Earth texture for the approach'));
  const [surface,setSurface]=useState<THREE.Texture>();
  useEffect(()=>{
    let current=true;
    let owned:THREE.Texture|undefined;
    new THREE.TextureLoader().load(staticFile('data/globe-natural-earth.png'), texture=>{
     if(!current){texture.dispose();return;}
     texture.colorSpace=THREE.SRGBColorSpace;
     owned=texture;
     setSurface(texture);
    },undefined,error=>cancelRender(error));
    return ()=>{current=false;owned?.dispose();};
  },[]);
  useLayoutEffect(()=>{if(surface)continueRender(handle);},[surface,handle,continueRender]);
  return <group position={[11.6,-2.1,-12]} rotation={[.11,-.35,.15]}>
    {surface&&<mesh><sphereGeometry args={[8.1,64,40]}/><meshStandardMaterial map={surface} color="#c2dfff" roughness={.93}/></mesh>}
    <mesh scale={1.012}><sphereGeometry args={[8.1,64,40]}/><meshBasicMaterial color="#66b5ed" transparent opacity={.18} side={THREE.BackSide}/></mesh>
  </group>;
};

const OrbitalStars: React.FC = () => {
  const positions=useMemo(()=>new Float32Array(Array.from({length:110},(_,i)=>
    [((i*147.29)%53)-26.5,((i*89.31)%30)-15,-32-(i%3)]).flat()),[]);
  return <points>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
    <pointsMaterial color="#d6e7ff" opacity={.42} transparent size={1.7} sizeAttenuation={false}/>
  </points>;
};

const Streak: React.FC<{from: Vector3; to: Vector3; thickness: number; color: string; opacity: number}> =
  ({from, to, thickness, color, opacity}) => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const difference = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), difference.clone().normalize());
    return <mesh quaternion={rotation} position={start.lerp(end, .5)}>
      <cylinderGeometry args={[thickness * .16, thickness, difference.length(), 10]}/>
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false}/>
    </mesh>;
  };

const SeaSurface: React.FC<{time: number; swell: number}> = ({time, swell}) => {
  const mesh = useMemo(() => new THREE.PlaneGeometry(150, 150, 112, 112).rotateX(-Math.PI / 2), []);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {t: {value: 0}, pulse: {value: 0}},
    vertexShader: `uniform float t; uniform float pulse; varying vec3 worldPoint; void main(){
      vec3 p=position; float r=length(p.xz);
      float ripple=sin(p.x*0.82+p.z*0.43+t*1.8)*0.055+sin(p.z*1.22-p.x*0.18-t*1.4)*0.033;
      float radius=1.+pulse*12.; float wave=exp(-pow((r-radius)/1.8,2.))*pulse*0.7*sin((r-radius)*4.);
      p.y+=ripple+wave; worldPoint=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `uniform float t; uniform float pulse; varying vec3 worldPoint; void main(){
      vec3 p=worldPoint; float r=length(p.xz);
      float s=sin(p.x*1.9+p.z*0.8+t*2.)*0.5+sin(p.z*2.5-p.x*0.6-t)*0.5;
      float h=smoothstep(0.45,0.9,s)*0.13;
      float foam=exp(-pow((r-(1.+pulse*12.))/1.0,2.))*pulse*0.64;
      vec3 ocean=mix(vec3(0.024,0.13,0.19),vec3(0.28,0.54,0.60),max(h,foam));
      float haze=smoothstep(12.,66.,abs(p.z)); ocean=mix(ocean,vec3(0.16,0.26,0.34),haze*0.85);
      gl_FragColor=vec4(ocean,1.);
    }`,
  }), []);
  material.uniforms.t.value = time;
  material.uniforms.pulse.value = swell;
  useEffect(() => () => { mesh.dispose(); material.dispose(); }, [mesh, material]);
  return <mesh geometry={mesh} material={material}/>;
};

const Spray: React.FC<{progress: number}> = ({progress}) => {
  const particles = useMemo(() => Array.from({length: 104}, (_, index) => ({
    angle: index * 2.399963, spread: .24 + ((index * 97) % 103) / 132, height: .8 + ((index * 7) % 43) / 18,
    size: .035 + ((index * 23) % 43) / 530,
  })), []);
  if (progress <= 0) return null;
  return <>{particles.map(({angle, spread, height, size}, index) => {
    const travel = progress * spread * 6.4;
    const y = height * Math.sin(Math.PI * .77 * progress);
    return <mesh key={index} position={[travel * Math.cos(angle), y, travel * Math.sin(angle)]} scale={size}>
      <icosahedronGeometry args={[1, 0]}/>
      <meshBasicMaterial color={index % 4 ? '#b1d9dc' : '#e1f3ee'} transparent opacity={Math.max(.05, .8 - progress * .63)}/>
    </mesh>;
  })}</>;
};

const VaporPlume:React.FC<{progress:number}> = ({progress}) => {
  const texture=useMemo(()=>{
    const dimension=128, data=new Uint8Array(dimension*dimension*4);
    for(let y=0;y<dimension;y++)for(let x=0;x<dimension;x++){
      const u=x/(dimension-1)*2-1,v=y/(dimension-1)*2-1;
      const body=Math.max(0,1-u*u-v*v);
      const density=.82+.11*Math.sin(u*13+v*7)+.055*Math.sin(v*29-u*5);
      const at=(y*dimension+x)*4;
      data[at]=226;data[at+1]=238;data[at+2]=238;data[at+3]=Math.round(255*body**2.4*density);
    }
    const map=new THREE.DataTexture(data,dimension,dimension);
    map.needsUpdate=true;map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;
    return map;
  },[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <>{Array.from({length:68},(_,i)=>{
    const angle=i*2.399963, layer=((i*29)%67)/67;
    const drift=.18+(i%7)*.087, expansion=.4+layer*.98+progress*.46;
    const y=.19+layer*(2.65+progress*1.8);
    const size=1.04+layer*1.32+progress*.6+(i%4)*.16;
    const x=Math.sin(angle)*expansion*drift + .12*y;
    const z=Math.cos(angle)*expansion*drift;
    return <sprite key={i} position={[x,y,z]} scale={[size,size*.86,1]}>
      <spriteMaterial map={texture} color={i%3===0?'#a6b9bd':'#e8eeed'} transparent depthWrite={false}
        opacity={.18+(i%5)*.025} rotation={angle} />
    </sprite>;
  })}</>;
};

export const AsteroidOcean3D: React.FC<{scene: Scene; asset: MediaAsset}> = ({scene, asset}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const {delayRender, continueRender} = useDelayRender();
  const [handle] = useState(() => delayRender('Load Bennu morphology for the illustration'));
  const [object, setObject] = useState<THREE.Object3D>();
  useEffect(() => {
    loadModel(asset.path).then(base => {
      const rock = clone(base);
      const bounds = new THREE.Box3().setFromObject(rock);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      rock.position.sub(center);
      const group = new THREE.Group();
      group.add(rock);
      group.scale.setScalar(2.1 / Math.max(size.x, size.y, size.z));
      setObject(group);
    }).catch(error => cancelRender(error));
  }, [asset.path]);
  useLayoutEffect(() => { if (object) continueRender(handle); }, [object, handle, continueRender]);
  const mode = scene.asteroidMode;
  const approach=mode==='approach';
  const t = clamp(frame / Math.max(1, Math.round(scene.durationSec * fps) - 1));
  const water = mode === 'contact' || mode === 'plume';
  const velocity = !approach && mode !== 'orbit' && !water;
  const wide = mode === 'plume';
  const flight = water ? Math.min(1, t / .39) : smooth(t);
  const burst = mode === 'plume' ? .42 + t * .55 : smooth(clamp((t - .39) / .61));
  const rock: Vector3 = approach ? [-4.7+4.4*t,1.25-.95*t,-2.2*t] : mode === 'orbit' ? [0, .15, 0] : water ? [-4 * (1 - flight), 5.3 * (1 - flight) - .14, 0] :
    [-1.5 + 2.9 * flight, .96 - 1.92 * flight, 0];
  const cameraStart: Vector3 = approach ? [-.6,.1,13.8] : water ? [wide ? 12 : 8, wide ? 4.8 : 3.3, 17] :
    mode==='compression' ? [-1.5, 1.04, 9.8] : mode==='fragments' ? [-1.65, 3.1, 13] : [-2.4, 1.25, 12];
  const cameraEnd: Vector3 = approach ? [1.6,.35,11.4] : water ? [wide ? 10 : 7, wide ? 6 : 4, wide ? 20 : 15] :
    mode==='compression' ? [1.8,.9,9.7] : mode==='fragments' ? [2,2.25,11.7] : [1.1, .55, 10.4];
  const target: Vector3 = water ? [0, wide ? 3.1 : .9, 0] : [0, 0, 0];
  return <ThreeCanvas width={width} height={height} gl={{antialias:true}} camera={{position:cameraStart,fov:42,near:.05,far:240}}>
    <color attach="background" args={[water ? '#9cb8c4' : approach ? '#030914' : '#06121e']}/>
    <Cinematic3DCamera start={cameraStart} end={cameraEnd} target={target} frames={scene.durationSec*fps} progress={smooth(t)}/>
    {approach && <><OrbitalStars/><EarthLimb/></>}
    <ambientLight intensity={water ? 1.55 : .9}/>
    <directionalLight position={[-9, 8, 4]} color="#eec79d" intensity={water ? 2.5 : 3.9}/>
    <directionalLight position={[6, -1, -5]} color="#6ab6ee" intensity={1.75}/>
    {water && <SeaSurface time={frame / fps} swell={burst}/>}
    {object && (!water || (!wide && flight < 1)) && <group position={rock} rotation={[.2 + t * .45, .1 + t * 2.2, -.32 + t * .17]} scale={water ? .56 : 1}>
      <primitive object={object}/>
    </group>}
    {velocity && <>
      <Streak from={[rock[0]-4.3, rock[1]+2.2, 0]} to={rock} thickness={mode === 'compression' ? .41 : .28} color="#b15b32" opacity={.43}/>
      <Streak from={[rock[0]-3.3, rock[1]+1.68, .08]} to={rock} thickness={.13} color="#ffd399" opacity={.75}/>
      {mode === 'compression' && [0, 1, 2].map((n) => <mesh key={n} position={[rock[0]+1.05+n*.25,rock[1]-.35,0]} rotation={[0,Math.PI/2-.35,.12]}>
        <ringGeometry args={[.68+n*.14,.7+n*.16,48,1,-.92,3.1]}/>
        <meshBasicMaterial color="#94d0e8" transparent opacity={.45-n*.11} side={THREE.DoubleSide}/>
      </mesh>)}
      {mode === 'fragments' && Array.from({length: 9}, (_, i) => <mesh key={i} position={[rock[0]-.3-i*.32, rock[1]+i*(.19+(i%2)*.04), Math.sin(i)*t*.9]} scale={.06+(i%4)*.035}>
        <icosahedronGeometry args={[1, 0]}/><meshStandardMaterial color={i%3?'#b18c6a':'#ffc184'} roughness={.9}/>
      </mesh>)}
    </>}
    {water && <Spray progress={burst}/>}
    {wide && <VaporPlume progress={t}/>}
  </ThreeCanvas>;
};
