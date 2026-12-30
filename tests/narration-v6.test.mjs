import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {selectDriveNarrationPair,importNarration,verifyNarrationSource,verifyAlignment,digestFile,safeProjectFile,assertNarrationApproved} from '../scripts/narration-core.mjs';
import {draftTimestampPlan,timestampErrors,compileTimestampPlan,reviewTimestampPlan,assertTimestampReview,anchorFrame,graphicCadenceErrors} from '../scripts/timestamp-core.mjs';
import {recordApproval,settingsFor} from '../scripts/workflow-core.mjs';
import {assertVisualStageReady} from '../scripts/stage-gates.mjs';
import {validateSceneMedia} from '../scripts/media-core.mjs';
import {photoAnnotationErrors} from '../src/overlays/drawing-core.mjs';
const json=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const folder='LOCAL_DRIVE_ID_19';
const pair={folderId:folder,text:{id:'text-test',title:'narration.txt',mime_type:'text/plain',url:'https://drive.google.com/file/d/text-test/view',parent_ids:[folder]},audio:{id:'audio-test',title:'narration.MP3',mime_type:'audio/mpeg',url:'https://drive.google.com/file/d/audio-test/view',parent_ids:[folder]}};
const audioRoot=mkdtempSync(join(tmpdir(),'narration-unit-audio-')),audio=join(audioRoot,'tone.mp3');
const encoded=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:duration=5:sample_rate=16000','-c:a','libmp3lame','-y',audio]);assert.equal(encoded.status,0);
process.on('exit',()=>rmSync(audioRoot,{recursive:true,force:true}));
test('native 2D timestamps require a narrated visual addition every three seconds',()=>{
 const scene={id:'diagram',fromFrame:0,toFrame:180,visual:{kind:'map',map:{renderMode:'flat'}}};
 const change={kind:'graphic-element',fromFrame:90,startAnchor:{type:'word',index:2,edge:'start'}};
 assert.deepEqual(graphicCadenceErrors(scene,[change],30),[]);
 assert.equal(graphicCadenceErrors(scene,[{...change,fromFrame:91}],30).length,1);
 assert.equal(graphicCadenceErrors({...scene,toFrame:181},[change],30).length,1);
 assert.equal(graphicCadenceErrors(scene,[{...change,kind:'camera'}],30).length,1);
 assert.equal(graphicCadenceErrors(scene,[{...change,startAnchor:{type:'scene-start'}}],30).length,1);
 assert.deepEqual(graphicCadenceErrors({...scene,visual:{kind:'map',map:{renderMode:'globe-3d'}}},[],30),[]);
});
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'narration-v6-')),id='example',dir=join(root,'projects',id);mkdirSync(dir,{recursive:true});mkdirSync(join(root,'config'));copyFileSync('config/production-settings.json',join(root,'config/production-settings.json'));
 const settings=settingsFor(root,id),config={id,title:'Synchronization test',durationSec:6,durationMode:'narration',fps:30,width:1920,height:1080,simulation:'subduction',style:'documentary',language:'en',textOverlay:true,audio:{narrationPath:null,musicPath:null},disclaimer:'Technical unit fixture, not real recognition',productionProfile:'technical-test'};
 const script={title:config.title,summary:'Unit fixture for timing contracts, not ASR accuracy.',beats:[{startSec:0,durationSec:3,narration:'Hello world.',screenText:'First',visual:'Display a quiet technical panel and one progress indicator matching the first spoken passage.',renderPlan:{kind:'graphic',graphicTemplate:'timeline'}},{startSec:3,durationSec:3,narration:'Another phrase.',screenText:'Second',visual:'Change the technical panel at the next measured spoken phrase, preserving all pauses and its full duration.',renderPlan:{kind:'graphic',graphicTemplate:'timeline'}}]};
 json(join(dir,'video.json'),config);json(join(dir,'script.json'),script);writeFileSync(join(dir,'prompt.md'),'Technical fixture for narrated timeline contracts. Artificial tone audio, no ASR accuracy claim.');writeFileSync(join(dir,'input.txt'),'Hello world. Another phrase.');
 const source=importNarration({root,id,textFile:join(dir,'input.txt'),audioFile:audio,drivePair:pair});
 const alignment={schemaVersion:1,method:'synthetic-word-timestamps-unit-test',engine:'unit-fixture',audioSha256:source.audio.sha256,textSha256:source.text.sha256,durationSec:source.audio.durationSec,language:'en',words:[{index:0,text:'Hello',start:.2,end:.5},{index:1,text:'world.',start:.7,end:1},{index:2,text:'Another',start:3.2,end:3.6},{index:3,text:'phrase.',start:3.7,end:4}],utterances:[{start:.2,end:1},{start:3.2,end:4}],quality:{requiresReview:false,unmatchedWords:0,exactCoverage:1,warnings:[]}};
 const alignFile=join(dir,'narration-alignment.json');json(alignFile,alignment);const alignmentSha256=digestFile(alignFile),plan=draftTimestampPlan({config,script,settings,source,alignment,alignmentSha256});json(join(dir,'timestamps.json'),plan);json(join(dir,'media.json'),{assets:[]});
 const notes={reviewedBy:'unit fixture',checks:{audioTimingCompared:true,descriptionsChecked:true,pacingChecked:true,sourceIntegrityChecked:true},notes:'Synthetic structural fixture. These checks validate timing contracts only, not recognition of real speech.',sceneNotes:plan.scenes.map(s=>({sceneId:s.id,note:'Synthetic fixture interval checked against the declared input timestamp boundaries.'}))};
 return {root,id,dir,config,script,settings,source,alignment,alignmentSha256,plan,notes,cleanup:()=>rmSync(root,{recursive:true,force:true})};
}
const withFixture=fn=>()=>{const f=fixture();try{fn(f)}finally{f.cleanup()}};
test('frame-aligned lettering accepts floating-point roundoff but rejects a real overrun',()=>{
 const sc={kind:'graphic',graphicTemplate:'timeline',durationSec:6.8,lettering:[{text:'NO COORDINATED REGIONAL WARNING SYSTEM',startSec:1.1,durationSec:5.7}]},args={sc,config:{fps:30,simulation:'subduction'},assets:[],label:'fractional scene'};
 assert.deepEqual(validateSceneMedia(args),[]);sc.lettering[0].durationSec+=1/30;assert.ok(validateSceneMedia(args).some(e=>e.includes('outside the scene')));
});
test('Drive narration accepts MP3 extension case but rejects ambiguous or wrong-folder pairs',()=>{
 assert.equal(selectDriveNarrationPair(folder,[pair.text,pair.audio]).audio.id,'audio-test');
 assert.throws(()=>selectDriveNarrationPair(folder,[pair.text,pair.audio,{...pair.audio,id:'duplicate'}]),/encontrados 2/);
 assert.throws(()=>selectDriveNarrationPair(folder,[pair.text,{...pair.audio,parent_ids:['other']}]),/another folder/);
 assert.throws(()=>selectDriveNarrationPair(folder,[pair.text]),/encontrados 0/);
});
test('spoken word times, not uniform beat estimates, determine scene boundaries',withFixture(f=>{
 assert.equal(f.plan.scenes[0].toFrame,96);assert.equal(f.plan.scenes[1].fromFrame,96);assert.equal(f.script.beats[1].startSec,3);
 assert.equal(f.plan.durationFrames,Math.ceil(f.source.audio.durationSec*30));assert.notEqual(f.plan.durationFrames,180);
}));
test('missing measured word times stop drafting instead of inventing timestamps',withFixture(f=>{
 f.alignment.quality.unmatchedWords=1;f.alignment.words[0].start=null;assert.throws(()=>draftTimestampPlan(f),/no measured time/);
}));
test('timestamp plans cover all audio and words without gaps or overlaps',withFixture(f=>{
 assert.deepEqual(timestampErrors(f),[]);f.plan.scenes[1].fromFrame+=1;assert.ok(timestampErrors(f).some(e=>e.includes('continuously')));
}));
test('a one-frame event drift from a spoken anchor is rejected',withFixture(f=>{
 f.plan.events[0].fromFrame+=1;assert.ok(timestampErrors(f).some(e=>e.includes('not synchronized')));
}));
test('map strokes start after the last moving frame and the map stays fixed through the cut',withFixture(f=>{
 const scene=f.plan.scenes[0];
 scene.visual={kind:'map',map:{renderMode:'globe-3d',showRoute:true}};
 const camera=f.plan.events.find(e=>e.kind==='camera'&&e.sceneId===scene.id);
 const frameAnchor=offsetFrames=>({type:'scene-start',sceneId:scene.id,offsetFrames});
 Object.assign(camera,{toFrame:21,endAnchor:{type:'word',index:1,edge:'start'}});
 const route={id:'coast-route',kind:'map-route',sceneId:scene.id,fromFrame:21,toFrame:50,
  startAnchor:{type:'word',index:1,edge:'start'},endAnchor:frameAnchor(50),
  description:'Draw the coastal route once the globe has reached its fixed view.'};
 const stroke={...route,id:'coast-circle',kind:'annotation',payload:{surface:'navy',
  targetVisibleFrame:20,drawFrames:15,holdFrames:14,fadeFrames:0,
  shape:{kind:'ellipse',center:[900,500],rx:70,ry:40}}};
 f.plan.events.push(route,stroke);
 f.settings.stationaryMapStrokes=true;
 assert.deepEqual(timestampErrors(f),[]);
 Object.assign(camera,{fromFrame:64,startAnchor:frameAnchor(64),toFrame:85,endAnchor:frameAnchor(85)});
 assert.equal(timestampErrors(f).filter(error=>error.includes('keep the map fixed through the cut')).length,2);
 f.plan.events.splice(f.plan.events.indexOf(camera),1);
 scene.visual.map={renderMode:'flat'};
 f.plan.events.splice(f.plan.events.indexOf(route),1);
 assert.deepEqual(timestampErrors(f),[]);
}));
test('placeholders and thin visual descriptions cannot pass timing review',withFixture(f=>{
 f.plan.scenes[0].description='[PREENCHER]';assert.ok(timestampErrors(f).some(e=>e.includes('describe what is visible')));
}));
test('narration excerpts must match the covered canonical words',withFixture(f=>{
 f.plan.scenes[0].narration.text='A different sentence';assert.ok(timestampErrors(f).some(e=>e.includes('excerpt differs')));
}));
test('visual events must remain inside the audio and their parent scene',withFixture(f=>{
 f.plan.events[0].toFrame=f.plan.durationFrames+10;assert.ok(timestampErrors(f).some(e=>e.includes('outside audio')));
}));
test('unresolved footage can be planned but cannot be marked production-ready',withFixture(f=>{
 f.plan.scenes[0].visual={kind:'unresolved',searchBrief:'Find appropriate footage'};assert.deepEqual(timestampErrors({...f,phase:'plan'}),[]);assert.ok(timestampErrors({...f,phase:'production'}).some(e=>e.includes('unresolved')));
}));
test('disabled text and effects cannot silently remain in the master timestamp file',withFixture(f=>{
 const settings=structuredClone(f.settings);settings.lettering.enabled=false;assert.ok(timestampErrors({...f,settings}).some(e=>e.includes('text is disabled')));
}));
test('editorial review requires explicit checks and a note for every scene',withFixture(f=>{
 const notes={...f.notes,sceneNotes:[]};assert.equal(reviewTimestampPlan({...f,phase:'production',notes}).status,'needs-revision');
}));
test('every low-confidence audio warning must be accounted for in the review',withFixture(f=>{
 f.alignment.quality.warnings=[{id:'uncertain-0',wordIndex:0}];json(join(f.dir,'narration-alignment.json'),f.alignment);f.plan.source.alignmentSha256=digestFile(join(f.dir,'narration-alignment.json'));json(join(f.dir,'timestamps.json'),f.plan);
 assert.equal(reviewTimestampPlan({...f,phase:'production'}).status,'needs-revision');
 const notes={...f.notes,checkedWarnings:[{id:'uncertain-0',note:'A concrete review of this measured interval and its adjacent speech context.'}]};assert.equal(reviewTimestampPlan({...f,phase:'production',notes}).status,'reviewed');
}));
test('unreviewed master timestamps block asset production even in a technical timing fixture',withFixture(f=>{
 assert.throws(()=>assertVisualStageReady(f.root,f.id,f.config,'assets'),/ENOENT|review/);
}));
test('planning review enables acquisition but does not unlock rendering',withFixture(f=>{
 assert.equal(reviewTimestampPlan({...f,phase:'plan'}).status,'reviewed');assert.doesNotThrow(()=>assertVisualStageReady(f.root,f.id,f.config,'assets'));
 assert.throws(()=>assertVisualStageReady(f.root,f.id,f.config,'render','production'),/not ready/);
}));
test('changing the main timestamps invalidates a prior synchronization review',withFixture(f=>{
 reviewTimestampPlan({...f,phase:'production'});assert.doesNotThrow(()=>assertTimestampReview(f.root,f.id));f.plan.scenes[0].description+=' Changed.';json(join(f.dir,'timestamps.json'),f.plan);assert.throws(()=>assertTimestampReview(f.root,f.id),/stale/);
}));
test('changing local audio bytes invalidates timing and source bindings',withFixture(f=>{
 writeFileSync(join(f.root,'public',f.source.audio.path),'changed');assert.throws(()=>verifyNarrationSource(f.root,f.id),/audio changed/);
}));
test('changing measured alignment invalidates the master timestamp source',withFixture(f=>{
 reviewTimestampPlan({...f,phase:'production'});f.alignment.words[0].end=.51;json(join(f.dir,'narration-alignment.json'),f.alignment);assert.throws(()=>assertTimestampReview(f.root,f.id),/Stale timestamp source/);
}));
test('compiler follows the master for camera, text, graphic and transitions and preserves approved estimates',withFixture(f=>{
 const camera=f.plan.events.find(e=>e.kind==='camera');camera.fromFrame=21;camera.startAnchor={type:'word',index:1,edge:'start'};
 f.plan.events.push({id:'progress',kind:'graphic-element',sceneId:'shot-001',fromFrame:0,toFrame:96,payload:{shape:'progress-bar'}},{id:'transition',kind:'transition',fromFrame:92,toFrame:100,payload:{style:'fade-through'}});
 const out=compileTimestampPlan(f);assert.equal(out.config.audio.narrationPath,f.source.audio.path);assert.equal(out.config.durationFrames,f.plan.durationFrames);assert.equal(JSON.parse(readFileSync(join(f.dir,'video.json'))).durationSec,6);
 assert.deepEqual(out.storyboard.scenes[0].cameraWindow,[.7,3.2]);assert.equal(out.storyboard.scenes[0].timedGraphics[0].toFrame,96);assert.equal(out.storyboard.transitions[0].fromFrame,92);assert.equal(out.storyboard.scenes[0].timelineControlled,true);
}));
test('script approval alone never counts as narration approval for a new narrated episode',withFixture(f=>{
 f.config.productionProfile='episode';json(join(f.dir,'video.json'),f.config);recordApproval(f.root,f.id,'Aprovo este roteiro.');assert.throws(()=>assertNarrationApproved(f.root,f.id,f.config),/narração pendente/);
 recordApproval(f.root,f.id,'Aprovo roteiro e narração.',{includeNarration:true});assert.doesNotThrow(()=>assertNarrationApproved(f.root,f.id,f.config));
}));
test('narration text with different spoken content cannot replace the approved script',withFixture(f=>{
 writeFileSync(join(f.dir,'input.txt'),'Something completely different.');assert.throws(()=>importNarration({...f,textFile:join(f.dir,'input.txt'),audioFile:audio,drivePair:pair}),/differs from the approved narration/);
}));
test('different word boundaries cannot pass narration integrity by concatenating letters',withFixture(f=>{
 writeFileSync(join(f.dir,'input.txt'),'Hell ow orld. Another phrase.');
 assert.throws(()=>importNarration({...f,textFile:join(f.dir,'input.txt'),audioFile:audio,drivePair:pair}),/differs from the approved narration/);
}));
test('timed SVG diagrams validate their explicit paths and preserve overlay scheduling',withFixture(f=>{
 const span=f.plan.scenes[0];f.plan.events.push({id:'wave-path',kind:'graphic-element',sceneId:span.id,fromFrame:span.fromFrame,toFrame:span.toFrame,startAnchor:span.startAnchor,endAnchor:span.endAnchor,description:'Draw a measured-time schematic wave profile during this spoken passage.',payload:{shape:'path',path:'M100,600 Q300,450 500,600',strokeWidth:6}});
 assert.deepEqual(timestampErrors(f),[]);assert.equal(compileTimestampPlan(f).storyboard.scenes[0].timedGraphics[0].path,'M100,600 Q300,450 500,600');
 f.plan.events.at(-1).payload.path='url(https://example.com)';assert.ok(timestampErrors(f).some(e=>e.includes('graphic path requires')));
}));
test('project narration paths cannot traverse or select another project',()=>{assert.throws(()=>safeProjectFile('/tmp','example','../secret'),/outside project/)});
test('intentional silent shots use actual speech pauses rather than invented padding',withFixture(f=>{
 const script=structuredClone(f.script);script.beats.splice(1,0,{narration:'',screenText:'Pause',visual:'Hold the measured pause with a separate technical card and keep the narration audio completely unchanged.',renderPlan:{kind:'graphic',graphicTemplate:'timeline'}});
 const plan=draftTimestampPlan({...f,script});assert.equal(plan.scenes[1].narration.silence,true);assert.equal(plan.scenes[1].fromFrame,30);assert.equal(plan.scenes[1].toFrame,96);assert.deepEqual(timestampErrors({...f,plan}),[]);
 plan.scenes[1].fromFrame=0;assert.ok(timestampErrors({...f,plan}).some(e=>e.includes('measured narration pause')));
}));
test('a replacement audio source needs renewed narration approval for an episode',withFixture(f=>{
 f.config.productionProfile='episode';json(join(f.dir,'video.json'),f.config);recordApproval(f.root,f.id,'Aprovo roteiro e narração.',{includeNarration:true});
 importNarration({...f,textFile:join(f.dir,'input.txt'),audioFile:audio,drivePair:pair});
 const another=join(f.dir,'another.mp3');copyFileSync(audio,another);const bytes=readFileSync(another);writeFileSync(another,Buffer.concat([bytes,Buffer.from('ID3metadata-change')]));
 assert.throws(()=>importNarration({...f,textFile:join(f.dir,'input.txt'),audioFile:another,drivePair:pair}),/approval for the new source/);
}));
test('visual metadata cannot override the canonical master scene clock',withFixture(f=>{
 f.plan.scenes[0].visual.startSec=99;assert.ok(timestampErrors(f).some(e=>e.includes('cannot override')));
 const out=compileTimestampPlan(f);assert.equal(out.storyboard.scenes[0].startSec,0);
}));
test('unsupported duplicate motion windows cannot silently discard an event',withFixture(f=>{
 const camera=f.plan.events.find(e=>e.kind==='camera');f.plan.events.push({...camera,id:'second-camera'});
 assert.ok(timestampErrors(f).some(e=>e.includes('one camera window')));
}));
test('removing required review notes invalidates an otherwise unchanged master',withFixture(f=>{
 reviewTimestampPlan({...f,phase:'production'});const file=join(f.dir,'timestamps-review.json'),review=JSON.parse(readFileSync(file));review.notes.sceneNotes=[];json(file,review);
 assert.throws(()=>assertTimestampReview(f.root,f.id),/concrete note for every scene/);
}));

