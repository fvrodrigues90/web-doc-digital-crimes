import {readFileSync,writeFileSync,existsSync,copyFileSync,mkdirSync,mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {verifyOutput} from './verify-output.mjs';
import {sha256} from './media-core.mjs';
import {projectDir} from './config-core.mjs';
import {assertApproved} from './workflow-core.mjs';
import {verifySketchfabSelection} from './sketchfab-review.mjs';

const root=fileURLToPath(new URL('..',import.meta.url)),id=process.argv[2]||'model-gallery-demo';
const dir=projectDir(root,id),read=p=>JSON.parse(readFileSync(p,'utf8'));
const config=read(join(dir,'video.json')),prompt=readFileSync(join(dir,'prompt.md'),'utf8');
assertApproved(root,id,config,'model gallery preview');
const labels=prompt.split(/\r?\n/).filter(s=>/^\|\s*\d/.test(s)).map(s=>{
 const [start,kicker,title,caption]=s.split('|').slice(1,-1).map(v=>v.trim());
 return {start:Number(start),kicker,title,caption};
});
if(!labels.length || labels[0].start!==0 || labels.some((l,i)=>!l.kicker||!l.title||!l.caption||
 !Number.isFinite(l.start)||(labels[i+1]?.start??config.durationSec)-l.start<3))throw Error('Briefing needs complete, ordered label intervals of at least three seconds');
if(!/^[a-f0-9]{32}$/.test(config.modelUid)||!/^[a-f0-9]{64}$/.test(config.modelSha256))throw Error('Pin the Sketchfab UID and prepared SHA-256 in video.json');
const base=join(root,'.cache/model-assets/sketchfab',config.modelUid);
const match=readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>join(base,e.name)).find(d=>{
 const f=join(d,'provenance.json');return existsSync(f)&&read(f).sha256===config.modelSha256;
});
if(!match)throw Error('Prepare the approved model in the private cache first');
const manifest=read(join(match,'provenance.json')),asset=join(match,'asset.glb');
verifySketchfabSelection(config.modelUid,manifest);
if(!manifest.downloadable||!/^CC0-1\.0$|^CC-BY-(2\.0|2\.5|3\.0|4\.0)$/.test(manifest.license)||manifest.id!==config.modelUid||sha256(asset)!==config.modelSha256)throw Error('Invalid license, availability or model checksum');
const g=config.gallery;
if(!g||!Array.isArray(g.azimuth)||g.azimuth.length!==2||!g.azimuth.every(Number.isFinite)||!(g.radius>0)||!Number.isFinite(g.elevation))throw Error('Invalid gallery camera');
const props={labels,width:config.width,height:config.height,fps:config.fps,seconds:config.durationSec,
 azimuth:g.azimuth,radius:g.radius,elevation:g.elevation,horizontal:g.horizontal===true,warm:g.lighting==='warm'};
const out=join(root,'out',id);mkdirSync(out,{recursive:true});
const tmp=mkdtempSync(join(root,'.cache/gallery-')),pub=join(tmp,'public');let browser;
try{
 mkdirSync(pub);copyFileSync(asset,join(pub,'display.glb'));
 for(const font of ['newsreader-latin-400-normal','source-sans-3-latin-400-normal'])copyFileSync(join(root,'public/fonts',font+'.woff2'),join(pub,font+'.woff2'));
 const serveUrl=await bundle({entryPoint:join(root,'src/gallery/GalleryPreview.tsx'),publicDir:pub,outDir:join(tmp,'bundle')});
 const gl=process.env.REMOTION_GL||'angle';
 browser=await openBrowser('chrome',{browserExecutable:process.env.CHROME_BIN,chromiumOptions:{gl}});
 const options={serveUrl,inputProps:props,puppeteerInstance:browser,chromiumOptions:{gl},timeoutInMilliseconds:90000};
 const composition=await selectComposition({...options,id:'ModelGallery'});
 for(const second of [1,config.durationSec*.5,config.durationSec-1]){
  await renderStill({...options,composition,frame:Math.round(second*config.fps),output:join(out,'frame-'+second+'.jpg'),imageFormat:'jpeg'});
 }
 if(!process.argv.includes('--stills')){
  const file=join(out,'preview.mp4');
  await renderMedia({...options,composition,codec:'h264',muted:true,crf:18,concurrency:2,outputLocation:file,
   onProgress:({renderedFrames})=>{if(renderedFrames>0 && renderedFrames%150===0)console.log('Frames',renderedFrames);}});
  verifyOutput({file,config});
  writeFileSync(join(out,'credits.json'),JSON.stringify({title:config.title,asset:manifest,source:config.historicalSources,labels,
   modifications:manifest.changes+' Gallery lighting, camera and English historical labels.',videoSha256:sha256(file)},null,2));
 }
}finally{await browser?.close({silent:true});rmSync(tmp,{recursive:true,force:true});}
