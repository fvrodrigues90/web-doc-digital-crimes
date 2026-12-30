import {assertImageGenerator,imageGenerationPolicy} from './image-generation.mjs';
import {assertVisualStageReady} from './stage-gates.mjs';
import {mkdirSync,readFileSync,writeFileSync,existsSync,renameSync,unlinkSync,createWriteStream} from 'node:fs';
import {join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {statSync} from 'node:fs';
import {request} from './http.mjs';
import {repositories,searchVideos,videoDownloadUrl} from './video-repositories.mjs';
import {assertImageFallback} from './media-selection.mjs';
import {assertApproved,settingsFor} from './workflow-core.mjs';
import {projectDir} from './config-core.mjs';
import {verifyEffectItemEvidence} from './effects-core.mjs';
import {rightsErrors,mediaPath,sha256,probe,inspectAsset} from './media-core.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const arg=(key,fallback)=>{const i=process.argv.indexOf(key);return i<0?fallback:process.argv[i+1]};
const mode=arg('--mode','search'),id=arg('--project','sumatra-2004');
const dir=projectDir(root,id);
const json=async url=>JSON.parse(request(url));
try {
 if(existsSync(dir))assertVisualStageReady(root,id,JSON.parse(readFileSync(join(dir,'video.json'),'utf8')),'busca/download de assets');
 if(!existsSync(dir)) throw new Error(`Unknown project ${id}`);
 if(mode==='search') {
  const query=arg('--query',null),type=arg('--type','video'),provider=arg('--provider',type==='video'?'all':'commons');
  if(!query) throw new Error('--query is required');
  if(type==='video' && (provider==='all'||repositories.includes(provider))) {
   const options={orientation:arg('--orientation','landscape'),minHeight:Number(arg('--min-height','0')),page:Number(arg('--page','1'))};
   let completed=0;
   for(const name of provider==='all'?repositories:[provider]) {
    try {
     const results=searchVideos(name,query,options);
     const file=join(dir,`search-${name}-${Date.now()}.json`);
     writeFileSync(file,JSON.stringify({provider:name,query,type,...options,checkedAt:new Date().toISOString(),results},null,2)+'\n');
     console.log(`${name}: ${results.length} candidatos, ${file}`); completed++;
    } catch(error) { console.error(name+': '+error.message); }
   }
   if(!completed) throw new Error('No video repository search completed');
  } else {
  let results=[];
  if(provider==='commons') {
   const p=new URLSearchParams({action:'query',format:'json',generator:'search',gsrsearch:`${query} filetype:${type==='video'?'video':'bitmap'}`,gsrnamespace:'6',gsrlimit:'12',prop:'imageinfo',iiprop:'url|extmetadata|size',origin:'*'});
   const d=await json(`https://commons.wikimedia.org/w/api.php?${p}`);
   if(d.error)throw new Error(d.error.info);
   results=Object.values(d.query?.pages||{}).map(p=>({title:p.title,page:p.imageinfo?.[0]?.descriptionurl,downloadUrl:p.imageinfo?.[0]?.url,metadata:p.imageinfo?.[0]?.extmetadata,reviewed:false}));
  } else if(provider==='nasa') {
   const d=await json(`https://images-api.nasa.gov/search?${new URLSearchParams({q:query,media_type:type,page_size:'12'})}`);
   results=(d.collection?.items||[]).map(i=>({title:i.data?.[0]?.title,page:i.href,metadata:i.data?.[0],preview:i.links?.[0]?.href,reviewed:false}));
  } else if(provider==='internet-archive') {
   const d=await json(`https://archive.org/advancedsearch.php?${new URLSearchParams({q:`(${query}) AND mediatype:movies`,'fl[]':'identifier,title,licenseurl,creator,date',rows:'12',output:'json'})}`);
   results=(d.response?.docs||[]).map(i=>({...i,page:`https://archive.org/details/${i.identifier}`,reviewed:false}));
  } else throw new Error('provider must be commons, nasa or internet-archive');
  const file=join(dir,`search-${provider}-${Date.now()}.json`);
  writeFileSync(file,JSON.stringify({provider,query,type,checkedAt:new Date().toISOString(),warning:'Candidates only. Per-item commercial license and historical context review required before download.',results},null,2));
  console.log(`${results.length} candidates saved: ${file}`);
  }
 } else if(mode==='download') {
  const mediaFile=join(dir,'media.json'),data=JSON.parse(readFileSync(mediaFile,'utf8'));
  const a=data.assets.find(a=>a.id===arg('--asset',null));
  if(!a) throw new Error('Unknown --asset; add an agent-reviewed entry to media.json first');
  if(['pixabay','sketchfab'].includes(a.provider))throw Error('This provider has no direct project download');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id)) throw new Error('Invalid asset id');
  const settings=settingsFor(root,id);
  assertImageGenerator(a,imageGenerationPolicy(root,id,settings));
  if(a.type==='image')assertImageFallback(root,id,a.videoSearch,settings);
  verifyEffectItemEvidence(root,a);
  const errors=rightsErrors(a);if(errors.length)throw new Error(errors.join('\n'));
  for(const url of [a.downloadUrl,a.licenseEvidenceUrl]) if(new URL(url).protocol!=='https:')throw new Error('Source and evidence URLs must be HTTPS');
  const url=videoDownloadUrl(a);
  const ext=(a.provider==='coverr'&&a.assetRef)?'.mp4':extname(new URL(url).pathname).toLowerCase();
  if(!['.mp4','.webm','.mov','.ogv','.jpg','.jpeg','.png','.glb','.hdr','.mp3','.wav','.ogg','.m4a'].includes(ext)) throw new Error('Unsupported media extension');
  const relative=`media/${id}/${a.id}${ext}`,target=mediaPath(root,relative),tmp=target+'.part';
  mkdirSync(join(root,'public','media',id),{recursive:true});
  if(existsSync(target)) throw new Error('Asset already downloaded; use a new asset id for a new revision');
  // Store the primary rights page alongside the file; never infer rights from a repository name.
  let evidence;
  if(a.reviewSnapshotPath) {
   // A snapshot captured by the agent from the primary page, for sites rejecting this HTTP client.
   evidence=readFileSync(mediaPath(root,a.reviewSnapshotPath),'utf8');
   if(!evidence.includes(a.licenseEvidenceUrl))throw new Error('Snapshot must identify the primary rights URL');
  } else evidence=request(a.licenseEvidenceUrl);
  const strip=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  if(!strip(evidence).includes(strip(a.licenseEvidence))) throw new Error('License evidence excerpt not found on primary page or review snapshot');
  let bytes=0;
  try {
   request(url,{output:tmp,timeout:120,maxBytes:250*1024*1024});
   bytes=statSync(tmp).size;
   if(bytes>250*1024*1024)throw new Error('250 MB limit');
   a.probe=inspectAsset(a,tmp);a.sha256=sha256(tmp);renameSync(tmp,target);
  } catch(e) {if(existsSync(tmp))unlinkSync(tmp);throw e;}
  a.path=relative;a.evidencePath=`media/${id}/${a.id}-license.html`;
  writeFileSync(mediaPath(root,a.evidencePath),evidence);a.downloadedAt=new Date().toISOString();
  writeFileSync(mediaFile,JSON.stringify(data,null,2)+'\n');
  console.log(`Downloaded and probed ${relative} (${bytes} bytes, ${a.probe.width}x${a.probe.height})`);
 } else throw new Error('mode must be search or download');
} catch(e) {console.error(e.message);process.exitCode=1;}
