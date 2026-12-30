const surfaces = ['navy','light'];
const positiveFrame = value => Number.isInteger(value) && value > 0;
const point = value => Array.isArray(value) && value.length === 2 &&
  value.every((n,i)=>Number.isFinite(n) && n>=0 && n<=(i===0?1920:1080));

export function annotationErrors(cue, limit) {
  if (!cue || typeof cue !== 'object') return ['Annotation cue must be an object'];
  const errors = [];
  const {fromFrame,drawFrames,holdFrames,fadeFrames,shape} = cue;
  if (!Number.isInteger(fromFrame) || fromFrame<0 || !positiveFrame(drawFrames) ||
      !Number.isInteger(holdFrames) || holdFrames<0 || !Number.isInteger(fadeFrames) || fadeFrames<0 ||
      fromFrame+drawFrames+holdFrames+fadeFrames>limit) errors.push('Annotation frames must fit its scene');
  if (!Number.isInteger(cue.targetVisibleFrame) || cue.targetVisibleFrame<0 || fromFrame<=cue.targetVisibleFrame) {
    errors.push('Annotation and foley must start after the target is visible');
  }
  if (!surfaces.includes(cue.surface)) errors.push('Annotation surface must be navy or light');
  if (shape?.kind==='ellipse') {
    const {center,rx,ry} = shape;
    if (!point(center) || !Number.isFinite(rx) || !Number.isFinite(ry) || rx<=0 || ry<=0 ||
        !point([center[0]-rx,center[1]-ry]) || !point([center[0]+rx,center[1]+ry])) {
      errors.push('Ellipse needs positive radii within the presentation');
    }
  } else if (shape?.kind==='arrow' || shape?.kind==='underline') {
    if (!point(shape.from) || !point(shape.to) || (shape.via!==undefined && !point(shape.via)) ||
        shape.from.every((n,i)=>n===shape.to[i])) errors.push('Stroke needs distinct points within the presentation');
  } else {
    errors.push('Use an arrow, ellipse or underline');
  }
  if (cue.sound && (!Number.isFinite(cue.sound.volume) || cue.sound.volume<0 || cue.sound.volume>.45)) {
    errors.push('Annotation sound volume must be 0..0.45');
  }
  return errors;
}

export function photoAnnotationErrors(cue,sceneKind,asset){
  const photo=cue?.photo;
  if(sceneKind!=='archive'&&!photo)return [];
  if(sceneKind!=='archive'||!photo||asset?.type!=='image'){
    return ['Image annotation requires a confirmed subject in a still archive image'];
  }
  const errors=[];
  const [x,y,w,h]=Array.isArray(photo.region)?photo.region:[];
  if(photo.region?.length!==4||![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1||y+h>1){
    errors.push('Photo annotation needs a verified normalized subject region');
  }
  if(w>0&&h>0){
    const shape=cue.shape;
    const anchor=shape?.kind==='ellipse'?shape.center:shape?.kind==='arrow'?shape.to:null;
    const reachesRegion=point(anchor)&&anchor[0]/1920>=x&&anchor[0]/1920<=x+w&&
      anchor[1]/1080>=y&&anchor[1]/1080<=y+h;
    const underlinesRegion=shape?.kind==='underline'&&point(shape.from)&&point(shape.to)&&
      Math.max(shape.from[0],shape.to[0])/1920>=x&&Math.min(shape.from[0],shape.to[0])/1920<=x+w&&
      Math.min(shape.from[1],shape.to[1])/1080>=y+h&&Math.max(shape.from[1],shape.to[1])/1080<=y+h+.08;
    if(!reachesRegion&&!underlinesRegion)errors.push('Photo annotation does not point to the verified subject region');
  }
  if(!['catalogId','subject','evidence','reviewedBy'].every(key=>typeof photo[key]==='string'&&photo[key].trim())||
     typeof photo.sourceUrl!=='string'||!/^https:\/\//.test(photo.sourceUrl)){
    errors.push('Photo annotation needs a catalog reference and visual verification');
  }
  if(!/^[a-f0-9]{64}$/.test(photo.sourceSha256)||photo.assetId!==asset.id||
     photo.sourceSha256!==asset.sha256||photo.sourceUrl!==asset.sourcePage){
    errors.push('Photo annotation evidence must match the exact approved image and source');
  }
  if(!positiveFrame(photo.width)||!positiveFrame(photo.height)||
     photo.width!==asset.probe?.width||photo.height!==asset.probe?.height){
    errors.push('Photo annotation dimensions must match the native still');
  }
  return errors;
}


