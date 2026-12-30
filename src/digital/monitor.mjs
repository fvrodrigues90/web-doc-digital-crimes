import {typed,ease} from './desk-timing.mjs'
export function monitor(c,t){
 const ink='#102027',muted='#95aea9',ivory='#f9eed2',mint='#79deca',red='#fe5b47'
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const label=(s,x,y,n,col=ivory,font='Consolas,monospace')=>{c.fillStyle=col;c.font='bold '+n+'px '+font;c.fillText(s,x,y)}
 const line=(x,y,X,Y,col,width=2)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function win(x,y,w,h,title){
 fill(x+13,y+14,w,h,'#040e1477');fill(x-2,y-2,w+4,h+4,'#639089');fill(x,y,w,h,ink);fill(x,y,w,55,'#294249')
 dot(x+27,y+27,7,red);dot(x+50,y+27,7,'#eac686');dot(x+73,y+27,7,mint)
 label(title,x+108,y+37,24)}
 fill(0,0,1600,900,'#172e36')
 for(let i=0;i<1600;i+=42)line(i,0,i,900,'#233b40')
 for(let j=0;j<900;j+=42)line(0,j,1600,j,'#233b40')
 fill(0,0,1600,66,ink);label('CASEBOOK',54,44,34,red);label(' /   001     TRANSFERS',243,43,28);label('02:14:'+String(Math.floor(23+t)),1390,42,29,mint)
 win(52,120,864,707,'TRANSACTION INDEX')
 let cities=['London','Toronto','Porto','Lisbon','Dublin','Oslo','Paris']
 label('ID',95,237,24,muted);label('DESTINATION',329,237,24,muted);label('STATUS',667,237,24,muted)
 for(let j=0;j<7;j++){let y=296+j*67;let hot=j===3&&t>5.95;fill(75,y-39,817,56,hot?'#b4322a':j%2?'#1b3038':ink)
 label('TX  0'+(44+j),96,y,31);label(cities[j],331,y,31);label(hot?'REVIEW':'Filed',669,y,27,hot?ivory:muted)}
 label('47 records',92,793,25,mint)
 win(966,128,565,326,'DAILY TOTALS')
 for(let i=0;i<9;i++){let v=55+(i*53)%120;fill(1006+i*55,391-v,33,v,i===4?red:mint)}
 win(953,490,577,324,'RESEARCH LOG')
 for(let i=0;i<3;i++)label(typed(t,i),988,604+i*60,31,i===2?mint:ivory)
 let a=ease((t-11.65)/.89)
 if(a>0){
 let x=1010-307*a,y=172,w=789
 win(x,y,w,524,'SEARCH RECORDS')
 const cursor=t%1<.58?'▏':''
 label('Destination',x+46,y+117,27,muted);fill(x+46,y+141,w-92,82,'#25444a')
 label(typed(t,3)+(t<13.54?cursor:''),x+69,y+197,48,mint)
 if(t>=13.43){
 label('1 MATCH',x+46,y+282,26,mint);fill(x+46,y+308,w-92,106,t>14.12?'#b63228':'#354c50')
 label('TX 047',x+72,y+374,42);label('São Paulo  →  Lisbon',x+290,y+371,30);label('OPEN RECORD     ↵',x+48,y+478,25)
 }
 }
 let b=ease((t-14.15)/.7)
 if(b>0){let x=125+143*b,y=271-58*b
 win(x,y,824,526,'CROSS-REFERENCE')
 label('Reference number',x+45,y+126,28,muted)
 label(typed(t,4)+(t<16.28?'▏':''),x+44,y+215,75)
 line(x+48,y+244,x+773,y+244,muted)
 if(t>=16.2){
 const p=ease((t-16.25)/.68);line(x+96,y+343,x+96+527*p,y+343,mint,6)
 dot(x+96,y+343,23,red);dot(x+623,y+343,24*p,mint)
 label('São Paulo',x+46,y+414,32);label('Lisbon',x+559,y+414,32)
 if(p===1)label(t>23?'NOTE SAVED':'REFERENCE MATCHED',x+48,y+489,29,mint)
 }}
 let z=ease((t-13.6)/.54),X=1342-120*z-168*ease((t-14.17)/.72),Y=290+243*z+117*ease((t-14.26)/.8)
 c.beginPath();c.moveTo(X,Y);c.lineTo(X+13,Y+46);c.lineTo(X+21,Y+27);c.lineTo(X+43,Y+24);c.closePath();c.fillStyle=ivory;c.fill()
}
