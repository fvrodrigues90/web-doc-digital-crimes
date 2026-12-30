import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {settingsFor} from './workflow-core.mjs';
import {importNarration,safeProjectFile,verifyNarrationSource,verifyAlignment,publicNarrationFile,assertNarrationApproved} from './narration-core.mjs';
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]};
const runtime = join(root, '.cache/narration-runtime');
function runSpeech(args) {
 const localPython = join(runtime, 'venv', process.platform==='win32' ? 'Scripts/python.exe' : 'bin/python');
 const python = arg('--python', process.env.NARRATION_PYTHON || localPython);
 const result = spawnSync(python, ['-X','utf8',join(root,'scripts/narration/align.py'),
  '--model-dir',join(runtime,'models'),...args], {cwd:root,stdio:'inherit'});
 if (result.error) throw new Error('Failed to start the local narration runtime: '+result.error.message);
 if (result.status!==0) throw new Error('Speech processing failed. Check the audio and the local runtime.');
}
try{
 const id=arg('--project'),mode=arg('--mode','status');
 if(mode==='source-request'){
  const config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));assertNarrationApproved(root,id,config);
  const settings=settingsFor(root,id);
  const n=settings.narrationSync;
  console.log(JSON.stringify({source:'google-drive-connector',folderId:n.folderId,folderName:'Narration',requiredFiles:[n.textFileName,n.audioFileName],fileIds:{text:n.textFileId,audio:n.audioFileId},match:'case-insensitive exact names and configured IDs',steps:['Read folder metadata/listing through the connected Drive tools','Reject duplicates or choose explicit observed file IDs','Fetch complete raw TXT and MP3 through the connector','Materialize the returned file references locally and pass the observed pair metadata to narration:import'],approvalVerified:true},null,2));
 }else if(mode==='import'){
  const m=importNarration({root,id,textFile:arg('--text'),audioFile:arg('--audio'),drivePair:JSON.parse(readFileSync(arg('--drive-pair'),'utf8'))});console.log(`Imported narration: ${m.audio.durationSec.toFixed(3)}s. Drive originals preserved.`);
 }else if(mode==='align'){
  const config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));assertNarrationApproved(root,id,config);const source=verifyNarrationSource(root,id),settings=settingsFor(root,id);
  const args=['--audio',publicNarrationFile(root,source.audio.path),'--text',publicNarrationFile(root,source.text.path),'--output',safeProjectFile(root,id,'narration-alignment.json'),'--model',arg('--model',settings.narrationSync.alignmentModel),'--language',arg('--language',settings.narrationSync.language)];
  const lexicon=safeProjectFile(root,id,'narration-lexicon.json');if(existsSync(lexicon))args.push('--lexicon',lexicon);
  if(arg('--raw-asr'))args.push('--raw-asr',arg('--raw-asr'));
  runSpeech(args);
  const a=verifyAlignment(root,id).alignment;console.log(`Aligned: ${a.words.length} words; ${(a.quality.exactCoverage*100).toFixed(1)}% exact/group matches. Review required: ${a.quality.requiresReview}`);
 }else if(mode==='transcribe'){
  const audio=arg('--audio'),output=arg('--output');
  if(!audio||!output)throw new Error('Use --audio <file> --output <transcript.json> [--language pt|en|auto]');
  runSpeech(['--transcript-only','--audio',resolve(audio),'--output',resolve(output),
   '--model',arg('--model','small'),'--language',arg('--language','auto')]);
 }else if(mode==='status'){const a=verifyAlignment(root,id);console.log(JSON.stringify({durationSec:a.source.audio.durationSec,words:a.alignment.words.length,quality:a.alignment.quality},null,2));}
 else throw new Error('Use import, align, transcribe or status');
}catch(e){console.error(e.message);process.exitCode=1}
