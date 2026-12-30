import {Circle, Line, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {createSignal, usePlayback} from '@motion-canvas/core';

export default makeScene2D(function* (view){
  const at=createSignal(0);
  const rise=(start:number)=>Math.max(0,Math.min(1,(at()-start)/19));
  const arc=Array.from({length:23},(_,i)=>{const a=Math.PI+(Math.PI*.25*i/22);return [184+210*Math.cos(a),135+210*Math.sin(a)] as [number,number];});
  const foam=Array.from({length:21},(_,i)=>[-431+i*43,131+Math.sin(i*1.31)*7] as [number,number]);
  view.add(<>
    <Rect width={1080} height={1920} fill={'#0a2230'}/>
    <Rect x={0} y={94} width={920} height={760} radius={31} fill={'#102e3c'} stroke={'#235160'} lineWidth={3}/>
    <Txt x={-433} y={-640} offset={[-1,0]} text={'A 45° approach'} fill={'#eaf5f5'} fontFamily={'Arial'} fontWeight={700} fontSize={81}/>
    <Rect x={0} y={298} size={[850,322]} fill={'#16485b'} radius={[0,0,17,17]}/>
    <Line points={foam} stroke={'#7bdddc'} lineWidth={6}/>
    <Line points={[[-181,-229],[184,135]]} endArrow arrowSize={27} end={()=>.3+.7*rise(0)} stroke={'#ffc586'} lineWidth={8}/>
    <Circle x={-181} y={-229} size={39} stroke={'#ffc586'} lineWidth={5}/>
    <Line points={arc} opacity={()=>rise(68)} end={()=>rise(68)} stroke={'#ffc586'} lineWidth={6}/>
    <Txt x={-45} y={35} text={'45°'} fill={'#ffc586'} fontFamily={'IBM Plex Mono'} fontSize={52} opacity={()=>rise(68)}/>
    <Line points={[[184,135],[-242,135]]} end={()=>rise(137)} stroke={'#e9f4f4'} lineWidth={5} opacity={()=>rise(137)}/>
    <Circle x={184} y={135} size={20} fill={'#eff8f5'} opacity={()=>rise(137)}/>
    <Txt x={-233} y={216} text={'Sea level reference'} fill={'#cde5e7'} fontFamily={'Arial'} fontSize={42} opacity={()=>rise(137)}/>
  </>);
  const fps=usePlayback().fps;
  for(let frame=0;frame<Math.round(164*fps/30);frame++){
    at(frame*30/fps);
    yield;
  }
});
