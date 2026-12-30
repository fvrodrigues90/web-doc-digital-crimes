import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CinematicDirector} from '../scripts/CinematicDirector.mjs';
import {SoundDirector} from '../scripts/SoundDirector.mjs';
import {directFixedStills} from '../scripts/still-direction.mjs';
import {omitCameraEffects} from '../scripts/prepare-sfx.mjs';
const json=file=>JSON.parse(readFileSync(file));
const settings={...json('config/production-settings.json'),...json('config/production-v7.json')};
const config={id:'scene-test',fps:30,durationSec:3,audio:{musicPath:null,narrationPath:null}};
test('planner ranks moving footage, animation and still, and numbers the selected medium',()=>{
 const unavailable={unavailableReason:'No suitable source for this view.'};
 const script={summary:'Technical fixture',beats:[{}, {video:unavailable}, {video:unavailable,animation:unavailable}].map((visualAvailability,i)=>({startSec:i*3,durationSec:3,narration:'The coast.',visual:'A shore.',sceneMediaType:'image',visualAvailability}))};
 const {slots}=new CinematicDirector().plan({settings,config,script});
 assert.deepEqual(slots.map(s=>[s.brief.sourceKind,s.slotId]),[['video','V001'],['animation','V002'],['image','I001']]);
});
test('fixed still has visible motion and no automatic camera sound',()=>{
 const scene={id:'photo',kind:'archive',assetId:'photo',startSec:0,durationSec:3};
 const args={config,settings,assets:[{id:'photo',type:'image'},json('config/still-editorial-sound.json')],storyboard:{scenes:[scene]},soundDirector:new SoundDirector()};
 const result=directFixedStills(args);
 assert.equal(result.scenes[0].cameraEnabled,true);
 assert.deepEqual(result.scenes[0].motion.panStart,result.scenes[0].motion.panEnd);
 assert.notEqual(result.scenes[0].motion.scaleStart,result.scenes[0].motion.scaleEnd);
 assert.ok(result.scenes[0].screenEffects.length);
 assert.equal(result.soundPlan.cues.length,0);
 assert.equal(directFixedStills({...args,settings:{...settings,soundEffects:{enabled:false}}}).soundPlan.cues.length,0);
});

test('inset and letterboxed archival photographs stay fixed',()=>{
 const scene={id:'photo',kind:'archive',assetId:'photo',startSec:0,durationSec:3};
 const args={config:{...config,width:1920,height:1080},settings,
  assets:[{id:'photo',type:'image',probe:{width:1200,height:900}}],soundDirector:new SoundDirector()};
 for(const visual of [scene,{...scene,fit:'cover',displayBox:{x:20,y:20,width:900,height:650}}]){
  const result=directFixedStills({...args,storyboard:{scenes:[visual]}});
  assert.equal(result.scenes[0].cameraEnabled,false);
  assert.ok(result.scenes[0].screenEffects.length);
 }
 const result=directFixedStills({...args,storyboard:{scenes:[{...scene,fit:'cover'}]}});
 assert.equal(result.scenes[0].cameraEnabled,true);
});

test('render omits legacy camera assets and camera-linked cues while keeping scene audio',()=>{
 const assets=[{id:'old',path:'audio/editorial/camera-sweep.wav'},{id:'water',path:'audio/editorial/ocean-wash.wav'}];
 const legacy={assetId:'old'},water={assetId:'water'};
 const camera={id:'cam',kind:'camera'};
 const cues=[{...legacy,layer:'impact'},{...water,layer:'ambience',visualEventId:camera.id},
   {...water,layer:'ambience'},{layer:'narration',path:'narration/voice.wav'},{layer:'music',path:'soundtrack/bed.mp3'}];
 const output=omitCameraEffects({assets,storyboard:{
  scenes:[{id:'s',annotations:[{id:'pin',sound:{path:assets[0].path,volume:.1}}]}],
  visualEvents:[camera],soundEffects:[legacy,water],soundPlan:{cues}
 }});
 assert.deepEqual(output.soundPlan.cues,cues.slice(2));
 assert.deepEqual(output.soundEffects,[water]);
 assert.deepEqual(output.scenes[0].annotations,[{id:'pin'}]);
 assert.deepEqual(output.visualEvents,[camera]);
});

