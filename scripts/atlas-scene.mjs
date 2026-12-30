import {canonicalText, digestObject} from './narration-core.mjs';

const timeDigest=(sha256,historicalAtlas,events)=>digestObject({sha256,historicalAtlas,events});

export function atlasChangingFrames(atlas, duration) {
  const firstMapFrame=Math.round(atlas.globeSeconds*atlas.fps);
  const selected=new Set();
  function interval(from,to){
    for(let f=from;f<=to&&f<duration;f++)selected.add(f);
  }
  interval(0,firstMapFrame+atlas.camera.settleFrame);
  for(const layer of atlas.layers){
    interval(firstMapFrame+layer.atFrame,firstMapFrame+layer.atFrame+layer.revealFrames-1);
    interval(firstMapFrame+layer.untilFrame,firstMapFrame+layer.untilFrame);
  }
  return [...selected].sort((a,b)=>a-b);
}

export function atlasPresentation(atlas, sources, probe, sha256) {
  const fps=atlas.fps;
  const opening=Math.round(atlas.globeSeconds*fps), end=probe.frames??Math.round(probe.durationSec*fps);
  const events=[];
  if(opening>0)events.push({id:'atlas-globe',fromFrame:0,toFrame:opening,
    description:'O globo situa a região antes do corte para o terreno local.'});
  if(atlas.camera.settleFrame>0)events.push({id:'atlas-camera',fromFrame:opening,
    toFrame:opening+atlas.camera.settleFrame,
    description:'A câmera muda o recorte do terreno em movimento contínuo e para antes das marcações geográficas.'});
  for(const layer of atlas.layers) {
    const fromFrame=opening+layer.atFrame;
    const toFrame=opening+layer.untilFrame;
    if(toFrame>end)throw new Error('Atlas cue outside prepared MP4: '+layer.id);
    events.push({id:'layer-'+layer.id,fromFrame,toFrame,
      description:`Revelar ${layer.label} no mapa durante ${layer.revealFrames} quadros e manter a feição georreferenciada até o fim da sua janela.`,
      ...(layer.narrationCue?{narrationCue:layer.narrationCue,narrationOffsetFrames:layer.narrationOffsetFrames??0,
        ...(layer.offsetReason?{offsetReason:layer.offsetReason}:{})}:{}),
    });
  }
  const historicalAtlas={id:atlas.id,technicalFixture:atlas.technicalFixture===true,fps,
    period:atlas.period,relief:sources.terrainStyle,calibration:atlas.calibration,
    historicalSource:sources.historicalSource,physicalSource:sources.physicalSource,terrainSource:sources.terrainSource,
    sourceConfigSha256:sources.configSha256,sourceManifests:sources.outputs,
    renderAssets:atlas.renderAssets,surfaceCover:atlas.surfaceCover,
    firstMapFrame:opening,fixedFromFrame:opening+atlas.camera.settleFrame,
    layers:atlas.layers.map(({id,kind,label,legend,status,period,source,symbol,corridor,side,boundaryDate,boundaryBasis})=>
      ({id,kind,label,legend,status,period,source,symbol,corridor,side,
        ...(kind==='boundary'?{boundaryDate,boundaryBasis}:{})}))};
  return {presentationBaked:true,presentationDigest:timeDigest(sha256,historicalAtlas,events),
    directedScene:{lettering:[{text:atlas.title}]},embeddedEvents:events,historicalAtlas,sha256,probe,
    contextType:'illustration'};
}

export function atlasClipErrors(asset) {
  const map=asset.historicalAtlas;
  if(!map)return [];
  const events=asset.embeddedEvents;
  if(!asset.presentationBaked||!Array.isArray(events)||!Array.isArray(map.layers)||
    ![24,30,60].includes(map.fps)||!Number.isInteger(map.fixedFromFrame)||
    !/^[a-f0-9]{64}$/i.test(asset.sha256||'')||timeDigest(asset.sha256,map,events)!==asset.presentationDigest)
    return ['Invalid or changed atlas clip manifest'];
  const ids=new Set(),errors=[];
  const duration=asset.probe?.durationSec;
  for(const e of events){
    if(!e.id||ids.has(e.id)||!Number.isInteger(e.fromFrame)||!Number.isInteger(e.toFrame)||
      e.fromFrame<0||e.toFrame<=e.fromFrame||Number.isFinite(duration)&&e.toFrame>Math.round(duration*map.fps))
      errors.push(`Invalid atlas clip event: ${e.id}`);
    ids.add(e.id);
  }
  for(const layer of map.layers){
    const e=events.find(event=>event.id==='layer-'+layer.id);
    if(!e||e.fromFrame<map.fixedFromFrame)
      errors.push(`Atlas layer ${layer.id} starts before the map camera holds or has no event`);
    if(!map.technicalFixture&&!e?.narrationCue)
      errors.push(`Historical atlas layer ${layer.id} needs a narration cue`);
  }
  return errors;
}

export function atlasWordAnchor(scene, event, alignment) {
  const phrase=canonicalText(event.narrationCue);
  const count=phrase ? phrase.split(' ').length : 0;
  if(!count)throw new Error(`${event.id}: the atlas needs an audible phrase`);
  const matches=[];
  for(let i=scene.narration.fromWord;i+count<=scene.narration.toWord;i++){
    const words=alignment.words.slice(i,i+count);
    if(canonicalText(words.map(word=>word.text).join(' '))===phrase)matches.push(i);
  }
  if(matches.length!==1)throw new Error(`${event.id}: use one exact and unambiguous narration phrase in ${scene.id}`);
  return {type:'word',index:matches[0],edge:'start',offsetFrames:event.narrationOffsetFrames??0};
}
