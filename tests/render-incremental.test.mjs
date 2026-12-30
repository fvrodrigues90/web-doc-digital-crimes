import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneSegments} from '../scripts/render-incremental.mjs';

const props = {
  config:{fps:30,durationSec:3,durationFrames:90,audio:{narrationPath:'voice.wav'}},
  settings:{overlays:{enabled:true}},
  assets:[{id:'footage',sha256:'first-version'},{id:'texture',sha256:'overlay-version'}],
  storyboard:{
    scenes:[
      {id:'a',startSec:0,durationSec:1,assetId:'footage'},
      {id:'b',startSec:1,durationSec:1},
      {id:'c',startSec:2,durationSec:1},
    ],
    overlays:[{assetId:'texture',startSec:.9,durationSec:.2}],
    transitions:[{id:'dip',fromFrame:56,toFrame:64,opacity:.3}],
  },
};
const keys = input => sceneSegments({props:input,engine:'test',publicHash:()=>'public'}).map(s=>s.key);

test('editing a scene or its source invalidates exactly that video segment', () => {
  const edited = structuredClone(props);
  edited.storyboard.scenes[0].headline = 'New headline';
  edited.assets[0].sha256 = 'new-version';
  const before = keys(props), after = keys(edited);
  assert.notEqual(after[0], before[0]);
  assert.deepEqual(after.slice(1), before.slice(1));
});

test('timed overlays and transitions invalidate every segment they touch', () => {
  const withOverlay = structuredClone(props);
  withOverlay.assets[1].sha256 = 'changed-overlay';
  const before = keys(props), after = keys(withOverlay);
  assert.notEqual(after[0],before[0]);
  assert.notEqual(after[1],before[1]);
  assert.equal(after[2],before[2]);
  const withTransition = structuredClone(props);
  withTransition.storyboard.transitions[0].opacity = .8;
  const transition = keys(withTransition);
  assert.equal(transition[0],before[0]);
  assert.notEqual(transition[1],before[1]);
  assert.notEqual(transition[2],before[2]);
});

test('audio changes retain the corresponding video segments', () => {
  const edited = structuredClone(props);
  edited.config.audio.narrationPath = 'new-voice.wav';
  edited.storyboard.soundEffects = [{assetId:'wind',startSec:1,durationSec:1}];
  assert.deepEqual(keys(edited), keys(props));
});

test('the segments must cover the timeline exactly', () => {
  const edited = structuredClone(props);
  edited.storyboard.scenes[2].startSec = 2.1;
  assert.throws(() => keys(edited), /not contiguous/);
});
