// Describe effects baked into a numbered prepared MP4 so the timestamp master
// can audit them without applying those effects a second time.
export function preparedPresentationEvents(scene,fps,existing=[]){
 const events=[...existing];
 for(const [i,c] of (scene.atmosphereCues||[]).entries())events.push({id:'presentation-atmosphere-'+(i+1),fromFrame:c.fromFrame,toFrame:c.toFrame,description:c.reason,kind:'atmosphere',preset:c.preset,intensity:c.intensity,seed:c.seed,fadeInFrames:c.fadeInFrames,fadeOutFrames:c.fadeOutFrames});
 for(const [i,c] of (scene.lettering||[]).entries())if(scene.typography?.enabled)events.push({id:'presentation-typography-'+(i+1),fromFrame:Math.round(c.startSec*fps),toFrame:Math.round((c.startSec+c.durationSec)*fps),description:`Prepared ${c.role} lettering: “${c.text}”; locally packaged semantic font, safe margins, readability checks and frame-driven reveal.`,kind:'typography',text:c.text,role:c.role});
 if(scene.indicatorStyle==='contrast'&&scene.documentary==='subduction')events.push({id:'presentation-indicators',fromFrame:0,toFrame:Math.round(scene.durationSec*fps),kind:'scientific-indicator',description:'Plate-motion arrow and fault trace retain their scientific 3D anchors, projected by the same camera with blue cores and contrasting dark/light outlines; a fault line remains a line, not a new direction of motion.'});
 return events;
}