test('SoundDirector and render retain the explicitly configured map sound',()=>{
 const asset={id:'drive-map-camera-movement',path:'audio/5_seconds_cam_moviment.mp3'};
 const camera={id:'map-descent',kind:'camera',fromFrame:12,toFrame:85};
 const sfx={id:'map-descent-audio',kind:'sfx',fromFrame:16,toFrame:80,
   description:'Sound follows the visible descent over the 3D terrain.',
   payload:{assetId:asset.id,visualEventId:camera.id,purpose:'map-camera',volume:.04,trimFrames:6,fadeOutFrames:8}};
 const enabled={...settings,soundEffects:{...settings.soundEffects,enabled:true,mapCameraAssetId:asset.id}};
 const assets=[asset],events=[camera,sfx];
 const soundPlan=new SoundDirector().draft({plan:{events,durationFrames:90},config,assets,settings:enabled});
 assert.equal(soundPlan.cues[0].trimFrames,6);
 assert.equal(soundPlan.cues[0].fadeOutFrames,8);
 const storyboard={scenes:[],soundPlan,visualEvents:events};
 assert.equal(omitCameraEffects({assets,storyboard,settings:enabled}).soundPlan.cues.length,1);
 assert.equal(omitCameraEffects({assets,storyboard,settings}).soundPlan.cues.length,0);
});

test('a still respects reviewed sound already covering it',()=>{
 const args={config,settings,assets:[{id:'photo',type:'image'}],storyboard:{
  scenes:[{id:'photo',assetId:'photo',startSec:0,durationSec:3}],
  soundEffects:[{assetId:'wind',startSec:0,durationSec:3,volume:.15}]
 },soundDirector:new SoundDirector()};
 const result=directFixedStills(args);
 assert.equal(result.preserveAuthoredSfx,true);
 assert.deepEqual(result.soundEffects,args.storyboard.soundEffects);
 assert.equal(result.soundPlan.cues.length,0);
});
test('scene rendering respects the planned category even when the output is MP4',async()=>{
 const {checkRenderSource}=await import('../scripts/visual-priority.mjs');
 const slot={slotId:'V001',brief:{sourceKind:'video'}};
 assert.throws(()=>checkRenderSource(slot,{kind:'map'},[]),/fallback/);
 checkRenderSource(slot,{kind:'archive',assetId:'clip'},[{id:'clip',type:'video'}]);
 slot.brief.sourceKind='animation';
 checkRenderSource(slot,{kind:'map'},[]);
 assert.throws(()=>checkRenderSource(slot,{kind:'archive',assetId:'photo'},[{id:'photo',type:'image'}]),/photo/);
});

test('authored camera travels inside a 3D model while information plates stay locked',async()=>{
 const {authoredSpatialCamera}=await import('../src/directors/scene-focus.mjs');
 const model={kind:'low-poly',cameraStart:[3,2,1],cameraEnd:[2,3,2]};
 assert.equal(authoredSpatialCamera({visual:model}),true);
 assert.equal(authoredSpatialCamera({...model,cameraEnabled:false}),false);
 assert.equal(authoredSpatialCamera({...model,kind:'graphic'}),false);
 assert.equal(authoredSpatialCamera({...model,cameraEnd:model.cameraStart}),false);
});

test('new image acquisition uses the authorized provider and preserves archive sources',async()=>{
 const {assertImageGenerator,imageGenerationPolicy}=await import('../scripts/image-generation.mjs');
 const policy=imageGenerationPolicy(process.cwd(),'scene-test',settings);
 const asset={type:'image',sourceType:'generated',generator:'OpenAI image generation'};
 assert.deepEqual(policy,{provider:'OpenAI image generation',enabled:true});
 assert.doesNotThrow(()=>assertImageGenerator(asset,policy));
 assert.throws(()=>assertImageGenerator({...asset,generator:'other'},policy),/authorizes/);
 assert.throws(()=>assertImageGenerator(asset,{...policy,enabled:false}),/when enabled/);
 assert.throws(()=>assertImageGenerator({...asset,generator:'Google Flow'},{provider:'Google Flow',enabled:true}));
 assert.doesNotThrow(()=>assertImageGenerator({type:'image',sourceType:'archive'}));
});
