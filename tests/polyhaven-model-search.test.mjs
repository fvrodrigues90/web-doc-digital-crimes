import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchPolyHavenModels} from '../scripts/polyhaven-model-search.mjs';

test('partial descriptive matches cannot fill a Poly Haven model search',()=>{
  const catalog={
    standing_frame:{name:'Standing Picture Frame 01',type:2,tags:['frame']},
    marble_bust:{name:'Marble Bust 01',type:2,categories:['Human Figures']},
    standing_soldier_hdr:{name:'Standing Soldier',type:0},
    cannon_01:{name:'Cannon 01',type:2,categories:['Weapons','Artillery'],tags:['cannon','maritime']},
  };
  assert.deepEqual(matchPolyHavenModels(catalog,'standing soldier human character'),[]);
  assert.deepEqual(matchPolyHavenModels(catalog,'artillery cannon').map(x=>x.id),['cannon_01']);
});
