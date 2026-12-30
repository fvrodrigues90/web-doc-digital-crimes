import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {assertNarrationApproved,safeProjectFile,verifyAlignment} from './narration-core.mjs';
import {settingsFor} from './workflow-core.mjs';
import {v7,assertSceneLibrary} from './scene-library.mjs';
import {draftTimestampPlan,timestampErrors,timingReport,reviewTimestampPlan,assertTimestampReview,compileTimestampPlan} from './timestamp-core.mjs';
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]};
try{
 const id=arg('--project'),mode=arg('--mode','status'),config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));assertNarrationApproved(root,id,config);
 if(mode==='draft'){
  const file=safeProjectFile(root,id,'timestamps.json');if(existsSync(file))throw new Error('Timestamp plan exists; edit the master file rather than overwriting its visual decisions.');
  const {source,alignment,alignmentSha256}=verifyAlignment(root,id),script=JSON.parse(readFileSync(safeProjectFile(root,id,'script.json'),'utf8')),settings=settingsFor(root,id);
  const library=v7(settings)?assertSceneLibrary(root,id,{ready:true,fresh:true}):undefined;
  const assets=existsSync(safeProjectFile(root,id,'media.json'))?JSON.parse(readFileSync(safeProjectFile(root,id,'media.json'),'utf8')).assets:[];
  const plan=draftTimestampPlan({config,script,settings,source,alignment,alignmentSha256,library,assets});writeFileSync(file,JSON.stringify(plan,null,2)+'\n');
  const errors=timestampErrors({plan,config,source,alignment,alignmentSha256,phase:'plan',settings,assets});writeFileSync(safeProjectFile(root,id,'timestamps.md'),timingReport(plan,alignment,errors));console.log(`Drafted ${plan.scenes.length} scenes and ${plan.events.length} timed events; duration ${plan.durationSec}s. Review the visual descriptions and synchronization.`);
 }else if(mode==='review'){
  const phase=arg('--phase','plan');if(!['plan','production'].includes(phase))throw new Error('Review phase must be plan or production');
  const report=reviewTimestampPlan({root,id,phase,notes:JSON.parse(readFileSync(arg('--notes'),'utf8'))});console.log(JSON.stringify(report,null,2));if(report.status!=='reviewed')process.exitCode=1;
 }else if(mode==='compile'){
  const {plan,source}=assertTimestampReview(root,id,'production'),compiled=compileTimestampPlan({plan,config,source,settings:settingsFor(root,id)});
  writeFileSync(safeProjectFile(root,id,'storyboard.json'),JSON.stringify({...compiled.storyboard,generatedFrom:'timestamps.json'},null,2)+'\n');console.log('Compiled storyboard. Production reads timestamps.json as the authoritative timeline.');
 }else if(mode==='status'){const state=assertTimestampReview(root,id,arg('--phase','plan'));console.log(`Reviewed ${state.plan.durationFrames} frames / ${state.plan.fps} fps`);}
 else throw new Error('Use draft, review, compile or status');
}catch(e){console.error(e.message);process.exitCode=1}
