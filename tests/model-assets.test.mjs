import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {ZipWriter,Uint8ArrayWriter,Uint8ArrayReader} from '@zip.js/zip.js';
import {includeInKit} from '../scripts/export-kit.mjs';

test('glTF ZIP preserves PBR and image bytes in normalized binary GLB',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'gallery-pbr-'));
 try{
  const pixels=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ZkAAAAASUVORK5CYII=','base64');
  const geometry=Buffer.from(new Float32Array([0,0,0,1,0,0,0,1,0]).buffer);
  const material={pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:.42,roughnessFactor:.56}};
  const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,translation:[4,2,1]}],
   meshes:[{primitives:[{attributes:{POSITION:0},material:0}]}],accessors:[{bufferView:0,componentType:5126,type:'VEC3',count:3,min:[0,0,0],max:[1,1,0]}],
   bufferViews:[{buffer:0,byteLength:geometry.length}],buffers:[{uri:'mesh.bin',byteLength:geometry.length}],
   images:[{uri:'albedo.png'}],textures:[{source:0}],materials:[material]};
  const zip=new ZipWriter(new Uint8ArrayWriter(),{useWebWorkers:false});
  for(const [file,data] of [['scene.gltf',Buffer.from(JSON.stringify(doc))],['mesh.bin',geometry],['albedo.png',pixels]])
   await zip.add('source/'+file,new Uint8ArrayReader(data));
  const source=join(dir,'original.zip'),dest=join(dir,'display.glb');
  writeFileSync(source,await zip.close());
  const child=spawnSync(process.execPath,['scripts/pack-model.mjs',source,dest],{encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  const glb=readFileSync(dest),jsonEnd=20+glb.readUInt32LE(12);
  const result=JSON.parse(glb.subarray(20,jsonEnd));
  assert.deepEqual(result.materials,[material]);assert.deepEqual(result.textures,doc.textures);
  assert.deepEqual(result.nodes.at(-1).translation,[-9,-4,-2]);
  const img=result.bufferViews[result.images[0].bufferView];
  assert.deepEqual(glb.subarray(jsonEnd+8+img.byteOffset,jsonEnd+8+img.byteOffset+img.byteLength),pixels);
  assert.equal(result.images[0].uri,undefined);assert.equal(result.buffers[0].uri,undefined);
  assert.equal(includeInKit('public/media/demo/example.glb',new Set(),new Set()),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
