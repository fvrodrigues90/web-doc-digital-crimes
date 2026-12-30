export const fps=30, cuts=[0,156,258,354,552,627,720]
export const rows=['1234567890','QWERTYUIOP','ASDFGHJKL↵','ZXCVBNM,.?']
export const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(10+v*(-15+6*v))}
export const shot=f=>{const i=cuts.findIndex(n=>n>f)-1;return [i,ease((f-cuts[i])/(cuts[i+1]-cuts[i]-1))]}
export const phrases=[[.06,'REVIEW ALL RECORDS'],[4.24,'TRANSFER 047'],[7.22,'FOLLOW THE REFERENCE'],[12.28,'LISBON'],[15.21,'TX047'],[21.32,'SAVE NOTE']]
export const events=phrases.flatMap(([start,line],n)=>Array.from(line+'↵',(key,i)=>{
 const row=rows.findIndex(s=>s.includes(key)),k=row<0?0:rows[row].indexOf(key)
 const x=row<0?0:(4.5-k)*.053-(row%2)*.012
 return {time:Math.round((start+i*(n===2?.207:.194)+.026*Math.sin(i*5.3))*fps)/fps,key,row,k,x,z:row<0?.082:.29-row*.052,side:x>0?1:-1,n}
}))
export const typed=(t,n)=>events.filter(e=>e.n===n&&e.time<=t&&e.key!=='↵').map(e=>e.key).join('')
export function handAt(t,side){
 const a=events.filter(e=>e.side===side)
 const idx=a.findIndex(e=>e.time>t)
 const prev=a[idx<0?a.length-1:Math.max(0,idx-1)],next=a[idx<0?a.length-1:idx]
 const span=next.time-prev.time
 const u=ease((t-prev.time-.046)/Math.max(.08,span-.089))
 const d=Math.min(Math.abs(prev.time-t),Math.abs(next.time-t))
 const press=ease(1-d/.118)
 return {x:prev.x+(next.x-prev.x)*u,z:prev.z+(next.z-prev.z)*u,lift:(1-press)*(.042+.01*Math.sin(13*t))+Math.sin(u*Math.PI)*.013,press}
}
