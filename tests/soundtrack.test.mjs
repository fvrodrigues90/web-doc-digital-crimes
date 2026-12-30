import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {SoundDirector,soundErrors} from '../scripts/SoundDirector.mjs';
import {compareVoice} from '../scripts/review-soundtrack.mjs';
import {soundGain} from '../src/audio/sound-core.mjs';
import {validateSettings} from '../scripts/workflow-core.mjs';

const json=p=>JSON.parse(readFileSync(p,'utf8'));
const settings={...json('config/production-settings.json'),...json('config/production-v7.json')};
const config={fps:30,audio:{narrationPath:'voice.mp3',musicPath:'music.mp3'}};
const track={...json('config/still-editorial-sound.json'),mediaKind:'music',path:'music.mp3',probe:{durationSec:2}};
const plan={durationFrames:180,events:[]};
test('selected MP3 ends with a fade or loops its own source at the requested background level',()=>{
 for(const loopShortTrack of [false,true]){
  const chosen={...settings,soundtrack:{...settings.soundtrack,loopShortTrack}};
  const soundPlan=new SoundDirector().draft({config,assets:[track],plan,settings:chosen});
  const music=soundPlan.cues.find(c=>c.layer==='music');
  assert.equal(music.toFrame,loopShortTrack?180:60);
  assert.equal(music.loop,loopShortTrack);
  assert.equal(music.assetId,track.id);
  assert.ok(Math.abs(soundGain(music,25,[[10,50]],chosen.soundDirector)-.02)<1e-6);
  assert.deepEqual(soundErrors({soundPlan,plan,config,assets:[track],settings:chosen}),[]);
 }
 assert.ok(validateSettings({...settings,soundDirector:{...settings.soundDirector,musicGain:.75}}).length);
});
test('fixed gain holds through speech and ignores in-scene level automation',()=>{
 const music={layer:'music',fromFrame:0,toFrame:90,gain:.04,fadeInFrames:10,fadeOutFrames:10,
  automation:[{frame:12,gain:.2},{frame:70,gain:.8}]};
 const fixed={...settings.soundDirector,gainMode:'fixed'};
 assert.equal(soundGain(music,5,[[9,70]],fixed),.02);
 assert.equal(soundGain(music,30,[[9,70]],fixed),.04);
 assert.equal(soundGain(music,76,[[9,70]],fixed),.04);
 assert.equal(soundGain(music,85,[[9,70]],fixed),.02);
});
test('mix review flags masking or a missing voice at the affected timecode',()=>{
 const voice=Float32Array.from({length:16000},(_,i)=>.12*Math.sin(i*.1));
 const mix=Float32Array.from(voice,(v,i)=>v+(i<8000?.005:.1)*Math.sin(i*.23));
 const report=compareVoice(voice,mix);
 assert.equal(report.windowsMeasured,2);
 assert.deepEqual(report.failures.map(w=>w.atSec),[.5]);
 assert.equal(compareVoice(voice,new Float32Array(voice.length)).passed,false);
 assert.equal(compareVoice(voice,voice).passed,true);
});
