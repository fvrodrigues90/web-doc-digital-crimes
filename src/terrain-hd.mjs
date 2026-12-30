import {PlaneGeometry,MeshStandardMaterial,Mesh,SRGBColorSpace,Vector3} from 'three';

// Shared by the geometry and all geographic pins. Coordinates are in base-zoom pixels.
export function projectPoint([left,top,z,n,m], lon, lat) {
  if(Math.abs(lat)>85.05112878)throw RangeError('Outside Web Mercator');
  const size=2**z;
  let x=(lon+180)*size/360-left-n/2;
  x-=size*Math.round(x/size);
  const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*size/2-top-m/2;
  return [x*256,y*256];
}

export function buildTerrain(bounds,texture,heightBytes,exaggeration=1) {
  const [,,z,n,m]=bounds;
  const w=Math.round(n*256), h=Math.round(m*256);
  if(heightBytes.length!==w*h || !(exaggeration>0))throw Error('Check height plane dimensions and vertical scale');
  const geom=new PlaneGeometry(w,h,Math.ceil(n*140),Math.ceil(m*140));
  geom.rotateX(-Math.PI/2);
  const pos=geom.attributes.position, meters=40075000/256/2**z;
  const ground=(x,y)=>{
    const col=Math.min(w-1,Math.max(0,Math.round(x+w/2)));
    const row=Math.min(h-1,Math.max(0,Math.round(y+h/2)));
    return heightBytes[row*w+col]*18*exaggeration/meters;
  };
  for(let i=0;i<pos.count;i++)pos.setY(i,ground(pos.getX(i),pos.getZ(i)));
  geom.computeVertexNormals();
  texture.colorSpace=SRGBColorSpace;
  texture.anisotropy=12;
  const mesh=new Mesh(geom,new MeshStandardMaterial({map:texture,roughness:1}));
  const anchor=(lon,lat)=>{
    const [x,y]=projectPoint(bounds,lon,lat);
    if(Math.abs(x)>w/2||Math.abs(y)>h/2)throw RangeError('Marker outside terrain');
    return new Vector3(x,ground(x,y),y);
  };
  return {mesh,anchor};
}
