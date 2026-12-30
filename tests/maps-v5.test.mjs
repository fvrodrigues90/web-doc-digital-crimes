import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {lonLatToWorld,geographicLerp,routeSamples,projectToPlate,plateTransform,applyPlateTransform} from '../src/maps/geo-core.mjs';
import {mapSignature,mapPlateErrors} from '../scripts/map-core.mjs';
import {videoFallbackErrors} from '../scripts/media-selection.mjs';
import {validateSceneMedia,rightsErrors} from '../scripts/media-core.mjs';
const almost=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
test('globe texture meridians and geographic pins use the same sphere coordinates',()=>{
 const greenwich=lonLatToWorld([0,0]),east=lonLatToWorld([90,0]),north=lonLatToWorld([0,90]);
 almost(greenwich[0],5);almost(greenwich[2],0);almost(east[0],0);almost(east[2],-5);almost(north[1],5);
 const p=lonLatToWorld([80.21555556,6.03277778]);almost(Math.hypot(...p),5);
 const r=routeSamples([[80.21555556,6.03277778],[95.3175,5.55]],40);assert.deepEqual(lonLatToWorld(r[0]),p);almost(r.at(-1)[0],95.3175);
});
test('camera and routes cross the dateline along the short geographic arc',()=>{
 const middle=geographicLerp([179,10],[-179,10],.5);assert.ok(Math.abs(middle[0])>179.9);assert.ok(middle[1]>9.9);
 const r=routeSamples([[179,0],[-179,0]],20).map(p=>lonLatToWorld(p));
 for(let i=1;i<r.length;i++)assert.ok(Math.hypot(...r[i].map((v,k)=>v-r[i-1][k]))<.02);
});
test('a fixed map plate and its marker coordinates share exactly one pan/zoom transform',()=>{
 const plate={projection:'mercator',width:3840,height:2160,center:[78,5],zoom:3,worldSize:4096};
 assert.deepEqual(projectToPlate([78,5],plate),[1920,1080]);
 for(const t of [0,.2,.5,.8,1]){
  const camera=geographicLerp([76,2],[80,6],t),tr=plateTransform(camera,2.2+t*.7,plate,1920,1080);
  const center=applyPlateTransform(projectToPlate(camera,plate),tr);almost(center[0],960);almost(center[1],540);
  const marker=projectToPlate([80.21555556,6.03277778],plate),screen=applyPlateTransform(marker,tr);
  almost(screen[0],marker[0]*tr.scale+tr.x);almost(screen[1],marker[1]*tr.scale+tr.y);
 }
});
test('cached map identity changes when a city, camera, label or geography changes',()=>{
 const m={points:[{coordinate:[51.26666667,10.41666667],label:'Hafun'}],start:{center:[75,5],zoom:2},end:{center:[79,5],zoom:2.2},route:[[51,10],[80,6]],showRoute:false};
 const key=mapSignature(m,'a');
 assert.notEqual(key,mapSignature({...m,points:[{coordinate:[48,0],label:'Hafun'}]},'a'));
 assert.notEqual(key,mapSignature({...m,end:{center:[80,5],zoom:2.2}},'a'));
 assert.notEqual(key,mapSignature(m,'b'));
 assert.ok(mapPlateErrors('.',{map:{...m,platePath:'old.png'}},{width:1920,height:1080})[0].includes('calibration'));
});
test('verified named places reject swapped or approximate generic region coordinates',()=>{
 const sc={id:'test',kind:'map',durationSec:8,map:{route:[[51,10],[80,6]],showRoute:false,points:[{locationId:'hafun',coordinate:[48,0],label:'Hafun'}],start:{center:[75,5],zoom:2},end:{center:[79,5],zoom:2.2}}};
 const errors=validateSceneMedia({root:process.cwd(),sc,config:{fps:30,width:1920,height:1080},assets:[],label:'map'});assert.ok(errors.some(e=>e.includes('verified location')));
});
test('footage-first requires real dated searches and reviewed rejection of every video candidate',()=>{
 const root=mkdtempSync(join(tmpdir(),'footage-v5-'));mkdirSync(join(root,'projects','example'),{recursive:true});
 try{
  const record={type:'video',provider:'commons',query:'Specific historical event raw footage',checkedAt:'2026-11-16',results:[{page:'https://example.com/video'}],review:{outcome:'no-eligible-footage',reviewedBy:'reviewer',reviewedAt:'2026-11-16',notes:'The recording is dated to a different event and cannot be used as the current historical context.',decisions:[{index:0,decision:'reject',reason:'This is another event, dated ten years later.'}]}};
  for(const name of ['a.json','b.json'])writeFileSync(join(root,'projects/example',name),JSON.stringify(record));
  const s={searchFiles:['a.json','b.json'],reason:'No contextually suitable commercial footage was found in both reviewed searches.'};
  assert.deepEqual(videoFallbackErrors(root,'example',s),[]);
  record.review.outcome='eligible-footage';writeFileSync(join(root,'projects/example/a.json'),JSON.stringify(record));assert.ok(videoFallbackErrors(root,'example',s).length);
  assert.ok(videoFallbackErrors(root,'example',{...s,searchFiles:['a.json','../outside.json']}).length);
 }finally{rmSync(root,{recursive:true})}
});
test('original synthesized SFX are recorded as project originals, never as a Pixabay or public-domain import',()=>{
 const manifest=JSON.parse(readFileSync('projects/geo-motion-lab/media.json','utf8'));
 for(const a of manifest.assets){assert.deepEqual(rightsErrors(a),[]);assert.equal(a.license,'Project-Original');assert.equal(a.provider,'original');}
 const fake={...manifest.assets[0],sourcePage:'https://unknown-stock.example/sample.wav'};assert.ok(rightsErrors(fake).length);
});
test('dense map labels get separate boxes without moving their geographic anchors',async()=>{
 const {layoutMapLabels}=await import('../src/maps/label-layout.mjs');
 const anchors=[{x:939,y:500,label:'ÍNDIA\nCuddalore'},{x:946,y:543,label:'SRI LANKA\nGalle'},{x:1077,y:528,label:'TAILÂNDIA\nPatong, Phuket'},{x:1055,y:546,label:'INDONÉSIA\nBanda Aceh'},{x:747,y:504,label:'SOMÁLIA\nHafun'}];
 const labels=layoutMapLabels(anchors,{width:1920,height:1080});
 labels.forEach((l,i)=>{assert.equal(l.x,anchors[i].x);assert.equal(l.y,anchors[i].y);});
 for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
  const a=labels[i].box,b=labels[j].box;assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
 }
});
test('marker sound cues reject timing that drifts from the visible marker',async()=>{
 const {validateEffectCues}=await import('../scripts/effects-core.mjs');
 const settings=JSON.parse(readFileSync('projects/geo-motion-lab/production-settings.json'));
 const storyboard=JSON.parse(readFileSync('projects/geo-motion-lab/storyboard.json'));
 const assets=JSON.parse(readFileSync('projects/geo-motion-lab/media.json')).assets;
 const config={fps:30,durationSec:12};assert.deepEqual(validateEffectCues({config,storyboard,assets,settings}),[]);
 storyboard.soundEffects.find(c=>c.syncTo).startSec+=1/30;
 assert.ok(validateEffectCues({config,storyboard,assets,settings}).some(e=>e.includes('not synchronized')));
});
test('route indicator follows intermediate waypoints instead of shortcutting first to last',async()=>{
 const {routePositionAt,partialRouteSamples}=await import('../src/maps/geo-core.mjs');
 const route=routeSamples([[0,0],[0,45],[45,45]],160),middle=routePositionAt(route,.5);
 assert.ok(Math.abs(middle[0])<.01);assert.ok(middle[1]>30);
 assert.deepEqual(partialRouteSamples(route,.5).at(-1),middle);
 assert.deepEqual(routePositionAt(route,1),[45,45]);
});
test('new map policies reject unverified generic point coordinates',()=>{
 const sc={kind:'map',durationSec:8,map:{route:[[51,10],[80,6]],showRoute:false,points:[{coordinate:[80,10],label:'Local'}],start:{center:[75,5],zoom:2},end:{center:[79,5],zoom:2.2}}};
 const check=()=>validateSceneMedia({root:process.cwd(),sc,config:{fps:30,width:1920,height:1080},assets:[],label:'map',requireVerifiedPoints:true});
 assert.ok(check().some(e=>e.includes('coordinateSource')));
 sc.map.points[0].coordinateSource='https://example.org/verified-geographic-coordinate';assert.deepEqual(check(),[]);
});
