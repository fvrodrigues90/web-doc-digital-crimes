import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {coverrQuota} from '../scripts/provider-access.mjs';
import {searchVideos,videoDownloadUrl} from '../scripts/video-repositories.mjs';
import {informationScene} from '../src/directors/scene-focus.mjs';

test('Coverr shares a persistent rolling window, expires old requests, and honors a longer provider pause',()=>{
 const dir=mkdtempSync(join(tmpdir(),'coverr-window-'));
 try {
  for(let i=0;i<50;i++)coverrQuota('local-test',{dir,now:1000+i});
  assert.throws(()=>coverrQuota('local-test',{dir,now:3600999}),/cota/);
  coverrQuota('local-test',{dir,now:3601000});
  assert.throws(()=>coverrQuota('local-test',{dir,now:3601000}),/cota/);
  coverrQuota('local-test',{dir,now:3602000,retryAfterMs:7200000});
  assert.throws(()=>coverrQuota('local-test',{dir,now:7600000}),/cota/);
  coverrQuota('local-test',{dir,now:10802000});
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Coverr discovery never publishes a signed download URL, detail lookup uses the original',()=>{
 const env={COVERR_API_KEY:'coverr-test'};
 const rows=searchVideos('coverr','coast',{env,json:()=>({hits:[{id:'item',title:'Coast',urls:{mp4_download:'signed'}}]})});
 assert.equal(rows[0].downloadUrl,undefined);
 const url=videoDownloadUrl({provider:'coverr',assetRef:'item'},{env,json:(url,{header})=>{
  assert.equal(url,'https://api.coverr.co/videos/item');assert.equal(header,'x-api-key: coverr-test');
  return {urls:{mp4_preview:'preview',mp4_download:'original'}};}});
 assert.equal(url,'original');
});
test('informational archive plates receive the same framing policy as 3D and charts',()=>{
 assert.equal(informationScene({kind:'archive'},{visualRole:'information'}),true);
 assert.equal(informationScene({visual:{kind:'low-poly'}}),true);
 assert.equal(informationScene({kind:'archive',perspective:'human-pov'},{type:'image'}),false);
});
