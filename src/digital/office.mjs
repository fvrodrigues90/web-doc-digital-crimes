import {roomFor,shotView,gesture,bodyPosture} from './shot-design.mjs'
import {buildArticulatedHand,orientArticulatedHand,poseArticulatedHand,posePhoneHand} from './hand-rig.mjs'
import {sampleHandMotion,handAimFor} from './hands.mjs'
import {sampleStandingPose,blendStandingPose,applyStandingPose} from './standing.mjs'
import {display} from './displays.mjs'
import {buildSet} from './sets.mjs'
import {officeExpression} from './acting.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {host} from './host.mjs'
import {monitor} from './monitor.mjs'
import {shot,events,ease,rows} from './desk-timing.mjs'
const V=T.Vector3,pi=Math.PI,sin=Math.sin
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
R.setSize(1920,1080);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,16/9,.014,60)
scene.background=new T.Color(0x182d38)
const ink=0x111a22,cream=0xfff3d7,red=0xed3528
const flat=color=>new T.MeshBasicMaterial({color}),lit=color=>new T.MeshStandardMaterial({color,roughness:.74})
function put(o,x,y,z,p=scene){p.add(o);o.position.set(x,y,z);return o}
const group=(x,y,z,p)=>put(new T.Group,x,y,z,p)
function mesh(g,m,x,y,z,p,edge=0){
 const o=put(new T.Mesh(g,typeof m==='number'?lit(m):m),x,y,z,p)
 o.castShadow=o.receiveShadow=true
 if(edge){
 let s=new T.Mesh(g,new T.MeshBasicMaterial({color:ink,side:T.BackSide}))
 s.scale.setScalar(1+edge);o.add(s)
 }
 return o
}
function box(x,y,z,w,h,d,m,p,r=0){
 return mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)}
function egg(x,y,z,w,h,d,m,p,edge=0){
 let a=mesh(new T.SphereGeometry(1,32,24),m,x,y,z,p,edge);a.scale.set(w,h,d);return a}
function rod(a,b,r,m,p){
 let dir=b.clone().sub(a),mid=b.clone().lerp(a,.5)
 let o=mesh(new T.CylinderGeometry(r,r,dir.length(),18),m,...mid.toArray(),p)
 o.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());return o}
function wire(points,r,m,p){
 let path=new T.CatmullRomCurve3(points.map(q=>new V(...q)))
 return mesh(new T.TubeGeometry(path,24,r,10,false),m,0,0,0,p)}
function canvas(w,h){
 const a=document.createElement('canvas');a.width=w;a.height=h;const tex=new T.CanvasTexture(a)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return [a.getContext('2d'),tex]}
function panel(x,y,z,w,h,map,p,ry=0){
 let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.35}),x,y,z,p)
 o.rotation.y=ry;o.castShadow=false;return o}