test('screen treatment windows survive compilation and reject excessive intensity',withFixture(f=>{
 f.settings.screenEffects={enabled:true,maxIntensity:.6};const s=f.plan.scenes[0];f.plan.events.push({id:'dust-cue',sceneId:s.id,kind:'screen-effect',fromFrame:10,toFrame:40,startAnchor:{type:'scene-start',sceneId:s.id,offsetFrames:10},endAnchor:{type:'scene-start',sceneId:s.id,offsetFrames:40},description:'Fine plaster dust is linked to the narrated earthquake action in this reviewed interval.',payload:{type:'dust',intensity:.3}});
 assert.deepEqual(timestampErrors(f),[]);const c=compileTimestampPlan(f);assert.equal(c.storyboard.scenes[0].screenEffects[0].fromFrame,10);
 f.plan.events.at(-1).payload.intensity=1;assert.ok(timestampErrors(f).some(e=>e.includes('intensity')));
}));
test('documentary annotations use the measured word and retain a scene-local drawing clock',withFixture(f=>{
 const scene=f.plan.scenes[1];
 const startAnchor={type:'word',index:2,edge:'start',offsetFrames:3};
 const endAnchor={...startAnchor,offsetFrames:44};
 const fromFrame=anchorFrame(startAnchor,f.plan,f.alignment),toFrame=anchorFrame(endAnchor,f.plan,f.alignment);
 const event={id:'point-at-a-place',sceneId:scene.id,kind:'annotation',fromFrame,toFrame,startAnchor,endAnchor,
  description:'Draw a curve to call attention to the relevant place at the measured word.',
  payload:{surface:'navy',targetVisibleFrame:scene.fromFrame,drawFrames:20,holdFrames:12,fadeFrames:9,shape:{kind:'arrow',from:[200,300],to:[450,500]}}};
 f.plan.events.push(event);
 assert.deepEqual(timestampErrors(f),[]);
 assert.equal(compileTimestampPlan(f).storyboard.scenes[1].annotations[0].fromFrame,fromFrame-scene.fromFrame);
 event.payload.targetVisibleFrame=fromFrame;
 assert.ok(timestampErrors(f).some(error=>error.includes('start after the target')));
 event.payload.targetVisibleFrame=scene.fromFrame;
 event.payload.shape.to=[2100,500];
 assert.ok(timestampErrors(f).some(error=>error.includes('within the presentation')));
}));
test('a photograph mark requires the verified still and must point to its confirmed subject',()=>{
 const sha256='a'.repeat(64),sourcePage='https://example.org/catalog/42';
 const asset={id:'photo-42',type:'image',sourcePage,sha256,probe:{width:800,height:600}};
 const photo={assetId:asset.id,sourceSha256:sha256,sourceUrl:sourcePage,catalogId:'42',
  subject:'Roof',evidence:'Catalog plus verified image region',reviewedBy:'Reviewer',
  region:[.4,.2,.2,.2],width:800,height:600};
 const cue={photo,shape:{kind:'arrow',from:[1500,300],to:[960,324]}};
 assert.deepEqual(photoAnnotationErrors(cue,'archive',asset),[]);
 assert.ok(photoAnnotationErrors(cue,'archive',{...asset,sha256:'b'.repeat(64)}).length);
 assert.ok(photoAnnotationErrors({...cue,shape:{...cue.shape,to:[1700,900]}},'archive',asset).length);
 assert.ok(photoAnnotationErrors({},'archive',asset).length);
});
test('baked scientific event timing is bound to the exact prepared clip',withFixture(f=>{
 const s=f.plan.scenes[0];s.visual={kind:'archive',assetId:'prepared'};f.assets=[{id:'prepared',type:'video',sha256:'exact-source',embeddedEvents:[{id:'pin',fromFrame:12,toFrame:70}]}];
 f.plan.events.push({id:'embedded-pin',sceneId:s.id,kind:'embedded-visual',fromFrame:12,toFrame:70,startAnchor:{type:'scene-start',sceneId:s.id,offsetFrames:12},endAnchor:{type:'scene-start',sceneId:s.id,offsetFrames:70},description:'A geographic marker baked into this exact clip appears at the measured place-name cue.',payload:{assetEventId:'pin',sourceSha256:'exact-source'}});
 assert.deepEqual(timestampErrors(f),[]);f.plan.events.at(-1).payload.sourceSha256='another-file';assert.ok(timestampErrors(f).some(e=>e.includes('exact prepared clip')));
}));
test('automatic atmosphere is emitted into and compiled from the narration master',withFixture(f=>{
 const settings={...f.settings,typography:{enabled:true},atmosphere:{enabled:true,intensity:.2,quality:'balanced'}};
 const plan=draftTimestampPlan({...f,settings});assert.equal(plan.events.filter(e=>e.kind==='atmosphere').length,2);assert.ok(plan.events.filter(e=>e.kind==='text').every(e=>e.payload.role));
 const compiled=compileTimestampPlan({...f,settings,plan});assert.equal(compiled.storyboard.scenes[0].atmosphereCues[0].fromFrame,0);assert.equal(compiled.storyboard.scenes[0].atmosphereCues[0].toFrame,96);
 const event=plan.events.find(e=>e.kind==='atmosphere');event.payload.intensity=.9;assert.ok(timestampErrors({...f,settings,plan}).some(e=>e.includes('intensity')));
}));

