import test from 'node:test';
import assert from 'node:assert/strict';
import {starterFiles} from '../scripts/create-project.mjs';
import {reviewDetail,sketchfabId} from '../scripts/documentary-detail.mjs';
test('documentary starter uses the approved detail profile',()=>{
  const settings=JSON.parse(starterFiles({id:'teste',simulation:'documentary',duration:90,driveFolders:{}})['production-settings.json']);
  assert.equal(settings.modelPolicy.aircraftWings.ready,'deployed');
  assert.equal(settings.mapPolicy.fixedMesh,true);
});
test('manual URL limited to model links',()=>{
  const uid='ab'.repeat(16);
  assert.equal(sketchfabId('https://sketchfab.com/3d-models/abc-'+uid+'?ref=x'),uid);
  assert.throws(()=>sketchfabId('https://sketchfab.com.invalid/3d-models/'+uid));
});
test('maximum zoom and drawing window',()=>{
  let map3D={autoBroll:false,terrainLod:'fixed',textureWidth:2400,visibleFraction:.85,lockFrame:25,firstGraphicFrame:30,holdUntilExclusive:120};
  const scene={fromFrame:0,toFrame:120,map3D};
  assert.deepEqual(reviewDetail(scene),[]);
  map3D.visibleFraction=.4;map3D.lockFrame=60;
  assert.equal(reviewDetail(scene).length,2);
});
test('verify aircraft configuration',()=>{
  const model={role:'aircraft',state:'ready',wings:'folded',source:'repository'};
  assert.equal(reviewDetail({principalModels:[model]}).length,1);
  Object.assign(model,{creator:'studio',license:'CC BY',wings:'deployed'});
  assert.deepEqual(reviewDetail({principalModels:[model]}),[]);
});

import {Texture} from 'three';
import {buildTerrain,projectPoint} from '../src/terrain-hd.mjs';
test('Mercator origin, fixed mesh and marker height',()=>{
 const bounds=[.5,.5,1,1,1];
 assert.deepEqual(projectPoint(bounds,0,0),[0,0]);
 const {mesh,anchor}=buildTerrain(bounds,new Texture(),new Uint8Array(256*256).fill(20));
 const pos=mesh.geometry.attributes.position;
 assert.ok(Math.abs(pos.getY((pos.count-1)/2)-anchor(0,0).y)<1e-6);
 assert.throws(()=>anchor(175,0));
});

test('downloadable link needs no additional confirmation, original work does',()=>{
 const m={role:'ship', searches:['library'],fallbackReason:'not found'};
 const check=()=>reviewDetail({principalModels:[m]});
 assert.equal(check().length,1);
 m.approvedFromScratch=true;
 assert.deepEqual(check(),[]);
 Object.assign(m,{source:'repository',url:'https://example.org/model',downloadable:true,license:'CC BY-NC'});
 assert.deepEqual(check(),[]);
 m.downloadFailed=true;
 assert.equal(check().length,1);
});

import {modelChoice} from '../scripts/documentary-detail.mjs';
test('alternate choices keep free text and exclude unavailable, unrelated and duplicate links',()=>{
 const candidate=(ch,title='LCAC Hovercraft',downloadable=true)=>({id:ch.repeat(32),creator:'studio',title,downloadable,sourcePage:'https://sketchfab.com/3d-models/'+ch.repeat(32)});
 const q=modelChoice('LCAC','a'.repeat(32),[candidate('a'),candidate('b','LCAC',false),candidate('c','truck'),candidate('d'),candidate('d')]);
 assert.deepEqual(q.alternatives.map(a=>a.id),['d'.repeat(32)]);
 assert.equal(modelChoice('ship','x').allowFreeText,true);
});

import {modelBrief,modelForm} from '../scripts/documentary-detail.mjs';
test('First selection and replacement both expose a URL field, even without results',()=>{
 const a={id:'f'.repeat(32),downloadable:true,title:'City Bus',creator:'artist',fit:'Interior visível',sourcePage:'https://sketchfab.com/3d-models/'+'f'.repeat(32)};
 const b={role:'Ônibus',query:'bus',scene:'AS03',time:'02:34',action:'Para na esquina.',camera:'Vista aérea.',details:'Porta visível.',candidates:[a]};
 for(const input of [b,{...b,failedId:a.id},{...b,candidates:[]}]){
   const q=modelBrief(input).questions[0];
   assert.match(q.title,/AS03.*02:34.*esquina.*aérea.*Porta/);
   assert.match(q.options.at(-1),/outro link/);
   assert.match(modelForm(input),/name="manualUrl" type="url"/);
 }
 assert.match(modelForm(b),/Interior visível/);
 assert.throws(()=>modelBrief({...b,camera:''}),/camera/);
 assert.throws(()=>modelBrief({...b,candidates:[{...a,fit:''}]}),/adequação/);
});

import {principalModelQuestion,checkMixMetadata} from '../scripts/documentary-detail.mjs';
test('Legacy confirmation includes manual input and supports scene brief',()=>{
 assert.equal(principalModelQuestion('bus').manualUrl.type,'url');
 assert.match(principalModelQuestion('bus',{scene:'S1',time:'00:04',action:'Stops',camera:'Wide',details:'Door'}).questions[0].title,/S1.*Stops.*Wide/);
});
test('Added effects cannot silently replace the score or the loop timing',()=>{
 const q={musicDb:-22,ducking:false,crossfadeFrames:[30,90],returnSample:23};
 const s={soundtrack:{track:{title:'score'},gainDb:-22,ducking:false,extension:{mode:'internal-crossfade',fromFrame:30,toFrame:90,sourceReentrySample:23}}};
 const audio={score:'score',gainDb:-22,ducking:false,scoreCrossfadeFrames:[30,90],scoreReentrySample:23};
 assert.deepEqual(checkMixMetadata({audio},s,q),[]);
 assert.deepEqual(checkMixMetadata({audio:{...audio,score:'glass'}},s,{...q,returnSample:1}),['score','reentry']);
});
