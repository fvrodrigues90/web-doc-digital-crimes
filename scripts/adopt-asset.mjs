import {assertImageGenerator,imageGenerationPolicy} from './image-generation.mjs';
import {verifySketchfabSelection} from './sketchfab-review.mjs';
import {assertVisualStageReady} from './stage-gates.mjs';
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,statSync} from 'node:fs';
import {join,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectDir} from './config-core.mjs';
import {assertImageFallback} from './media-selection.mjs';
import {settingsFor} from './workflow-core.mjs';
import {verifyEffectItemEvidence} from './effects-core.mjs';
import {rightsErrors,mediaPath,sha256,inspectAsset} from './media-core.mjs';
import {atlasClipErrors} from './atlas-scene.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const arg=k=>{const i=process.argv.indexOf(k);return i<0?null:process.argv[i+1]};
try {
 const id=arg('--project'),dir=projectDir(root,id),config=JSON.parse(readFileSync(join(dir,'video.json'),'utf8'));assertVisualStageReady(root,id,config,'adoção de asset');
 const source=arg('--file'),a=JSON.parse(readFileSync(arg('--metadata-file'),'utf8'));
 if(a.provider==='pixabay')throw Error('This catalog has been retired for new imports');
 if(a.provider==='sketchfab'){
  const manifest=JSON.parse(readFileSync(join(dirname(source),'provenance.json'),'utf8'));
  if(a.type!=='model'||manifest.provider!=='sketchfab'||sha256(source)!==manifest.sha256)throw Error('Use the prepared Sketchfab GLB and its provenance manifest');
  const live=verifySketchfabSelection(manifest.id,manifest);
  Object.assign(a,{creator:live.creator,sourcePage:live.sourcePage,license:live.license,licenseUrl:live.licenseUrl,attribution:live.attribution,redistribution:'incorporated-only'});
 }
 const settings=settingsFor(root,id);
 assertImageGenerator(a,imageGenerationPolicy(root,id,settings));
 if(a.type==='image')assertImageFallback(root,id,a.videoSearch,settings);
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id))throw new Error('Invalid asset id');
 verifyEffectItemEvidence(root,a);
 const errors=rightsErrors(a);if(errors.length)throw new Error(errors.join('; '));
 if(statSync(source).size>250*1024*1024)throw new Error('250 MB limit');
 const suffix=extname(source).toLowerCase();if(!['.glb','.hdr','.jpg','.jpeg','.png','.mp4','.webm','.wav','.mp3','.ogg','.m4a'].includes(suffix))throw new Error('Unsupported file format');
 const evidence=readFileSync(mediaPath(root,a.reviewSnapshotPath),'utf8');
 if(!evidence.includes(a.licenseEvidenceUrl)||!evidence.includes(a.licenseEvidence))throw new Error('Primary license/terms review snapshot required');
 a.probe=inspectAsset(a,source);
 const sourceHash=sha256(source);
 if(existsSync(source+'.json')){
  const prepared=JSON.parse(readFileSync(source+'.json','utf8'));
  if((prepared.slotId||prepared.historicalAtlas)&&prepared.directedScene&&prepared.presentationDigest){
   if(prepared.sha256!==sourceHash)throw new Error('Prepared presentation sidecar differs from the source bytes');
   if(prepared.historicalAtlas){
    if(prepared.historicalAtlas.technicalFixture&&config.productionProfile!=='technical-test')throw new Error('Synthetic atlas is only for render verification');
    if(config.fps!==prepared.historicalAtlas.fps||a.type!=='video')throw new Error('Prepared atlas must use the same FPS as the episode');
    a.historicalAtlas=prepared.historicalAtlas;a.visualRole='information';
   }
   a.presentationBaked=prepared.presentationBaked;a.presentationDigest=prepared.presentationDigest;
   a.embeddedEvents=prepared.embeddedEvents||[];a.bakedLettering=prepared.directedScene.lettering||[];
  }
 }
 a.path=`media/${id}/${a.id}${suffix}`;a.evidencePath=`media/${id}/${a.id}-license.txt`;a.sha256=sourceHash;
 const atlasErrors=atlasClipErrors(a);if(atlasErrors.length)throw new Error(atlasErrors.join('; '));
 const file=join(dir,'media.json'),data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{assets:[]};
 if(data.assets.some(x=>x.id===a.id)||existsSync(mediaPath(root,a.path)))throw new Error('Use a new asset id for a revision');
 mkdirSync(join(root,'public','media',id),{recursive:true});copyFileSync(source,mediaPath(root,a.path));writeFileSync(mediaPath(root,a.evidencePath),evidence);
 data.assets.push(a);writeFileSync(file,JSON.stringify(data,null,2)+'\n');console.log(`Adopted approved asset: ${a.path}`);
} catch(e){console.error(e.message);process.exitCode=1}
