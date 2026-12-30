import {events,fps,cuts} from '../src/digital/desk-timing.mjs'
import {writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const rate=48000,N=rate*cuts.at(-1)/fps,buf=new Float32Array(N*2)
let seed=904176
const rand=()=>{seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/2147483648-1}
let bass=0,mid=0,low=0
for(let n=0;n<N;n++){
 const t=n/rate
 bass+=.007*(rand()-bass);mid+=.145*(rand()-mid);low+=.001*(mid-low)
 for(let k=0;k<2;k++)buf[2*n+k]=.073*bass+.009*mid+.0021*rand()+.09*low+.0011*Math.sin(6.283*119*t+k*.3)
}
function key(t,amp,pan,body){
 const offset=Math.round(t*rate)
 let last=0
 for(let i=0;i<rate*.17;i++){
  const x=i/rate,n=i+offset
  const r=rand(),v=Math.sin(6.283*x*body)*Math.exp(-95*x)*.65+
   Math.sin(6.283*x*body*2.31)*Math.exp(-201*x)*.46+
   Math.sin(6.283*x*body*.395)*Math.exp(-44*x)*.19+
   ((r-last)*.32+r*.48)*Math.exp(-490*x)
  last=r
  for(let c=0;c<2;c++)buf[(n+(c?0:13))*2+c]+=amp*v*Math.sqrt(1+pan*(c?1:-1))
 }
}
for(const {key:k,time:t,x} of events){
 const loud=(t>=8.6&&t<11.8?.245:t<2?.088:t>=11.8&&t<18.4?.108:.146)*(k==='↵'?1.21:1)
 const fq=(k==='↵'?386:k===' '?335:570)+rand()*69
 key(t,loud,x*1.4,fq);key(t+.083+.018*rand(),loud*.52,x*1.4,fq*1.72)
}
key(14.14,.148,.18,976);key(14.224,.082,.18,1177)
for(let i=0;i<N;i++)for(let j=0;j<2;j++)buf[i*2+j]*=Math.min(1,i/2500,(N-i)/18000)
writeFileSync('out/office/cues.json',JSON.stringify(events,null,2))
const result=spawnSync('ffmpeg',['-y','-v','error','-i','out/office/picture.mp4','-f','f32le','-ar',String(rate),'-ac','2','-i','-','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','out/Digital-Crimes-Office.mp4'],{input:Buffer.from(buf.buffer),stdio:['pipe','inherit','inherit']})
if(result.status!==0)throw Error('Desk audio mux failed')
