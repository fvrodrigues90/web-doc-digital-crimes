import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,sep,join} from 'node:path';
import {projectToPlate,plateTransform,geographicLerp} from '../src/maps/geo-core.mjs';
import {booleanPointInPolygon} from '@turf/turf';
const surfaces=new Map();
export function markerErrors(root,scene,config,settings){
 const shot=scene.map,errors=[];
 if(!Array.isArray(shot?.points))return errors;
 const flat=shot.renderMode!=='globe-3d';
 const end=settings.camera?.enabled&&scene.cameraEnabled!==false?shot.end:shot.start;
 const surfacePath=join(root,'public/data',scene.documentary?'land-50m.geojson':'land.geojson');
 for(const point of shot.points){
  if(!Array.isArray(point?.coordinate)||!point.coordinate.every(Number.isFinite))continue;
  const name=point.label;
  if(flat&&Array.isArray(end?.center)&&Number.isFinite(end.zoom)){
   const view={projection:'mercator',center:end.center,worldSize:512*2**end.zoom,width:config.width,height:config.height};
   const [x,y]=projectToPlate(point.coordinate,view);
   if(!(x>=0&&x<view.width&&y>=0&&y<view.height))errors.push(name+' outside the final map frame. Adjust framing or split the shot.');
  }
  if(!point.expectedSurface)continue;
  if(!['land','water','coast'].includes(point.expectedSurface)){errors.push(name+' invalid expectedSurface');continue;}
  if(point.expectedSurface==='coast')continue;
  if(!surfaces.has(surfacePath))surfaces.set(surfacePath,JSON.parse(readFileSync(surfacePath,'utf8')).features);
  const land=surfaces.get(surfacePath).some(f=>f.geometry&&['Polygon','MultiPolygon'].includes(f.geometry.type)&&booleanPointInPolygon(point.coordinate,f));
  if(land!==(point.expectedSurface==='land'))errors.push(name+' disagrees with the land mask. Review source, resolution and coastline.');
 }
 return errors;
}
export const MAP_STYLE_VERSION='natural-earth-mercator-v5';
export function mapSignature(shot,landSha256){
 return createHash('sha256').update(JSON.stringify({version:MAP_STYLE_VERSION,landSha256,points:shot.points||[],start:shot.start,end:shot.end,route:shot.route,showRoute:shot.showRoute})).digest('hex');
}
export function mapPlateErrors(root,sc,config,{allowLegacy=false}={}){
 const m=sc.map;if(!m||m.renderMode==='globe-3d'||!m.platePath)return [];
 const p=m.plate,errors=[];if(!p&&allowLegacy)return [];
 if(!p||p.projection!=='mercator'||!Array.isArray(p.center)||!Number.isFinite(p.worldSize)||p.worldSize<=0)return ['map plate lacks projection calibration; regenerate with prepare-map-plates.mjs'];
 if(p.width!==Math.min(4096,config.width*2)||p.height!==Math.min(4096,config.height*2))errors.push('map plate dimensions do not match the output');
 const expectedLand=`data/${sc.documentary?'land-50m':'land'}.geojson`;
 try{
  const landHash=createHash('sha256').update(readFileSync(join(root,'public',expectedLand))).digest('hex');
  if(p.signature!==mapSignature(m,landHash))errors.push('stale map plate: points, camera, style or geography changed; regenerate');
  const base=resolve(root,'public'),path=resolve(base,m.platePath);
  if(!path.startsWith(base+sep)||!existsSync(path))throw new Error('missing or unsafe map plate path');
  if(createHash('sha256').update(readFileSync(path)).digest('hex')!==p.sha256)errors.push('map plate image checksum mismatch');
 }catch(e){errors.push(e.message)}
 for(const reference of p.references||[]){
  const actual=projectToPlate(reference.coordinate,p);
  if(Math.hypot(actual[0]-reference.pixel[0],actual[1]-reference.pixel[1])>.1)errors.push(`map projection reference mismatch: ${reference.label}`);
 }
 for(let i=0;i<=20;i++){
  // Conservative route envelope. A fixed plate must cover the entire viewport.
  const t=i/20,camera=geographicLerp(m.start.center,m.end.center,t);
  const transform=plateTransform(camera,m.start.zoom+(m.end.zoom-m.start.zoom)*t,p,config.width,config.height);
  if(transform.scale>1.00001||transform.x>1||transform.y>1||transform.x+p.width*transform.scale<config.width-1||transform.y+p.height*transform.scale<config.height-1){errors.push('map camera leaves the calibrated plate; split the shot or reduce its travel');break;}
 }
 return errors;
}
