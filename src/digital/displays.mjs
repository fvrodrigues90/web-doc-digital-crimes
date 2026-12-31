export function display(c,{layout,title='',items=[],accent='#76e0c4'},u){
 const paper=layout==='document',bg=paper?'#f5f0db':'#0b202b',fg=paper?'#132f39':'#f6f1db',dim=paper?'#b6c7bb':'#254553',hot=paper?'#bd392b':accent
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function line(a,b,x,y,k,w=7){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
 function dot(x,y,r,k){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=k;c.fill()}
 function text(s,x,y,h,k=fg,a='left'){c.textAlign=a;c.font='bold '+h+'px Consolas';c.fillStyle=k;c.fillText(s,x,y,1420)}
 const step=(i,n=items.length)=>Math.max(0,Math.min(1,u*(n+1)-i))
 rect(0,0,1600,900,bg)
 if(layout==='document'){
 text(title,115,160,77);rect(113,210,1360,8,fg)
 items.forEach((s,i)=>{text(s,118,333+103*i,54);rect(750,297+103*i,548*step(i),33,dim)})
 if(u>.49){c.save();c.translate(1113,639);c.rotate(-.12);rect(-301,-78,602,156,hot);text('ON HOLD',0,32,91,bg,'center');c.restore()}
 }else if(layout==='graph'||layout==='hub'){
 text(title,800,129,66,fg,'center')
 const ring=layout==='hub'
 items.forEach((s,i)=>{
 const x=ring?800+502*Math.sin(6.283*i/items.length):271+i*528,y=ring?506-222*Math.cos(6.283*i/items.length):i%2?320:620
 const a=ring?800:x-528,b=ring?506:320+(i%2)*300
 if(i||ring)line(a,b,a+(x-a)*step(i),b+(y-b)*step(i),hot,9)
 dot(x,y,68,dim);dot(x,y,32,step(i)>.5?hot:fg)
 text(s,x,y+(ring&&i===0?-80:114),42,fg,'center')
 })
 if(ring){dot(800,506,89,hot);text('SWIFT',800,520,44,bg,'center')}
 }else if(layout==='ledger'){
 text(title,97,124,65);rect(92,169,1404,6,hot)
 items.forEach((s,i)=>{let y=291+i*109;rect(93,y-71,1414,94,i===Math.floor(u*items.length)?dim:bg);text('0'+(i+1),132,y,49,hot);text(s,296,y,49);rect(1046,y-33,333*step(i),22,hot)})
 }else if(layout==='timeline'){
 text(title,93,145,73);line(155,492,1450,492,dim,14);line(155,492,155+1295*u,492,hot,14)
 items.forEach((s,i)=>{let x=235+i*372,y=i%2?653:328;line(x,492,x,y,dim);dot(x,492,27,step(i)>.4?hot:fg);text(s,x,y+(i%2?62:-31),45,fg,'center')})
 }else if(layout==='chart'){
 text(title,100,151,75)
 for(let i=0;i<15;i++){let h=(i===10?413:80+90*Math.abs(Math.cos(i*4)))*step(i,15);rect(116+92*i,690-h,63,h,i===10?'#ff835a':hot)}
 line(96,691,1490,691,fg);text(items[0],105,801,48)
 }else if(layout==='envelope'){
 text(title,800,163,70,fg,'center')
 for(let j=0;j<4;j++){let x=142+345*j,y=447+112*Math.sin(6*u+j);rect(x,y,257,168,hot);line(x,y,x+129,y+97,bg);line(x+129,y+97,x+257,y,bg)}
 }else if(layout==='shield'){
 text(title,800,154,65,fg,'center')
 c.beginPath()
 for(const [x,y] of [[800,245],[1050,340],[1010,593],[800,780],[590,593],[550,340]])c.lineTo(x,y)
 c.closePath();c.fillStyle=dim;c.fill();c.lineWidth=18;c.strokeStyle=hot;c.stroke()
 if(u>.17)line(672,489,672+102*step(0,3),489+94*step(0,3),fg,32)
 if(u>.35)line(774,583,774+166*step(1,2),583-182*step(1,2),fg,32)
 }else if(layout==='queue'){
 text(title,800,148,68,fg,'center')
 for(let j=0;j<5;j++){
 const x=179+j*253,y=692-step(j)*360
 rect(x,y,196,159,j%2?dim:hot)
 rect(x+22,y+32,102,16,bg);rect(x+22,y+74,146,16,bg)
 }
 }else if(layout==='focus'){
 text(title,800,359,81,fg,'center');text(items[0],800,575,129,hot,'center');rect(368,650,864*u,14,hot)
 }else throw Error('Unknown layout '+layout)
}
