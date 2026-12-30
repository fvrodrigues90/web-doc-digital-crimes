import {assertVisualStageReady} from './stage-gates.mjs';
import {mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, join, basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertApproved,settingsFor} from './workflow-core.mjs';
import {loadProject,projectDir} from './config-core.mjs';
import {writeCredits} from './media-core.mjs';
import {reviewSoundtrack} from './review-soundtrack.mjs';
import {reviewEffectWindows} from './review-effect-windows.mjs';
import {verifyOutput} from './verify-output.mjs';
import {omitCameraEffects,prepareProjectEffects} from './prepare-sfx.mjs';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const arg=(name,fallback)=>{const i=process.argv.indexOf(name); return i>=0 ? process.argv[i+1] : fallback;};
const id=arg('--project','flood-30');
const mode=arg('--mode','validate');
const useGl=arg('--gl',process.env.REMOTION_GL || 'swangle');
const concurrency=Number(arg('--concurrency','1'));
if(!Number.isInteger(concurrency)||concurrency<1||concurrency>8){console.error('--concurrency must be 1..8');process.exit(2);}
const validModes=['validate','preview','render','still'];
if (!validModes.includes(mode)) {console.error(`--mode must be ${validModes.join('/')}`); process.exit(2);}
if (!['angle','swangle','angle-egl'].includes(useGl)) {console.error('--gl must be angle, swangle or angle-egl');process.exit(2);}
try {
  const initialConfig=JSON.parse((await import('node:fs')).readFileSync(join(projectDir(root,id),'video.json'),'utf8'));
  assertVisualStageReady(root,id,initialConfig,'render/preview','production');
  const {config,storyboard:authored,assets,speechIntervals,prompt}=loadProject(root,id);
  const settings=settingsFor(root,id);
  const storyboard=omitCameraEffects({assets,storyboard:authored,settings});
  const output=join(root,'out');
  const cache=join(root,'.cache');
  mkdirSync(output,{recursive:true});
  mkdirSync(cache,{recursive:true});
  const propsFile=join(cache,`${id}.props.json`);
  const props={config,storyboard,assets,settings,speechIntervals,prompt};
  if(mode==='render'||mode==='preview')props.conditionedEffects=prepareProjectEffects(root,props);
  if(mode==='render'||mode==='preview')reviewEffectWindows(root,props,join(output,id+'.effect-windows.json'));
  writeFileSync(propsFile,JSON.stringify(props,null,2));
  console.log(`Validated ${id} | ${config.durationSec}s | ${config.width}x${config.height} | ${config.fps} fps | ${storyboard.scenes.length} scenes`);
  if (mode==='render' && process.argv.includes('--incremental')) {
    const {renderIncremental}=await import('./render-incremental.mjs');
    const {finalFile}=await renderIncremental({root,output,id,gl:useGl,concurrency,
      props});
    reviewSoundtrack({root,file:finalFile,config,speechIntervals});
    writeCredits({output,id:basename(finalFile,'.mp4'),config,storyboard,assets});
    console.log('Output: ' + finalFile);
    process.exit(0);
  }
  writeCredits({output,id,config,storyboard,assets});
  if (mode==='validate') process.exit(0);
  const args=mode==='preview' ? ['studio','src/index.ts','--props',propsFile] : mode==='render' ? [
    'render','src/index.ts','LastPerspective',join(output,`${id}.mp4`),'--props',propsFile,'--gl',useGl,'--codec','h264','--audio-bitrate','192k','--concurrency',String(concurrency),'--crf',settings.cinematicDirector?.humanStyle==='photorealistic'?'18':'21','--jpeg-quality',settings.cinematicDirector?.humanStyle==='photorealistic'?'95':'90'
  ] : [
    'still','src/index.ts','LastPerspective',join(output,`${id}-frame.png`),'--props',propsFile,'--frame',String(Math.round(config.durationSec*config.fps/2)),'--gl',useGl
  ];
  if (!existsSync(join(root,'node_modules'))) throw new Error('Missing node_modules. Run npm install first.');
  console.log(`Running Remotion ${mode} (${useGl})…`);
  const cli=join(root,'node_modules/@remotion/cli/remotion-cli.js');
  const child=spawnSync(process.execPath,[cli,...args],{cwd:root,stdio:'inherit'});
  if (child.error) throw child.error;
  if (child.status!==0) process.exit(child.status ?? 1);
  if (mode==='render') {
    const finalFile=join(output,`${id}.mp4`);
    verifyOutput({file:finalFile,config});
    reviewSoundtrack({root,file:finalFile,config,speechIntervals});
    console.log(`Output: ${finalFile}`);
  }
  if (mode==='still') console.log(`Output: ${join(output,`${id}-frame.png`)}`);
} catch(error) {console.error(error.message);process.exit(1);}
