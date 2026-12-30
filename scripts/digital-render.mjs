import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,readFileSync} from 'node:fs'
import {frameSVG,validate} from '../src/digital/story.mjs'
const props=JSON.parse(readFileSync(process.argv[2]??'design/demo.json','utf8'))
validate(props)
mkdirSync('out',{recursive:true})
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;window.ctx=c.getContext('2d',{alpha:false})})
 const video=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','5','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',process.argv[3]??'out/Digital-Crimes.mp4'],{stdio:['pipe','inherit','inherit']})
 const done=once(video,'exit')
 try{
  for(let i=0;i<540;i++){
   const data=await page.evaluate(async svg=>{
    const img=new Image()
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    window.ctx.drawImage(img,0,0)
    return window.ctx.canvas.toDataURL('image/jpeg',.98).split(',')[1]
   },frameSVG(i/30,props))
   if(!video.stdin.write(Buffer.from(data,'base64')))await once(video.stdin,'drain')
   if(i%90===0)console.log(i+'/540')
  }
 }finally{video.stdin.end()}
 if((await done)[0]!==0)throw Error('Encoding failed')
}finally{await browser.close()}
