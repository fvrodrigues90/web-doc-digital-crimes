import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill,renderMedia} from '@remotion/renderer';
import {directPresentation} from '../src/directors/presentation-core.mjs';
import {verifyOutput} from './verify-output.mjs';
const root=process.cwd(),folder=join(root,'out/contrast-v9-review'),dir=join(root,'projects/contrast-legibility-lab');mkdirSync(folder,{recursive:true});mkdirSync(dir,{recursive:true});
const old=JSON.parse(readFileSync('projects/presentation-directors-lab/demo-input.json'));
const samples=[old.samples[0],old.samples[3]].map((s,i)=>{const baseline=structuredClone(s.baseline),enhanced=structuredClone(s.enhanced);for(const p of [baseline,enhanced]){p.config.id='contrast-legibility-lab';p.config.productionProfile='technical-test';}enhanced.config.typography={...enhanced.config.typography,surface:'auto'};enhanced.storyboard=directPresentation({...enhanced,storyboard:baseline.storyboard});return {name:i?'3D · INDICAÇÕES':'TEXTO · SOMBRA',baseline,enhanced};});
const input={samples,mode:'comparison'};writeFileSync(join(dir,'demo-input.json'),JSON.stringify(input,null,2)+'\n');writeFileSync(join(dir,'video.json'),JSON.stringify({...samples[0].enhanced.config,durationSec:12,durationFrames:360},null,2)+'\n');writeFileSync(join(dir,'prompt.md'),'Revisão técnica de legibilidade solicitada pelo usuário: texto claro com sombra sobre a fotografia e indicação científica com cores distintas e contorno duplo, ancorada à câmera 3D. Comparação de doze segundos, sem narração nova e sem alterar os filmes entregues.\n');
const serveUrl=await bundle({entryPoint:join(root,'src/index.ts')}),browser=await openBrowser('chrome',{browserExecutable:'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}}),audits=[],warnings=[],log=m=>{if(m.text?.startsWith('LP_PRESENTATION_AUDIT '))audits.push(JSON.parse(m.text.slice('LP_PRESENTATION_AUDIT '.length)));else if(['warn','error'].includes(m.type))warnings.push(m);};
try{const c=await selectComposition({serveUrl,id:'ContrastDemo',inputProps:input,puppeteerInstance:browser});
for(const frame of [50,140,230,280,320,357]){await renderStill({serveUrl,composition:c,inputProps:input,puppeteerInstance:browser,frame,imageFormat:'png',output:join(folder,frame+'.png'),onBrowserLog:log});console.log('Still '+frame);}
for(const frame of [140,320]){await renderStill({serveUrl,composition:c,inputProps:input,puppeteerInstance:browser,frame,imageFormat:'png',output:join(folder,frame+'-repeat.png')});}
writeFileSync(join(folder,'dom-audit.json'),JSON.stringify({audits,warnings},null,2));
if(process.argv.includes('--render')){const output=join(root,'out/contrast-legibility-v9.mp4'),start=performance.now();let last=-1;await renderMedia({serveUrl,composition:c,inputProps:input,puppeteerInstance:browser,concurrency:1,codec:'h264',crf:18,jpegQuality:95,outputLocation:output,onProgress:p=>{const bucket=Math.floor(p.progress*10);if(bucket!==last){last=bucket;console.log('Render '+Math.round(p.progress*100)+'%');}}});verifyOutput({file:output,config:{width:1920,height:1080,fps:30,durationSec:12,durationFrames:360}});writeFileSync(join(folder,'render-performance.json'),JSON.stringify({seconds:(performance.now()-start)/1000,frames:360},null,2));}
}finally{await browser.close({silent:true});}
