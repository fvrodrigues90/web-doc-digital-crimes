import {authoredSpatialCamera,informationScene} from './directors/scene-focus.mjs';
import {TypographyText} from './typography/TypographyText';
import {PresentationAudit} from './typography/PresentationAudit';
import {ProductionFonts} from './typography/Fonts';
import {AtmosphereLayer} from './atmosphere/AtmosphereLayer';
import {typographyEnabled} from './directors/TypographyDirector.mjs';
import {CinematicTreatment} from './overlays/CinematicTreatment';
import {SoundDirector} from './audio/SoundDirector';
import {TimelineGraphicScene,TimelineGraphicLayer} from './scenes/TimelineGraphicScene';
import {TimelineTransitions} from './overlays/TimelineTransitions';
import {DrawAnnotations,EditorialFrame} from './overlays/DrawAnnotations';
import React from 'react';
import {AbsoluteFill, Sequence, staticFile,useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {ModelScene3D} from './scenes/ModelScene3D';
import {AsteroidOcean3D} from './scenes/AsteroidOcean3D';
import {CityDisaster3D} from './scenes/CityDisaster3D';
import {TectonicExplainer} from './scenes/TectonicExplainer';
import {ArchiveMedia,photoAnnotations} from './scenes/ArchiveMedia';
import {ConditionedEffects} from './audio/ConditionedEffects';
import defaults from '../config/production-settings.json';
import {Lettering} from './overlays/Lettering';
import {GlobeMap3D} from './scenes/GlobeMap3D';
import {MapPlate} from './scenes/MapPlate';
import {MapScene} from './scenes/MapScene';
import type {ProductionSettings} from './types';
import {EditingEffects} from './overlays/EditingEffects';
import {DocumentaryGraphics, DocumentaryCaption, DocumentaryTransition} from './scenes/DocumentaryGraphics';
import {TsunamiScene3D} from './scenes/TsunamiScene3D';
import {SceneHUD} from './overlays/SceneHUD';
import type {VideoProps} from './types';

export const MainVideo: React.FC<VideoProps> = ({config, storyboard, assets=[],speechIntervals=[],settings=defaults as ProductionSettings,prompt='',conditionedEffects={},audioOnly=false}) => {
 const typeOn=typographyEnabled(config,settings),frame=useCurrentFrame();const content=(
 <AbsoluteFill style={{backgroundColor:'#091925',fontFamily:typeOn?'Source Sans 3':'Arial, sans-serif'}}>
  {storyboard.scenes.map((planned,sceneIndex)=> {
   const asset=assets.find(a=>a.id===planned.assetId);
   if(audioOnly){
    if(!settings.soundEffects.enabled||planned.perspective==='human-pov')return null;
    const cues=[...(planned.annotations||[]).filter(cue=>!cue.photo),...(planned.kind==='archive'?photoAnnotations(planned,asset):[])];
    return <Sequence key={planned.id} from={Math.round(planned.startSec*config.fps)} durationInFrames={Math.round(planned.durationSec*config.fps)}>
      <DrawAnnotations cues={cues} audioOnly/>
    </Sequence>;
   }
   const asteroidAsset=planned.asteroidMode?assets.find(a=>a.id===planned.modelAssetId):undefined;
   const info=Boolean(settings.cinematicDirector?.visualPriority)&&informationScene(planned,asset);
   const spatial=authoredSpatialCamera(planned);
   const scene=info?{...planned,atmosphereCues:[],atmosphericBackground:false,screenEffects:[],...(spatial?{}:{cameraEnabled:false,motion:{...settings.camera,enabled:false}})}:planned;
   const camera=info&&!spatial?{...settings.camera,enabled:false}:settings.camera;
   const local=frame-Math.round(scene.startSec*config.fps),atmosphere=scene.atmosphereCues?.find(c=>local>=c.fromFrame&&local<c.toFrame);
   const typography={...settings.typography,...config.typography,...scene.typography,enabled:true};
   const labels=typeOn?<>{config.textOverlay&&!scene.timelineControlled&&!scene.lettering?.length&&<>{scene.headline&&<TypographyText text={scene.headline} config={typography} title={config.title} prompt={prompt} index={sceneIndex}/>}{scene.detail&&<TypographyText text={scene.detail} role="documentary-explanation" y={40} config={typography}/>}</>}{config.textOverlay&&<Lettering settings={settings.lettering} cues={scene.lettering||[]} typography={typography} title={config.title} prompt={prompt} sceneIndex={sceneIndex}/>}</>:<>{config.textOverlay&&!scene.timelineControlled&&scene.documentary&&scene.kind!=='graphic'?<DocumentaryCaption scene={scene}/>:config.textOverlay&&!scene.timelineControlled&&!scene.documentary&&scene.kind!=='graphic'&&!scene.lettering?.length?<SceneHUD scene={scene}/>:null}{config.textOverlay&&<Lettering settings={settings.lettering} cues={scene.lettering||[]} typography={typeOn?{...settings.typography,...config.typography,enabled:true}:undefined} title={config.title} prompt={prompt} sceneIndex={sceneIndex}/>}</>;
   if(scene.kind==='archive'&&!asset) throw new Error(`Missing archive asset: ${scene.assetId}`);
   return <Sequence key={scene.id} name={scene.id} from={Math.round(scene.startSec*config.fps)} durationInFrames={Math.round(scene.durationSec*config.fps)}>
    <AbsoluteFill><CinematicTreatment cues={settings.screenEffects?.enabled?scene.screenEffects:[]}>
     <AtmosphereLayer cue={atmosphere} layer="background"/>
     {scene.asteroidMode&&asteroidAsset ? <AsteroidOcean3D scene={scene} asset={asteroidAsset}/> : scene.documentary&&scene.kind==='low-poly' ? <TsunamiScene3D scene={scene} texture={assets.find(a=>a.id===scene.textureAssetId)} motion={camera}/> : scene.kind==='low-poly'&&(scene.modelAssetId||scene.modelInstances?.length) ? <ModelScene3D scene={scene} assets={assets} model={assets.find(a=>a.id===scene.modelAssetId)} texture={assets.find(a=>a.id===scene.textureAssetId)} environment={assets.find(a=>a.id===scene.environmentAssetId)} motion={camera}/> : scene.kind==='archive'&&asset ? <ArchiveMedia scene={scene} asset={asset} motion={settings.broll} annotationAudio={settings.soundEffects?.enabled===true}/> : scene.kind==='map'&&scene.map?.renderMode==='globe-3d' ? <GlobeMap3D scene={scene} motion={camera} typography={scene.typography}/> : scene.kind==='map'&&scene.map?.platePath ? <MapPlate scene={scene} motion={camera} allowLegacy={settings.mapPolicy?.requireCalibration!==true}/> : scene.kind==='map' ? <MapScene scene={scene} motion={camera}/> : scene.kind==='graphic'&&scene.graphicTemplate==='timeline' ? <TimelineGraphicScene scene={scene} motion={camera}/> : scene.kind==='graphic'&&scene.documentary ? <DocumentaryGraphics scene={scene} motion={scene.motion||camera}/> : scene.kind==='graphic' ? <TectonicExplainer scene={scene} config={config} motion={camera}/> : <CityDisaster3D scene={scene} simulation={scene.simulation || (config.simulation==='flood'?'flood':'earthquake')} styleType="low-poly" cameraEnabled={camera.enabled&&scene.cameraEnabled!==false} preset={scene.cameraPreset||settings.camera.preset}/>}
     {scene.timelineControlled&&!(scene.kind==='graphic'&&scene.graphicTemplate==='timeline')&&<TimelineGraphicLayer scene={scene}/>}
     <AtmosphereLayer cue={atmosphere} layer="overlay"/>
     {!typeOn&&labels}
     {!scene.timelineControlled&&scene.documentary&&<DocumentaryTransition scene={scene}/>}
    </CinematicTreatment>{typeOn&&labels}
    {scene.perspective!=='human-pov'&&scene.editorialSurface&&<EditorialFrame surface={scene.editorialSurface}/>}
    {scene.perspective!=='human-pov'&&Boolean(scene.annotations?.length)&&<DrawAnnotations cues={scene.annotations!.filter(cue=>!cue.photo)}
      includeAudio={settings.soundEffects?.enabled===true}/>}
    </AbsoluteFill>
   </Sequence>;
  })}
  {config.productionProfile==='technical-test'&&<PresentationAudit/>}
  <EditingEffects storyboard={storyboard.soundPlan&&!storyboard.preserveAuthoredSfx?{...storyboard,soundEffects:[]}:storyboard} assets={assets} settings={settings} speechIntervals={speechIntervals}/><TimelineTransitions cues={storyboard.transitions||[]}/>
  {storyboard.soundPlan&&settings.soundDirector?<SoundDirector plan={storyboard.soundPlan} assets={assets} settings={settings.soundDirector} speechIntervals={speechIntervals}/>:null}
  {!storyboard.soundPlan&&config.audio.narrationPath ? <Audio src={staticFile(config.audio.narrationPath)}/> : null}
  {!storyboard.soundPlan&&config.audio.musicPath ? <Audio src={staticFile(config.audio.musicPath)} volume={.13}/> : null}
 </AbsoluteFill>
);return <ConditionedEffects.Provider value={conditionedEffects}>{typeOn&&!audioOnly?<ProductionFonts>{content}</ProductionFonts>:content}</ConditionedEffects.Provider>;
};
