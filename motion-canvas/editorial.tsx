import {Circle,Line,Node,Rect,Txt,type ComponentChildren} from '@motion-canvas/2d';
import {createSignal, easeInOutCubic} from '@motion-canvas/core';
import surfaces from '../src/typography/editorial-surfaces.json';

export type Point = [number,number];
export type Time = ReturnType<typeof createSignal<number>>;
export const dark = surfaces.navy;
export const light = surfaces.light;
export const cream = '#f4ecda';
export const paper = '#e9dfc6';
export const ink = surfaces.ink;
export const teal = '#9ed9cc';
export const gold = '#ffc888';
export const rust = '#a54436';

export function plate(fill: typeof dark | typeof light) {
  const border = fill === light ? surfaces.lightBorder : surfaces.navyBorder;
  return <Node>
    <Rect width={1920} height={1080} fill={fill}/>
    <Rect width={1920-2*surfaces.insetX} height={1080-2*surfaces.insetY}
      radius={surfaces.radius} lineWidth={surfaces.strokeWidth} stroke={border}/>
  </Node>;
}

export function lettering(value: string, x: number, y: number, size: number, color = cream,
  font = 'Source Sans 3', weight = 700) {
  return <Txt x={x} y={y} offset={[-1,-1]} fill={color} text={value} fontFamily={font}
    fontWeight={weight} fontSize={size} lineHeight={size*1.15}/>;
}

export function title(title: string, detail: string, color=cream) {
  return <Node>
    {lettering(title,-806,-428,82,color,'Newsreader',600)}
    {lettering(detail,-802,-316,37,color,'Source Sans 3',500)}
  </Node>;
}

export function line(points: Point[], color = teal, width = 4) {
  return <Line points={points} lineWidth={width} stroke={color} lineCap={'round'} lineJoin={'round'}/>;
}

export function dot(x: number,y: number,size: number,color = teal) {
  return <Circle x={x} y={y} size={size} fill={color}/>;
}

export function step(time: Time, at: number, duration = 16) {
  return () => at === 0 ? 1 : easeInOutCubic(Math.max(0,Math.min(1,(time()-at)/duration)));
}

export function reveal(time: Time, at: number, content: ComponentChildren, offset: Point = [0,22]) {
  const enter=step(time,at);
  return <Node opacity={enter} x={() => offset[0]*(1-enter())} y={() => offset[1]*(1-enter())}>
    {content}
  </Node>;
}

export function track(time:Time, at:number, points:Point[], color=teal, width=7) {
  return <Line points={points} stroke={color} lineWidth={width} lineCap={'round'} end={step(time,at,24)}/>;
}

export function figure(x:number,y:number,color:string,size=1) {
  return <Node x={x} y={y} scale={size}>
    <Circle y={-70} size={54} fill={color}/>
    <Line points={[[0,-40],[0,63],[-32,123],[0,62],[32,123]]} stroke={color} lineWidth={18} lineCap={'round'}/>
    <Line points={[[-41,34],[0,-21],[41,34]]} stroke={color} lineWidth={15} lineCap={'round'}/>
  </Node>;
}

export function datedRecord(time: Time, at:number, x:number, y:number, angle:number,
  type:string, heading:string, date:string, lines:string[], width=615,
  detail?:{at:number;text:string;accent:string}) {
  const enter=step(time,at,23);
  return <Node x={() => x+80*(1-enter())} y={() => y+70*(1-enter())} rotation={() => angle+6*(1-enter())} opacity={enter}>
    <Rect width={width} height={470} fill={paper} shadowColor={'#0007'} shadowBlur={37} shadowOffset={[9,16]}/>
    {lettering(type,-width/2+42,-185,25,ink,'IBM Plex Mono',500)}
    {line([[-width/2+42,-141],[width/2-42,-141]],rust,3)}
    {lettering(heading,-width/2+42,-117,61,ink,'Newsreader',600)}
    {lettering(date,-width/2+42,-25,33,ink)}
    {lines.map((value,i)=>lettering(value,-width/2+42,49+i*57,30,ink,'Source Sans 3',500))}
    {detail&&reveal(time,detail.at,<Node>
      <Rect x={-width/2+40} y={126} width={7} height={40} fill={detail.accent}/>
      {lettering(detail.text,-width/2+62,108,35,ink,'Source Sans 3',700)}
    </Node>,[0,8])}
  </Node>;
}

