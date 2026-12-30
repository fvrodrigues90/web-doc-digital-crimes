import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,readdir,rm,stat} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const cache=join(root,'.cache','motion-canvas');
const count=Number(args[0]);
const destination=resolve(args[1]||join(cache,'editorial.mp4'));
const first=Number(args[2]||'0');
const project=args[3];
if (project!==undefined&&project!=='asteroid-profile') throw new Error('Unknown Motion Canvas project');
if(!Number.isSafeInteger(count)||count<2||count>18000||!Number.isSafeInteger(first)||first<0||extname(destination)!=='.mp4'){
  throw new Error('Usage: npm run mc:render -- FRAMES OUTPUT.mp4 [START_FRAME]');
}
await mkdir(cache,{recursive:true});
const output=await mkdtemp(join(cache,'render-'));
process.env.LP_MOTION_OUTPUT=output;
let server, browser;
async function encode(dir,files){
  const extension=extname(files[0]);
  await mkdir(resolve(destination,'..'),{recursive:true});
  const status=await new Promise((ok,no)=>{
    const job=spawn('ffmpeg',['-v','error','-y','-framerate','30','-start_number',String(first),
      '-i',join(dir,'%06d'+extension),'-frames:v',String(count),'-an','-c:v','libx264',
      '-pix_fmt','yuv420p','-bf','0','-crf','16','-preset','fast','-threads','3','-movflags','+faststart',destination],{stdio:'inherit'});
    job.once('error',no);
    job.once('exit',ok);
  });
  if(status!==0||(await stat(destination)).size===0)throw new Error('Motion Canvas encode failed');
}
try {
  server=await createServer({configFile:join(root,'motion-canvas','vite.config.mts'),server:{port:0}});
  await server.listen();
  const address=server.httpServer.address();
  const origin='http://127.0.0.1:'+address.port;
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:30000});
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error('Motion Canvas browser:',e.message));
  page.on('console',entry=>{if(entry.type()==='error')console.error(entry.text());});
  await page.goto(origin+'/');
  await page.locator('canvas').first().waitFor({state:'visible',timeout:30000});
  console.log('Motion Canvas editor loaded the visual stage.');
  await page.goto(origin+'/index-render.html'+(project?'?project='+project:''));
  await page.waitForFunction(()=>typeof window.renderFrames==='function',null,{timeout:30000});
  const result=await page.evaluate(([frames,start])=>window.renderFrames('plates',frames,start),[count,first]);
  if(result!==0)throw new Error('Motion Canvas renderer result '+result);
  const dir=join(output,'plates');
  const files=(await readdir(dir)).sort();
  if(files.length!==count||files.some((f,i)=>Number(f.split('.')[0])!==first+i)){
    throw new Error('Invalid Motion Canvas export. Expected '+count+' ordered frames, got '+files.length);
  }
  await encode(dir,files);
  console.log('Motion Canvas rendered '+count+' frames: '+destination);
} finally {
  await browser?.close();
  await server?.close();
  // This directory was created exclusively for this invocation under cache.

  const prefix=join(cache,'render-');
  if(output.startsWith(prefix)&&output.length>prefix.length)await rm(output,{recursive:true,force:true});
}

