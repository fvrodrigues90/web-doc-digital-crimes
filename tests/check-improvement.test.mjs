import test from 'node:test';
import assert from 'node:assert/strict';
import {checkChange} from '../scripts/check-improvement.mjs';
test('Improvement commits include reusable code and tests, without episode files',()=>{
 const valid=['scripts/camera.mjs','tests/camera.test.mjs'];
 assert.doesNotThrow(()=>checkChange(valid));
 for(const paths of [['AGENTS.md'],valid.slice(0,1),[...valid,'projects/episode/plan.json'],[...valid,'sound.mp3']])assert.throws(()=>checkChange(paths));
});
