import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill,renderMedia} from '@remotion/renderer';
import {verifyOutput} from './verify-output.mjs';
const audits=[],browserLogs=[],performanceSamples=[];const benchmark=process.argv.includes('--benchmark');const log=msg=>{if(msg.text?.startsWith('LP_PRESENTATION_AUDIT '))audits.push(JSON.parse(msg.text.slice('LP_PRESENTATION_AUDIT '.length)));else if(msg.type==='error'||msg.type==='warn')browserLogs.push(msg);};
const root=fileURLToPath(new URL('..',import.meta.url)),mode=process.argv.includes('--render')?'render':'stills',folder=join(root,'out/presentation-v9-review');mkdirSync(folder,{recursive:true});
const input=JSON.parse(readFileSync(join(root,'projects/presentation-directors-lab/demo-input.json'))),portrait=JSON.parse(readFileSync(join(root,'projects/presentation-directors-lab/portrait-input.json')));
const url=await bundle({entryPoint:join(root,'src/index.ts')}),browser=await openBrowser('chrome',{browserExecutable:'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}});
try{
 const comp=await selectComposition({serveUrl:url,id:'PresentationDemo',inputProps:input,puppeteerInstance:browser}),vert=await selectComposition({serveUrl:url,id:'PresentationPortraitDemo',inputProps:portrait,puppeteerInstance:browser});
 for(const frame of (process.argv.includes('--audit-only')?[140,320,500,680]:process.argv.includes('--quick')?[140,320,680]:[50,140,230,320,410,500,590,680])){await renderStill({serveUrl:url,composition:comp,inputProps:input,puppeteerInstance:browser,frame,imageFormat:'png',onBrowserLog:log,output:join(folder,frame+'.png')});console.log('Still '+frame);}
 for(const frame of (process.argv.includes('--quick')?[]:process.argv.includes('--audit-only')?[230]:[50,140,230])){await renderStill({serveUrl:url,composition:vert,inputProps:portrait,puppeteerInstance:browser,frame,imageFormat:'png',onBrowserLog:log,output:join(folder,'portrait-'+frame+'.png')});console.log('Portrait still '+frame);}
 if(benchmark){for(const frame of [50,140,230,320,410,500,590,680])for(let repeat=0;repeat<3;repeat++){const start=performance.now();await renderStill({serveUrl:url,composition:comp,inputProps:input,puppeteerInstance:browser,frame,imageFormat:'png',output:join(folder,'repeat-'+frame+'.png')});performanceSamples.push({frame,repeat,seconds:(performance.now()-start)/1000});}writeFileSync(join(folder,'performance.json'),JSON.stringify({scope:'Repeated full-HD PNG still render wall time on this managed 2-CPU environment; includes page initialization and local font loading, excludes bundling. Three samples per frame; full video measured separately.',performanceSamples},null,2));}
 writeFileSync(join(folder,'dom-audit.json'),JSON.stringify({audits,browserLogs},null,2));
 writeFileSync(join(root,'.cache/presentation-v9-serve.json'),JSON.stringify({serveUrl:url}));
 if(mode==='render')for(const [c,p,file] of [[comp,input,'presentation-directors-v9.mp4'],[vert,portrait,'presentation-directors-v9-portrait.mp4']]){
  console.log('Render '+file);const start=performance.now();let last=-1;await renderMedia({serveUrl:url,composition:c,inputProps:p,puppeteerInstance:browser,concurrency:1,codec:'h264',crf:18,jpegQuality:95,outputLocation:join(root,'out',file),onProgress:x=>{let bucket=Math.floor(x.progress*10);if(bucket!==last){last=bucket;console.log(file+' '+Math.round(x.progress*100)+'%');}}});verifyOutput({file:join(root,'out',file),config:{width:c.width,height:c.height,fps:30,durationSec:c.durationInFrames/30,durationFrames:c.durationInFrames}});writeFileSync(join(folder,file+'.performance.json'),JSON.stringify({frames:c.durationInFrames,seconds:(performance.now()-start)/1000,concurrency:1,codec:'h264',crf:18,jpegQuality:95},null,2));
 }
}finally{await browser.close({silent:true});}
