import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export function verifySketchfabSelection(uid,record){
 const python=process.env.MODEL_PYTHON || process.env.NARRATION_PYTHON || 'python';
 const child=spawnSync(python,[fileURLToPath(new URL('./sketchfab_assets.py',import.meta.url)),'verify',uid],{encoding:'utf8',timeout:95000});
 if(child.status!==0)throw Error('Sketchfab availability or rights could not be verified. Check the network and the configured Python interpreter.');
 const live=JSON.parse(child.stdout);
 if(!live.downloadable || ['license','licenseUrl','creator','sourcePage'].some(key=>live[key]!==record[key]) ||
    (record.sourceUpdatedAt && live.sourceUpdatedAt!==record.sourceUpdatedAt))throw Error('Sketchfab metadata changed. Review and cache the current version.');
 return live;
}
