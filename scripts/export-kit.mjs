import {readdirSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,relative,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {ZipWriter,Uint8ArrayWriter,Uint8ArrayReader,ZipReader} from '@zip.js/zip.js';
import {starterFiles} from './create-project.mjs';
export function stockOmissions(root) {
 const blocked=new Set();
 for(const dir of readdirSync(join(root,'projects'),{withFileTypes:true}).filter(d=>d.isDirectory())) {
  let assets;try{assets=JSON.parse(readFileSync(join(root,'projects',dir.name,'media.json'),'utf8')).assets||[]}catch{continue}
  for(const a of assets) {
   if(a.type==='model'||a.redistribution==='incorporated-only'||['pixabay','mixkit'].includes(a.provider))if(a.path)blocked.add(`public/${a.path}`);
   if(a.certificatePath)blocked.add(`public/${a.certificatePath}`);
  }
 }
 return blocked;
}
export function includeInKit(path,blocked,outputs) {
 const parts=path.split('/');
 if(/\.(?:glb|gltf|blend|fbx|obj|usdz)$/i.test(path))return false;
 if(parts.some(p=>['node_modules','.cache','.git','__pycache__'].includes(p))||parts.some(p=>p==='.env'||p.startsWith('.env.')))return false;
 if(parts[0]==='public'&&parts[1]==='soundtrack')return false;
 if(parts[0]==='out'&&!outputs.has(parts.at(-1)))return false;
 if(parts[0]==='hyperframes'&&parts[1]==='assets')return false;
 return !blocked.has(path);
}
const examples = new Set(['flood-30','quake-60','geo-motion-lab','model-gallery-demo']);
const productionExamples = new Set(['hiroshima-nagasaki-1945','tsunami-indico-2004-documentario']);
const atlasExample='atlas-toquio-1942';
const atlasRegions=['honshu','kanto','bay','oahu','pearl','china','strait'];
function reusablePath(path,isDirectory) {
 const parts=path.split('/');
 const [first,second]=parts;
 if(first==='projects')return !second||examples.has(second)||second===atlasExample||
  (productionExamples.has(second)&&(parts.length===2||!isDirectory&&parts.length===3&&
   (/\.(py|mjs|tsx)$/.test(parts[2])||/^anotacoes-parte3(?:-r\d+)?\.json$/.test(parts[2]))));
 if(first==='public')return !second||['assets3d','data','fonts','vendor'].includes(second)||
  (second==='audio'&&(!parts[2]||parts[2]==='editorial'));
 if(first==='.codex')return parts.length===1||path==='.codex/agents'||path==='.codex/agents/revisor_video.toml';
 if(['.agents','config','docs','hyperframes','mcp','motion-canvas','scripts','src','tests'].includes(first))return true;
 return parts.length===1&&['.gitignore','AGENTS.md','README.md','LEIA-ME.txt','camera-presets.d.ts','camera-presets.js','package.json','package-lock.json','production-policy.json','remotion.config.ts','setup.ps1','setup.sh','tsconfig.json'].includes(first);
}
function reusableBytes(path,bytes,aliases) {
 if(aliases.size&&/\.(?:md|txt|json|mjs|ts|tsx|py|toml|yml|yaml)$/.test(path)){
  let content=bytes.toString('utf8');
  for(const [id,placeholder] of aliases)content=content.replaceAll(id,placeholder);
  bytes=Buffer.from(content);
 }
 if(!['config/production-settings.json','config/production-v7.json'].includes(path))return bytes;
 const data=JSON.parse(bytes.toString('utf8'));
 if(data.narrationSync) data.narrationSync.folderId='INSIRA_ID_DA_PASTA_NARRATION';
 if(data.soundtrack) data.soundtrack.folderId='INSIRA_ID_DA_PASTA_SOUNDTRACK';
 if(data.sceneLibrary) {
  data.sceneLibrary.videosFolderId='INSIRA_ID_DA_PASTA_SCENEVIDEOS';
  data.sceneLibrary.imagesFolderId='INSIRA_ID_DA_PASTA_SCENEIMAGES';
 }
 return Buffer.from(JSON.stringify(data,null,2)+'\n');
}
async function main() {
 const root=fileURLToPath(new URL('..',import.meta.url)),arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]};
 const output=arg('--output',null);if(!output)throw new Error('--output ZIP path required');
 const target=resolve(output);if(target.startsWith(root))throw new Error('Export ZIP outside the source tree');
 if(existsSync(target))throw new Error('Choose a new version or destination for the kit ZIP');
 const outputs=new Set((arg('--include-output','')||'').split(',').filter(Boolean));
 const reusable=process.argv.includes('--reusable');
 const workspaceConfig=process.argv.includes('--workspace-config');
 if(workspaceConfig&&!reusable)throw new Error('--workspace-config requires --reusable.');
 if(reusable&&outputs.size)throw new Error('A reusable kit excludes rendered episode files.');
 const blocked=stockOmissions(root);const writer=new ZipWriter(new Uint8ArrayWriter(),{useWebWorkers:false});let count=0;
 const aliases=new Map();
 let driveFolders;
 if(reusable){
  const baseline=JSON.parse(readFileSync(join(root,'config/production-settings.json'),'utf8'));
  const modern=JSON.parse(readFileSync(join(root,'config/production-v7.json'),'utf8'));
  let local={};
  try {local=JSON.parse(readFileSync(join(root,'projects/novo-tema/production-settings.json'),'utf8'));}
  catch(error) {if(error.code!=='ENOENT')throw error;}
  if(workspaceConfig){
   const file=join(root,'config/drive-folders.json');
   driveFolders=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{
    narration:local.narrationSync?.folderId,sceneVideos:local.sceneLibrary?.videosFolderId,
    sceneImages:local.sceneLibrary?.imagesFolderId,soundtrack:local.soundtrack?.folderId,
   };
   driveFolders=Object.fromEntries(['narration','sceneVideos','sceneImages','soundtrack'].map(key=>{
    const value=driveFolders[key];
    if(!/^[-\w]{10,}$/.test(value||'')||value.startsWith('INSIRA_'))throw new Error('Falta o ID da pasta do Drive: '+key);
    return [key,value];
   }));
  }
  for(const settings of [baseline,modern,local]) {
   for(const [source,placeholder] of [
    [settings.narrationSync?.folderId,'INSIRA_ID_DA_PASTA_NARRATION'],
    [settings.sceneLibrary?.videosFolderId,'INSIRA_ID_DA_PASTA_SCENEVIDEOS'],
    [settings.sceneLibrary?.imagesFolderId,'INSIRA_ID_DA_PASTA_SCENEIMAGES'],
    [settings.soundtrack?.folderId,'INSIRA_ID_DA_PASTA_SOUNDTRACK'],
   ]) if(source)aliases.set(source,placeholder);
  }
 }
 const included=(path,directory)=>includeInKit(path,blocked,outputs)&&
  (!reusable||path!=='config/drive-folders.json'&&reusablePath(path,directory));
 async function addBytes(rel,raw) {
  await writer.add(`last-perspective-v9/${rel}`,new Uint8ArrayReader(raw));
  count++;
 }
 async function add(file,rel) {
  const raw=readFileSync(file);
  await addBytes(rel,reusable?reusableBytes(rel,raw,aliases):raw);
 }
 async function walk(dir) {
  for(const entry of readdirSync(dir,{withFileTypes:true})) {
   const file=join(dir,entry.name),rel=relative(root,file).split('\\').join('/');
   if(!included(rel,entry.isDirectory()))continue;
   // Directories such as out are visited so selected files can be exported.
   if(entry.isDirectory())await walk(file);
   else if(entry.isFile())await add(file,rel);
  }
 }
 // Explicitly descend out even though its directory name is not an output filename.
 for(const entry of readdirSync(root,{withFileTypes:true})) {
  const file=join(root,entry.name);
  if(entry.name==='out'&&entry.isDirectory()) {
   for(const item of readdirSync(file,{withFileTypes:true}))if(item.isFile()&&outputs.has(item.name)&&/\.(?:mp4|png|jpe?g|json|txt|md|pdf)$/i.test(item.name)&&included('out/'+item.name,false)){await writer.add(`last-perspective-v9/out/${item.name}`,new Uint8ArrayReader(readFileSync(join(file,item.name))));count++}
  } else if(included(entry.name,entry.isDirectory())) {
   if(entry.isDirectory())await walk(file);else if(entry.isFile())await add(file,entry.name);
  }
 }
 if(reusable){
  const starter=starterFiles({id:'novo-tema',duration:60,simulation:'documentary',driveFolders:driveFolders??{}});
  for(const [name,contents] of Object.entries(starter)){
   const path=`projects/novo-tema/${name}`;
   await addBytes(path,driveFolders&&name==='production-settings.json'?Buffer.from(contents):reusableBytes(path,Buffer.from(contents),aliases));
  }
  if(driveFolders){
   await addBytes('config/drive-folders.json',Buffer.from(JSON.stringify(driveFolders,null,2)+'\n'));
   for(const region of atlasRegions){
    for(const suffix of ['.npy','-water.png']){
     const rel=`.cache/toquio-1942/terrain-hd/${region}${suffix}`;
     await add(join(root,rel),rel);
    }
   }
  }
 }
 const bytes=await writer.close(),reader=new ZipReader(new Uint8ArrayReader(bytes));const entries=await reader.getEntries();
 if(entries.length!==count||entries.some(e=>blocked.has(e.filename.replace('last-perspective-v9/',''))))throw new Error('Export verification failed');
 await reader.close();mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);console.log(JSON.stringify({file:target,bytes:bytes.length,files:count,stockOriginalsOmitted:blocked.size}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
