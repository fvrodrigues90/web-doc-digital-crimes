import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill} from '@remotion/renderer';
import {existsSync,mkdirSync} from 'node:fs';
import {loadProject} from './config-core.mjs';
const root=process.cwd(),inputProps=loadProject(root,'geo-motion-lab'),out=`${root}/out/geo-motion-lab-review`;mkdirSync(out,{recursive:true});
const serveUrl=await bundle({entryPoint:`${root}/src/index.ts`});
const browserExecutable=process.env.CHROME_BIN||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await openBrowser('chrome',{browserExecutable,chromiumOptions:{gl:process.env.REMOTION_GL||'swangle'}});
try{
 const composition=await selectComposition({serveUrl,id:'LastPerspective',inputProps,puppeteerInstance:browser});
 for(const frame of [65,150,240,345]){
  await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,frame,imageFormat:'jpeg',jpegQuality:90,output:`${out}/frame-${frame}.jpg`,timeoutInMilliseconds:90000});
  console.log(`Saved frame ${frame}`);
 }
}finally{await browser.close({silent:true});}
