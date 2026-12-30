import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {assertApproved,approvalDigest,recordApproval,scriptErrors,settingsFor,validateSettings} from '../scripts/workflow-core.mjs';
import {cameraPresets} from '../camera-presets.js';
import {validateSceneMedia} from '../scripts/media-core.mjs';
function fixture() {
 const root=mkdtempSync(join(tmpdir(),'script-gate-'));const dir=join(root,'projects','example');mkdirSync(dir,{recursive:true});mkdirSync(join(root,'config'));
 copyFileSync('config/production-settings.json',join(root,'config/production-settings.json'));
 const c={durationSec:6,productionProfile:'episode'};writeFileSync(join(dir,'video.json'),JSON.stringify(c));writeFileSync(join(dir,'prompt.md'),'Ideia original do vídeo');
 return {root,dir,c,cleanup:()=>rmSync(root,{recursive:true})};
}
const script={title:'Teste',summary:'Dois blocos',beats:[{startSec:0,durationSec:3,narration:'',screenText:'Abertura',visual:'Mapa com movimento'},{startSec:3,durationSec:3,narration:'',screenText:'Encerramento',visual:'Gráfico'}]};
test('exact user-supplied Bezier presets remain unchanged',()=>{
 assert.deepEqual(cameraPresets,{impact:[.16,1,.3,1],cinematic:[.65,0,.35,1],elastic:[.34,1.56,.64,1],snappy:[.85,0,.15,1]});
});
test('script approval blocks production, approves matching content, invalidates on edits',()=>{
 const f=fixture();try {
  assert.throws(()=>assertApproved(f.root,'example',f.c),/Roteiro pendente/);
  writeFileSync(join(f.dir,'script.json'),JSON.stringify(script));assert.throws(()=>assertApproved(f.root,'example',f.c),/aguardando aprovação/);
  recordApproval(f.root,'example','Aprovo este roteiro e as configurações.');assert.doesNotThrow(()=>assertApproved(f.root,'example',f.c));
  writeFileSync(join(f.dir,'prompt.md'),'Ideia alterada');assert.throws(()=>assertApproved(f.root,'example',f.c),/aprovação não corresponde/);
 }finally{f.cleanup()}
});
test('changing production B-roll/lettering settings invalidates approval',()=>{
 const f=fixture();try{
  writeFileSync(join(f.dir,'script.json'),JSON.stringify(script));recordApproval(f.root,'example','Aprovo');
  const s=settingsFor(f.root,'example');s.broll.enabled=false;writeFileSync(join(f.dir,'production-settings.json'),JSON.stringify(s));
  assert.throws(()=>assertApproved(f.root,'example',f.c),/aprovação não corresponde/);
 }finally{f.cleanup()}
});
test('placeholders cannot be approved',()=>{
 const f=fixture();try{writeFileSync(join(f.dir,'script.json'),JSON.stringify({...script,summary:'[PREENCHER]'}));assert.throws(()=>recordApproval(f.root,'example','Aprovo'),/rascunho/)}finally{f.cleanup()}
});
test('script timing accepts frame division roundoff and rejects a one-frame gap',()=>{
 const f=fixture();
 try {
  const boundaries=[0,173,326,516];
  const beats=boundaries.slice(0,-1).map((start,i)=>({
    ...script.beats[0],startSec:start/30,durationSec:(boundaries[i+1]-start)/30,
  }));
  writeFileSync(join(f.dir,'video.json'),JSON.stringify({...f.c,durationSec:boundaries.at(-1)/30}));
  writeFileSync(join(f.dir,'script.json'),JSON.stringify({...script,beats}));
  assert.deepEqual(scriptErrors(f.root,'example'),[]);
  beats[2].startSec+=1/30;
  writeFileSync(join(f.dir,'script.json'),JSON.stringify({...script,beats}));
  assert.ok(scriptErrors(f.root,'example').some(message=>message.includes('lacuna')));
 }finally{f.cleanup()}
});
test('production settings work without a generation service and lettering stays within its shot',()=>{
 const s=JSON.parse(readFileSync('config/production-settings.json'));assert.equal(s.flow,undefined);assert.deepEqual(validateSettings(s),[]);
 const result=validateSceneMedia({sc:{kind:'archive',assetId:'photo',durationSec:3,lettering:[{startSec:2,durationSec:2,text:'Long'}]},config:{fps:30},assets:[{id:'photo',type:'image'}],label:'cue'});assert.ok(result.some(e=>e.includes('lettering cue')));
});
test('production command stops before creating outputs for an unapproved episode',()=>{
 const id='approval-test-'+randomUUID(),dir=resolve('projects',id),video=join(dir,'video.json');
 mkdirSync(dir);
 try {
  writeFileSync(video,JSON.stringify({id,productionProfile:'episode'}));
  const r=spawnSync(process.execPath,['scripts/production.mjs','--mode','render','--project',id],{encoding:'utf8'});
  assert.equal(r.status,1);assert.match(r.stderr,/Roteiro pendente|aguardando aprovação/);assert.doesNotMatch(r.stdout,/Running Remotion/);
 } finally {unlinkSync(video);rmdirSync(dir);}
});
test('GLB adoption rejects external buffers and validates embedded originals',async()=>{
 const {inspectAsset}=await import('../scripts/media-core.mjs');const f=fixture();
 const makeGLB=doc=>{let text=JSON.stringify(doc);text+=' '.repeat((4-text.length%4)%4);const b=Buffer.alloc(20+text.length);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(text.length,12);b.writeUInt32LE(0x4e4f534a,16);b.write(text,20);return b};
 try {
  const file=join(f.dir,'model.glb');writeFileSync(file,makeGLB({asset:{version:'2.0'},buffers:[{uri:'https://example.com/buffer.bin',byteLength:4}]}));assert.throws(()=>inspectAsset({type:'model'},file),/embed dependencies/);
  writeFileSync(file,makeGLB({asset:{version:'2.0'},meshes:[]}));assert.equal(inspectAsset({type:'model'},file).format,'glb');
 }finally{f.cleanup()}
});
test('map coordinates and unsupported elastic map motion are rejected',()=>{
 const e=validateSceneMedia({sc:{kind:'map',durationSec:3,cameraPreset:'elastic',map:{route:[[200,0],[0,90]],start:{center:[0,0],zoom:2},end:{center:[0,0],zoom:2}}},config:{fps:30},assets:[],label:'map'});assert.ok(e.some(x=>x.includes('coordinates')));assert.ok(e.some(x=>x.includes('fixed map plates')));
});
test('historical map highlights may omit a route but must have valid geographic labels',()=>{
 const sc={kind:'map',documentary:'regional',durationSec:10,map:{showRoute:false,route:[[95,3],[96,4]],points:[{coordinate:[80.7,5.9],label:'SRI LANKA'}],start:{center:[76,0],zoom:2},end:{center:[74,0],zoom:2.2}}};
 const check=s=>validateSceneMedia({sc:s,config:{fps:30},assets:[],label:'regional'});
 assert.deepEqual(check(sc),[]);
 const bad=structuredClone(sc);bad.map.points[0].coordinate=[181,0];assert.ok(check(bad).some(e=>e.includes('map points')));
 const incompatible=structuredClone(sc);incompatible.documentary='coast';assert.ok(check(incompatible).some(e=>e.includes('incompatible')));
});
