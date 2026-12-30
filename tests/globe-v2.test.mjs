import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {starterFiles} from '../scripts/create-project.mjs';
const read=(name)=>readFileSync(new URL('../'+name,import.meta.url));
const profile=JSON.parse(read('config/globe-v2.json'));
test('New documentary carries the approved globe and portable renderer',()=>{
 const p=starterFiles({id:'globe-test',duration:60,simulation:'documentary'});
 const s=JSON.parse(p['production-settings.json']);
 assert.equal(s.mapPolicy.globeProfile,profile.id);
 assert.equal(s.stationaryMapStrokes,true);
 assert.equal(profile.renderScale,2);
 assert.equal(createHash('sha256').update(read('public/'+profile.texture)).digest('hex'),profile.sha256);
 for(const f of ['src/scenes/GlobeMap3D.tsx','scripts/render-history-atlas.mjs','scripts/render-incremental.mjs'])assert.ok(read(f).toString().includes(profile.texture));
 assert.ok(!read(profile.renderer).toString().includes('cartoon-bomb'));
});
