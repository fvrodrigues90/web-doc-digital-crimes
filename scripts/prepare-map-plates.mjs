import {assertVisualStageReady} from './stage-gates.mjs';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderStill} from '@remotion/renderer';
import {createHash} from 'node:crypto';
import {mapSignature} from './map-core.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {loadProject} from './config-core.mjs';
import {assertApproved} from './workflow-core.mjs';
const root=process.cwd(),id=process.argv[2]||'tsunami-indonesia-120';
const input=loadProject(root,id,{allowStaleMapPlates:true});assertVisualStageReady(root,id,input.config);
const out=`${root}/public/media/${id}/maps`;mkdirSync(out,{recursive:true});
const serveUrl=await bundle({entryPoint:`${root}/src/index.ts`});
const browser=await openBrowser('chrome',{browserExecutable:process.env.REMOTION_BROWSER_EXECUTABLE||process.env.CHROME_BIN||undefined,chromiumOptions:{gl:'swangle'}});
try{
 for(const scene of input.storyboard.scenes.filter(s=>s.kind==='map'&&s.map.showRoute===false&&s.map.renderMode!=='globe-3d')){
  const inputProps={scene,motion:input.settings.camera,plateOnly:true};
  const composition=await selectComposition({serveUrl,id:'MapPlateExport',inputProps,puppeteerInstance:browser});
  let calibration;
  await renderStill({onBrowserLog:log=>{const prefix='MAP_CALIBRATION ';const i=log.text.indexOf(prefix);if(i>=0)calibration=JSON.parse(log.text.slice(i+prefix.length));},serveUrl,composition,inputProps,puppeteerInstance:browser,frame:0,imageFormat:'png',output:`${out}/${scene.id}.png`,timeoutInMilliseconds:90000});
  if(!calibration)throw new Error('MapLibre did not return projection calibration');
  const landSha256=createHash('sha256').update(readFileSync(`${root}/public/data/${scene.documentary?'land-50m':'land'}.geojson`)).digest('hex');
  scene.map.plate={...calibration,signature:mapSignature(scene.map,landSha256),sha256:createHash('sha256').update(readFileSync(`${out}/${scene.id}.png`)).digest('hex')};
  scene.map.platePath=`media/${id}/maps/${scene.id}.png`;
  console.log(`Saved MapLibre plate: ${scene.id} (3840×2160)`);
 }
 writeFileSync(`${root}/projects/${id}/storyboard.json`,JSON.stringify(input.storyboard,null,2)+'\n');
}finally{await browser.close({silent:true});}
