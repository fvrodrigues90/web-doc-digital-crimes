import {spawnSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),venv=join(root,'.cache/narration-runtime/venv');
const python=process.env.NARRATION_PYTHON||'python';
const venvPython=join(venv,process.platform==='win32'?'Scripts/python.exe':'bin/python');
const run=(command,args)=>{
 const result=spawnSync(command,args,{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status||1);
};
if(!existsSync(venvPython))run(python,['-m','venv',venv]);
run(venvPython,['-m','pip','install','-r',join(root,'scripts/narration/requirements.txt')]);
console.log('Local CPU narration runtime installed. The selected public speech model downloads on first alignment.');
