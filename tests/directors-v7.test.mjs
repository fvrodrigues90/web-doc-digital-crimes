import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CinematicDirector,cinematicErrors,isHumanAddress} from '../scripts/CinematicDirector.mjs';
import {generationDecision,validateCatalog,sceneCandidates,readySceneDigest} from '../scripts/scene-library.mjs';
import {effectiveQuality} from '../scripts/media-quality.mjs';
import {soundGain,speechDuck,automationGain,loopSegments} from '../src/audio/sound-core.mjs';
import {SoundDirector,soundErrors} from '../scripts/SoundDirector.mjs';
import {validateSettings} from '../scripts/workflow-core.mjs';
import {draftTimestampPlan,compileTimestampPlan,timestampErrors} from '../scripts/timestamp-core.mjs';
import {repositoryAssets} from '../scripts/assets3d.mjs';
import {coversContinuousVideo,validateSceneMedia} from '../scripts/media-core.mjs';
const settings={...JSON.parse(readFileSync('config/production-settings.json')),...JSON.parse(readFileSync('config/production-v7.json'))};
// These existing tests cover the legacy v7 contracts; v8 realism is tested separately.
delete settings.cinematicDirector.humanStyle;
delete settings.cinematicDirector.visualPriority;
const config={id:'example',fps:30,width:1920,height:1080,audio:{narrationPath:null,musicPath:null},textOverlay:true};
const script={summary:'A synthetic contract fixture, not an approved historical episode.',beats:[{startSec:0,durationSec:3,narration:'The town wakes.',screenText:'Morning',visual:'First-person eye-level view along a street, with foreground walls and distant buildings.'},{startSec:3,durationSec:3,narration:"You're standing here.",screenText:'POV',visual:'Human point of view, with a visible doorway and environmental occlusion.'},{startSec:6,durationSec:3,narration:'Tectonic plates move.',screenText:'Science',visual:'Scientific cross-section diagram with moving plate surfaces and distinct annotations.'}]};
const library=()=>new CinematicDirector().plan({config,script,settings});
const catalog=()=>({complete:true,checkedAt:new Date().toISOString(),folders:{video:{id:settings.sceneLibrary.videosFolderId},image:{id:settings.sceneLibrary.imagesFolderId}},files:[]});
test('v7 defaults remain opt-in for existing projects and enable bounded scene direction',()=>{assert.deepEqual(validateSettings(settings),[]);assert.equal(JSON.parse(readFileSync('config/production-settings.json')).workflowVersion,undefined);});
test('CinematicDirector places the viewer at human scale and recognizes you contractions',()=>{
 for(const phrase of ['you','You’re standing','your hands','você está aqui'])assert.equal(isHumanAddress(phrase),true);
 const p=library();assert.equal(p.slots[0].perspective,'human-pov');assert.equal(p.slots[1].perspective,'human-pov');assert.equal(p.slots[2].perspective,'scientific');assert.equal(p.slots[0].eyeHeightMeters,1.65);
});
test('numbered scene names are stable and separate videos from stills',()=>{
 const s=structuredClone(script);s.beats[2].sceneMediaType='image';const p=new CinematicDirector().plan({config,script:s,settings});assert.equal(p.slots[0].fileName,'example__V001__v001.mp4');assert.equal(p.slots[2].fileName,'example__I001__v001.png');
});
test('a long opening uses balanced measured cuts rather than one-word flashes',()=>{
 const words=Array.from({length:20},(_,i)=>({text:'word'+i,start:i*.5,end:i*.5+.4}));
 const p=new CinematicDirector().plan({config,script:{summary:'Synthetic opening',beats:[{narration:words.map(w=>w.text).join(' '),visual:'Human street view'}]},settings,alignment:{words,durationSec:10}});
 assert.equal(p.slots.length,2);assert.equal(p.slots[0].fromWord,0);assert.equal(p.slots[1].toWord,20);
 assert.deepEqual(p.slots.map(s=>s.toFrame-s.fromFrame),[150,150]);
});
test('a documentary can keep an approved continuous scientific video for 18 measured seconds',()=>{
 const opening={narration:'The town wakes.',visual:'First-person street view'};
 const context={narration:'City services connect.',visual:'A single three-dimensional illustration of urban networks.',
  perspective:'scientific',continuousShot:true};
 const words=[...opening.narration.split(' '),...context.narration.split(' ')]
  .map((text,i)=>({text,start:[0,1,2,3,9,15][i]}));
 const inputs={config:{...config,simulation:'documentary'},script:{summary:'A timed technical fixture',beats:[opening,context]},
  settings,alignment:{words,durationSec:21}};
 const {slots}=new CinematicDirector().plan(inputs);
 assert.deepEqual(slots.map(s=>s.toFrame-s.fromFrame),[90,540]);
 assert.equal(slots[1].brief.continuousShot,true);
 assert.equal(slots[1].mediaType,'video');
 assert.throws(()=>new CinematicDirector().plan({...inputs,script:{...inputs.script,
  beats:[opening,{...context,sceneMediaType:'image'}]}}),/continuous shot needs/);
 assert.throws(()=>new CinematicDirector().plan({...inputs,script:{...inputs.script,beats:[context]},
  alignment:{words:words.slice(3),durationSec:18}}),/after the human opening/);
 assert.equal(coversContinuousVideo({durationSec:19,videoDurationSec:18},0,18),true);
 assert.equal(coversContinuousVideo({durationSec:19,videoDurationSec:18},1/30,18),false);
 assert.equal(coversContinuousVideo({durationSec:19},0,18),false);
 const scene={kind:'archive',assetId:'video',sceneRef:{continuousShot:true},durationSec:18};
 const validate=trimStartSec=>validateSceneMedia({config,sc:{...scene,trimStartSec},label:'continuous',
  assets:[{id:'video',type:'video',probe:{durationSec:19,videoDurationSec:18}}]});
 assert.deepEqual(validate(0),[]);
 assert.match(validate(1/30).join(' '),/after trim/);
});
test('scientific context survives a measured split and a long unspoken gap needs explicit planning',()=>{
 const words=Array.from({length:20},(_,i)=>({text:i===0?'Tectonic':'word'+i,start:i*.5,end:i*.5+.4}));
 const s={summary:'Synthetic mechanism',beats:[{narration:words.map(w=>w.text).join(' '),visual:'Scientific section'}]},opts={...settings,cinematicDirector:{...settings.cinematicDirector,humanOpening:false}};
 const p=new CinematicDirector().plan({config,script:s,settings:opts,alignment:{words,durationSec:10}});assert.ok(p.slots.every(s=>s.perspective==='scientific'));
 assert.throws(()=>new CinematicDirector().plan({config,script:{summary:'Pause',beats:[{narration:'word',visual:'Still'}]},settings,alignment:{words:[{text:'word',start:0,end:.5}],durationSec:20}}),/explicit silent shot/);
});
test('deliberate scientific direction is preserved across adjacent contextual shots',()=>{
 const s=structuredClone(script);for(const b of s.beats){b.narration='Regional mechanism';b.perspective='scientific';}
 const opts={...settings,cinematicDirector:{...settings.cinematicDirector,humanOpening:false}};
 assert.ok(new CinematicDirector().plan({config,script:s,settings:opts}).slots.every(s=>s.perspective==='scientific'));
});
test('POV prompt rules exclude a model turntable and keep historical context explicit',()=>{
 const prompt=new CinematicDirector().scenePrompt(library().slots[0]);assert.match(prompt,/FIRST-PERSON POV/);assert.match(prompt,/No third-person orbit/);assert.match(prompt,/Do not present.*archival/);
});
test('scene generation requires a fresh complete Drive inventory',()=>{
 const c=catalog(),s=library().slots[0];c.complete=false;assert.throws(()=>generationDecision(s,c,settings),/Complete dated/);c.complete=true;c.checkedAt='2020-01-01';assert.throws(()=>generationDecision(s,c,settings),/Refresh/);
});
test('existing user video blocks duplicate generation until reviewed',()=>{
 const c=catalog(),s=library().slots[0];c.files=[{id:'observed-1',name:s.fileName,mimeType:'video/mp4',folderId:c.folders.video.id,url:'https://drive.google.com/file/d/observed-1/view'}];assert.equal(generationDecision(s,c,settings).action,'reuse-candidate');assert.equal(sceneCandidates(s,c).length,1);
});
test('a scene reserved for the user is not generated while their upload is pending',()=>{const s=library().slots[0];s.productionOwner='user';assert.equal(generationDecision(s,catalog(),settings).action,'await-user-upload');});
test('two existing revisions require an explicit selection, not another render',()=>{
 const c=catalog(),s=library().slots[0];for(const revision of ['001','002'])c.files.push({id:revision,name:s.fileName.replace('v001','v'+revision),mimeType:'video/mp4',folderId:c.folders.video.id,url:'https://drive.google.com/file/d/'+revision+'/view'});assert.equal(generationDecision(s,c,settings).action,'resolve-duplicates');
});
test('quality/context rejections must cover every matching candidate and current brief',()=>{
 const c=catalog(),s=library().slots[0];c.files=[{id:'old',name:s.fileName,mimeType:'video/mp4',folderId:c.folders.video.id,url:'https://drive.google.com/file/d/old/view'}];s.lookup={decisions:[{driveId:'old',decision:'reject',requirementsHash:s.requirementsHash,reason:'Source is low resolution and depicts another historical location.'}]};assert.equal(generationDecision(s,c,settings).action,'create-missing');s.requirementsHash='changed';assert.equal(generationDecision(s,c,settings).action,'reuse-candidate');
});
test('timestamps cannot be drafted before ready numbered scenes',()=>{
 assert.throws(()=>draftTimestampPlan({config,script,settings,source:{audio:{durationSec:9,sha256:'audio'},text:{sha256:'text'}},alignment:{quality:{unmatchedWords:0},words:script.beats.flatMap((b,i)=>b.narration.split(' ').map((text,j)=>({text,start:i*3+j*.5,end:i*3+j*.5+.4})))}}),/Prepare, check Drive/);
});
test('640x480 full-screen archival enlargement is rejected including B-roll crop',()=>{
 const a={sha256:'x',probe:{width:640,height:480},qualityReview:{visualChecked:true,notes:'Synthetic test of source-quality rules.',sourceSha256:'x'}};const q=effectiveQuality({asset:a,config,scene:{fit:'cover'},settings});assert.ok(q.errors.some(e=>e.includes('below the full-frame')));assert.ok(q.upscale>3);
});
test('a native source can use a properly sized inset without pretending to be HD',()=>{
 const a={sha256:'x',probe:{width:640,height:480},qualityReview:{visualChecked:true,notes:'Reviewed at small actual display dimensions.',sourceSha256:'x'}};assert.deepEqual(effectiveQuality({asset:a,config,scene:{fit:'contain',cameraEnabled:false,displayBox:{width:600,height:450}},settings}).errors,[]);
});
test('a quality review becomes stale when asset bytes change',()=>{
 const a={sha256:'new',probe:{width:3840,height:2160},qualityReview:{visualChecked:true,notes:'Old source review.',sourceSha256:'old'}};assert.ok(effectiveQuality({asset:a,config,settings}).errors.some(e=>e.includes('exact asset hash')));
});
function repeats(){return {fps:30,scenes:[{id:'a',perspective:'human-pov',narration:{text:'You stand here'},visual:{kind:'archive',assetId:'same'}},{id:'b',perspective:'panoramic',narration:{text:'The city'},visual:{kind:'archive',assetId:'same'}}],events:[]};}
test('same footage with a new crop or heading cannot pass as a new scene',()=>{
 const p=repeats();p.scenes[1].visual.trimStartSec=.01;assert.ok(cinematicErrors({plan:p,assets:[{id:'same',sha256:'same'}],settings}).some(e=>e.includes('repeated scene')));
});
test('a repeat may add a clearly visible scheduled graphic, not a tiny or offscreen token',()=>{
 const p=repeats();p.scenes[1].evolution={previousSceneId:'a',addedElements:[{eventId:'diagram'}]};p.events=[{id:'diagram',sceneId:'b',kind:'graphic-element',fromFrame:100,toFrame:150,payload:{x:0,y:0,width:600,height:400}}];assert.deepEqual(cinematicErrors({plan:p,assets:[{id:'same',sha256:'same'}],settings}),[]);p.events[0].payload.x=5000;assert.ok(cinematicErrors({plan:p,assets:[{id:'same',sha256:'same'}],settings}).length);
});
test('near-identical perceptual frames detect renamed/reencoded duplicates',()=>{
 const p=repeats();p.scenes[1].visual.assetId='copy';assert.ok(cinematicErrors({plan:p,assets:[{id:'same',sha256:'one',contentFingerprint:['0000000000000000','0000000000000000']},{id:'copy',sha256:'two',contentFingerprint:['0000000000000001','0000000000000000']}],settings}).some(e=>e.includes('repeated scene')));
});
test('POV cannot use an aerial model camera pretending to be a person',()=>{
 const p=repeats();p.scenes=p.scenes.slice(0,1);p.scenes[0].visual={kind:'low-poly',modelAssetId:'house',cameraStart:[0,30,0],cameraEnd:[1,35,0]};assert.ok(cinematicErrors({plan:p,settings}).some(e=>e.includes('eye height')));
});
test('SoundDirector preserves narration and creates no unconfigured music or random impacts',()=>{
 const c={...config,audio:{narrationPath:'narration.mp3',musicPath:null}},p={durationFrames:270,events:[]};const s=new SoundDirector().draft({plan:p,config:c,assets:[],settings});assert.deepEqual(s.cues.map(c=>c.layer),['narration']);assert.equal(s.cues[0].gain,1);
});
test('ducking reduces the bed during speech and recovers across a cut',()=>{
 const cue={layer:'ambience',fromFrame:0,toFrame:270,gain:.2},intervals=[[30,90]];assert.ok(Math.abs(soundGain(cue,60,intervals,settings.soundDirector)-.08)<1e-10);assert.equal(soundGain(cue,200,intervals,settings.soundDirector),.2);assert.ok(speechDuck(29,intervals,.4,4,12)<1);
});
test('continuity beds crossfade their source loops with no temporal holes',()=>{
 const clips=loopSegments({fromFrame:0,toFrame:270,loop:true},96,12);assert.equal(clips[0].fromFrame,0);assert.equal(clips.at(-1).toFrame,270);for(let i=1;i<clips.length;i++)assert.equal(clips[i-1].toFrame-clips[i].fromFrame,12);
});
test('gain automation is frame driven and deterministic',()=>{assert.equal(automationGain([{frame:0,gain:0},{frame:60,gain:1}],30),.5);});
test('impact effects require a visible cause and local licensed audio',()=>{
 const soundPlan={cues:[{id:'boom',layer:'impact',assetId:'missing',fromFrame:10,toFrame:30,gain:.2,reason:'An explicitly planned effect for a visible action.'}]};const errors=soundErrors({soundPlan,plan:{durationFrames:270,events:[]},config,assets:[],settings});assert.ok(errors.some(e=>e.includes('licensed local')));assert.ok(errors.some(e=>e.includes('visible action')));
});
test('repository models are pinned complete GLBs with commercial CC0 evidence',()=>{const a=repositoryAssets(process.cwd());assert.equal(a.length,6);assert.ok(a.every(m=>m.license==='CC0-1.0'&&m.probe.meshes>0&&m.commercialUse));});
test('prepared numbered scenes are compiled into the actual narrated master with measured boundaries',()=>{
 // Synthetic structural contract: these timestamps are unit inputs, not recognition evidence.
 const words=script.beats.flatMap((b,i)=>b.narration.split(' ').map((text,j)=>({text,start:i*3+.2+j*.5,end:i*3+.6+j*.5}))),alignment={words,durationSec:9,quality:{unmatchedWords:0}},source={audio:{durationSec:9,sha256:'audio',path:'source.mp3'},text:{sha256:'text'},approvalDigest:'approval'};
 const lib=new CinematicDirector().plan({config,script,settings,alignment});for(const s of lib.slots){s.selected={driveId:'observed-'+s.slotId,driveUrl:'https://drive.google.com/file/d/observed/view',assetId:s.slotId};s.renderPlan={cameraEnabled:false};}
 const plan=draftTimestampPlan({config,script,settings,source,alignment,alignmentSha256:'aligned',library:lib});
 const args={plan,config,source,alignment,alignmentSha256:'aligned',settings,assets:lib.slots.map(s=>({id:s.slotId,type:'video',sha256:s.slotId}))};assert.deepEqual(timestampErrors(args),[]);
 assert.equal(plan.scenes[0].toFrame,96);assert.equal(plan.scenes[1].sceneRef.slotId,'V002');assert.equal(plan.scenes[0].sceneRef.mediaType,'video');
 const compiled=compileTimestampPlan(args);assert.equal(compiled.storyboard.scenes[1].sceneRef.slotId,'V002');assert.equal(compiled.config.audio.narrationPath,'source.mp3');assert.equal(compiled.storyboard.soundPlan.cues[0].layer,'narration');
});
test('changing a scene binding changes the master library digest without renumbering shots',()=>{const p=library(),before=readySceneDigest(p);p.slots[0].selected={driveId:'new',sha256:'new'};assert.notEqual(readySceneDigest(p),before);assert.equal(p.slots[0].slotId,'V001');});
test('licensed ambience matching a visible environment forms one bed across related cuts',()=>{
 const a=JSON.parse(readFileSync('projects/geo-motion-lab/media.json')).assets.find(a=>a.id==='editorial-ocean-wash'),plan={durationFrames:180,events:[],scenes:[{id:'a',fromFrame:0,toFrame:90,audioIntent:{environment:'ocean',continuityGroup:'coast'}},{id:'b',fromFrame:90,toFrame:180,audioIntent:{environment:'ocean',continuityGroup:'coast'}}]};
 const s=new SoundDirector().draft({plan,config,assets:[a],settings});assert.equal(s.cues.length,1);assert.equal(s.cues[0].toFrame,180);assert.equal(s.cues[0].loop,true);
 const quiet=new SoundDirector().draft({plan,config,assets:[a],settings:{...settings,soundEffects:{...settings.soundEffects,enabled:false}}});assert.equal(quiet.cues.length,0);
});
test('heavy dramatic boom tags are rejected even when the audio source is otherwise licensed',()=>{
 const a=JSON.parse(readFileSync('projects/geo-motion-lab/media.json')).assets.find(a=>a.id==='editorial-map-ping');a.soundTags=['heavy-boom'];const plan={durationFrames:270,events:[{id:'visible',kind:'graphic-element',fromFrame:0,toFrame:60}]};
 const errors=soundErrors({soundPlan:{cues:[{id:'effect',layer:'impact',assetId:a.id,visualEventId:'visible',fromFrame:10,toFrame:16,gain:.1,reason:'This cue is linked to a genuinely visible graphic action.'}]},plan,config,assets:[a],settings});assert.ok(errors.some(e=>e.includes('dramatic booms')));
});

test('a photograph stays single-use when renamed or paired with a new graphic',()=>{
 const plan=repeats();
 plan.scenes[1].visual.assetId='renamed';
 plan.scenes[1].evolution={previousSceneId:'a',addedElements:[{eventId:'plate'}]};
 plan.events=[{id:'plate',sceneId:'b',kind:'graphic-element',fromFrame:110,toFrame:160,payload:{x:40,y:40,width:900,height:400}}];
 const assets=['same','renamed'].map(id=>({id,type:'image',baseSceneKey:id,sha256:'identical'}));
 assert.ok(cinematicErrors({plan,assets,settings}).some(e=>e.includes('photograph already used')));
});
