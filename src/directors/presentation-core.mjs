import {informationScene} from './scene-focus.mjs';
import {TypographyDirector,typographyEnabled,inferTextRole,safeArea} from './TypographyDirector.mjs';
import {AtmosphereDirector,atmosphereEnabled} from './AtmosphereDirector.mjs';
export function directPresentation({config,prompt='',storyboard,settings={},assets=[],requireMaster=false,sceneIndexOffset=0}){
 const typeOn=typographyEnabled(config,settings),atmoOn=atmosphereEnabled(config,settings);if(!typeOn&&!atmoOn)return storyboard;
 return {...storyboard,presentationVersion:9,scenes:storyboard.scenes.map((s,i)=>{
  const scene={...s},asset=assets.find(a=>a.id===s.assetId),kind=s.kind==='archive'&&s.perspective==='scientific'?'graphic':s.kind;
  const portraitPlate=config.height>config.width&&scene.kind==='archive'&&asset?.type==='image'&&asset.probe?.width>asset.probe?.height&&!scene.displayBox;
  if(portraitPlate){const safe=safeArea(config,config.typography||settings.typography);scene.displayBox={x:safe.x,y:Math.round(config.height*.36),width:safe.width,height:Math.round(safe.width*asset.probe.height/asset.probe.width)};scene.fit='contain';if(!settings.cinematicDirector?.visualPriority)scene.cameraEnabled=false;}
  if(typeOn){scene.typography={...settings.typography,...config.typography,enabled:true,surfaceContext:s.kind==='archive'?'media':'scientific'};scene.indicatorStyle=s.indicatorStyle||'contrast';scene.lettering=(s.lettering||[]).map(c=>({...c,role:c.role||inferTextRole(c.text,{index:i+sceneIndexOffset,scene:{...s,kind},title:config.title})}));}
  if(atmoOn&&!asset?.presentationBaked&&!(settings.cinematicDirector?.visualPriority&&informationScene(s,asset))){
   if(requireMaster&&!s.atmosphereCues?.length)throw new Error(`${s.id}: declare atmosphere in the reviewed timestamp master before rendering`);
   scene.atmosphereCues=s.atmosphereCues?.length?s.atmosphereCues:[new AtmosphereDirector().select({scene:{...s,kind:asset?.type==='image'&&settings.cinematicDirector?.visualPriority?s.kind:kind},config:portraitPlate&&(!config.atmosphere?.preset||config.atmosphere.preset==='auto')?{...config,atmosphere:{...config.atmosphere,preset:'portrait-context'}}:config,prompt,narration:s.narrationText||s.description||s.headline||'',durationFrames:Math.round(s.durationSec*config.fps),options:{...settings.atmosphere,...(portraitPlate?{preset:"portrait-context"}:{})}})];
   scene.atmosphericBackground=scene.atmosphereCues.some(c=>['scientific-ocean','scientific-topography','portrait-context'].includes(c.preset));
  }
  return scene;
 })};
}
