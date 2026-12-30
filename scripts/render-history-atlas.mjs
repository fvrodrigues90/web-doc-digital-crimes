import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join, dirname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {atlasChangingFrames, atlasPresentation} from './atlas-scene.mjs';
import {verifyOutput} from './verify-output.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const id=process.argv[2]??'el-alamein';
if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw Error('Invalid atlas id');
const dir=join(root,'public','data','atlas',id);
const source=JSON.parse(await readFile(join(dir,'sources.json'),'utf8'));
for (const [file,expected] of Object.entries(source.outputs)) {
  const hash=createHash('sha256').update(await readFile(join(dir,file))).digest('hex');
  if (hash!==expected) throw Error('Prepare the atlas again. File changed: '+file);
}
const inputProps=JSON.parse(await readFile(join(dir,'atlas.json'),'utf8'));
const stillIndex=process.argv.indexOf('--still-frame');
const stillFrame=stillIndex<0?null:Number(process.argv[stillIndex+1]);
if(stillFrame!==null&&(!Number.isInteger(stillFrame)||stillFrame<0))throw Error('Invalid atlas still frame');
const destination=process.argv[3]==='--still-frame'?null:process.argv[3];
const output=resolve(destination??join(root,'out',id+(stillFrame===null?'-atlas.mp4':'-atlas.png')));
const {atlas}=inputProps, editorial=atlas.editorial===true;
if(editorial&&(existsSync(output)||existsSync(output+'.json')))throw Error('Use a new output path for an atlas revision');
await mkdir(dirname(output),{recursive:true});
const cache=join(root,'.cache');
await mkdir(cache,{recursive:true});
const temporary=await mkdtemp(join(cache,'history-render-'));
let browser;
try {
  const pub=join(temporary,'public');
  const inputs=[atlas.plate,...(atlas.globeSeconds>0?['data/blue-marble-v2.jpg']:[]),
    ...Object.keys(atlas.renderAssets||{})];
  const publicRoot=await realpath(join(root,'public'));
  for (const file of new Set(inputs)) {
    const input=await realpath(join(publicRoot,file));
    if(!input.startsWith(publicRoot+sep))throw Error('Atlas asset outside public/: '+file);
    const hash=atlas.renderAssets?.[file]?.sha256;
    if(hash!==undefined&&createHash('sha256').update(await readFile(input)).digest('hex')!==hash)
      throw Error('Atlas render asset changed: '+file);
    const target=join(pub,file);
    await mkdir(dirname(target),{recursive:true});
    await copyFile(input,target);
  }
  const serveUrl=await bundle({entryPoint:join(root,'src/atlas/index.tsx'),publicDir:pub,outDir:join(temporary,'bundle')});
  const chromiumOptions={gl:'swangle'};
  browser=await openBrowser('chrome',{browserExecutable:process.env.CHROME_BIN,chromiumOptions});
  const options={serveUrl,inputProps,puppeteerInstance:browser,chromiumOptions,timeoutInMilliseconds:90000};
  const composition=await selectComposition({...options,id:'HistoryAtlas'});
  if(stillFrame!==null){
    if(stillFrame>=composition.durationInFrames)throw Error('Atlas still is outside the timeline');
    await renderStill({...options,composition,frame:stillFrame,imageFormat:'png',output});
  } else if(editorial){
    const {width,height,fps,durationInFrames}=composition;
    const durationSec=durationInFrames/fps;
    const frames=join(temporary,'frames'),movie=join(temporary,'atlas.mp4');
    const digits=String(durationInFrames-1).length;
    const name=f=>join(frames,`element-${String(f).padStart(digits,'0')}.jpeg`);
    const changing=atlasChangingFrames(atlas,durationInFrames);
    await mkdir(frames,{recursive:true});
    await renderFrames({...options,composition,frames:changing,outputDir:null,imageFormat:'jpeg',
      jpegQuality:97,muted:true,concurrency:2,onFrameBuffer:(buffer,frame)=>writeFile(name(frame),buffer),
      onStart:()=>console.log(`Rendering ${changing.length} atlas frames for a ${durationInFrames}-frame cut`),
      onFrameUpdate:count=>{if(count%90===0)console.log(`Rendered ${count}/${changing.length}`);}});
    for(let i=0;i<changing.length;i++){
      const previous=changing[i];
      const next=changing[i+1]??durationInFrames;
      for(let f=previous+1;f<next;f++)await copyFile(name(previous),name(f));
    }
    await new Promise((done,fail)=>{
      const args=['-v','error','-nostdin','-framerate',String(fps),'-start_number','0',
        '-i',join(frames,`element-%0${digits}d.jpeg`),'-frames:v',String(durationInFrames),
        '-an','-c:v','libx264','-crf','17','-preset','fast','-threads','3','-pix_fmt','yuv420p',
        '-movflags','+faststart',movie];
      const process=spawn('ffmpeg',args,{stdio:'inherit'});
      process.once('error',fail);
      process.once('exit',code=>code===0?done():fail(Error('Atlas FFmpeg encode failed: '+code)));
    });
    verifyOutput({file:movie,config:{width,height,fps,durationSec,durationFrames:durationInFrames}});
    const sha256=createHash('sha256').update(await readFile(movie)).digest('hex');
    const sidecar=atlasPresentation(atlas,source,{width,height,fps,durationSec,frames:durationInFrames},sha256);
    await writeFile(output+'.json',JSON.stringify(sidecar,null,2)+'\n',{flag:'wx'});
    try {await rename(movie,output);}
    catch(error){await rm(output+'.json',{force:true});throw error;}
  } else await renderMedia({...options,composition,codec:'h264',crf:17,concurrency:2,outputLocation:output});
  console.log(output);
} finally {
  await browser?.close({silent:true});
  await rm(temporary,{recursive:true,force:true});
}