const rng=i=>{let a=sin(i*425.31+16.42)*129526;return a-Math.floor(a)}
const [ui,tex]=canvas(1600,900)
const head=group(0,1.51,-.286),arms=[],keys=[],eyes=[]
let hood,hat,scarf,mouth,screen,clock,blink,chairBack,jacket,handPhoneMount
const glow=flat(0xffdb8e)
function office(){
 scene.add(new T.HemisphereLight(0xc8dfef,0x9994a2,1.28))
 const sun=put(new T.DirectionalLight(0xa6d8ff,1.13),-3,5,-4)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.003;sun.shadow.bias=-.0002
 Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:16})
 put(new T.PointLight(0xffac52,4.1,4),-1.04,1.32,.52)
 put(new T.PointLight(0x84deff,1.16,2.4),-.14,1.27,.45)
 put(new T.PointLight(0x68c8ee,5,4),-1.56,1.96,-1.52)
 box(0,-.05,0,8,.1,8,0x273139)
 for(let i=-12;i<13;i++)box(i*.28,0,0,.274,.01,7,0x493934+(i%4)*0x020303)
 box(0,1.9,-2.33,7.5,4,.1,0x28454b);box(-3.16,1.9,0,.1,4,7,0x203640);box(3.3,1.9,0,.1,4,7,0x1a3239);box(0,1.9,3.3,7.5,4,.1,0x1f363d)
 box(.1,.012,-.15,3.6,.015,2.5,0x25313a)
 for(let a of [-1,1])box(1.72*a,.022,-.15,.01,.003,2.4,0xc18f51)
 // Night skyline beyond the blinds
 let [c,tx]=canvas(1200,970);let grad=c.createLinearGradient(0,0,0,970);grad.addColorStop(0,'#10233e');grad.addColorStop(1,'#51a2a9');c.fillStyle=grad;c.fillRect(0,0,1200,970)
 for(let i=0;i<500;i++){c.fillStyle='#d3e3ea72';c.fillRect(1200*rng(i),620*rng(i+900),2,2)}
 c.fillStyle='#e5e7c7';c.beginPath();c.arc(353,222,69,0,7);c.fill()
 for(let i=0;i<36;i++){let x=rng(i+59)*1210,y=272+rng(i)*336+i*7
 c.fillStyle=i<18?'#24465b':'#192e42';c.fillRect(x,y,120,970)
 for(let k=0;k<80;k++){c.fillStyle=rng(i*21+k)>.72?'#f4bf70':'#356175';c.fillRect(x+9+k%5*22,y+18+Math.floor(k/5)*26,10,11)}}
 for(let i=0;i<700;i++){c.fillStyle='#c7faff35';c.fillRect(rng(i*3)*1200,rng(43+i)*970,1,4+rng(i)*27)}
 panel(-1.64,1.94,-2.22,2.43,2.26,tx)
 for(let x of [-2.87,-1.61,-.39])box(x,1.94,-2.15,.068,2.38,.1,ink)
 for(let y of [.79,1.8,3.07])box(-1.62,y,-2.14,2.53,.07,.12,ink)
 for(let i=0;i<7;i++)box(-1.63,3.07-i*.104,-2.08,2.52,.052,.098,0x233745).rotation.x=.18
 box(-1.6,.755,-2.09,2.68,.08,.32,0x9c7556)
 // evidence board and pinned paper
 box(1.27,1.99,-2.2,2.46,1.54,.11,0x142229,scene,.045)
 box(1.27,1.99,-2.13,2.35,1.43,.05,0x82593f)
 const pins=[]
 for(let i=0;i<8;i++){
 let x=.48+i%4*.516+sin(i)*.042,y=2.32-Math.floor(i/4)*.61+sin(2*i)*.067
 let g=group(x,y,-2.092);g.rotation.z=sin(i*4+.2)*.19
 box(0,0,0,.364,.465,.012,i%3?0xe2d3ad:0xdeb555,g)
 if(i%2)box(0,.055,.008,.298,.262,.01,0x3c5552,g)
 for(let j=0;j<(i%2?2:7);j++)box(-.013,-.17+.049*j,.014,.19+.075*rng(j+i),.008,.005,0x443e38,g)
 pins.push(new V(x,y+.147,-2.05));egg(x,y+.147,-2.05,.027,.027,.025,flat(red))}
 for(let [i,j] of [[0,5],[5,3],[2,6],[4,2],[6,7]])rod(pins[i],pins[j],.006,flat(red))
 for(let side of [-1,1]){
 let shelf=group(side*2.78,0,.28);shelf.rotation.y=-side*pi/2
 for(let i=0;i<5;i++){
 box(0,.23+.6*i,0,2.7,.055,.47,0x725142,shelf)
 for(let k=0;k<15;k++){let h=.23+rng(i*54+k)*.289
 box(-1.18+k*.167,.26+i*.6+h/2,0,.154,h,.31,[0x2b4745,0x854433,0xb48a52,0x334859,0x5a7465][(k+2*i)%5],shelf)
 box(-1.18+k*.167,.37+i*.6,.157,.119,.013,.005,0xe5cda3,shelf)}}
 for(let x of [-1.36,1.36])box(x,1.49,0,.05,3,.47,ink,shelf)}
 // desk, chair and accessories
 for(let x of [-1.28,1.28])for(let z of [.015,.86])box(x,.383,z,.076,.75,.076,ink)
 box(0,.751,.442,2.81,.096,1.16,0x925a39,scene,.026)
 for(let i=0;i<24;i++)box(0,.799,.44+.046*(i-12),2.76,.001,.002,0x73432f)
 box(0,.804,.278,1.46,.009,.666,0x25373c,scene,.008)
 box(0,.45,-.468,.698,.134,.66,0x173237,scene,.063)
 chairBack=group(0,.46,-.69,scene);chairBack.name='chair-back'
 box(0,.441,-.1,.675,.961,.129,0x1c373c,chairBack,.065).rotation.x=-.12
 rod(new V(0,.075,-.45),new V(0,.45,-.45),.071,ink)
 for(let i=0;i<5;i++){let p=new V(.43*sin(i*1.257),.072,.43*Math.cos(i*1.257)-.45);rod(new V(0,.132,-.45),p,.027,ink);egg(...p.toArray(),.056,.066,.056,ink)}
 for(let i=0;i<4;i++)box(-1.05,.826+i*.065,.66,.43,.062,.42,[0x415554,0xc59459,0x804234,0x325462][i],scene,.009).rotation.y=i*.151
 for(let i=0;i<3;i++){let g=group(.93,.806+i*.004,.49);g.rotation.y=-.2+i*.32;box(0,0,0,.29,.003,.36,0xe7d6aa,g)
 for(let n=0;n<8;n++)box(-.02,.002,-.1+n*.026,.184,.001,.004,0x746655,g)}
 const mug=group(-.895,.81,.073);mesh(new T.CylinderGeometry(.079,.067,.18,32),0xa03926,0,.09,0,mug)
 mesh(new T.CylinderGeometry(.071,.071,.004,32),0x412618,0,.18,0,mug)
 mesh(new T.TorusGeometry(.057,.014,12,24),0xab3f2c,-.09,.086,0,mug)
 const lp=group(0,0,0);let count=scene.children.length
 rod(new V(1.19,.8,.19),new V(1.19,.84,.19),.148,ink)
 let a=new V(1.19,.84,.19),b=new V(1.35,1.376,.19),d=new V(.94,1.64,.21)
 for(let z of [0,.037])for(let [v,w] of [[a,b],[b,d]])rod(v.clone().add(new V(0,0,z)),w.clone().add(new V(0,0,z)),.015,0x283538)
 for(let p of [a,b,d])egg(...p.toArray(),.045,.045,.046,0xb88952)
 let lamp=group(.92,1.567,.23);lamp.rotation.z=-.39
 mesh(new T.CylinderGeometry(.068,.18,.179,36),0x1e4445,0,0,0,lamp)
 mesh(new T.CylinderGeometry(.171,.171,.016,36),glow,0,-.092,0,lamp)
 egg(0,-.098,0,.072,.052,.072,glow,lamp)
 for(let o of scene.children.slice(count))lp.add(o);lp.rotation.y=pi;lp.position.z=.74
 lp.traverse(o=>{if(o.isMesh)o.name='desk-lamp'})
}

