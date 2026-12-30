import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill} from '@remotion/renderer';
import {mkdirSync} from 'node:fs';
import {loadProject} from './config-core.mjs';
import {assertApproved} from './workflow-core.mjs';
const root=process.cwd(),id='tsunami-indonesia-120';
const inputProps=loadProject(root,id);assertApproved(root,id,inputProps.config);
const out=`${root}/out/${id}-review`;mkdirSync(out,{recursive:true});
const serveUrl=await bundle({entryPoint:`${root}/src/index.ts`});
const browser=await openBrowser('chrome',{browserExecutable:'/usr/bin/chromium',chromiumOptions:{gl:'swangle'}});
try{
 const composition=await selectComposition({serveUrl,id:'LastPerspective',inputProps,puppeteerInstance:browser});
 const selected=process.argv.slice(2);
 for(const scene of inputProps.storyboard.scenes){
  if(selected.length&&!selected.includes(scene.id))continue;
  const frame=Math.round((scene.startSec+scene.durationSec*.55)*composition.fps),start=performance.now();
  await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,frame,imageFormat:'jpeg',jpegQuality:85,output:`${out}/${scene.id}.jpg`,timeoutInMilliseconds:90000,chromiumOptions:{gl:'swangle'}});
  console.log(`${scene.id}: frame ${frame}, ${((performance.now()-start)/1000).toFixed(1)}s`);
 }
}finally{await browser.close({silent:true});}
