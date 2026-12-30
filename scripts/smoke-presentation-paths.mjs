import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill} from '@remotion/renderer';
import {readFileSync,writeFileSync} from 'node:fs';
import {directPresentation} from '../src/directors/presentation-core.mjs';
const props=JSON.parse(readFileSync('projects/presentation-directors-lab/demo-input.json')).samples[0].enhanced;
const serveUrl=await bundle({entryPoint:'src/index.ts'}),browser=await openBrowser('chrome',{browserExecutable:'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}}),report=[];
try{for(const kind of ['filtered-video','city-3d']){
 const p=structuredClone(props),base=p.storyboard.scenes[0];p.config.typography={enabled:true};p.config.atmosphere={enabled:true};p.config.textOverlay=kind!=='filtered-video';
 const video=p.assets.find(a=>a.type==='video'&&a.probe?.durationSec>=3&&a.path.includes('v006'))||p.assets.find(a=>a.type==='video'&&a.probe?.durationSec>=3);
 const scene=kind==='filtered-video'?{...base,id:'video-effects-smoke',assetId:video.id,lettering:[],fit:'contain',perspective:'scientific',narrationText:'Scientific source used as a decode and effects fixture.'}:{...base,id:'city-effects-smoke',kind:'low-poly',assetId:undefined,documentary:undefined,headline:'TECHNICAL LIGHTING TEST',detail:'Frame-driven lights and readable typography.',lettering:[],timelineControlled:false,cameraStart:[18,16,22],cameraEnd:[16,15,20],lookAt:[0,0,0],perspective:'scientific'};
 delete scene.atmosphereCues;p.storyboard=directPresentation({config:p.config,settings:p.settings,storyboard:{scenes:[scene]},assets:p.assets});
 const c=await selectComposition({serveUrl,id:'LastPerspective',inputProps:p,puppeteerInstance:browser});await renderStill({serveUrl,composition:c,inputProps:p,puppeteerInstance:browser,frame:45,imageFormat:'png',output:'out/presentation-v9-review/smoke-'+kind+'.png'});report.push({path:kind,status:'rendered',assetId:kind==='filtered-video'?video.id:null});console.log('PASSED '+kind);
}writeFileSync('out/presentation-v9-review/path-smoke.json',JSON.stringify(report,null,2));}finally{await browser.close({silent:true});}
