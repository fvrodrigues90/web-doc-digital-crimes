import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cinematicErrors,CinematicDirector} from '../scripts/CinematicDirector.mjs';
import {effectiveQuality} from '../scripts/media-quality.mjs';
import {rightsErrors} from '../scripts/media-core.mjs';
import {cinematicState,cinematicCueErrors} from '../src/overlays/cinematic-core.mjs';
const settings={...JSON.parse(readFileSync('config/production-settings.json')),...JSON.parse(readFileSync('config/production-v7.json'))},config={width:1920,height:1080};
test('realistic human direction rejects a staged low-poly POV even at correct eye height',()=>{
 const plan={fps:30,events:[],scenes:[{id:'pov',perspective:'human-pov',narration:{text:'You climb to safety'},visual:{kind:'low-poly',modelAssetId:'house',cameraStart:[0,1.65,0],cameraEnd:[1,1.65,0]}}]};
 assert.ok(cinematicErrors({plan,settings}).some(e=>e.includes('cannot use low-poly')));
});
test('photorealism and anonymity must be reviewed on the actual human image',()=>{
 const plan={fps:30,events:[],scenes:[{id:'pov',perspective:'human-pov',narration:{text:'You climb'},visual:{kind:'archive',assetId:'image'}}]},asset={id:'image',sha256:'a'};
 assert.ok(cinematicErrors({plan,settings,assets:[asset]}).some(e=>e.includes('absence of identifiable')));
 asset.qualityReview={visualStyle:'photorealistic',identifiablePeople:false};assert.deepEqual(cinematicErrors({plan,settings,assets:[asset]}),[]);
});
test('reviewed near-HD generated images permit only bounded enlargement, not weak-source restoration',()=>{
 const asset={sourceType:'generated',sha256:'x',probe:{width:1672,height:941},qualityReview:{visualStyle:'photorealistic',sourceSha256:'x',visualChecked:true,notes:'Actual crisp generated source inspected.'}},opts={...settings,broll:{...settings.broll,scaleStart:1.01,scaleEnd:1.035}};
 assert.deepEqual(effectiveQuality({asset,config,settings:opts}).errors,[]);
 asset.probe={width:640,height:480};assert.ok(effectiveQuality({asset,config,settings:opts}).errors.length>=2);
});
test('a rendered or upscaled copy cannot hide its smaller original dimensions',()=>{
 const asset={sourceType:'generated',sha256:'x',probe:{width:1920,height:1080},nativeProbe:{width:640,height:480},qualityReview:{visualStyle:'photorealistic',sourceSha256:'x',visualChecked:true,notes:'Original dimensions retained.'}};
 assert.ok(effectiveQuality({asset,config,settings}).errors.some(e=>e.includes('enlargement')));
});
test('screen effects are seekable and inactive outside their narration-linked windows',()=>{
 const cues=[{type:'camera-shake',fromFrame:30,toFrame:90,intensity:.5},{type:'dust',fromFrame:30,toFrame:90,intensity:.4}];
 assert.equal(cinematicState(cues,20).x,0);assert.deepEqual(cinematicState(cues,60),cinematicState(cues,60));assert.ok(Math.abs(cinematicState(cues,60).x)>0);assert.equal(cinematicState(cues,90).dust,0);
 assert.ok(cinematicCueErrors({type:'strobe',intensity:1}).length);assert.deepEqual(cinematicCueErrors({type:'dust',intensity:.4}),[]);
});
test('Human scene prompts explicitly direct photographic realism and anonymous grounded peril',()=>{
 const p=new CinematicDirector().scenePrompt({perspective:'human-pov',brief:{description:'A street flood',narration:'You climb'}});assert.match(p,/PHOTOREALISTIC/);assert.match(p,/No identifiable people/);assert.match(p,/No stylized 3D, low-poly/);
});
test('scientific dHash collisions can be reviewed without exempting identical source reuse',()=>{
 const a={id:'wave',sha256:'wave-bytes',contentFingerprint:['0000000000000000','0000000000000000']},b={id:'rupture',sha256:'rupture-bytes',contentFingerprint:['0000000000000001','0000000000000000'],qualityReview:{sourceSha256:'rupture-bytes',distinctFrom:[{sha256:'wave-bytes',finding:'distinct-scientific-content',notes:'Actual rendered frames compared: the first source shows three ocean waves; the new source shows a diagonal rupture corridor and extent scale.'}]}};
 const plan={fps:30,events:[],scenes:[{id:'a',perspective:'scientific',visual:{kind:'archive',assetId:'wave'}},{id:'b',perspective:'scientific',visual:{kind:'archive',assetId:'rupture'}}]},opts={...settings,cinematicDirector:{...settings.cinematicDirector,humanOpening:false}};
 assert.deepEqual(cinematicErrors({plan,assets:[a,b],settings:opts}),[]);b.sha256=a.sha256;assert.ok(cinematicErrors({plan,assets:[a,b],settings:opts}).some(e=>e.includes('repeated scene')));
});
test('distinct procedural science scenes are checked without image metadata',()=>{
 const opts={cinematicDirector:{enabled:true,humanOpening:false}};
 const plan={fps:30,events:[],scenes:[
  {id:'SC001',perspective:'scientific',visual:{kind:'graphic',documentary:{composition:'chart'}}},
  {id:'SC002',perspective:'scientific',visual:{kind:'graphic',documentary:{composition:'map'}}},
 ]};
 assert.deepEqual(cinematicErrors({plan,settings:opts}),[]);
 plan.scenes[1].visual.documentary=plan.scenes[0].visual.documentary;
 assert.ok(cinematicErrors({plan,settings:opts}).some(e=>e.includes('repeated scene')));
});
