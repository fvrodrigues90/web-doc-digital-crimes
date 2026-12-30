import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {mkdirSync,writeFileSync} from 'node:fs';
import {loadProject} from './config-core.mjs';
import {verifyNarrationSource} from './narration-core.mjs';
const root=process.cwd(),id='narration-sync-lab',inputProps=loadProject(root,id),source=verifyNarrationSource(root,id);
const serveUrl=await bundle({entryPoint:`${root}/src/index.ts`}),browser=await openBrowser('chrome',{browserExecutable:'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}});
try{
 const composition=await selectComposition({serveUrl,id:'LastPerspective',inputProps,puppeteerInstance:browser});
 const expected=Math.ceil(source.audio.durationSec*inputProps.config.fps);if(composition.durationInFrames!==expected)throw new Error('Narration master duration was truncated or stretched');
 writeFileSync(`${root}/out/narration-sync-lab-composition.json`,JSON.stringify({masterFrames:composition.durationInFrames,masterDurationSec:composition.durationInFrames/composition.fps,sourceAudioSec:source.audio.durationSec,smokeFrames:360},null,2)+'\n');
 await renderMedia({serveUrl,composition,inputProps,puppeteerInstance:browser,frameRange:[0,359],concurrency:1,codec:'h264',crf:21,jpegQuality:90,outputLocation:`${root}/out/narration-sync-lab-smoke.mp4`,timeoutInMilliseconds:90000,onProgress:p=>{if(p.renderedFrames%60===0)console.log(`Rendered ${p.renderedFrames}/360`);}});
 for(const frame of [90,Math.round(inputProps.storyboard.scenes[1].startSec*30)+20])await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,frame,imageFormat:'jpeg',jpegQuality:85,output:`${root}/out/narration-sync-lab-${frame}.jpg`});
 console.log('Narration master frame count and 12-second diagnostic render verified.');
}finally{await browser.close({silent:true});}
