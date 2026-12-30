export const soundLayers=['narration','ambience','impact','music'];
export function automationGain(points=[],frame){
 if(!points.length)return 1;if(frame<=points[0].frame)return points[0].gain;
 for(let i=1;i<points.length;i++)if(frame<=points[i].frame){const a=points[i-1],b=points[i],t=(frame-a.frame)/(b.frame-a.frame);return a.gain+(b.gain-a.gain)*t;}
 return points.at(-1).gain;
}
export function speechDuck(frame,intervals,amount,attack,release){let active=0;for(const [a,b] of intervals)active=Math.max(active,Math.max(0,Math.min(1,(frame-a+attack)/Math.max(1,attack),(b+release-frame)/Math.max(1,release))));return 1-active*(1-amount);}
export function soundGain(cue,frame,intervals,settings){
 if(cue.layer==='narration')return cue.gain??1;
 const amount=cue.layer==='ambience'?settings.duckAmbienceTo:cue.layer==='impact'?settings.duckImpactTo:settings.duckMusicTo;
 const local=frame-cue.fromFrame,span=cue.toFrame-cue.fromFrame;
 const envelope=Math.max(0,Math.min(1,cue.fadeInFrames?local/cue.fadeInFrames:1,cue.fadeOutFrames?(span-local)/cue.fadeOutFrames:1));
 if(settings.gainMode==='fixed')return (cue.gain??1)*envelope;
 return (cue.gain??1)*automationGain(cue.automation,frame)*speechDuck(frame,intervals,amount,settings.attackFrames,settings.releaseFrames)*envelope;
}
export function loopSegments(cue,sourceFrames,crossfadeFrames){
 const length=cue.toFrame-cue.fromFrame;if(!cue.loop)return [{fromFrame:cue.fromFrame,toFrame:cue.toFrame,trimFrames:cue.trimFrames||0,fadeInFrames:0,fadeOutFrames:0}];
 const cross=Math.min(crossfadeFrames,Math.floor(sourceFrames/3));if(sourceFrames<2||cross<1)throw new Error('Continuity bed needs a usable loop and crossfade');
 const segments=[];for(let start=cue.fromFrame;start<cue.toFrame;start+=sourceFrames-cross)segments.push({fromFrame:start,toFrame:Math.min(start+sourceFrames,cue.toFrame),trimFrames:0,fadeInFrames:start===cue.fromFrame?0:cross,fadeOutFrames:start+sourceFrames>=cue.toFrame?0:cross});return segments;
}
