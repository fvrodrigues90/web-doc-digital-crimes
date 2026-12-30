import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {faces,moves,duration,ease} from '../src/digital/acting.mjs'
import {motionSVG,portrait} from '../src/digital/bible.mjs'
import {rules,refs} from '../src/digital/context.mjs'
import {views,buildRig} from './character-rig.mjs'
const root='character-bible/',save=(name,file)=>writeFileSync(root+name,name.endsWith('.svg')?file.replace(/[ \t]+$/gm,''):file),json=(name,v)=>save(name,JSON.stringify(v,null,2)+'\n')
mkdirSync(root+'identity',{recursive:true})
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'})
try{
 const page=await browser.newPage()
 async function raster(svg,w,h,bg=false){
 return Buffer.from(await page.evaluate(async({svg,w,h,bg})=>{
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode()
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 if(bg){c.fillStyle='#f7f1df';c.fillRect(0,0,w,h)}
 c.drawImage(img,0,0,w,h)
 return canvas.toDataURL().split(',')[1]
 },{svg,w,h,bg}),'base64')
 }
 const bundles=buildSync({stdin:{contents:"import * as THREE from 'three';import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';window.rigTools={THREE,GLTFExporter}",resolveDir:process.cwd()},write:false,bundle:true,format:'iife'})
 await page.addScriptTag({content:bundles.outputFiles[0].text})
 for(const [id,svg] of Object.entries(views)){save('identity/'+id+'.svg',svg);save('identity/'+id+'.png',await raster(svg,1080,1600))}
 save('identity/host.glb',await buildRig(page,raster))
 json('identity/colors.json',JSON.parse(readFileSync('config/digital-crimes.json')).palette)
 const index={schema:1,fps:30,identity:'identity/host.glb',expressions:{},movements:{}}
 for(const item of [...Object.values(faces),...Object.values(moves)]){
 const face=!!item.rig,paths=refs(item),n=duration(item),[a,h,b]=item.frames
 const render=f=>face?portrait(item.id,ease(f/a)*(1-ease((f-a-h)/b))):motionSVG(item.id,f)
 const svg=render(a+Math.floor(h*.5))
 index[face?'expressions':'movements'][item.id]={code:item.code,...paths}
 mkdirSync(root+paths.svg.split('/').slice(0,2).join('/'),{recursive:true})
 json(paths.json,{...item,reference:paths,fps:30,frameCount:n,triggers:rules.filter(r=>r[face?'emotion':'motion']===item.id).flatMap(r=>r.terms),
 compatible:face?Object.values(moves).filter(m=>m.emotion===item.id||m.id==='pause'||m.id==='present').map(m=>m.id):[item.emotion,'neutral']})
 save(paths.svg,svg);save(paths.png,await raster(svg,1280,1440))
 const proc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','png','-i','-','-c:v','libvpx-vp9','-threads','4','-deadline','realtime','-cpu-used','5','-b:v','0','-crf','28','-pix_fmt','yuv420p',root+paths.clip],{stdio:['pipe','ignore','inherit']})
 const done=once(proc,'exit')
 for(let i=0;i<n;i++)if(!proc.stdin.write(await raster(render(i),480,540,true)))await once(proc.stdin,'drain')
 proc.stdin.end()
 if((await done)[0])throw Error('Could not encode '+paths.clip)
 console.log(item.code,n)
 }
 json('character.json',index)
}finally{await browser.close()}
