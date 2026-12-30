// Data may be baked into an archive image or video. Inspect its editorial role
// as well as the renderer kind before applying photographic B-roll treatment.
export function informationScene(scene, asset) {
  const visual=scene.visual || scene;
  return ['graphic','low-poly','map'].includes(visual.kind) || scene.perspective==='scientific' ||
    visual.perspective==='scientific' || visual.visualRole==='information' || asset?.visualRole==='information';
}

export function authoredSpatialCamera(scene) {
  const v=scene.visual || scene;
  if(v.kind==='map')return true;
  return v.kind==='low-poly' && v.cameraEnabled!==false && (v.modelCameraPath?.length>1 ||
    Array.isArray(v.cameraStart) && Array.isArray(v.cameraEnd) && v.cameraStart.some((value,i)=>value!==v.cameraEnd[i]));
}

export function insetStill(scene,asset,frame) {
  if(asset?.type!=='image') return false;
  const visual=scene.visual || scene;
  if(visual.displayBox) {
    const box=visual.displayBox;
    return box.x!==0 || box.y!==0 || box.width!==frame.width || box.height!==frame.height;
  }
  if(visual.fit==='cover') return false;
  const {width,height}=asset.probe || {};
  return width>0 && height>0 && frame.width>0 && frame.height>0 &&
    Math.abs(width-height*frame.width/frame.height)>1;
}
