import {contrastRatio,textTreatment} from './contrast-core.mjs';
export {contrastRatio} from './contrast-core.mjs';
export const TEXT_ROLES=['episode-title','chapter-title','documentary-explanation','scientific-data','map-label','dramatic-emphasis'];
export const FONT_FAMILIES=['Barlow Condensed','Newsreader','Source Sans 3','IBM Plex Mono'];
const ROLES={
 'episode-title':{family:'Barlow Condensed',weight:700,size:116,minSize:54,lineHeight:1.02,maxLines:3,animation:'title-reveal'},
 'chapter-title':{family:'Barlow Condensed',weight:600,size:76,minSize:40,lineHeight:1.08,maxLines:3,animation:'fade-rise'},
 'documentary-explanation':{family:'Newsreader',weight:400,size:48,minSize:32,lineHeight:1.3,maxLines:6,animation:'fade-rise'},
 'scientific-data':{family:'IBM Plex Mono',weight:500,size:98,minSize:42,lineHeight:1.14,maxLines:3,animation:'data-reveal'},
 'map-label':{family:'Source Sans 3',weight:600,size:32,minSize:26,lineHeight:1.12,maxLines:3,animation:'fade-rise'},
 'dramatic-emphasis':{family:'Barlow Condensed',weight:700,size:132,minSize:52,lineHeight:1.02,maxLines:3,animation:'title-reveal'}
};
export const typographyEnabled=(config,settings)=>config?.typography?.enabled??settings?.typography?.enabled??false;
export function inferTextRole(text,{index=1,scene={},title=''}={}){
 if(text&&text===title)return 'episode-title';
 if(/\b(mw|km\/h|meters|metres|metros|km|magnitude|\d[\d,.]*\s*(?:%|m|km))\b/i.test(text)||/^\s*[\d,.]+\s*$/.test(text))return 'scientific-data';
 if(scene.kind==='map'||scene.visual?.kind==='map')return 'map-label';
 if(/higher ground|more than one wave|danger|perigo|ondas|waves|tsunami/i.test(text)&&String(text).length<55)return index===0?'episode-title':'dramatic-emphasis';
 if(String(text).length>65||/[.!?]$/.test(text))return 'documentary-explanation';
 return index===0?'episode-title':'chapter-title';
}
export function safeArea({width,height},options={}){const portrait=height>width;return {x:Math.round(width*(options.safeMarginX??(portrait?.085:.06))),y:Math.round(height*(options.safeMarginY??(portrait?.10:.075))),width:Math.round(width*(1-2*(options.safeMarginX??(portrait?.085:.06)))),height:Math.round(height*(1-2*(options.safeMarginY??(portrait?.10:.075))))};}
function wrap(text,size,width,measure){
 const lines=[];for(const paragraph of String(text).split('\n')){let line='';for(let word of paragraph.split(/\s+/).filter(Boolean)){
  if(measure(word,size)>width){if(line){lines.push(line);line='';}let chunk='';for(const ch of word){if(chunk&&measure(chunk+ch,size)>width){lines.push(chunk);chunk='';}chunk+=ch;}word=chunk;}
  if(line&&measure(line+' '+word,size)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;
 }lines.push(line);}return lines;
}
export class TypographyDirector{
 select({role,text,config={},prompt='',scene={},index=1,options={}}){
  role=role||inferTextRole(text,{index,scene,title:config.title});if(!TEXT_ROLES.includes(role))throw new Error('Unknown typography role '+role);
  const spec={...ROLES[role]},custom={...(config.typography||{}),...options},overrides=custom.roles?.[role]||{};
  if(role==='documentary-explanation'&&/technical|minimal|técnic|científic/i.test(prompt+' '+(config.typography?.tone||'')))spec.family='Source Sans 3';
  if(role==='documentary-explanation'&&/reflective|memorial|contemplative|reflexiv/i.test(prompt+' '+(config.typography?.tone||'')))spec.style='italic';
  Object.assign(spec,overrides);if(custom.sizes?.[role])spec.size=custom.sizes[role];
  if(!FONT_FAMILIES.includes(spec.family)||!Number.isFinite(spec.size)||spec.size<24||spec.size>180)throw new Error('Invalid typography family or configured size');
  if(!Number.isFinite(spec.minSize)||spec.minSize<24||!Number.isFinite(spec.lineHeight)||spec.lineHeight<.95||spec.lineHeight>1.6||!Number.isInteger(spec.maxLines)||spec.maxLines<1||spec.maxLines>8)throw new Error('Invalid typography layout metrics');
  if(spec.style&&spec.style!=='normal'&&!(spec.family==='Newsreader'&&spec.style==='italic'))throw new Error('Font style is not packaged locally');
  if(![400,500,600,700].includes(spec.weight))throw new Error('Unsupported font weight');
  const actualWeights={'Barlow Condensed':[600,700],Newsreader:[400],'Source Sans 3':[400,600],'IBM Plex Mono':[500]};if(!actualWeights[spec.family].includes(spec.weight))throw new Error('Font weight is not packaged locally');
  const requestedSurface=custom.surface||'auto';if(!['auto','shadow','plate'].includes(requestedSurface))throw new Error('Invalid typography surface');
  const surface=requestedSurface==='auto'?(['scientific-data','map-label'].includes(role)||(role==='documentary-explanation'&&custom.surfaceContext!=='media')?'plate':'shadow'):requestedSurface;
  return {role,...spec,surface,style:spec.style||'normal',color:custom.color||'#f3f4ec',backgroundColor:custom.backgroundColor||'#071c28',safeMarginX:custom.safeMarginX,safeMarginY:custom.safeMarginY};
 }
 layout({text,config,spec,x,y,fontSize,measure}){
  const safe=safeArea(config,spec),portrait=config.height>config.width,unit=Math.min(config.width,config.height)/1080;
  let size=(fontSize??spec.size)*unit*(portrait&&spec.role!=='map-label'?.88:1),minimum=Math.min(size,spec.minSize*unit),left=x===undefined?safe.x:Math.max(safe.x,Math.min(config.width*x/100,config.width-safe.x-100)),top=y===undefined?safe.y:Math.max(safe.y,Math.min(config.height*y/100,config.height-safe.y-100));
  const maxWidth=Math.min(config.width-safe.x-left,safe.width)-40,maxHeight=config.height-safe.y-top-44,ratio=spec.family==='Barlow Condensed'?.49:spec.family==='IBM Plex Mono'?.61:.56;
  const measureText=measure||((t,s)=>[...t].reduce((n,c)=>n+(/[MW@]/.test(c)?ratio*1.5:/[il.,: ]/.test(c)?ratio*.55:ratio),0)*s);
  let lines;for(let i=0;i<65;i++){lines=wrap(text,size,maxWidth,measureText);if(lines.length<=spec.maxLines&&lines.length*size*spec.lineHeight<=maxHeight&&lines.every(l=>measureText(l,size)<=maxWidth+.01))break;if(size<=minimum+.01)throw new Error('Typography overflow: shorten text or split the scene; minimum readable size reached');size=Math.max(minimum,size*.95);}
  const treatment=textTreatment({foreground:spec.color,background:spec.backgroundColor,surface:spec.surface});
  return {...spec,...treatment,fontSize:size,x:left,y:top,width:Math.min(maxWidth+40,Math.ceil(Math.max(...lines.map(l=>measureText(l,size)))+42)),height:lines.length*size*spec.lineHeight+24,lines,lineHeight:spec.lineHeight,safeArea:safe};
 }
}
export function typographyErrors(layout,config){const e=[];if(layout.contrast<4.5)e.push('Text contrast below 4.5:1');if(layout.x<layout.safeArea.x-1||layout.y<layout.safeArea.y-1||layout.x+layout.width>config.width-layout.safeArea.x+1||layout.y+layout.height>config.height-layout.safeArea.y+1)e.push('Text exceeds safe margins');return e;}
