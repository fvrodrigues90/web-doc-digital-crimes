export function buildSet(name,{T,box,rod,put,flat,wire,mesh,V,scene,rng}){
 const cellar=name==='basement'
 scene.add(new T.HemisphereLight(cellar?0x83bace:0xe6efff,cellar?0x1b3744:0xa58371,cellar?.55:1.48))
 put(new T.PointLight(cellar?0x64efff:0xffdbba,cellar?3:5,4),-.1,1.63,.49)
 put(new T.PointLight(cellar?0xd55630:0x88c6ff,cellar?6:9,5),1.78,1.79,-1.51)
 put(new T.PointLight(0x85d6ff,5,4),-1.52,2.05,-1.08)
 box(0,0,0,8,.06,8,0x223039)
 box(0,1.68,-2.3,7,3.4,.14,0x1a282f)
 box(0,1.68,3.5,7,3.4,.1,0x1a282f)
 for(let side of [-1,1])box(3.22*side,1.68,0,.1,3.4,7,0x334354)
 const desk=cellar?0x42484c:0xa2bdba
 box(0,.75,.46,2.74,.1,1.16,desk)
 box(0,.81,.31,1.39,.014,.81,cellar?0x101b22:0x374b56)
 for(let x of [-1.24,1.24])for(let z of [.04,.85])box(x,.38,z,.07,.74,.07,0x192934)
 box(0,.48,-.44,.7,.13,.62,0x243543)
 box(0,.89,-.78,.66,.93,.13,0x263848)
 if(cellar){
  for(let j=0;j<14;j++)for(let i=0;i<13;i++)box(-3.21+i*.53+j%2*.26,.12+j*.224,-2.207,.519,.21,.064,rng(i+j*11)>.67?0x485054:0x343f44)
  for(let j=0;j<3;j++){
   const y=2.29+j*.18
   rod(new V(-3,y,-1.94),new V(3,y,-1.94),.057,0x706a5a)
   for(let i=-2;i<=2;i++)rod(new V(i,y,-1.94),new V(i+.044,y,-1.94),.078,0x383337)
  }
  for(let x of [-2.11,1.92,2.13])rod(new V(x,0,-1.83),new V(x,2.9,-1.83),.076,0x645547)
  mesh(new T.TorusGeometry(.174,.021,12,40),0xab3022,1.92,1.48,-1.68)
  for(let j=0;j<6;j++)wire([[-2.9,2.37,-1.71],[-1.2,1.6+j*.081,-1.72],[.87,2.29,-1.71],[1.2,.18,-1.77]],.012,0x090d15)
  for(let x of [-1.54,1.29]){
   box(x,.86,-1.46,.68,1.69,.63,0x111820)
   for(let j=0;j<10;j++){
    box(x,.13+j*.157,-1.12,.61,.132,.04,0x304052)
    for(let i=0;i<5;i++)box(x-.24+i*.063,.13+j*.157,-1.091,.023,.019,.013,flat(i===j%5?0xff6133:0x4ebfba))
   }
  }
  box(-.72,2.09,-2.04,1.47,.063,.05,flat(0x89dae4))
  for(let x of [-1.05,.92]){
   box(x,1.02,.56,.31,.43,.48,0x15232d)
   for(let i=0;i<8;i++)box(x,1+i*.023,.815,.237,.008,.016,0x080e10)
   box(x,.92,.815,.062,.015,.01,flat(0xeb6d3b))
   wire([[x,.84,.8],[x*.86,.828,.97],[x*.62,.78,1.09],[x*.69,.27,1.09]],.009,0x0a1216)
  }
 }else{
  for(let i=-3;i<=3;i++){
   box(i*.91,1.54,-2.1,.884,3.05,.1,0x546e75)
   for(let j=0;j<6;j++){
    box(i*.91,.28+j*.48,-2,.832,.436,.115,j%2?0x657f88:0x82989a)
    box(i*.91,.305+j*.48,-1.927,.32,.1,.03,0xf4e7bf)
    box(i*.91,.221+j*.48,-1.914,.23,.026,.04,0x172932)
   }
  }
  for(let i=0;i<8;i++)box(.87,.83+i*.046,.33,.43,.043,.55,i%3?0xf1e9ca:0x367a83).rotation.y=.13*Math.sin(i)
  for(let x of [-2,0,2])box(x,2.9,-1.35,1.58,.056,.27,flat(0xfffce6))
  box(-.92,.89,.36,.45,.166,.62,0x1d3443)
  box(-.92,.98,.36,.39,.02,.54,0xeedcb4)
 }
}
