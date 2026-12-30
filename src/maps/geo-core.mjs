import * as turf from '@turf/turf';
export const EARTH_RADIUS_KM=6371.0088;
export const clamp01=x=>Math.max(0,Math.min(1,x));
export function lonLatToWorld([lon,lat],radius=5,altitudeKm=0){
 const longitude=lon*Math.PI/180,latitude=lat*Math.PI/180,r=radius*(1+altitudeKm/EARTH_RADIUS_KM);
 return [r*Math.cos(latitude)*Math.cos(longitude),r*Math.sin(latitude),-r*Math.cos(latitude)*Math.sin(longitude)];
}
export function geographicLerp(from,to,progress){
 if(progress<=0)return [...from];if(progress>=1)return [...to];
 if(turf.distance(from,to)<1e-8)return [...from];
 const route=turf.greatCircle(from,to,{npoints:128});
 const parts=turf.flatten(route).features;
 let remaining=parts.reduce((a,p)=>a+turf.length(p),0)*clamp01(progress);
 for(const part of parts){const length=turf.length(part);if(remaining<=length)return turf.along(part,remaining).geometry.coordinates.slice(0,2);remaining-=length;}
 return [...to];
}
export function routeSamples(points,count=160){
 const segments=points.slice(1).map((to,i)=>({from:points[i],to,length:turf.distance(points[i],to)}));
 const total=segments.reduce((n,s)=>n+s.length,0);
 if(total<1e-6)throw new Error('Map route has no length');
 return Array.from({length:count+1},(_,i)=>{
  if(i===0)return [...points[0]];if(i===count)return [...points.at(-1)];
  let left=total*i/count;
  for(const s of segments){if(left<=s.length)return geographicLerp(s.from,s.to,left/s.length);left-=s.length;}
  return [...points.at(-1)];
 });
}
export function projectToPlate(coordinate,plate){
 if(plate.projection!=='mercator')throw new Error('Map projection must be explicit Mercator');
 const y=lat=>(1-Math.log(Math.tan(Math.PI/4+Math.max(-85.051129,Math.min(85.051129,lat))*Math.PI/360))/Math.PI)/2;
 let dx=(coordinate[0]-plate.center[0])/360;dx-=Math.round(dx);
 return [plate.width/2+dx*plate.worldSize,plate.height/2+(y(coordinate[1])-y(plate.center[1]))*plate.worldSize];
}
export function plateTransform(camera,zoom,plate,width,height){
 const [px,py]=projectToPlate(camera,plate),scale=2**(zoom-plate.zoom);
 return {scale,x:width/2-px*scale,y:height/2-py*scale};
}
export const applyPlateTransform=([x,y],t)=>[x*t.scale+t.x,y*t.scale+t.y];

export function routePositionAt(samples,progress){
 const t=clamp01(progress)*(samples.length-1),i=Math.min(samples.length-1,Math.floor(t));
 return i===samples.length-1?[...samples[i]]:geographicLerp(samples[i],samples[i+1],t-i);
}
export function partialRouteSamples(samples,progress){
 const p=Math.max(1e-7,clamp01(progress)),i=Math.floor(p*(samples.length-1));
 if(i===samples.length-1)return samples;
 return [...samples.slice(0,i+1),routePositionAt(samples,p)];
}