function props(){
 // The case on the wall links the physical room to the record on screen.
 let [g,m]=canvas(910,630)
 g.fillStyle='#e9d7ae';g.fillRect(0,0,910,630)
 g.fillStyle='#1e3438';g.font='bold 58px Consolas';g.fillText('CASE   /   047',54,83)
 g.fillStyle='#bd352a';g.fillRect(56,115,792,10)
 for(let i=0;i<12;i++){let h=rng(349+i)*268+59;g.fillStyle=i===7?'#ca4230':'#234443';g.fillRect(62+66*i,506-h,48,h)}
 g.fillStyle='#1c3034';g.font='bold 31px Consolas';g.fillText('ACTIVITY BY MONTH',57,566)
 box(.94,1.77,3.168,1.26,.92,.066,ink)
 panel(.94,1.77,3.129,1.15,.8,m,scene,pi)
 box(.11,1.65,3.166,.08,3.3,.07,ink)
}
function computer(){
 const g=group(-.068,.81,.706);g.name='monitor'
 box(0,.013,0,.417,.023,.228,ink,g,.01);box(0,.204,.039,.089,.39,.061,0x4c5555,g,.02)
 box(0,.493,0,1.064,.636,.068,ink,g,.023)
 box(0,.509,.042,.594,.371,.028,0x263136,g,.016)
 for(let i=0;i<29;i++)box((i-14)*.017,.649,.059,.009,.04,.002,ink,g)
 egg(0,.51,.064,.046,.046,.008,0x495654,g)
 panel(0,.501,-.035,1.014,.57,tex,g,pi)
 box(.466,.19,-.035,.013,.004,.002,flat(0x7be7c2),g)
 wire([[.11,.4,.051],[.124,.05,.125],[.25,0,.187],[.539,-.006,.321],[.6,-.38,.36]],.007,ink,g)
 g.traverse(o=>{if(o.isMesh)o.name='monitor'})
 box(0,.828,.19,.61,.039,.307,0x101920,scene,.018)
 const top=lit(0xbac4b8),dark=lit(0x445059)
 for(const e of [...rows,' '].entries()){
  let [row,letters]=e
  Array.from(letters).forEach((key,k)=>{
   let x=row===4?0:(4.5-k)*.053-(row%2)*.012,z=.29-row*.052
   let g=group(x,.86,z),w=row===4?.249:.048
   box(0,0,0,w,.028,.045,key==='↵'?lit(red):row===0?dark:top,g,.005)
   if(row!==4){
    let [ctx,map]=canvas(128,128)
    ctx.clearRect(0,0,128,128)
    const fg=row===0||key==='↵'?'#ffffff':'#152226'
    if(key==='↵'){
     ctx.strokeStyle=fg;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round'
     ctx.beginPath();ctx.moveTo(92,34);ctx.lineTo(92,72);ctx.lineTo(36,72);ctx.stroke()
     ctx.beginPath();ctx.moveTo(56,52);ctx.lineTo(36,72);ctx.lineTo(56,92);ctx.stroke()
    }else{
     ctx.fillStyle=fg;ctx.font='bold 76px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.fillText(key,64,68)
    }
    const mat=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.15,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    let p=new T.Mesh(new T.PlaneGeometry(.035,.035),mat)
    p.position.set(0,.0160,0);p.rotation.x=-pi/2;p.rotation.z=pi;g.add(p)
   }
   keys.push({x,z,g})
  })
 }
 egg(-.459,.828,.143,.055,.035,.097,0x131e28)
}
const hoodEye=flat(0x8badae),solid=flat(ink),ivory=flat(cream)
function limb(){
 let o=mesh(new T.CylinderGeometry(1,1,1,24),flat(0x1c2831),0,0,0,scene,.082);return (a,b,r)=>{
 o.position.lerpVectors(a,b,.5);o.scale.set(r,a.distanceTo(b),r)
 o.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize())}}
