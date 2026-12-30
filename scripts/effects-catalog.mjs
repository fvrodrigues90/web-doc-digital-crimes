import {assertVisualStageReady} from './stage-gates.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {effectDiscovery,classifyMixkitPage} from './effects-core.mjs';
import {assertApproved} from './workflow-core.mjs';
import {projectDir} from './config-core.mjs';
import {request} from './http.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const arg=(key,fallback)=>{const i=process.argv.indexOf(key);return i<0?fallback:process.argv[i+1]};
try {
 const id=arg('--project',null),dir=projectDir(root,id),provider=arg('--provider',null),mode=arg('--mode','discover');
 const config=JSON.parse(readFileSync(join(dir,'video.json'),'utf8'));assertVisualStageReady(root,id,config,'busca de SFX/overlays');
 if(mode==='discover') {
  const result=effectDiscovery(provider,arg('--query',''));
  const file=join(dir,`search-${provider}-effects-${Date.now()}.json`);writeFileSync(file,JSON.stringify({...result,checkedAt:new Date().toISOString(),note:'Open the catalog or use webQuery in the search tool. This file contains discovery links, not downloaded search results or license approval.'},null,2)+'\n');
  console.log(JSON.stringify({file,...result},null,2));
 } else if(mode==='inspect') {
  if(provider!=='mixkit')throw new Error('Choose mixkit');
  const url=new URL(arg('--url',''));
  if(url.protocol!=='https:'||url.hostname!=='mixkit.co'||!/^\/free-stock-video\/[a-z0-9-]+-\d+\/$/.test(url.pathname))throw new Error('Pass an official Mixkit item page');
  const html=request(url.href),result=classifyMixkitPage(html),dirEvidence=join(root,'public/evidence',id);mkdirSync(dirEvidence,{recursive:true});
  const key=url.pathname.split('/').filter(Boolean).at(-1);
  const evidence=`evidence/${id}/${key}.html`;writeFileSync(join(root,'public',evidence),html);
  console.log(JSON.stringify({sourcePage:url.href,evidencePath:evidence,reviewed:false,...result},null,2));
 } else throw new Error('Choose discover or inspect');
} catch(e){console.error(e.message);process.exitCode=1}
