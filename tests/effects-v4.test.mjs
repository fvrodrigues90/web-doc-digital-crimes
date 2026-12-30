import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyMixkitPage,effectProviderErrors,validateEffectCues,effectDiscovery} from '../scripts/effects-core.mjs';
import {rightsErrors} from '../scripts/media-core.mjs';
const settings=()=>{const s=JSON.parse(readFileSync('config/production-settings.json'));s.soundEffects.enabled=true;s.overlays.enabled=true;return s};
const config={durationSec:6,fps:30};
const assets=[{id:'sfx',type:'audio',probe:{durationSec:2}},{id:'overlay',type:'overlay',probe:{durationSec:3}}];
const validate=(storyboard,s=settings())=>validateEffectCues({config,storyboard,assets,settings:s});
test('Mixkit actual Restricted offer overrides misleading generic JSON-LD license link',()=>{
 const page='<script type="application/ld+json">{"license":"https://mixkit.co/license/#videoFree"}</script><h1>Overlay</h1><p>Free Download - 720p Version for Personal Use only, Mixkit Restricted License</p>';
 assert.equal(classifyMixkitPage(page).status,'restricted');
 assert.equal(classifyMixkitPage('<p>Mixkit Stock Video Free License</p>').status,'free-license-candidate');
 assert.equal(classifyMixkitPage('<h1>Free overlay</h1>').status,'unverified');
});
test('SFX/overlay cues require initial opt-in and enforce source/time bounds',()=>{
 const storyboard={soundEffects:[{assetId:'sfx',startSec:1,durationSec:1.5}],overlays:[{assetId:'overlay',startSec:2,durationSec:3,blendMode:'screen',opacity:.2}]};
 assert.deepEqual(validate(storyboard),[]);
 const s=settings();s.soundEffects.enabled=false;assert.ok(validate(storyboard,s).some(e=>e.includes('enabled initial')));
 storyboard.soundEffects[0].trimStartSec=1;assert.ok(validate(storyboard).some(e=>e.includes('source trim')));
 storyboard.soundEffects[0]={assetId:'sfx',startSec:5,durationSec:2};assert.ok(validate(storyboard).some(e=>e.includes('fit the video')));
});
test('overlapping audio gains, invalid blends/fades and wrong asset types are rejected',()=>{
 assert.ok(validate({soundEffects:[{assetId:'sfx',startSec:0,durationSec:2},{assetId:'sfx',startSec:0,durationSec:2}]}).some(e=>e.includes('gains exceed')));
 assert.ok(validate({overlays:[{assetId:'overlay',startSec:0,durationSec:1,blendMode:'unsafe',opacity:2}]}).some(e=>e.includes('blend')));
 assert.ok(validate({overlays:[{assetId:'sfx',startSec:0,durationSec:1,fadeInSec:2}]}).some(e=>e.includes('wrong asset')));
});
test('Mixkit commercial license and Pixabay Content ID evidence are explicit',()=>{
 const m={provider:'mixkit',type:'overlay',mediaKind:'editing-overlay',license:'Mixkit-Video-Free-License',sourcePage:'https://mixkit.co/free-stock-video/example-1/',downloadUrl:'https://assets.mixkit.co/videos/1/file.mp4',licenseEvidenceUrl:'https://mixkit.co/license/',itemLicenseEvidence:'Mixkit Stock Video Free License',redistribution:'incorporated-only'};
 assert.deepEqual(effectProviderErrors(m),[]);assert.ok(effectProviderErrors({...m,license:'Mixkit-Restricted'}).some(e=>e.includes('Restricted')));
 const p={provider:'pixabay',type:'audio',mediaKind:'sound-effect',license:'Pixabay-Content-License',sourcePage:'https://pixabay.com/sound-effects/example-1/',downloadUrl:'https://cdn.pixabay.com/audio/test.mp3',licenseEvidenceUrl:'https://pixabay.com/service/license-summary/',contentIdStatus:'registered',redistribution:'incorporated-only'};
 assert.ok(effectProviderErrors(p).some(e=>e.includes('certificate')));
 assert.deepEqual(effectProviderErrors({...p,contentIdStatus:'unknown'}),[]);
 assert.ok(effectProviderErrors({...p,contentIdStatus:'unknown',downloadUrl:'https://example.com/sound.mp3'}).some(e=>e.includes('official Pixabay')));
});
test('discovery creates catalog navigation, never fake API search results',()=>{
 assert.throws(()=>effectDiscovery('pixabay','wind'),/mixkit/);
 assert.equal(effectDiscovery('mixkit','grain').catalogUrl,'https://mixkit.co/free-stock-video/overlay/');
});
test('a saved Restricted item page blocks adoption even when general metadata says Free',async()=>{
 const {verifyEffectItemEvidence}=await import('../scripts/effects-core.mjs');
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const root=mkdtempSync(join(tmpdir(),'effects-license-'));
 try {
  mkdirSync(join(root,'public'));const sourcePage='https://mixkit.co/free-stock-video/test-1/';
  writeFileSync(join(root,'public/item.html'),`<link rel="canonical" href="${sourcePage}"><p>Mixkit Restricted License — Personal Use only</p>`);
  assert.throws(()=>verifyEffectItemEvidence(root,{provider:'mixkit',sourcePage,itemEvidencePath:'item.html'}),/Restricted/);
 }finally{rmSync(root,{recursive:true})}
});
test('source export omits stock originals/certificates and browser state',async()=>{
 const {includeInKit}=await import('../scripts/export-kit.mjs');const blocked=new Set(['public/media/episode/pixabay.mp3','public/media/episode/certificate.pdf']);
 assert.equal(includeInKit('public/media/episode/pixabay.mp3',blocked,new Set()),false);
 assert.equal(includeInKit('public/media/episode/certificate.pdf',blocked,new Set()),false);
 assert.equal(includeInKit('.cache/flow-state/log.json',blocked,new Set()),false);
 assert.equal(includeInKit('src/MainVideo.tsx',blocked,new Set()),true);
});
