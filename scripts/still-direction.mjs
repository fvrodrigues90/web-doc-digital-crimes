import {informationScene,insetStill} from '../src/directors/scene-focus.mjs';

export function directStill({scene, settings, config, assets, fromFrame, toFrame}) {
  const asset=assets.find(a=>a.id===(scene.visual||scene).assetId);
  if (informationScene(scene,asset)) return [];
  const events = [];
  const span = {sceneId: scene.id, fromFrame, toFrame,
    startAnchor: {type:'scene-start', sceneId:scene.id},
    endAnchor: {type:'scene-end', sceneId:scene.id}};
  function add(kind, description, payload) {
    const event = {...span, id:scene.id+'-'+kind, kind, description, payload};
    events.push(event);
    return event;
  }
  const motion = {...settings.broll, enabled:true, preset:'cinematic', scaleStart:1, scaleEnd:1.025,
    panStart:[0,0], panEnd:[0,0], rotateStart:0, rotateEnd:0};
  if (settings.camera.enabled && settings.broll.enabled && scene.visual?.cameraEnabled !== false &&
      !insetStill(scene,asset,config)) {
    add('camera','Aproximação suave sobre a fotografia durante este trecho da fala.',{preset:'cinematic',motion});
  }
  if (settings.screenEffects?.enabled) {
    add('screen-effect','Vinheta editorial discreta entra e sai com a fotografia.',{type:'vignette', intensity:Math.min(.16, settings.screenEffects.maxIntensity)});
  }
  return events;
}

// Fixed-duration projects have no narration master. Draft the equivalent scene
// windows directly in their storyboard before the normal rendering/validation path.
export function directFixedStills({storyboard, settings, config, assets, soundDirector}) {
  if(!settings.cinematicDirector?.visualPriority)return storyboard;
  const stills=storyboard.scenes.filter(s=>assets.some(a=>a.id===s.assetId && a.type==='image'));
  if(!stills.length)return storyboard;
  const addedEvents=[], added=[];
  const existing=storyboard.soundPlan?.cues || [];
  const scenes=storyboard.scenes.map(scene=>{
    if(!stills.includes(scene))return scene;
    const fromFrame=Math.round(scene.startSec*config.fps);
    const toFrame=Math.round((scene.startSec+scene.durationSec)*config.fps);
    const timed={...scene,visual:scene,fromFrame,toFrame};
    const covered=existing.some(c=>['impact','ambience'].includes(c.layer) && c.fromFrame<toFrame && c.toFrame>fromFrame)
      || (storyboard.soundEffects||[]).some(c=>c.startSec<toFrame/config.fps && c.startSec+c.durationSec>fromFrame/config.fps);
    const sceneSettings=covered?{...settings,soundEffects:{...settings.soundEffects,enabled:false}}:settings;
    const cues=directStill({scene:timed,settings:sceneSettings,config,assets,fromFrame,toFrame});
    const camera=cues.find(e=>e.kind==='camera');
    const screen=cues.find(e=>e.kind==='screen-effect');
    if(!covered && timed.audioIntent?.environment)added.push(timed);
    addedEvents.push(...cues);
    return {...scene,cameraEnabled:!!camera,...(camera?{motion:camera.payload.motion,cameraWindow:[0,scene.durationSec]}:{}),
      screenEffects:screen?[...(scene.screenEffects||[]),{...screen.payload,fromFrame:0,toFrame:toFrame-fromFrame}]:scene.screenEffects};
  });
  const visualEvents=[...(storyboard.visualEvents||[]),...addedEvents];
  const plan={durationFrames:Math.round(config.durationSec*config.fps),events:addedEvents,scenes:added};
  const generated=soundDirector.draft({plan,config,settings,assets});
  if(!storyboard.soundPlan)return {...storyboard,scenes,visualEvents,soundPlan:generated,
    preserveAuthoredSfx:Boolean(storyboard.soundEffects?.length)};
  const extra=generated.cues.filter(c=>['impact','ambience'].includes(c.layer))
    .map(c=>({...c,id:'still-'+c.id}));
  return {...storyboard,scenes,visualEvents,soundPlan:{...storyboard.soundPlan,cues:[...existing,...extra]}};
}
