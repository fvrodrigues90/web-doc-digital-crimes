import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {assertApproved,settingsFor} from './workflow-core.mjs';
import {narrated,assertNarrationApproved} from './narration-core.mjs';
import {assertTimestampReview} from './timestamp-core.mjs';
import {v7,assertSceneLibrary} from './scene-library.mjs';
export function assertVisualStageReady(root,id,config,action='produção visual',phase='plan'){
 assertApproved(root,id,config,action);
 const settings=settingsFor(root,id);
 if(v7(settings)&&phase==='plan'){if(narrated(config))assertNarrationApproved(root,id,config);assertSceneLibrary(root,id);return;}
 if(v7(settings)&&phase==='production')assertSceneLibrary(root,id,{ready:true});
 if(!narrated(config))return;
 if(!settings.narrationSync?.enabled)throw new Error('Narrated project needs the approved narration synchronization settings');
 assertNarrationApproved(root,id,config);assertTimestampReview(root,id,phase);
}
