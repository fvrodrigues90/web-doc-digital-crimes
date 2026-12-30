export function layoutMapLabels(anchors,{width,height,minY=270,maxY=790,padding=14,minX=40,maxX=width-40,fontSize=27,lineHeight=31,widthFactor=17.5}={}){
 const used=[];
 const collides=b=>used.some(a=>b.x<a.x+a.w+padding&&b.x+b.w+padding>a.x&&b.y<a.y+a.h+padding&&b.y+b.h+padding>a.y);
 return anchors.map(anchor=>{
  const lines=anchor.label.split('\n'),w=Math.ceil(Math.max(...lines.map(l=>l.length))*widthFactor+28),h=lines.length*lineHeight+18;
  const candidates=[];
  if(anchor.preferredOffset)candidates.push(anchor.preferredOffset);
  for(const dy of [-h-20,20,-h-120,120,-h-230,230])for(const dx of [30,-w-30,120,-w-120])candidates.push([dx,dy]);
  let box;
  for(const [dx,dy] of candidates){
   const b={x:Math.max(minX,Math.min(maxX-w,anchor.x+dx)),y:Math.max(minY,Math.min(maxY-h,anchor.y+dy)),w,h};
   if(!collides(b)){box=b;break;}
  }
  if(!box){
   const free=[];
   for(let y=minY;y+h<=Math.min(maxY,height-40);y+=h+padding)for(let x=minX;x+w<=maxX;x+=w+padding){const b={x,y,w,h};if(!collides(b))free.push(b);}
   free.sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y));box=free[0];
  }
  if(!box)throw new Error('Map labels do not fit. Reduce labels or add a second shot.');
  used.push(box);return {...anchor,lines,box};
 });
}
