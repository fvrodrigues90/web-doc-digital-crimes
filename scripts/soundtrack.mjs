import {createHash} from 'node:crypto';
import {closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {inspectAsset, mediaPath, rightsErrors} from './media-core.mjs';
import {safeProjectFile} from './narration-core.mjs';
import {settingsFor} from './workflow-core.mjs';

const json = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const hash = (bytes, algorithm) => createHash(algorithm).update(bytes).digest('hex');
function saveJson(path, value) {
 const temporary = path + '.soundtrack.tmp';
 writeFileSync(temporary, JSON.stringify(value,null,2)+'\n');
 renameSync(temporary,path);
}

export function importSoundtrack({root,id,source,drive,rights}) {
 const videoFile=safeProjectFile(root,id,'video.json');
 const mediaFile=safeProjectFile(root,id,'media.json');
 const folder=settingsFor(root,id).soundtrack?.folderId;
 if(!folder || folder.startsWith('INSIRA_') || !drive.parents?.includes(folder) ||
    drive.trashed || !/^[-\w]+$/.test(drive.id || '') || !/\.mp3$/i.test(drive.name || ''))
  throw Error('Select an MP3 in the configured Drive Soundtrack folder and supply its Drive metadata.');
 if(!rights.creator?.trim() || !rights.reviewedBy?.trim() || rights.commercialUse!==true || rights.statement?.trim().length<40 || !rights.statement?.trim())
  throw Error('Supply the author, reviewer and documented permission to use the music commercially.');
 const bytes=readFileSync(source);
 if(!drive.md5Checksum || hash(bytes,'md5')!==drive.md5Checksum.toLowerCase())throw Error('Drive file checksum differs from the local MP3.');
 const codec=spawnSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-of','csv=p=0',source],{encoding:'utf8'});
 if(codec.status!==0 || codec.stdout.trim()!=='mp3') throw Error('FFprobe must identify an MP3 audio stream.');
 const probe=inspectAsset({type:'audio'},source);
 const sha256=hash(bytes,'sha256'), sourcePage='https://drive.google.com/open?id='+drive.id;
 const assetId='soundtrack-'+hash(drive.id+sha256+JSON.stringify(rights),'sha256').slice(0,24);
 const path='soundtrack/'+id+'/'+assetId+'.mp3', evidencePath=path+'.rights.json';
 const record={id:assetId,type:'audio',mediaKind:'music',provider:'drive-soundtrack',sourceType:'user-provided',
  title:drive.name,creator:rights.creator,license:'User-Provided',rightsDeclaration:rights,
  commercialUse:true,reviewed:true,reviewedBy:rights.reviewedBy,reviewedAt:new Date().toISOString(),
  sourcePage,downloadUrl:sourcePage,licenseEvidence:rights.statement,licenseEvidenceUrl:rights.sourceUrl||sourcePage,
  context:'Música de fundo selecionada para o episódio.',contextType:'illustration',
  recordedDate:rights.recordedDate||'Data da gravação não informada',location:rights.location||'Local da gravação não informado',
  redistribution:'incorporated-only',driveId:drive.id,folderId:folder,path,evidencePath,probe,sha256};
 const errors=rightsErrors(record);if(errors.length)throw Error(errors.join('\n'));
 const lock=mediaFile+'.soundtrack.lock';
 const fd=openSync(lock,'wx');
 try{
  const manifest=existsSync(mediaFile)?json(mediaFile):{assets:[]};
  const video=json(videoFile),dest=mediaPath(root,path);
  mkdirSync(dirname(dest),{recursive:true});
  if(existsSync(dest) && hash(readFileSync(dest),'sha256')!==sha256)throw Error('Previously imported music differs from its checksum.');
  const stage=dest+'.tmp';
  writeFileSync(stage,bytes);renameSync(stage,dest);
  saveJson(mediaPath(root,evidencePath),rights);
  if(!manifest.assets.some(a=>a.id===assetId)){manifest.assets.push(record);saveJson(mediaFile,manifest);}
  video.audio.musicPath=path;saveJson(videoFile,video);
  return path;
 }finally{closeSync(fd);unlinkSync(lock);}
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
 try {
  const arg=k=>{const i=process.argv.indexOf(k);if(i<0||!process.argv[i+1])throw Error('Missing '+k);return process.argv[i+1];};
  const path=importSoundtrack({root:fileURLToPath(new URL('..',import.meta.url)),id:arg('--project'),
   source:arg('--file'),drive:json(arg('--drive-metadata')),rights:json(arg('--rights'))});
  console.log('MP3 selecionado em video.json: '+path);
 }catch(e){console.error(e.message);process.exitCode=1;}
}
