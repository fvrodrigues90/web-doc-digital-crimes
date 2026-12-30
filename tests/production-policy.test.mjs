import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {loadProject,validate} from '../scripts/config-core.mjs';
import {rightsErrors,validateSceneMedia,mediaPath,validateMedia,sha256} from '../scripts/media-core.mjs';
const root=resolve('.');
const errorsFor=(update)=>{const d=loadProject(root,'flood-30');update(d);return validate({root,projectId:'flood-30',...d});};
test('reject vertical, 720p and non-16:9; accept Full HD and 4K',()=>{
 for(const [width,height] of [[1080,1920],[1280,720],[1920,1200]]) assert.ok(errorsFor(d=>Object.assign(d.config,{width,height})).some(e=>e.includes('horizontal 16:9')));
 for(const [width,height] of [[1920,1080],[2560,1440],[3840,2160]]) assert.deepEqual(errorsFor(d=>Object.assign(d.config,{width,height})),[]);
});
test('reject 3D scenes over 10s even if total timeline remains valid',()=>{
 const errors=errorsFor(d=>{d.storyboard.scenes[0].durationSec=11;d.storyboard.scenes[1].startSec=11;d.storyboard.scenes[1].durationSec=9;});
 assert.ok(errors.some(e=>e.includes('low-poly maximum')));
});
test('require documented reason and supported simulation for 3D fallback',()=>{
 assert.ok(errorsFor(d=>delete d.storyboard.scenes[0].fallbackReason).some(e=>e.includes('fallbackReason')));
 assert.ok(errorsFor(d=>d.storyboard.scenes[0].simulation='volcano').some(e=>e.includes('unsupported')));
});
test('archive rights reject NC, unknown and incomplete review',()=>{
 for(const license of ['CC-BY-NC-4.0','unknown','CC-BY-4.0']) assert.ok(rightsErrors({license}).some(e=>e.includes('license must')));
 assert.ok(rightsErrors({license:'CC0-1.0',commercialUse:true}).some(e=>e.includes('reviewed')));
});
test('unknown archive media and out-of-bounds trims fail before render',()=>{
 const config={fps:30},assets=[{id:'clip',type:'video',probe:{durationSec:8}}];
 const check=sc=>validateSceneMedia({sc:{kind:'archive',durationSec:3,...sc},config,assets,label:'test'});
 assert.ok(check({assetId:'absent'}).some(e=>e.includes('unknown assetId')));
 assert.ok(check({assetId:'clip',trimStartSec:6}).some(e=>e.includes('exceeds source')));
 assert.ok(check({assetId:'clip',trimStartSec:-1}).some(e=>e.includes('nonnegative')));
 assert.deepEqual(check({assetId:'clip',trimStartSec:5}),[]);
});
test('media paths and checksums reject changed or misplaced files',()=>{
 assert.throws(()=>mediaPath(root,'../secrets.txt'),/traversal/);
 const temp=mkdtempSync(join(tmpdir(),'video-media-test-'));
 try {
  mkdirSync(join(temp,'public'));const file=join(temp,'public','clip.mp4');writeFileSync(file,'original');const hash=sha256(file);writeFileSync(file,'changed');
  assert.ok(validateMedia(temp,[{id:'clip',path:'clip.mp4',sha256:hash}]).some(e=>e.includes('checksum mismatch')));
 } finally {rmSync(temp,{recursive:true});}
});
test('production episodes require a dated archive search before 3D fallback',()=>{
 const d=loadProject(root,'flood-30');d.config.productionProfile='episode';
 assert.ok(validate({root,projectId:'flood-30',...d}).some(e=>e.includes('archiveSearch')));
 for(const sc of d.storyboard.scenes) sc.archiveSearch={query:'flood footage',checkedAt:'2026-11-16',outcome:'unsuitable',notes:'Technical fixture: candidates unsuitable for the scene.'};
 assert.deepEqual(validate({root,projectId:'flood-30',...d}),[]);
});
