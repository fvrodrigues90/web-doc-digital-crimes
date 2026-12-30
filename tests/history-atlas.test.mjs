import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectToPlate} from '../src/maps/geo-core.mjs';
import {atlasChangingFrames,atlasClipErrors,atlasPresentation,atlasWordAnchor} from '../scripts/atlas-scene.mjs';
import {starterFiles} from '../scripts/create-project.mjs';

const read = name => readFileSync(new URL('../'+name,import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
for (const id of ['el-alamein','malta-1942']) {
  test('HistoryAtlas uses the calibrated plate and verified sources for '+id,()=>{
    const base='public/data/atlas/'+id+'/';
    const {atlas}=JSON.parse(read(base+'atlas.json'));
    const sources=JSON.parse(read(base+'sources.json'));
    assert.equal(hash(read('config/atlas/'+id+'.json')),sources.configSha256);
    for (const [file,sha] of Object.entries(sources.outputs)) assert.equal(hash(read(base+file)),sha);
    const plate={...atlas.calibration,projection:'mercator'};
    for (const l of atlas.layers) {
      assert.ok(l.at>=0 && l.at<atlas.mapSeconds);
      if (l.coordinate) {
        const [x,y]=projectToPlate(l.coordinate,plate);
        assert.ok(Math.hypot(x-l.xy[0],y-l.xy[1])<0.01,l.label);
        assert.ok(x>0 && x<plate.width && y>0 && y<plate.height,l.label);
      } else {
        assert.ok(l.paths.every(path=>path.startsWith('M')&&!path.includes('NaN')));
      }
      if (l.kind==='territory') {
        assert.ok(l.period && l.source.startsWith('https://'));
        assert.equal(hash(read('config/atlas/'+l.file)),sources.inputs[l.file]);
      }
    }
  });
}

test('editorial atlas keeps credited layer assets local, registered, and after the camera stop',()=>{
  const dir='public/data/atlas/atlas-camadas-ficticias/';
  const {atlas}=JSON.parse(read(dir+'atlas.json'));
  const sources=JSON.parse(read(dir+'sources.json'));
  assert.equal(atlas.technicalFixture,true);
  assert.deepEqual(atlas.nativePlateSize,[2880,2160]);
  assert.equal(sources.configSha256,hash(read('config/atlas/atlas-camadas-ficticias.json')));
  assert.equal(sources.terrainStyle,'oblique');
  for(const [name,expected] of Object.entries(sources.outputs))assert.equal(hash(read(dir+name)),expected);
  for(const [name,asset] of Object.entries(atlas.renderAssets)){
    assert.equal(hash(read('public/'+name)),asset.sha256);
    assert.ok(asset.source&&asset.license&&asset.credit);
  }
  for(const layer of atlas.layers){
    assert.ok(layer.atFrame>=atlas.camera.settleFrame,layer.id);
    assert.ok(layer.atFrame+layer.revealFrames<=layer.untilFrame,layer.id);
    if(layer.xy){
      const [x,y]=layer.xy;
      assert.ok(x>0&&x<1440&&y>0&&y<1080,layer.id);
    }
  }
  assert.ok(atlas.layers.some(l=>l.kind==='symbol'&&l.modelPlate?.path));
  assert.deepEqual(new Set(atlas.layers.filter(l=>l.kind==='corridor').map(l=>l.corridor)),
    new Set(['road','railway','gas-pipeline']));
  assert.equal(atlas.layers.filter(l=>l.kind==='front').length,1);
  const changing=atlasChangingFrames(atlas,450);
  assert.ok(changing.includes(0)&&changing.includes(atlas.camera.settleFrame));
  assert.ok(changing.length<450);
  for(const l of atlas.layers)assert.ok(changing.includes(l.atFrame)&&changing.includes(l.atFrame+l.revealFrames-1));
  const asset=atlasPresentation(atlas,sources,{frames:450,durationSec:15},'a'.repeat(64));
  assert.deepEqual(atlasClipErrors(asset),[]);
  asset.embeddedEvents[1].fromFrame=10;
  assert.match(atlasClipErrors(asset)[0],/manifest/);
});

test('new documentaries bind an atlas cue to the exact measured phrase',()=>{
  const settings=JSON.parse(starterFiles({id:'historia-piloto',duration:60,simulation:'documentary',driveFolders:{}})
    ['production-settings.json']);
  assert.equal(settings.mapPolicy.historicalAtlas,true);
  assert.deepEqual(settings.mapPolicy.atlasProfiles,{flat:'topographic-2d',relief:'terrain-3d'});
  const scene={id:'mapa-local',narration:{fromWord:1,toWord:6}};
  const alignment={words:['prólogo','Veja','a','ponte','do','vale','ponte'].map(text=>({text}))};
  assert.deepEqual(atlasWordAnchor(scene,{id:'bridge',narrationCue:'a ponte',narrationOffsetFrames:2},alignment),
    {type:'word',index:2,edge:'start',offsetFrames:2});
  assert.throws(()=>atlasWordAnchor(scene,{id:'bridge',narrationCue:'rio'},alignment),/exact/);
  assert.throws(()=>atlasWordAnchor({...scene,narration:{fromWord:1,toWord:7}},
    {id:'bridge',narrationCue:'ponte'},alignment),/unambiguous/);
});
