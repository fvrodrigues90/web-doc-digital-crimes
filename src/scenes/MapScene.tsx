import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig,useDelayRender,cancelRender} from 'remotion';
import * as maplibregl from 'maplibre-gl';
import type {GeoJSONSource,Map as LibreMap} from 'maplibre-gl';
import * as turf from '@turf/turf';
import 'maplibre-gl/dist/maplibre-gl.css';
import type {Scene,MotionSettings} from '../types';
import {windowProgress} from '../motion/scene-time';
import {curve} from '../motion/curves';
// Natural Earth offline basemap: public domain. No external tile servers, API keys or provider logos.
export const MapScene:React.FC<{scene:Scene;motion:MotionSettings;plateOnly?:boolean}>=({scene,motion,plateOnly=false})=>{
 const container=useRef<HTMLDivElement>(null),frame=useCurrentFrame(),{width,height,fps}=useVideoConfig();
 const {delayRender,continueRender}=useDelayRender();
 const [loading]=useState(()=>delayRender('Loading local MapLibre basemap'));
 const [map,setMap]=useState<LibreMap|null>(null);
 const [frozen,setFrozen]=useState<{image:string;origin:[number,number];pixel:[number,number];world:number}|null>(null);
 const shot=scene.map!;
 const path=useMemo(()=>turf.greatCircle(shot.route[0],shot.route[1],{npoints:128}),[shot]);
 const distance=useMemo(()=>turf.length(path),[path]);
 const progress=Math.max(0,Math.min(1,frame/Math.max(1,scene.durationSec*fps-1)));
 const eased=motion.enabled&&scene.cameraEnabled!==false?curve(scene.cameraPreset||motion.preset)(windowProgress(frame,fps,scene.durationSec,scene.cameraWindow)):0;
 const camera=turf.along(turf.lineString([shot.start.center,shot.end.center]),Math.max(.000001,turf.distance(shot.start.center,shot.end.center)*Math.max(0,Math.min(1,eased)))).geometry.coordinates;
 const zoom=shot.start.zoom+(shot.end.zoom-shot.start.zoom)*eased;
 const baseZoom=Math.max(shot.start.zoom,shot.end.zoom);
 const plateW=plateOnly?width:Math.min(4096,width*2),plateH=plateOnly?height:Math.min(4096,height*2);
 useEffect(()=>{
  if(!container.current)return;
  maplibregl.setWorkerUrl(new URL(staticFile('vendor/maplibre-gl-worker.mjs'),window.location.href).href);
  const instance=new maplibregl.Map({container:container.current,style:{version:8,projection:{type:'mercator'},glyphs:new URL(staticFile('fonts/{fontstack}/{range}.pbf'),window.location.href).href.replaceAll('%7B','{').replaceAll('%7D','}'),sources:{land:{type:'geojson',data:staticFile(scene.documentary?'data/land-50m.geojson':'data/land.geojson')}},layers:[{id:'sea',type:'background',paint:{'background-color':'#0b2433'}},{id:'land',type:'fill',source:'land',paint:{'fill-color':'#39666b'}},{id:'coast',type:'line',source:'land',paint:{'line-color':'#78c2b5','line-width':1.2}}]},center:turf.midpoint(shot.start.center,shot.end.center).geometry.coordinates as [number,number],zoom:baseZoom,interactive:false,attributionControl:false,fadeDuration:0,canvasContextAttributes:{preserveDrawingBuffer:true}});
  instance.on('error',e=>cancelRender(e.error||new Error('MapLibre failed')));
  instance.on('load',()=>{
   instance.addSource('route',{type:'geojson',data:turf.featureCollection([])});
   instance.addLayer({id:'route',type:'line',source:'route',paint:{'line-color':'#ffba76','line-width':5}});
   instance.addSource('endpoints',{type:'geojson',data:turf.featureCollection((shot.points||shot.route.map(coordinate=>({coordinate,label:'',epicenter:false}))).map(p=>turf.point(p.coordinate,{label:p.label,epicenter:p.epicenter,anchor:('labelAnchor' in p?p.labelAnchor:undefined)||'top',offset:('labelOffset' in p?p.labelOffset:undefined)||[0,1.2]})))});
   instance.addLayer({id:'endpoints',type:'circle',source:'endpoints',paint:{'circle-color':'#ffba76','circle-radius':['case',['==',['get','epicenter'],true],10,6],'circle-stroke-color':'#fff4df','circle-stroke-width':2}});
   if(shot.points?.length)instance.addLayer({id:'labels',type:'symbol',source:'endpoints',layout:{'text-field':['get','label'],'text-font':['Noto Sans Regular'],'text-size':29,'text-offset':['get','offset'],'text-anchor':['get','anchor'],'text-allow-overlap':false},paint:{'text-color':'#e7f7ef','text-halo-color':'#0b2433','text-halo-width':3}});
   instance.once('idle',()=>{
    if(plateOnly){
     const center=instance.getCenter().toArray(),pixel=instance.project(center),near=instance.project([center[0]+.01,center[1]]);
     const references=(shot.points||[]).map(p=>{
      const [lon,lat]=p.coordinate;
      const q=instance.project([lon+360*Math.round((center[0]-lon)/360),lat]);
      return {coordinate:p.coordinate,pixel:[q.x,q.y],label:p.label};
     });
     console.info('MAP_CALIBRATION '+JSON.stringify({projection:'mercator',center,zoom:instance.getZoom(),width:plateW,height:plateH,worldSize:(near.x-pixel.x)*360/.01,references}));
    }

    if(shot.showRoute===false){
     const origin=maplibregl.MercatorCoordinate.fromLngLat(instance.getCenter()),pixel=instance.project(instance.getCenter());
     setFrozen({image:instance.getCanvas().toDataURL('image/png'),origin:[origin.x,origin.y],pixel:[pixel.x,pixel.y],world:512*2**instance.getZoom()});
     // The fixed plate is now lossless pixels. Release its software WebGL renderer;
     // Remotion animates the same plate with CSS without a second resampling pass.
     instance.remove();
    }else{setMap(instance);continueRender(loading)}
   });instance.triggerRepaint();
  });
  // Live route maps retain their canvas while Remotion seeks/reuses the page.
 },[]);
 useLayoutEffect(()=>{if(frozen)continueRender(loading)},[frozen]);
 useLayoutEffect(()=>{
  if(!map||shot.showRoute===false)return;
  const handle=delayRender('MapLibre route frame');
  const lines=turf.flatten(path).features;
  let remaining=Math.max(.000001,distance*Math.max(0,Math.min(1,(progress-(shot.routeReveal?.[0]??0))/((shot.routeReveal?.[1]??1)-(shot.routeReveal?.[0]??0)))));
  const pieces=lines.flatMap(line=>{
   if(line.geometry.type!=='LineString'||remaining<=0)return [];
   const length=turf.length(line),piece=turf.lineSliceAlong(line,0,Math.min(length,remaining));remaining-=length;return [piece];
  });
  map.once('idle',()=>continueRender(handle));
  (map.getSource('route') as GeoJSONSource).setData(turf.featureCollection(pieces));map.triggerRepaint();
 },[map,frame]);
 const mercator=maplibregl.MercatorCoordinate.fromLngLat(camera as [number,number]);
 const dx=frozen?mercator.x-frozen.origin[0]:0;
 const projected=frozen?{x:frozen.pixel[0]+(dx-Math.round(dx))*frozen.world,y:frozen.pixel[1]+(mercator.y-frozen.origin[1])*frozen.world}:map?.project([camera[0]+360*Math.round((map.getCenter().lng-camera[0])/360),camera[1]]);
 const scale=plateOnly?1:2**(zoom-baseZoom);
 const x=!plateOnly&&projected?width/2-projected.x*scale:0,y=!plateOnly&&projected?height/2-projected.y*scale:0;
 return <AbsoluteFill style={{overflow:'hidden',background:'#0b2433'}}><div style={{position:'absolute',width:plateW,height:plateH,transformOrigin:'0 0',transform:`translate(${x}px,${y}px) scale(${scale})`}}><div style={{width:'100%',height:'100%',display:frozen?'none':'block'}} ref={container}/>{frozen&&<Img src={frozen.image} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>}</div></AbsoluteFill>;
};
