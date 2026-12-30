import {readFileSync,writeFileSync} from 'node:fs';
import {posix} from 'node:path';
import {createHash} from 'node:crypto';
import {ZipReader,Uint8ArrayReader,Uint8ArrayWriter} from '@zip.js/zip.js';
import {Box3,Matrix4,Vector3,Quaternion} from 'three';

const limit=250*1024*1024;
const align=n=>Math.ceil(n/4)*4;
function parse(data){
 if(data.toString('ascii',0,4)!=='glTF')return {doc:JSON.parse(data.toString('utf8').replace(/^\uFEFF/,''))};
 if(data.readUInt32LE(4)!==2 || data.readUInt32LE(8)!==data.length || data.readUInt32LE(16)!==0x4e4f534a)throw Error('Invalid GLB 2');
 const end=20+data.readUInt32LE(12);
 return {doc:JSON.parse(data.subarray(20,end)),bin:end<data.length?data.subarray(end+8,end+8+data.readUInt32LE(end)):undefined};
}
function normalize(doc) {
 const nodes=doc.nodes, scene=doc.scenes[doc.scene??0],bounds=new Box3();
 function visit(i,parent,ancestors){
  if(ancestors.has(i))throw Error('Cyclic glTF scene');
  const n=nodes[i];
  const local=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(
   new Vector3(...(n.translation||[0,0,0])),new Quaternion(...(n.rotation||[0,0,0,1])),new Vector3(...(n.scale||[1,1,1])));
  const world=parent.clone().multiply(local);
  for(const primitive of doc.meshes?.[n.mesh]?.primitives||[]){
   const pos=doc.accessors[primitive.attributes.POSITION];
   if(!pos?.min || !pos.max)throw Error('Missing position bounds');
   bounds.union(new Box3(new Vector3(...pos.min),new Vector3(...pos.max)).applyMatrix4(world));
  }
  for(const child of n.children||[])visit(child,world,new Set([...ancestors,i]));
 }
 for(const i of scene.nodes)visit(i,new Matrix4(),new Set());
 const size=bounds.getSize(new Vector3()),extent=Math.max(...size.toArray());
 if(!Number.isFinite(extent)||extent<=0)throw Error('Empty or invalid model bounds');
 const center=bounds.getCenter(new Vector3()),scale=2/extent;
 const yaw=size.z>size.x?Math.PI/2:0;
 const orientation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw);
 const offset=new Vector3(-center.x,-bounds.min.y,-center.z).applyQuaternion(orientation).multiplyScalar(scale);
 scene.nodes=[nodes.push({name:'Documentary display normalization',children:scene.nodes,translation:offset.toArray(),
  rotation:orientation.toArray(),scale:[scale,scale,scale]})-1];
 return {up:'Y',largestDisplayDimension:2,scale,yaw,sourceBounds:[bounds.min.toArray(),bounds.max.toArray()]};
}
async function pack(source,destination){
 const input=readFileSync(source);
 let zip,entries=[],prefix='',parsed;
 try{
  if(input.toString('ascii',0,2)==='PK'){
   zip=new ZipReader(new Uint8ArrayReader(input));entries=(await zip.getEntries()).filter(e=>!e.directory);
   if(entries.reduce((sum,e)=>sum+e.uncompressedSize,0)>limit || entries.length>10000)throw Error('Archive too large');
   const choices=entries.filter(e=>/\.gltf$|\.glb$/i.test(e.filename));
   if(choices.length!==1)throw Error('A single glTF scene is required');
   prefix=posix.dirname(choices[0].filename);
   parsed=parse(Buffer.from(await choices[0].getData(new Uint8ArrayWriter(),{checkSignature:true})));
  }else parsed=parse(input);
  const {doc,bin}=parsed;
  if(doc.asset?.version!=='2.0' || doc.extensionsUsed?.includes('EXT_meshopt_compression'))throw Error('Unsupported glTF encoding');
  const resource=async(uri)=>{
   if(/^data:[^,]*;base64,/i.test(uri))return Buffer.from(uri.slice(uri.indexOf(',')+1),'base64');
   const path=posix.normalize(posix.join(prefix,decodeURIComponent(uri)));
   if(path.startsWith('..')||/[:\\]/.test(path)||path.startsWith('/'))throw Error('External resource rejected');
   const e=entries.find(e=>e.filename===path);if(!e)throw Error('Missing embedded resource');
   return Buffer.from(await e.getData(new Uint8ArrayWriter(),{checkSignature:true}));
  };
  const parts=[],offsets=[],seen=new Map();let length=0;
  const add=data=>{
   const hash=createHash('sha256').update(data).digest('hex');
   if(seen.has(hash))return seen.get(hash);
   const offset=length;length+=align(data.length);if(length>limit)throw Error('GLB exceeds size limit');
   parts.push(data,Buffer.alloc(align(data.length)-data.length));seen.set(hash,offset);return offset;
  };
  for(const b of doc.buffers){
   const data=b.uri?await resource(b.uri):bin;
   if(!data||data.length<b.byteLength)throw Error('Incomplete buffer');
   offsets.push(add(data.subarray(0,b.byteLength)));
  }
  for(const v of doc.bufferViews||[]){v.byteOffset=(v.byteOffset||0)+offsets[v.buffer];v.buffer=0;}
  for(const img of doc.images||[])if(img.uri){
   const bytes=await resource(img.uri);
   const mime=img.mimeType||(/^data:([^;,]+)/.exec(img.uri)?.[1])||
    ({'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.ktx2':'image/ktx2'})[posix.extname(img.uri).toLowerCase()];
   if(!mime?.startsWith('image/'))throw Error('Unknown image format');
   img.mimeType=mime;img.bufferView=doc.bufferViews.push({buffer:0,byteOffset:add(bytes),byteLength:bytes.length})-1;delete img.uri;
  }
  const normalization=normalize(doc);
  doc.buffers=[{byteLength:length}];
  const json=Buffer.from(JSON.stringify(doc)),header=Buffer.alloc(20),tail=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+align(json.length)+length,8);
  header.writeUInt32LE(align(json.length),12);header.write('JSON',16);
  tail.writeUInt32LE(length);tail.writeUInt32LE(0x004e4942,4);
  writeFileSync(destination,Buffer.concat([header,json,Buffer.alloc(align(json.length)-json.length,32),tail,...parts]));
  console.log(JSON.stringify({normalization,meshes:doc.meshes.length,materials:doc.materials?.length||0,images:doc.images?.length||0,bytes:header.readUInt32LE(8)}));
 }finally{await zip?.close();}
}
await pack(process.argv[2],process.argv[3]);