async function actor(){
 // Separate the approved SVG hat from the eyes, so the gaze follows the monitor.
 const svg=host(0),start=svg.indexOf('<g transform="rotate(-6'),end=svg.indexOf('</g></g>',start)
 const img=new Image()
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="864" viewBox="12 0 512 288"><g stroke="#151b20" stroke-linecap="round" stroke-linejoin="round" stroke-width="10" fill="#151b20">'+svg.slice(start,end+4)+'</g></svg>')
 await img.decode()
 const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 hat=panel(0,.251,.247,1.024,.576,map,head)
 egg(0,0,0,.265,.239,.251,ivory,head,.057)
 hood=group(0,0,0,head)
 // Flared cloth silhouette around the original head, with a raised front seam.
 const fabric=new T.SphereGeometry(1,48,32),v=fabric.attributes.position
 for(let i=0;i<v.count;i++){
  const y=v.getY(i),z=v.getZ(i)
  v.setXYZ(i,v.getX(i)*(1+.34*Math.max(0,-y)),y+.12*Math.pow(Math.max(0,y),9),z+.09*y)
 }
 mesh(fabric,flat(0x172431),0,.042,-.021,hood,.025).scale.set(.358,.368,.32)
 for(let side of [-1,1]){
  const pts=[]
  for(let i=0;i<=22;i++){
   const u=i/22
   pts.push(new V(side*.312*Math.sin(u*2.35),.277-.515*u,.211-.11*Math.sin(u*2.35)+.025*u))
  }
  wire(pts,.012,flat(0x496076),hood)
  rod(new V(side*.098,-.242,.168),new V(side*.059,-.42,.132),.009,flat(0x7d989d),hood)
 }

 egg(0,-.012,.065,.288,.267,.229,flat(0x364a59),hood)
 egg(0,-.022,.076,.269,.24,.222,flat(0x03080d),hood)
 egg(0,-.233,-.03,.24,.109,.206,flat(0x111923),hood)
 for(let side of [-1,1]){
 let eye=egg(side*.086,0,.23,.027,.049,.014,solid,head)
 let brow=egg(0,0,0,.049,.008,.012,solid,head)
 eyes.push({side,eye,brow})
 }
 mouth=Array.from({length:15},()=>egg(0,0,0,.006,.006,.006,solid,head))
 mouth.open=egg(0,0,0,.044,.024,.015,solid,head)
 jacket=egg(0,.974,-.343,.174,.486,.159,solid);jacket.name='torso'
 jacket.rotation.x=.17
 scarf=group(0,1.247,-.26)
 egg(0,0,0,.184,.078,.178,flat(red),scarf,.055)
 let triangle=mesh(new T.ConeGeometry(.148,.197,3),flat(red),0,-.089,.096,scarf,.067);triangle.rotation.x=pi
 for(let i=0;i<2;i++){const tail=egg(.191,.009-i*.045,-.024,.179,.04,.036,flat(i?0xb11c18:red),scarf,.08);tail.rotation.z=.18-i*.53}
 for(let side of [-1,1]){
 const hip=new V(side*.102,.571,-.425),knee=new V(side*.138,.532,.012),ankle=new V(side*.148,.109,.055)
 rod(hip,knee,.059,solid);rod(knee,ankle,.052,solid);egg(...knee.toArray(),.06,.062,.061,solid)
 egg(side*.15,.083,.102,.088,.069,.148,solid)
 egg(side*.15,.044,.104,.089,.016,.146,ivory)
 const handOutline=new T.MeshBasicMaterial({color:ink,side:T.BackSide})
 const handRig=buildArticulatedHand({T,parent:scene,skinMat:ivory,outlineMat:handOutline,side,scale:1.12})
 const g=handRig.root
 if(side===-1){handPhoneMount=handRig.gripMount;handPhoneMount.visible=false}
 arms.push({g,handRig,side,upper:limb(),lower:limb(),joint:egg(0,0,0,.043,.043,.043,flat(0x1c2831))})
 }
}
function perform(t,actor,d,u){
 const requested=d?.action??'type'
 const action=['headset','micAdjust','pinchMic'].includes(requested)
  ? (actor?.direction?.action==='headset'?'headset':'read') : requested
 const face={...(actor?.state.face??officeExpression(Math.round(t*30)))}
 if(actor?.mouth==='wide')Object.assign(face,{open:16,curve:2})
 if(actor?.mouth==='closed')Object.assign(face,{open:0,curve:0})
 if(actor?.mouth==='round')Object.assign(face,{open:18,curve:0})
 const post=bodyPosture(action,u,t)
 const nod=.011*(actor?.breath??sin(4.5*t))+.006*sin(10*t),notice=ease((t-16.38)/.61)-ease((t-20.31)/.59)
 head.position.set(.012*sin(t*2),1.494+nod+.049*notice+post.headY,-.245+.017*sin(t*2.1)-.073*notice+post.headZ)
 if(action==='recoil')head.position.z-=.096*ease((u-.37)*5)
 if(action==='read')head.position.z+=.06*ease(u)
 if(chairBack)chairBack.rotation.x=post.chairLean
 if(jacket){jacket.rotation.x=.17+post.torsoLean;jacket.position.z=-.343+post.torsoZ}
 if(scarf){scarf.position.z=-.26+post.torsoZ;scarf.position.y=1.247+post.headY}
 const yaw=Math.atan2(cam.position.x-head.position.x,cam.position.z-head.position.z)

 head.rotation.set(.028+.022*sin(t*3.8)-.097*notice+post.headPitch,0,.025*sin(1.82*t)-face.tilt*pi/180,'YXZ')
 hat.rotation.y=yaw;hat.rotation.z=.026*sin(t*2.16)
 hat.position.set(.25*sin(yaw),.282,.25*Math.cos(yaw))
 const blink=actor?.blink??Math.min(1,...[1.3,4.73,6.1,8.36,11.3,14.25,16.1,18.78,20.59,22.21].map(b=>.055+Math.abs(t-b)*11))
 const hidden=actor?.role==='hooded'
 hood.visible=hidden
 hat.visible=scarf.visible=!hidden
 const gx=-.106+.056*sin(t*3.3)+.106*notice+face.x*.004
 for(const {eye,brow,side} of eyes){
 let a=gx+side*.346,y=-.022-face.y*.0017+.009*sin(4.4*t)
 eye.position.set(.255*sin(a),y,.246*Math.cos(a));if(hidden)eye.position.set(.286*sin(a),y,.076+.222*Math.cos(a))
 eye.material=hidden?hoodEye:solid
 eye.rotation.y=a;eye.scale.y=.047*blink*face.lid
 brow.material=hidden?hoodEye:solid
 brow.position.set(.252*sin(a),y+.079-.0016*(side<0?face.left:face.right),.249*Math.cos(a));if(hidden)brow.position.z=.076+.225*Math.cos(a);brow.rotation.set(0,a,-(side<0?face.slopeL:face.slopeR)*.021,'YXZ')
 }
 const mouthOpen=face.open>3.5
 for(let i=0;i<mouth.length;i++){
  const mu=i/7-1,x=.185*sin(gx)+mu*.038,y=-.117-face.curve*.0017*(1-mu*mu)
  mouth[i].visible=!mouthOpen
  mouth[i].material=hidden?hoodEye:solid
  mouth[i].position.set(x,y,hidden?.076+.249*Math.sqrt(Math.max(.1,1-(x/.275)**2-((y+.022)/.242)**2)):.251*Math.sqrt(Math.max(.1,1-(x/.265)**2-(y/.239)**2))+.003)
 }
 const mx=.185*sin(gx),my=-.117-face.curve*.0013
 const mz=hidden?.076+.249*Math.sqrt(Math.max(.1,1-(mx/.275)**2-((my+.022)/.242)**2))+.006:.251*Math.sqrt(Math.max(.1,1-(mx/.265)**2-(my/.239)**2))+.008
 mouth.open.visible=mouthOpen
 mouth.open.material=hidden?hoodEye:solid
 mouth.open.position.set(mx,my,mz)
 mouth.open.rotation.y=gx
 const isRound=actor?.mouth==='round'
 mouth.open.scale.set(isRound?.029:.044,isRound?.013+.0015*face.open:.012+.0014*face.open,.015)
 scarf.rotation.z=.027*sin(5*t)
 for(const {g,x,z} of keys){
 let n=action==='type'&&events.find(e=>Math.abs(e.time-t)<.095&&Math.abs(e.x-x)<.001&&Math.abs(e.z-z)<.001)
 g.position.y=.86-(action==='enter'&&Math.abs(x+.2385)<.001&&Math.abs(z-.186)<.001?.009*gesture(action,u,t,-1).press:0)-(n?.009*ease(1-Math.abs(n.time-t)/.095):0)
 }
 for(const {side,g,handRig,upper,lower,joint} of arms){
  const h=gesture(action,u,t,side)
  const isRaised=['headset','chin','holdPhone','pointScreen','openPalms','shakeTension','handsOff','recoil'].includes(action)
  let wristZ=isRaised?h.z-.09:h.z-.155
  let wristY=.925+h.lift-.011*h.press
  let wristX=h.x
  const shoulder=new V(side*.128,1.145+nod+post.headY*.6,-.298+post.torsoZ)
  let elbow=new V(side*(.245+.037*sin(4*t+side)),.943+h.lift*.61,-.112+.31*(h.z-.19)+post.torsoZ*.6)
  // Default: neutral desk orientation on root
  handRig.root.quaternion.identity()

  if(action==='headset'&&side===-1){
   // Anchor right hand directly beneath Red's actual headset boom stem behind the foam capsule!
   const a=ease(u/.26)
   const restW=new V(-.16,.937,-.045),restE=new V(-.245,.95,-.13)
   const pinchPt=new V(-.145,-.130,.245).applyEuler(head.rotation).add(head.position)
   const adj=.005*sin(t*4.5)*a
   const targetW=pinchPt.clone().add(new V(-.055+adj,-.128,-.072))
   const targetE=new V(-.285,.995,-.055+post.torsoZ*.5)
   const w=restW.lerp(targetW,a)
   wristX=w.x;wristY=w.y;wristZ=w.z
   elbow=restE.lerp(targetE,a)
   orientArticulatedHand(handRig,handAimFor('pinchMic',-1),a)
  }else if(action==='chin'&&side===1){
   // Anchor left hand cleanly beneath Red's chin contour
   const a=ease((u-.08)/.28)
   const restW=new V(.16,.937,-.045),restE=new V(.245,.95,-.13)
   const chinPt=new V(.03,-.22,.14).applyEuler(head.rotation).add(head.position)
   const targetW=chinPt.clone().add(new V(.055,-.125,-.045))
   const targetE=new V(.28,.99,-.06+post.torsoZ*.5)
   const w=restW.lerp(targetW,a)
   wristX=w.x;wristY=w.y;wristZ=w.z
   elbow=restE.lerp(targetE,a)
   orientArticulatedHand(handRig,handAimFor('chinRest',1),a)
  }else if(action==='openPalms'){
   const a=ease(u/.28)
   wristX=side*(.16+.10*a);wristY=.935+.145*a;wristZ=-.04+.10*a
   elbow.set(side*.30,.92,-.12+post.torsoZ*.5)
   orientArticulatedHand(handRig,handAimFor('openPalm',side),a)
  }else if(action==='handsOff'){
   const a=ease(u/.26)
   wristX=side*(.16+.11*a);wristY=.935+.215*a;wristZ=-.04+.08*a
   elbow.set(side*.31,.94,-.12+post.torsoZ*.5)
   orientArticulatedHand(handRig,handAimFor('handsUp',side),a)
  }else if(action==='recoil'){
   const a=Math.sin(Math.PI*ease((u-.28)*2.6))
   const k=Math.max(0,a)
   wristX=side*(.16+.11*k);wristY=.935+.215*k;wristZ=-.04+.06*k
   elbow.set(side*.31,.94,-.12+post.torsoZ*.5)
   orientArticulatedHand(handRig,handAimFor('handsUp',side),k)
  }else if(action==='pointScreen'&&side===-1){
   const a=ease(u/.26)
   orientArticulatedHand(handRig,handAimFor('point',-1),a)
  }else if(action==='shakeTension'){
   const env=ease(u/.18)*(1-ease((u-.82)/.18))
   wristY=Math.max(wristY,.94+.16*env)
   orientArticulatedHand(handRig,handAimFor('tensionShake',side),env)
  }else if(action==='leanBack'){
   // Rest wrists gently on the desk edge rather than floating mid-air
   const a=ease(u/.42)
   wristX=side*(.16+.10*a);wristY=.93-.055*a;wristZ=-.04-.02*a
   elbow.set(side*.30,.91,-.16+post.torsoZ*.6)
  }

  g.position.set(wristX,wristY,wristZ)
  const hs=sampleHandMotion(action,u,t,side,h)
  poseArticulatedHand(handRig,hs)
  const wrist=g.position.clone()
  upper(shoulder,elbow,.041);lower(elbow,wrist,.036);joint.position.copy(elbow)
 }
}
function locate(f,d,phase){
 let [k,u]=shot(f),t=f/30
 const [pos,target,fov]=d?.camera?shotView(d.camera,phase):[
 [[2.42-.73*u,1.75-.24*u,2.95-1.96*u],[0,1.07+.321*u,-.057],41-1.1*u],
 [[.291-.222*u,1.494+.022*u,.596],[-.008,1.561,-.244],54-7*u],
 [[.513-.82*u,1.152+.15*u,.52+.018*u],[.04-.08*u,.922,.159],46.5],
 [[-.748+.698*u,1.52-.195*u,-.174+.279*u],[-.051,1.31,.692],38-4*u],
 [[-.296+.198*u,1.49+.058*u,.563],[0,1.561,-.284],41],
 [[1.22+1.135*u,1.86+.43*u,-.79-.984*u],[-.04,1.18,.189],41]
 ][k]
 cam.position.set(...pos);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(...target)
}
let actorParts=[]
const rooms={}
function ensureRoom(name){
 if(!rooms[name]){
  const start=scene.children.length
  if(name==='office'){office();props()}
  else buildSet(name,{T,box,rod,put,flat,wire,mesh,V,scene,rng})
  rooms[name]=scene.children.slice(start)
 }
 for(const [key,objects] of Object.entries(rooms))for(const o of objects)o.visible=key===name
}
window.setup=async()=>{
 computer()
 const first=scene.children.length
 await actor()
 actorParts=[head,...scene.children.slice(first)]
}
window.frame=(f,actor,d=actor?.direction)=>{
 const u=d?.phase??0
 ensureRoom(roomFor(actor?.role,d?.room))
 for(const part of actorParts)part.visible=true
 locate(f,d,u);perform(f/30,actor||null,d,u)
 if(d?.insert||actor===false)for(const part of actorParts)part.visible=false
 if(d?.layout)display(ui,d,u)
 else monitor(ui,f/30)
 tex.needsUpdate=true;R.render(scene,cam)
 return R.domElement.toDataURL('image/jpeg',.968).split(',')[1]
}