test('baked typography and atmosphere remain auditable without duplicate live effects',withFixture(f=>{
 const settings={...f.settings,typography:{enabled:true},atmosphere:{enabled:true,intensity:.2,quality:'balanced'}},script=structuredClone(f.script);
 script.beats[0].renderPlan={kind:'archive',assetId:'prepared'};const assets=[{id:'prepared',type:'video',sha256:'exact-baked-source',presentationBaked:true,bakedLettering:[{text:'First'}],embeddedEvents:[{id:'presentation-atmosphere-1',fromFrame:0,toFrame:96,description:'Restrained scientific atmosphere is baked into this precise source clip and interval.'}]}];
 const plan=draftTimestampPlan({...f,script,settings,assets}),scene=plan.scenes[0];assert.equal(plan.events.filter(e=>e.sceneId===scene.id&&e.kind==='atmosphere').length,0);assert.equal(plan.events.filter(e=>e.sceneId===scene.id&&e.kind==='text').length,0);assert.equal(plan.events.filter(e=>e.sceneId===scene.id&&e.kind==='embedded-visual').length,1);assert.deepEqual(timestampErrors({...f,settings,plan,assets}),[]);
 assets[0].sha256='changed-source';assert.ok(timestampErrors({...f,settings,plan,assets}).some(e=>e.includes('exact prepared clip')));
}));
test('overlapping atmospheric presets cannot silently discard a master event',withFixture(f=>{
 const settings={...f.settings,atmosphere:{enabled:true,intensity:.2,quality:'balanced'}},plan=draftTimestampPlan({...f,settings}),event=plan.events.find(e=>e.kind==='atmosphere');plan.events.push({...event,id:event.id+'-duplicate'});assert.ok(timestampErrors({...f,settings,plan}).some(e=>e.includes('cannot overlap')));
}));

test('still fallback compiles measured camera and visual treatment without a camera sound',withFixture(f=>{
 const settings={...f.settings,cinematicDirector:{visualPriority:['video','animation','image']},screenEffects:{enabled:true,maxIntensity:.6},atmosphere:{enabled:true,intensity:.2,quality:'balanced'},soundEffects:{...f.settings.soundEffects,enabled:true}};
 const script=structuredClone(f.script);
 script.beats[1].renderPlan={kind:'archive',assetId:'photo'};
 const assets=[{id:'photo',type:'image'},JSON.parse(readFileSync('config/still-editorial-sound.json'))];
 const plan=draftTimestampPlan({...f,script,settings,assets});
 assert.deepEqual(timestampErrors({...f,plan,settings,assets}),[]);
 const output=compileTimestampPlan({...f,settings,plan}),shot=output.storyboard.scenes[1];
 assert.ok(shot.motion.scaleEnd>shot.motion.scaleStart);
 assert.equal(shot.screenEffects[0].type,'vignette');
 assert.equal(shot.atmosphereCues.length,1);
 assert.deepEqual(output.storyboard.soundEffects,[]);
}));
