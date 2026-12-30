import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {loadProject,validate,projectDir,resolveAsset} from '../scripts/config-core.mjs';
const root=resolve('.');
test('30 second project: 900 frames, 3 contiguous scenes',()=>{
 const data=loadProject(root,'flood-30');
 assert.equal(data.config.durationSec*data.config.fps,900);
 assert.equal(data.storyboard.scenes.length,3);
});
test('60 second project: 1800 frames, 8 contiguous scenes',()=>{
 const data=loadProject(root,'quake-60');
 assert.equal(data.config.durationSec*data.config.fps,1800);
 assert.equal(data.storyboard.scenes.length,8);
});
test('timeline gaps cause validation errors',()=>{
 const data=loadProject(root,'flood-30');
 data.storyboard.scenes[1].startSec=11;
 assert.ok(validate({root,projectId:'flood-30',...data}).some(s=>s.includes('gap/overlap')));
});
test('missing on-disk audio causes validation errors',()=>{
 const data=loadProject(root,'flood-30');
 data.config.audio.narrationPath='audio/nonexistent.mp3';
 assert.ok(validate({root,projectId:'flood-30',...data}).some(s=>s.includes('not found')));
});
test('blocks traversal outside public',()=>assert.throws(()=>resolveAsset(root,'../secret.txt'),/traversal/));
test('project IDs safe for file paths',()=>assert.throws(()=>projectDir(root,'../../outside'),/Invalid/));
