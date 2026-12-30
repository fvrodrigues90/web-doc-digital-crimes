import {readFileSync,writeFileSync,existsSync,mkdirSync,copyFileSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {assertApproved,approvalDigest,settingsFor} from './workflow-core.mjs';
export const digestFile=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
export const digestObject=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
export const narrated=config=>config.durationMode==='narration';
export const wordsOf=text=>text.trim().split(/\s+/u).filter(Boolean);
export const normalizeText=text=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]/gu,'');
export const canonicalText=text=>wordsOf(text).map(normalizeText).filter(Boolean).join(' ');
export function safeProjectFile(root,id,path){
 if(typeof id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||typeof path!=='string'||path.includes('\\'))throw new Error('Invalid project/path');
 const base=resolve(root,'projects',id),file=resolve(base,path);
 if(!file.startsWith(base+sep)||existsSync(file)&&!realpathSync(file).startsWith(realpathSync(base)+sep))throw new Error('Project path outside project');return file;
}
export function publicNarrationFile(root,path){
 const base=resolve(root,'public'),file=resolve(base,path);
 if(typeof path!=='string'||path.includes('\\')||!file.startsWith(base+sep)||existsSync(file)&&!realpathSync(file).startsWith(realpathSync(base)+sep))throw new Error('Narration path outside public');return file;
}
export function sourceScriptText(root,id){
 const script=JSON.parse(readFileSync(safeProjectFile(root,id,'script.json'),'utf8'));
 return script.narrationText||script.beats.map(b=>b.narration||'').join(' ');
}
export function assertNarrationApproved(root,id,config){
 assertApproved(root,id,config,'importação/alinhamento da narração');
 if(config.productionProfile==='technical-test')return;
 const approval=JSON.parse(readFileSync(safeProjectFile(root,id,'approval.json'),'utf8'));
 if(approval.approvals?.narration!==true)throw new Error('Aprovação da narração pendente. Registrar a resposta real do usuário junto com a aprovação do roteiro.');
}
export function narrationApprovalIdentity(root,id,config){if(config.productionProfile==='technical-test')return 'technical-test';const a=JSON.parse(readFileSync(safeProjectFile(root,id,'approval.json'),'utf8'));return digestObject({digest:a.digest,narrationApprovedAt:a.narrationApprovedAt||a.approvedAt,message:a.narrationUserMessage||a.userMessage});}
export function selectDriveNarrationPair(folderId,files,expected={}){
 const {textFileName='narration.txt',audioFileName='narration.mp3',textFileId,audioFileId}=expected;
 const find=(name,expectedId)=>{
  const matches=files.filter(f=>(f.title||f.name||'').toLowerCase()===name.toLowerCase()&&
   (!expectedId||f.id===expectedId));
  if(matches.length!==1)throw new Error(`${name}: esperado um arquivo na pasta Narration; encontrados ${matches.length}. Selecionar IDs explícitos quando houver ambiguidade.`);
  const f=matches[0],parents=f.parent_ids||f.parents;
  if(parents?.length&&!parents.includes(folderId))throw new Error('Narration file belongs to another folder');
  if(!f.id||!(f.url||f.webViewLink))throw new Error('Drive file ID and observed URL required');
  if(new URL(f.url||f.webViewLink).hostname!=='drive.google.com')throw new Error('Observed Google Drive URL required');
  if(name.toLowerCase().endsWith('.mp3')&&!['audio/mpeg','audio/mp3'].includes(f.mime_type||f.mimeType))throw new Error('Expected an MP3 audio file');
  if(name.toLowerCase().endsWith('.txt')&&(f.mime_type||f.mimeType)!=='text/plain')throw new Error('Expected a plain-text narration file');
  return f;
 };
 return {folderId,text:find(textFileName,textFileId),audio:find(audioFileName,audioFileId)};
}
export function importNarration({root,id,textFile,audioFile,drivePair}){
 const config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8')),settings=settingsFor(root,id);
 if(!narrated(config)||!settings.narrationSync?.enabled)throw new Error('Ativar durationMode=narration e narrationSync antes da aprovação.');
 assertNarrationApproved(root,id,config);
 const pair=selectDriveNarrationPair(drivePair.folderId,[drivePair.text,drivePair.audio],settings.narrationSync);
 if(pair.folderId!==settings.narrationSync.folderId)throw new Error('Drive folder differs from approved narration source');
 const text=readFileSync(textFile,'utf8').replace(/^\uFEFF/,'');if(!text.trim())throw new Error('Empty narration text');
 if(canonicalText(text)!==canonicalText(sourceScriptText(root,id)))throw new Error('narration.txt differs from the approved narration. Resolve the difference before production.');
 const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,codec_type','-of','json',audioFile],{encoding:'utf8'});
 if(probe.status!==0)throw new Error('Invalid narration audio');const info=JSON.parse(probe.stdout),audio=info.streams.find(s=>s.codec_type==='audio');
 const durationSec=Number(info.format.duration);if(audio?.codec_name!=='mp3'||!Number.isFinite(durationSec)||durationSec<=0||durationSec>1800)throw new Error('Narration must be a complete MP3, at most 30 minutes');
 const previousFile=safeProjectFile(root,id,'narration-source.json');
 if(existsSync(previousFile)&&config.productionProfile!=='technical-test'){const previous=JSON.parse(readFileSync(previousFile,'utf8'));if((previous.audio.sha256!==digestFile(audioFile)||previous.text.sha256!==digestFile(textFile))&&previous.narrationApprovalId===narrationApprovalIdentity(root,id,config))throw new Error('Narration changed after import. Obtain narration approval for the new source before replacing it.');}
 const path=`narration/${id}`;mkdirSync(join(root,'public',path),{recursive:true});
 copyFileSync(textFile,join(root,'public',path,'narration.txt'));copyFileSync(audioFile,join(root,'public',path,'narration.mp3'));
 const manifest={schemaVersion:1,projectId:id,narrationApprovalId:narrationApprovalIdentity(root,id,config),approvalDigest:config.productionProfile==='technical-test'?'technical-test':approvalDigest(root,id),importedAt:new Date().toISOString(),drive:pair,text:{path:`${path}/narration.txt`,sha256:digestFile(textFile)},audio:{path:`${path}/narration.mp3`,sha256:digestFile(audioFile),durationSec},sourceRights:'User-provided production narration. Not declared public domain.'};
 writeFileSync(safeProjectFile(root,id,'narration-source.json'),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
export function verifyNarrationSource(root,id){
 const m=JSON.parse(readFileSync(safeProjectFile(root,id,'narration-source.json'),'utf8'));
 for(const key of ['text','audio'])if(digestFile(publicNarrationFile(root,m[key].path))!==m[key].sha256)throw new Error(`Narration ${key} changed; reimport, realign and review timestamps`);
 const c=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));
 if(c.productionProfile!=='technical-test'&&m.narrationApprovalId!==narrationApprovalIdentity(root,id,c))throw new Error('Narration approval changed; import its approved source again');
 if(c.productionProfile!=='technical-test'&&m.approvalDigest!==approvalDigest(root,id))throw new Error('Narration is bound to another script/settings approval');
 return m;
}
export function verifyAlignment(root,id){
 const source=verifyNarrationSource(root,id),path=safeProjectFile(root,id,'narration-alignment.json'),a=JSON.parse(readFileSync(path,'utf8'));
 if(a.audioSha256!==source.audio.sha256||a.textSha256!==source.text.sha256||Math.abs(a.durationSec-source.audio.durationSec)>.02)throw new Error('Alignment does not match narration source');
 if(!Array.isArray(a.words)||!a.words.length||!a.method?.includes('word-timestamps'))throw new Error('Measured word timestamps required');
 let previous=-1;
 for(const w of a.words){if(w.start===null||w.end===null)continue;if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<0||w.end<w.start||w.end>a.durationSec+.02||w.start<previous-.02)throw new Error('Invalid measured word timestamp order/bounds');previous=w.start;}
 return {source,alignment:a,alignmentSha256:digestFile(path)};
}
