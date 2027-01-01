export const fps=30, cuts=[0,156,258,354,552,627,720]
export const rows=['1234567890','QWERTYUIOP','ASDFGHJKL↵','ZXCVBNM,.?']
export const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(10+v*(-15+6*v))}
export const shot=f=>{const i=cuts.findIndex(n=>n>f)-1;return [i,ease((f-cuts[i])/(cuts[i+1]-cuts[i]-1))]}
export const phrases=[[.06,'REVIEW ALL RECORDS'],[4.24,'TRANSFER 047'],[7.22,'FOLLOW THE REFERENCE'],[12.28,'LISBON'],[15.21,'TX047'],[21.32,'SAVE NOTE']]
export function fingerForKey(key,row,k,side){
 if(key===' ')return -1 // thumb on spacebar
 // Map touch-typing columns per hand (0=index, 1=middle, 2=ring, 3=pinky)
 // Rows run left-to-right k=0..9; side>0 is the left hand (k=0..4), side<0 is the right hand (k=5..9)
 if(row===2&&key==='↵')return 3
 const dist=side>0?(4-k):(k-5)
 if(dist<=1)return 0 // index handles inner columns (e.g., F/G/R/T, H/J/Y/U)
 if(dist===2)return 1 // middle (e.g., D/E/C, K/I)
 if(dist===3)return 2 // ring (e.g., S/W/X, L/O)
 return 3             // pinky (outer columns)
}
export const events=phrases.flatMap(([start,line],n)=>Array.from(line+'↵',(key,i)=>{
 const row=rows.findIndex(s=>s.includes(key)),k=row<0?0:rows[row].indexOf(key)
 const x=row<0?0:(4.5-k)*.053-(row%2)*.012
 const side=x>0?1:-1
 return {time:Math.round((start+i*(n===2?.207:.194)+.026*Math.sin(i*5.3))*fps)/fps,key,row,k,x,z:row<0?.082:.29-row*.052,side,finger:fingerForKey(key,row,k,side),n}
}))
export const typed=(t,n)=>events.filter(e=>e.n===n&&e.time<=t&&e.key!=='↵').map(e=>e.key).join('')
export function handAt(t,side){
 const a=events.filter(e=>e.side===side)
 const idx=a.findIndex(e=>e.time>t)
 const prev=a[idx<0?a.length-1:Math.max(0,idx-1)],next=a[idx<0?a.length-1:idx]
 const span=next.time-prev.time
 const u=ease((t-prev.time-.046)/Math.max(.08,span-.089))
 const dPrev=Math.abs(prev.time-t),dNext=Math.abs(next.time-t)
 const activeEv=dPrev<=dNext?prev:next
 const d=Math.min(dPrev,dNext)
 const press=ease(1-d/.118)
 const activeFinger=activeEv.finger
 const thumbPress=activeFinger===-1?press:0
 // Multi-finger strike offsets: active finger dips down while adjacent fingers stay slightly lifted/alternating
 const fingerOffsets=[0,1,2,3].map(f=>{
  if(activeFinger===f)return -.022*press
  const wave=.006*Math.sin(t*11+f*1.7+side)
  return .009*press+wave
 })
 return {
  x:prev.x+(next.x-prev.x)*u,
  z:prev.z+(next.z-prev.z)*u,
  lift:(1-press)*(.042+.01*Math.sin(13*t))+Math.sin(u*Math.PI)*.013,
  press,
  finger:activeFinger,
  fingerOffsets,
  thumbPress
 }
}
