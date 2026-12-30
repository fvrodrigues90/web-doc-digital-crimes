import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {settingsFor} from './workflow-core.mjs';
import {safeProjectFile,verifyNarrationSource,assertNarrationApproved} from './narration-core.mjs';
import {SoundDirector,soundErrors} from './SoundDirector.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),arg=(n,d)=>{const i=process.argv.indexOf(n);return i<0?d:process.argv[i+1]};
try{
 const id=arg('--project'),config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));assertNarrationApproved(root,id,config);
 if(config.durationMode==='narration')config.audio.narrationPath=verifyNarrationSource(root,id).audio.path;
 const file=safeProjectFile(root,id,'timestamps.json'),plan=JSON.parse(readFileSync(file,'utf8')),settings=settingsFor(root,id),assets=JSON.parse(readFileSync(safeProjectFile(root,id,'media.json'),'utf8')).assets;
 const soundPlan=new SoundDirector().draft({plan,config,assets,settings});
 if(arg('--ambience-asset'))soundPlan.cues.push({id:'continuity-bed',layer:'ambience',assetId:arg('--ambience-asset'),fromFrame:0,toFrame:plan.durationFrames,gain:settings.soundDirector.ambienceGain,loop:true,fadeInFrames:15,fadeOutFrames:30,reason:arg('--reason','Continuous local ambience matched to the visible environment; crossfaded across related cuts.')});
 const errors=soundErrors({soundPlan,plan,config,assets,settings,root});if(errors.length)throw new Error(errors.join('; '));plan.soundPlan=soundPlan;writeFileSync(file,JSON.stringify(plan,null,2)+'\n');console.log('Layered sound plan saved. Timestamp review is now invalid and must be repeated.');
}catch(e){console.error(e.message);process.exitCode=1}
