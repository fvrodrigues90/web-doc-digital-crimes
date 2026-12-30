import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sha256,inspectAsset} from './media-core.mjs';
import {assertVisualStageReady} from './stage-gates.mjs';
export function repositoryAssets(root){
 const folder=join(root,'public/assets3d/kenney-city'),index=JSON.parse(readFileSync(join(folder,'manifest.json'),'utf8')),readme=readFileSync(join(folder,'README.md'),'utf8');
 if(!readme.includes('CC0 licensed')||index.assetLicense!=='CC0-1.0')throw new Error('Primary repository asset license evidence missing');
 return index.assets.map(a=>{
  const file=join(root,'public',a.path);if(sha256(file)!==a.sha256)throw new Error('Repository cache changed; verify the pinned source again');
  return {...a,type:'model',mediaKind:'simulation',contextType:'illustration',sourceType:'archive',provider:'Kenney / Three.js-compatible GLB',title:a.id,creator:'Kenney',license:'CC0-1.0',commercialUse:true,reviewed:true,sourcePage:index.repository+'/tree/'+index.commit+'/models',licenseEvidence:'Repository README explicitly states that included 3D models are CC0 licensed; software code is separately MIT. Assets, not Godot code, were imported.',licenseEvidenceUrl:index.repository+'/blob/'+index.commit+'/README.md',evidencePath:'assets3d/kenney-city/README.md',context:'Reusable original CC0 3D environment asset; not a reconstruction measured from a historical street.',recordedDate:'Repository revision '+index.commit,location:'Generic stylized environment',reviewedAt:new Date().toISOString(),reviewedBy:'Codex — pinned official repository license and complete embedded GLB validation',probe:inspectAsset({type:'model'},file)};
 });
}
async function main(){
 const root=fileURLToPath(new URL('..',import.meta.url)),arg=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1]},id=arg('--project'),all=repositoryAssets(root);
 if(!id){console.log(JSON.stringify(all.map(a=>({id:a.id,path:a.path,license:a.license,probe:a.probe})),null,2));return;}
 const config=JSON.parse(readFileSync(join(root,'projects',id,'video.json'),'utf8'));assertVisualStageReady(root,id,config,'reutilizar assets 3D');
 const wanted=(arg('--use')||'').split(',').filter(Boolean),file=join(root,'projects',id,'media.json'),manifest=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{assets:[]};
 for(const key of wanted){const a=all.find(a=>a.id===key);if(!a)throw new Error('Unknown verified repository asset');const previous=manifest.assets.find(x=>x.id===key);if(previous&&previous.sha256!==a.sha256)throw new Error('Use a new ID for a repository revision');if(!previous)manifest.assets.push(a);}
 writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');console.log(`Reused ${wanted.length} cached licensed models; no duplicate downloads.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
