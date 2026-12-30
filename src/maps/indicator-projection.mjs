import {PerspectiveCamera,Vector3} from 'three';
// Reuse the actual scene camera/target; never offset a scientific anchor in pixels.
export function projectIndicators(indicators,{position,target,width,height,fov=43,near=.1,far=150}){
 const camera=new PerspectiveCamera(fov,width/height,near,far);camera.position.set(...position);camera.lookAt(new Vector3(...target));camera.updateProjectionMatrix();camera.updateMatrixWorld();
 return indicators.map(item=>{const points=item.points.map(p=>{const v=new Vector3(...p).project(camera);return {x:(v.x+1)*width/2,y:(1-v.y)*height/2,z:v.z};});return {...item,points,visible:points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>-1&&p.z<1)};});
}
export function subductionIndicators(progress,lift){const angle=-.3,center=[-6+1.2*progress,-2,7],along=x=>[center[0]+x*Math.cos(angle),center[1]+x*Math.sin(angle),center[2]],fault=x=>[3+x*Math.cos(-.38),-2.9+lift+x*Math.sin(-.38),6.7];return [{id:'plate-motion',kind:'arrow',points:[along(-2),along(2.65)]},{id:'fault-trace',kind:'line',points:[fault(-3.5),fault(3.5)]}];}
