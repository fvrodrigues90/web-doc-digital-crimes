import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {CharacterPerformanceManager} from '../src/digital/CharacterPerformanceManager.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fps,cuts} from '../src/digital/desk-timing.mjs'
mkdirSync('out/office',{recursive:true})
const director=process.env.PERFORMANCE_SCRIPT?new CharacterPerformanceManager(JSON.parse(readFileSync(process.env.PERFORMANCE_SCRIPT,'utf8')).beats):null
const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=d3d11']})
try{
 const page=await browser.newPage()
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,400))})
 const script=buildSync({entryPoints:['src/digital/office.mjs'],bundle:true,write:false,format:'iife'}).outputFiles[0].text
 await page.addScriptTag({content:script})
 await page.evaluate(()=>window.setup())
 const frame=async f=>Buffer.from(await page.evaluate(([i,actor])=>window.frame(i,actor),[f,director?(director.sample(f)??false):null]),'base64')
 if(process.argv[2]==='test'){
 for(const f of process.argv[3].split(',').map(Number))writeFileSync('out/office/'+f+'.jpg',await frame(f))
 }else{
 const v=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','6','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','out/office/picture.mp4'],{stdio:['pipe','inherit','inherit']})
 const done=once(v,'exit')
 for(let f=0;f<cuts.at(-1);f++){
 if(!v.stdin.write(await frame(f)))await once(v.stdin,'drain')
 if(f%90===0)console.log(f,'/',cuts.at(-1))
 }
 v.stdin.end();if((await done)[0]!==0)throw Error('Failed to encode')
 }
}finally{await browser.close()}
