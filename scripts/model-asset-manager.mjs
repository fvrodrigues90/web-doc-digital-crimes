import {sketchfabId,modelChoice,modelBrief,modelForm} from './documentary-detail.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {ZipReader, Uint8ArrayReader, Uint8ArrayWriter} from '@zip.js/zip.js';
import {readFile,mkdir, mkdtemp, writeFile, rename, rm} from 'node:fs/promises';
import {join, extname, posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inspectAsset, sha256} from './media-core.mjs';
import {matchPolyHavenModels} from './polyhaven-model-search.mjs';

const root=fileURLToPath(new URL('../.cache/model-assets/',import.meta.url));
const [command,provider,id,variant]=process.argv.slice(2);
const LIMIT=250*1024*1024;
const poly='https://api.polyhaven.com';
const cc0='https://creativecommons.org/publicdomain/zero/1.0/';
async function response(url) {
  if(new URL(url).protocol!=='https:')throw Error('HTTPS required');
  const headers={'User-Agent':'LastPerspective/1.0 documentary production'};
  const r=await fetch(url,{headers,signal:AbortSignal.timeout(90000),redirect:'follow'});
  if(!r.ok)throw Error(new URL(url).hostname+' returned HTTP '+r.status);
  return r;
}
const json=async(url)=>(await response(url)).json();
async function bytes(url){
  const r=await response(url);
  const chunks=[];
  let length=0;
  for await(const chunk of r.body){
    length+=chunk.length;
    if(length>LIMIT)throw Error('Asset exceeds 250 MB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function modelFromArchive(data){
  if(data.toString('ascii',0,4)==='glTF')return data;
  const zip=new ZipReader(new Uint8ArrayReader(data));
  try{
    const entries=(await zip.getEntries()).filter(e=>!e.directory);
    if(entries.reduce((sum,e)=>sum+e.uncompressedSize,0)>LIMIT)throw Error('Expanded model exceeds 250 MB');
    const get=async(entry)=>Buffer.from(await entry.getData(new Uint8ArrayWriter(),{checkSignature:true}));
    const models=entries.filter(e=>/\.gl(b|tf)$/i.test(e.filename));
    if(models.length!==1)throw Error('Expected one glTF scene in the archive');
    const model=models[0], payload=await get(model);
    if(/\.glb$/i.test(model.filename))return payload;
    const doc=JSON.parse(payload);
    for(const item of [...doc.buffers||[],...doc.images||[]]){
      if(!item.uri||item.uri.startsWith('data:'))continue;
      const path=posix.join(posix.dirname(model.filename),decodeURIComponent(item.uri));
      const file=entries.find(e=>e.filename===path);
      if(!file||path.startsWith('../')||path.startsWith('/'))throw Error('Missing archive resource');
      const mime=({'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ktx2':'image/ktx2'})[extname(path).toLowerCase()]||'application/octet-stream';
      item.uri='data:'+mime+';base64,'+(await get(file)).toString('base64');
    }
    const raw=Buffer.from(JSON.stringify(doc));
    const size=Math.ceil(raw.length/4)*4;
    const glb=Buffer.alloc(20+size,32);
    glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);
    glb.writeUInt32LE(size,12);glb.write('JSON',16);raw.copy(glb,20);
    return glb;
  }finally{await zip.close();}
}
async function discovery(){
  if(provider==='3dassets'){
    const client=new Client({name:'last-perspective-models',version:'1.0.0'});
    try{
      await client.connect(new StreamableHTTPClientTransport(new URL('https://3dassets.dev/mcp')));
      const result=await client.callTool({name:'search_assets',arguments:{query:id,limit:5}});
      if(result.isError)throw Error(result.content?.[0]?.text||'MCP search error');
      return result.content;
    }finally{await client.close();}
  }
  if(provider==='polyhaven'){
    if (variant==='models') return matchPolyHavenModels(await json(poly+'/assets?t=models'),id);
    const data=await json(poly+'/assets');
    return Object.entries(data).filter(([k,v])=>(k+' '+v.name).toLowerCase().includes(id.toLowerCase())).slice(0,15).map(([id,a])=>({id,title:a.name,type:a.type}));
  }
  throw Error('Unknown provider');
}
async function resolveAsset(){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/.test(id))throw Error('Invalid catalog ID');
  if(provider==='3dassets'){
    const a=(await json('https://3dassets.dev/api/v1/assets/'+id)).data;
    if(!/cc0/i.test(a.license.slug))throw Error('CC0 evidence missing');
    return {title:a.title,creator:a.contributor?.name||a.contributor?.username||'3DAssets.dev contributor',sourcePage:a.url,license:'CC0-1.0',licenseUrl:cc0,attribution:a.attributionText||a.attribution,assetUrl:a.cdnUrl,type:'model',suffix:'.glb'};
  }
  if(provider==='polyhaven'){
    const files=await json(poly+'/files/'+id);
    if(command==='variants')return files;
    const path=(variant||'hdri.1k.hdr').split('.');
    const asset=path.reduce((v,k)=>v?.[k],files);
    if(!asset?.url)throw Error('Choose a file from variants polyhaven '+id);
    const suffix=extname(new URL(asset.url).pathname).toLowerCase();
    if(!['.hdr','.jpg','.jpeg','.png','.glb'].includes(suffix))throw Error('Select HDR, texture image or self-contained GLB');
    const a=await json(poly+'/info/'+id);
    return {title:a.name,creator:Object.keys(a.authors||{}).join(', ')||'Poly Haven',sourcePage:'https://polyhaven.com/a/'+id,license:'CC0-1.0',licenseUrl:'https://polyhaven.com/license',assetUrl:asset.url,type:suffix==='.hdr'?'environment':suffix==='.glb'?'model':'texture',suffix};
  }
  throw Error('Unknown provider');
}
async function main(){
  if(command==='choose'){
    const brief=JSON.parse((await readFile(provider,'utf8')).replace(/^\uFEFF/,''));
    const {questions}=modelBrief(brief);
    if(id)await writeFile(id,modelForm(brief),'utf8');
    console.log(JSON.stringify({questions},null,2));
    return;
  }
  if(provider==='sketchfab'){
    if(!id || !['cache','search','verify'].includes(command))throw Error('Use search or cache sketchfab and a query or UID');
    const {spawnSync}=await import('node:child_process');
    const python=process.env.MODEL_PYTHON || process.env.NARRATION_PYTHON || 'python';
    const run=(op,value)=>spawnSync(python,[fileURLToPath(new URL('./sketchfab_assets.py',import.meta.url)),op,value],{encoding:'utf8',maxBuffer:4194304});
    let target=id;
    for(;;){
      const uid=command==='search'?target:sketchfabId(target);
      const child=run(command,uid);
      if(child.status===0){process.stdout.write(child.stdout);return;}
      if(command==='search')throw Error(child.error?.message || 'Sketchfab search failed');
      const role=variant || (target.includes('/')?new URL(target).pathname.split('/').filter(Boolean).at(-1).replace(uid,'').replace(/-/g,' ').trim():'') || 'modelo';
      let candidates=[];
      if(role!=='modelo'){
        const result=run('search',role);
        if(result.status===0)candidates=JSON.parse(result.stdout);
      }
      const choice=modelChoice(role,uid,candidates);
      console.error(JSON.stringify({modelChoice:choice},null,2));
      if(!process.stdin.isTTY)throw Error('Unable to use selection. Ask for another model URL.');
      const {createInterface}=await import('node:readline/promises');
      const rl=createInterface({input:process.stdin,output:process.stderr});
      try{target=(await rl.question('Outro link do Sketchfab (Enter para sair) > ')).trim();}finally{rl.close();}
      if(!target)throw Error('No alternative selected');
    }

  }
  if(!id||!['search','cache','variants'].includes(command))throw Error('Usage: search|cache PROVIDER QUERY_OR_ID [variant] or variants polyhaven ID');
  if(command==='search'){console.log(JSON.stringify(await discovery(),null,2));return;}
  const result=await resolveAsset();
  if(command==='variants'){if(provider!=='polyhaven')throw Error('Variants apply to Poly Haven');console.log(JSON.stringify(result,null,2));return;}
  const {assetUrl,suffix,...record}=result;
  const data=await bytes(assetUrl);
  const dir=join(root,provider,id);
  await mkdir(dir,{recursive:true});
  const staging=await mkdtemp(join(dir,'.pending-'));
  try{
    const path=join(staging,'asset'+suffix);
    await writeFile(path,record.type==='model'?await modelFromArchive(data):data);
    const probe=inspectAsset(record,path);
    const hash=sha256(path);
    const info={provider,id,variant,title:record.title,...record,sha256:hash,probe,downloadUrl:assetUrl,checkedAt:new Date().toISOString()};
    await writeFile(join(staging,'provenance.json'),JSON.stringify(info,null,2)+'\n');
    const target=join(dir,hash);
    try{await rename(staging,target);}catch(e){if(!['EEXIST','ENOTEMPTY','EPERM'].includes(e.code))throw e; if(sha256(join(target,'asset'+suffix))!==hash)throw e;}
    console.log(target);
  }finally{await rm(staging,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e.message,e.cause?.code||'');process.exitCode=1;});
